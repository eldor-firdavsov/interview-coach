import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { add, box, cylinder, material, type Random, texture } from './kit'
import { mix } from './motion'

const BACK = -3.4 // The wall with the window.
const WINDOW = { left: -1.7, right: 2.7, middle: 0.5 }
const rounded = (w: number, h: number, d: number, radius: number) => new RoundedBoxGeometry(w, h, d, 3, radius)

/** Everything inside the room. Returns the parts that move. */
export function furnish(scene: T.Scene, random: Random) {
  const dark = material('#3a1c10', { roughness: 0.5 })
  const red = material('#d9401f', { roughness: 0.55 })
  const cream = material('#f6efe0')
  const brass = material('#d8a03a', { metalness: 0.85, roughness: 0.28 })
  const teal = material('#17474a', { roughness: 0.3 })

  // Floor
  const planks = texture(1024, 1024, g => {
    g.fillStyle = '#5b2215'
    g.fillRect(0, 0, 1024, 1024)
    const [length, width] = [256, 64]
    for (let i = -8; i < 24; i++) for (let j = -8; j < 16; j++) for (const turned of [false, true]) {
      g.save()
      g.translate(i * width + j * length, i * width)
      if (turned) {
        g.translate(width, 0)
        g.rotate(Math.PI / 2)
      }
      g.fillStyle = `hsl(${13 + random(-2, 3)} 58% ${33 + random(-5, 5)}%)`
      g.fillRect(1.5, 1.5, length - 3, width - 3)
      g.strokeStyle = 'rgba(40,10,0,.13)'
      for (let n = 0; n < 5; n++) {
        const y = random(6, width - 6)
        g.beginPath()
        g.moveTo(4, y)
        g.bezierCurveTo(length * 0.3, y + random(-5, 5), length * 0.6, y + random(-5, 5), length - 4, y)
        g.stroke()
      }
      g.restore()
    }
  })
  planks.wrapS = planks.wrapT = T.RepeatWrapping
  planks.repeat.set(5, 4.4)
  add(scene, box(16, 0.2, 14), material('#fff', { map: planks, roughness: 0.42 }), 0, -0.1, 1)

  // Walls and window
  const wall = material('#5f9793')
  add(scene, box(5.3, 4.4, 0.25), wall, -4.35, 2.2, BACK)
  add(scene, box(4.3, 4.4, 0.25), wall, 4.85, 2.2, BACK)
  add(scene, box(4.4, 0.95, 0.25), wall, WINDOW.middle, 0.475, BACK)
  add(scene, box(4.4, 0.6, 0.25), wall, WINDOW.middle, 4.1, BACK)
  add(scene, box(14.4, 0.2, 14), material('#4d827f'), 0, 4.5, 3.4)
  add(scene, box(14, 0.16, 0.06), cream, 0, 0.08, BACK + 0.15)
  for (const side of [-1, 1]) {
    add(scene, box(0.25, 4.4, 14), wall, side * 7, 2.2, 3.4)
    add(scene, box(0.06, 0.16, 14), cream, side * 6.85, 0.08, 3.4)
  }
  for (const x of [0, 1 / 3, 2 / 3, 1]) add(scene, box(0.09, 2.9, 0.13), cream, mix(WINDOW.left, WINDOW.right, x), 2.375, BACK)
  for (const y of [0.95, 2.4, 3.8]) add(scene, box(4.4, 0.09, 0.13), cream, WINDOW.middle, y, BACK)
  add(scene, box(4.8, 0.07, 0.5), cream, WINDOW.middle, 0.95, BACK + 0.22)
  for (let i = 0; i < 17; i++) add(scene, rounded(0.11, 0.6, 0.1, 0.03), cream, -0.75 + i * 0.155, 0.47, BACK + 0.24) // Radiator

  // Rug
  const rug = texture(1024, 1024, g => {
    const rings: [number, string][] = [[512, '#e9b44c'], [470, '#17474a'], [440, '#f3dfb5'], [330, '#d9401f'], [300, '#f3dfb5'], [170, '#17474a'], [130, '#e9b44c']]
    for (const [radius, color] of rings) {
      g.fillStyle = color
      g.beginPath()
      g.arc(512, 512, radius, 0, 7)
      g.fill()
    }
    g.globalAlpha = 0.07
    for (let i = 0; i < 9000; i++) {
      g.fillStyle = i % 2 ? '#000' : '#fff'
      g.fillRect(random(0, 1024), random(0, 1024), 4, 2)
    }
  })
  add(scene, cylinder(2.35, 2.35, 0.02, 72), material('#fff', { roughness: 1, map: rug }), 0, 0.012, 0.1)

  // Table
  const oak = texture(1024, 512, g => {
    g.fillStyle = '#eac58a'
    g.fillRect(0, 0, 1024, 512)
    for (let i = 0; i < 150; i++) {
      const y = random(0, 512)
      g.strokeStyle = `rgba(150,90,35,${random(0.04, 0.16)})`
      g.lineWidth = random(0.6, 2.4)
      g.beginPath()
      g.moveTo(0, y)
      g.bezierCurveTo(307, y + random(-16, 16), 614, y + random(-16, 16), 1024, y + random(-8, 8))
      g.stroke()
    }
  })
  add(scene, rounded(2.8, 0.07, 1.4, 0.03), material('#fff', { map: oak, roughness: 0.4 }), 0, 0.765, 0)
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    add(scene, cylinder(0.04, 0.024, 0.75), dark, x * 1.236, 0.37, z * 0.546).rotation.set(z * -0.07, 0, x * 0.07)
  }

  const chair = () => {
    const group = new T.Group()
    add(group, rounded(0.56, 0.08, 0.54, 0.038), red, 0, 0.47, 0)
    add(group, rounded(0.56, 0.46, 0.06, 0.03), red, 0, 0.88, -0.28).rotation.x = -0.14
    for (const x of [-1, 1]) {
      for (const z of [-1, 1]) add(group, cylinder(0.02, 0.014, 0.48), dark, x * 0.252, 0.23, z * 0.238).rotation.set(z * -0.12, 0, x * 0.12)
      add(group, cylinder(0.015, 0.015, 0.36), dark, x * 0.2, 0.62, -0.255).rotation.x = -0.1
    }
    scene.add(group)
    return group
  }
  const theirs = chair()
  const yours = chair()

  // Books and a globe on the window sill
  const sill = new T.Group()
  const covers = ['#d9401f', '#17474a', '#ffcf4a', '#f3dfb5', '#7a2d3f', '#3f7f9c']
  let along = -0.95
  for (let i = 0; i < 13; i++) {
    const [w, h] = [random(0.045, 0.09), random(0.24, 0.36)]
    const book = add(sill, box(0.22, h, w), material(covers[i % 6]), 0, h / 2, along + w / 2)
    if (i === 12) book.rotation.x = 0.22
    along += w + 0.004
  }
  add(sill, new T.SphereGeometry(0.17, 32, 24), material('#3f7f9c', { roughness: 0.35 }), 0, 0.21, 3.75)
  add(sill, new T.TorusGeometry(0.2, 0.012, 10, 48), brass, 0, 0.21, 3.75).rotation.y = Math.PI / 2
  add(sill, cylinder(0.09, 0.11, 0.04), brass, 0, 0.02, 3.75)
  sill.rotation.y = Math.PI / 2
  sill.scale.setScalar(0.72)
  sill.position.set(-0.72, 0.985, BACK + 0.26)
  scene.add(sill)

  // Plant
  const plant = new T.Group()
  add(plant, cylinder(0.27, 0.2, 0.46, 32), material('#f3dfb5'), 0, 0.23, 0)
  add(plant, cylinder(0.25, 0.25, 0.02, 32), dark, 0, 0.46, 0)
  const leafShape = new T.PlaneGeometry(0.3, 0.95, 6, 12)
  const points = leafShape.attributes.position
  for (let i = 0; i < points.count; i++) {
    const v = (points.getY(i) + 0.475) / 0.95
    const x = points.getX(i)
    points.setXYZ(i, x * Math.sin(Math.PI * v ** 0.75) * 1.1, v * 0.95, -v * v * 0.42 + Math.abs(x) * 0.35)
  }
  leafShape.computeVertexNormals()
  const leaves = Array.from({ length: 19 }, (_, i) => {
    const group = new T.Group()
    const height = random(0.35, 1.05)
    add(group, cylinder(0.012, 0.018, height, 8), material('#2f6b3f'), 0, height / 2, 0)
    const leaf = add(group, leafShape, material(i % 3 ? '#2f7d4a' : '#4c9a55', { side: T.DoubleSide, roughness: 0.5 }), 0, height, 0)
    leaf.rotation.x = -0.5
    leaf.scale.setScalar(random(0.7, 1.05))
    group.position.y = 0.46
    group.rotation.order = 'YXZ'
    plant.add(group)
    return { group, lean: -random(0.08, 0.5), around: i * 2.4, offset: i }
  })
  plant.position.set(-5.35, 0, -2.5)
  scene.add(plant)

  // Coat stand
  const stand = new T.Group()
  add(stand, cylinder(0.022, 0.022, 1.85), dark, 0, 0.93, 0)
  add(stand, cylinder(0.2, 0.22, 0.04), dark, 0, 0.03, 0)
  for (let i = 0; i < 4; i++) {
    const [x, z] = [Math.cos(i * 1.57), Math.sin(i * 1.57)]
    add(stand, cylinder(0.012, 0.012, 0.24), dark, x * 0.09, 1.76, z * 0.09).rotation.set(z * 0.8, 0, -x * 0.8)
  }
  const coatShape = new T.PlaneGeometry(0.62, 1.1, 20, 12)
  const folds = coatShape.attributes.position
  for (let i = 0; i < folds.count; i++) {
    const v = 0.5 - folds.getY(i) / 1.1
    const x = folds.getX(i)
    folds.setX(i, x * mix(0.35, 1, Math.min(1, v * 3)))
    folds.setZ(i, Math.sin(x * 22) * 0.045 * v + 0.12 * Math.cos(x * 4))
  }
  coatShape.computeVertexNormals()
  const coat = add(stand, coatShape, material('#1f4f63', { side: T.DoubleSide, roughness: 1 }), 0, 1.22, 0.06)
  stand.position.set(-4.75, 0, -2.95)
  scene.add(stand)

  // Clock
  const clock = new T.Group()
  add(clock, cylinder(0.36, 0.36, 0.07, 64), dark).rotation.x = Math.PI / 2
  const face = texture(512, 512, g => {
    g.fillStyle = '#fffaf0'
    g.fillRect(0, 0, 512, 512)
    g.translate(256, 256)
    g.fillStyle = '#2b120a'
    for (let i = 0; i < 60; i++) {
      g.save()
      g.rotate((i * Math.PI) / 30)
      if (i % 5) g.fillRect(-1.5, -236, 3, 12)
      else g.fillRect(-5, -236, 10, 34)
      g.restore()
    }
  })
  add(clock, new T.CircleGeometry(0.325, 64), material('#fff', { map: face }), 0, 0, 0.037)
  const hand = (length: number, width: number, surface: T.Material, z: number) => {
    const pivot = new T.Group()
    add(pivot, box(width, length, 0.008), surface, 0, length * 0.42, 0)
    pivot.position.z = z
    clock.add(pivot)
    return pivot
  }
  const hands = { hour: hand(0.17, 0.024, dark, 0.045), minute: hand(0.26, 0.016, dark, 0.052), second: hand(0.28, 0.007, red, 0.058) }
  clock.position.set(-2.95, 3.2, BACK + 0.17)
  scene.add(clock)

  // Curtains
  add(scene, cylinder(0.02, 0.02, 5.9), brass, WINDOW.middle, 3.98, BACK + 0.34).rotation.z = Math.PI / 2
  const curtains = [-1, 1].map(side => {
    add(scene, new T.SphereGeometry(0.05), brass, WINDOW.middle + side * 2.95, 3.98, BACK + 0.34)
    const mesh = add(scene, new T.PlaneGeometry(1, 1, 54, 14), material('#eeb046', { side: T.DoubleSide, roughness: 1 }))
    mesh.frustumCulled = false
    return { side, mesh }
  })
  const drawCurtains = (open: number, time: number) => {
    const width = mix(2.92, 0.72, open)
    for (const { side, mesh } of curtains) {
      const cloth = mesh.geometry.attributes.position
      for (let row = 0; row <= 14; row++) for (let column = 0; column <= 54; column++) {
        const [u, v] = [column / 54, row / 14]
        const breeze = v * v * (0.05 + 0.08 * Math.max(0, Math.sin(time * 0.7 + side))) * open
        cloth.setXYZ(
          row * 55 + column,
          WINDOW.middle + side * (2.92 - u * width) - side * breeze * u * 1.5,
          3.96 - v * 3.86,
          BACK + 0.34 + Math.sin(u * Math.PI * 16) * mix(0.03, 0.075, open) + breeze * (Math.sin(time * 1.6 + u * 3 - v * 2.4) + 0.8),
        )
      }
      cloth.needsUpdate = true
      mesh.geometry.computeVertexNormals()
    }
  }

  // Hanging lamp
  const lamp = new T.Group()
  lamp.position.set(0, 4.4, -0.1)
  add(lamp, cylinder(0.008, 0.008, 2.1, 8), dark, 0, -1.05, 0)
  add(lamp, cylinder(0.09, 0.09, 0.05), brass, 0, -0.02, 0)
  const outline = [[0.05, 0.3], [0.07, 0.24], [0.12, 0.2], [0.3, 0.08], [0.38, 0]].map(([x, y]) => new T.Vector2(x, y))
  const shade = add(lamp, new T.LatheGeometry(outline, 48), material('#d9401f', { side: T.DoubleSide, roughness: 0.35 }), 0, -2.32, 0)
  const glowing = material('#fff3d6', { emissive: '#ffc873', emissiveIntensity: 0 })
  const bulb = add(lamp, new T.SphereGeometry(0.075, 24, 16), glowing, 0, -2.24, 0, false)
  const beam = new T.SpotLight('#ffbf73', 0, 9, 1.08, 0.7, 1.4)
  beam.position.set(0, -2.26, 0)
  beam.target.position.set(0, -4, 0)
  beam.castShadow = true
  beam.shadow.mapSize.set(1024, 1024)
  beam.shadow.bias = -0.002
  beam.shadow.radius = 5
  const glow = new T.PointLight('#ffb765', 0, 9, 1.6)
  glow.position.set(0, -2.5, 0)
  lamp.add(beam, beam.target, glow)
  scene.add(lamp)

  // Things on the table
  const mug = new T.Group()
  add(mug, cylinder(0.05, 0.045, 0.1, 32), teal, 0, 0.05, 0)
  add(mug, cylinder(0.043, 0.043, 0.004, 32), material('#2a120a', { roughness: 0.15 }), 0, 0.099, 0)
  add(mug, new T.TorusGeometry(0.03, 0.008, 10, 24), teal, 0.06, 0.052, 0)
  mug.position.y = 0.8
  scene.add(mug)
  const clear = (color: string, opacity: number) => material(color, { roughness: 0.05, transparent: true, opacity })
  add(scene, cylinder(0.045, 0.038, 0.14, 32), clear('#e6f7ff', 0.35), 0.78, 0.87, -0.36)
  add(scene, cylinder(0.04, 0.036, 0.08, 32), clear('#bfe6ee', 0.5), 0.78, 0.843, -0.36, false)
  add(scene, rounded(0.3, 0.03, 0.4, 0.01), teal, -1.17, 0.815, -0.4).rotation.y = 0.25
  add(scene, rounded(0.24, 0.022, 0.32, 0.008), material('#ffcf4a'), -1.16, 0.841, -0.39).rotation.y = 0.05

  const pen = new T.Group()
  add(pen, cylinder(0.008, 0.008, 0.17, 16), teal, 0, 0.115, 0)
  add(pen, new T.ConeGeometry(0.008, 0.03, 16), brass, 0, 0.015, 0).rotation.x = Math.PI
  add(pen, cylinder(0.0085, 0.0085, 0.012, 16), brass, 0, 0.15, 0)
  scene.add(pen)

  return { theirs, yours, leaves, coat, hands, drawCurtains, mug, pen, lamp: { group: lamp, shade, bulb, glowing, beam, glow } }
}

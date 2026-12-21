import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, cylinder, type Random } from './kit'
import { mix, smooth } from './motion'

const flat = (color = '#fff', options: T.MeshBasicMaterialParameters = {}) => new T.MeshBasicMaterial({ color, toneMapped: false, ...options })
const color = (value: string) => new T.Color(value)

/** The view from the window: sky, sun, buildings, buses, clouds and birds. */
export function buildCity(scene: T.Scene, random: Random) {
  const uniforms = { top: { value: new T.Color() }, bottom: { value: new T.Color() }, stars: { value: 0 } }
  const sky = new T.Mesh(new T.PlaneGeometry(170, 80), new T.ShaderMaterial({
    uniforms,
    vertexShader: 'varying vec2 at; void main() { at = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `
      varying vec2 at; uniform vec3 top, bottom; uniform float stars;
      float noise(vec2 p) { return fract(sin(dot(p, vec2(12.9, 78.2))) * 43758.5); }
      void main() {
        vec3 sky = mix(bottom, top, smoothstep(.42, .66, at.y));
        vec2 grid = at * vec2(260., 120.);
        float star = step(.985, noise(floor(grid))) * (1. - smoothstep(0., .35, length(fract(grid) - .5)));
        gl_FragColor = vec4(sky + star * stars, 1.);
        #include <colorspace_fragment>
      }`,
  }))
  sky.position.set(0, 10, -60)
  const sunFace = flat()
  const sun = new T.Mesh(new T.CircleGeometry(2.6, 48), sunFace)
  scene.add(sky, sun)

  const rows = [
    { z: -46, colors: ['#9fc3cc', '#f0a486', '#1d2b4a'], count: 30, low: 3, high: 11 },
    { z: -34, colors: ['#7fadb8', '#c96f63', '#14203c'], count: 26, low: 1, high: 7 },
    { z: -24, colors: ['#5c919e', '#8d4650', '#0d1730'], count: 22, low: -1, high: 3.2 },
  ].map(({ z, colors, count, low, high }) => {
    const walls = flat()
    const buildings = new T.InstancedMesh(box(1, 1, 1), walls, count)
    const spots: [number, number, number][] = []
    const place = new T.Object3D()
    for (let i = 0; i < count; i++) {
      const [w, h, x] = [random(2, 4), random(low, high) + 9, (i - count / 2) * 2.9 + random(-0.6, 0.6)]
      place.position.set(x, h / 2 - 9, z)
      place.scale.set(w, h, 2)
      place.updateMatrix()
      buildings.setMatrixAt(i, place.matrix)
      for (let y = h - 9.6; y > -3; y -= 0.75) for (let k = -w / 2 + 0.4; k < w / 2 - 0.3; k += 0.55) {
        if (random() < 0.42) spots.push([x + k, y, z + 1.02])
      }
    }
    const lights = flat('#fff', { transparent: true })
    const windows = new T.InstancedMesh(new T.PlaneGeometry(0.24, 0.36), lights, spots.length)
    place.scale.setScalar(1)
    spots.forEach((spot, i) => {
      place.position.set(...spot)
      place.updateMatrix()
      windows.setMatrixAt(i, place.matrix)
    })
    scene.add(buildings, windows)
    return { walls, lights, colors: colors.map(color) }
  })

  const concrete = flat()
  const road = new T.Mesh(box(90, 0.35, 2), concrete)
  road.position.set(0, -0.45, -17)
  scene.add(road)
  for (let i = -9; i < 10; i++) {
    const pillar = new T.Mesh(box(0.5, 9, 0.8), concrete)
    pillar.position.set(i * 4.4, -5, -17)
    scene.add(pillar)
  }
  const tire = flat('#1b1420')
  const buses = [
    { paint: color('#d9401f'), speed: 2.55, start: 0 }, { paint: color('#ffcf4a'), speed: -1.87, start: 16 }, { paint: color('#d9401f'), speed: 2.04, start: 31 },
  ].map(bus => {
    const group = new T.Group()
    const [body, glass] = [flat(), flat()]
    const shell = new T.Mesh(new RoundedBoxGeometry(3.1, 1.05, 0.9, 3, 0.14), body)
    shell.position.y = 0.7
    group.add(shell)
    for (let i = 0; i < 5; i++) {
      const pane = new T.Mesh(new T.PlaneGeometry(0.44, 0.4), glass)
      pane.position.set(-1.12 + i * 0.56, 0.88, 0.46)
      group.add(pane)
    }
    for (const x of [-0.95, 0.95]) {
      const wheel = new T.Mesh(cylinder(0.19, 0.19, 0.95, 20), tire)
      wheel.rotation.x = Math.PI / 2
      wheel.position.set(x, 0.17, 0)
      group.add(wheel)
    }
    group.position.set(0, -0.3, bus.speed > 0 ? -16.6 : -17.5)
    scene.add(group)
    return { ...bus, group, body, glass }
  })

  const vapor = flat()
  const clouds = Array.from({ length: 6 }, (_, i) => {
    const group = new T.Group()
    for (let k = 0; k < 5; k++) {
      const puff = new T.Mesh(new T.SphereGeometry(1, 20, 14), vapor)
      puff.position.set((k - 2) * 1.15, random(-0.1, 0.35), 0)
      puff.scale.set(random(1, 1.6), random(0.5, 0.95), 0.3)
      group.add(puff)
    }
    group.position.set(0, random(9, 17), -52)
    group.scale.setScalar(random(0.8, 1.5))
    scene.add(group)
    return { group, start: i * 13 + 6, speed: 0.22 + i * 0.03 }
  })

  const wing = new T.BufferGeometry()
  wing.setAttribute('position', new T.Float32BufferAttribute([0, 0, -0.09, 0.62, 0, 0.04, 0, 0, 0.12], 3))
  const feathers = flat('#2b3a45', { side: T.DoubleSide })
  const birds = Array.from({ length: 7 }, (_, i) => {
    const group = new T.Group()
    const [left, right] = [new T.Mesh(wing, feathers), new T.Mesh(wing, feathers)]
    right.scale.x = -1
    group.add(left, right)
    group.scale.setScalar(0.8)
    group.rotation.x = 0.5
    scene.add(group)
    return { group, left, right, x: Math.abs(i - 3) * -1.1, y: (i - 3) * 0.42, offset: random(0, 6) }
  })

  const wrapAround = (x: number, width: number) => ((x % width) + width) % width
  const [noon, dusk] = [color('#fff6d8'), color('#ff7a45')]
  const roadColors = [color('#45707b'), color('#0a1124')]
  const cloudColors = [color('#ffffff'), color('#ffb48e'), color('#2c3a68')]
  const paneColors = [color('#d3e9ec'), color('#ffd587')]
  const glassColors = [color('#dff1f5'), color('#ffe29a')]

  return (time: number, day: number, evening: number, night: number, top: T.Color, bottom: T.Color) => {
    uniforms.top.value.copy(top)
    uniforms.bottom.value.copy(bottom)
    uniforms.stars.value = night
    const through = day / 4
    sun.position.set(mix(-7, 15, Math.min(1, through * 1.25)), mix(24, -3, smooth(0, 0.82, through)), -56)
    sunFace.color.copy(noon).lerp(dusk, evening)
    for (const { walls, lights, colors } of rows) {
      walls.color.copy(colors[0]).lerp(colors[1], evening * (1 - night)).lerp(colors[2], night)
      lights.color.copy(paneColors[0]).lerp(paneColors[1], Math.max(evening, night))
      lights.opacity = Math.max(0.34, smooth(0.3, 1, Math.max(night, evening * 0.7)))
    }
    concrete.color.copy(roadColors[0]).lerp(roadColors[1], night)
    vapor.color.copy(cloudColors[0]).lerp(cloudColors[1], evening).lerp(cloudColors[2], night)
    for (const { group, body, glass, paint, speed, start } of buses) {
      group.position.x = wrapAround(time * speed + start, 56) - 28
      body.color.copy(paint).multiplyScalar(1 - 0.45 * night)
      glass.color.copy(glassColors[0]).lerp(glassColors[1], Math.max(night, evening * 0.6))
    }
    for (const { group, start, speed } of clouds) group.position.x = wrapAround(start + time * speed, 80) - 40
    for (const { group, left, right, x, y, offset } of birds) {
      group.visible = night < 0.4
      group.position.set(wrapAround(time * 2.3 + 6, 70) - 30 + x, 11 + y + Math.sin(time * 0.4) * 1.5 - through * 2, -40)
      left.rotation.z = Math.sin(time * 7 + offset) * 0.65
      right.rotation.z = -left.rotation.z
    }
  }
}

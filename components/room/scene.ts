import * as T from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { buildCity } from './city'
import { furnish } from './furniture'
import { add, box, material, paper, seeded, texture } from './kit'
import type { Area } from './frame'
import { clamp, mix, type Motion, smooth } from './motion'
import { drawSheet, type Fonts, type Sheet, SHEET } from './sheet'

export type Posting = { title: string; company: string | null }

export type RoomOptions = {
  container: HTMLElement
  fonts: Fonts
  /** The part of the window to fit the table into. Without one, the camera leaves room for text on the left, or below on a phone. */
  clear: () => Area | undefined
  /** What the posting on the table is for. */
  posting: () => Posting
  /** True while nothing of the room can be seen. */
  covered: () => boolean
  /** Called for every frame. */
  motion: (dt: number) => Motion
  /** The pages of notes, one per question. `current` is the one being written. */
  notes: () => { sheets: Sheet[]; current: number }
  onReady: () => void
  onFail: () => void
}

const vector = (x: number, y: number, z: number) => new T.Vector3(x, y, z)

// Camera, what it looks at, how much of the room must fit beside a sheet without
// stepping back too far (behind the first view there is a wall), and how far the view
// moves to leave room for text: sideways on a computer, up on a phone.
const SHOTS = [
  { from: vector(4.7, 2.55, 6.3), to: vector(-0.6, 1.35, -0.8), wide: 6, tall: 3, most: 1.3, shift: 0.05, phone: 1.32, drop: 0.17 },
  { from: vector(0, 1.45, 2.75), to: vector(0.02, 1.28, -2), wide: 3.7, tall: 1.4, most: 1.8, shift: 0.17, phone: 1.55, drop: 0.17 },
  { from: vector(0.1, 1.42, 1.55), to: vector(0.05, 0.98, -0.7), wide: 1.7, tall: 0.65, most: 1.8, shift: 0.2, phone: 1.5, drop: 0.17 },
  { from: vector(0.1, 1.76, 0.5), to: vector(0.1, 0.8, -0.03), wide: 0.7, tall: 0.3, most: 1.8, shift: 0.2, phone: 1, drop: 0.17 },
  { from: vector(0.05, 2.1, 3.75), to: vector(0.05, 1.12, -1.4), wide: 3.6, tall: 2, most: 2.2, shift: 0.19, phone: 1.3, drop: 0.3 },
]
const LIGHT = ([
  ['#fff0cf', 5.5, [-3.2, 5.2, -7.5], '#7fc3dc', '#e4f3ee', 0, 0, 1.6],
  ['#ffe0a0', 6, [-0.6, 4.2, -8.4], '#8cc6d6', '#fdeec0', 0.15, 0, 1.5],
  ['#ffac62', 6, [2.2, 3.4, -8], '#e79a78', '#ffd58c', 0.75, 0, 1.25],
  ['#ff8a55', 4.5, [3.4, 3, -8], '#8d5a86', '#ff9e70', 1, 0.15, 1.1],
  ['#8fb0ff', 0.7, [-3, 5, -8], '#0c1636', '#31407a', 1, 1, 0.32],
] as const).map(([sun, strength, place, top, bottom, evening, night, fill]) => ({
  sun: new T.Color(sun), strength, place: new T.Vector3().fromArray(place), top: new T.Color(top), bottom: new T.Color(bottom), evening, night, fill,
}))

/** Builds the room and starts it. Returns a function that stops it and frees its memory. */
export function startRoom({ container, fonts, clear, posting, covered, motion, notes, onReady, onFail }: RoomOptions): () => void {
  const canvas = document.createElement('canvas')
  // Without a graphics chip this would crawl, so the caller shows a picture instead.
  const context = canvas.getContext('webgl2', { antialias: true, failIfMajorPerformanceCaveat: true })
  const chip = context?.getExtension('WEBGL_debug_renderer_info')
  const name = String(context?.getParameter(chip?.UNMASKED_RENDERER_WEBGL ?? context.RENDERER))
  if (!context || /swiftshader|llvmpipe|softpipe|software|basic render/i.test(name)) {
    onFail()
    return () => {}
  }
  const renderer = new T.WebGLRenderer({ canvas, context, antialias: true })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05
  canvas.className = 'block size-full'
  container.append(canvas)

  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(42, 1, 0.1, 120)
  const generator = new T.PMREMGenerator(renderer)
  scene.environment = generator.fromScene(new RoomEnvironment(), 0.04).texture
  const random = seeded()
  const room = furnish(scene, random)
  const drawCity = buildCity(scene, random)

  // Sunlight
  const small = matchMedia('(pointer: coarse)').matches
  const sun = new T.DirectionalLight()
  sun.castShadow = true
  sun.shadow.mapSize.setScalar(small ? 1024 : 2048)
  sun.shadow.radius = 3
  sun.shadow.bias = -0.0004
  sun.shadow.normalBias = 0.02
  Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 6, bottom: -6, near: 1, far: 26 })
  const fill = new T.HemisphereLight('#dff1ff', '#c98a6a')
  scene.add(sun, fill)

  // Paper
  const page = box(0.48, 0.004, 0.656)
  const lengths = Array.from({ length: 13 }, () => random(300, 420))
  const postingTexture = texture(512, 700, () => {})
  let posted: Posting | undefined
  const drawPosting = (next: Posting) => {
    if (posted?.title === next.title && posted.company === next.company) return
    posted = next
    const g = (postingTexture.image as HTMLCanvasElement).getContext('2d')!
    g.fillStyle = '#fff'
    g.fillRect(0, 0, 512, 700)
    g.fillStyle = '#17211f'
    g.font = `800 44px ${fonts.text}`
    g.fillText(next.title, 44, 84, 424)
    g.font = `400 22px ${fonts.text}`
    if (next.company) g.fillText(next.company, 44, 122, 424)
    g.fillStyle = '#9a8f86'
    lengths.forEach((length, i) => { if (i % 5 !== 4) g.fillRect(44, 165 + i * 36, length, 9) })
    g.fillStyle = 'rgba(255,205,69,.75)'
    g.fillRect(40, 194, 250, 22)
    g.fillRect(40, 374, 310, 22)
    postingTexture.needsUpdate = true
  }
  const postedPage = add(scene, box(0.42, 0.003, 0.58), paper(material('#fff', { map: postingTexture })), 0, 0.803, 0.4)
  postedPage.rotation.y = 0.16

  const makePage = (scale: number) => {
    const canvasTexture = texture(SHEET.width * scale, SHEET.height * scale, () => {})
    const mesh = add(scene, page, paper(material('#fff', { map: canvasTexture, roughness: 0.9 })))
    const g = (canvasTexture.image as HTMLCanvasElement).getContext('2d')!
    g.scale(scale, scale)
    let drawn: { sheet: Sheet; step: number } | undefined
    let tip = { x: 0, y: 0 }
    return { mesh, write(sheet: Sheet, progress: number) {
      const step = Math.round(progress * 64)
      if (drawn?.sheet !== sheet || drawn.step !== step) {
        tip = drawSheet(g, sheet, fonts, step / 64)
        canvasTexture.needsUpdate = true
        drawn = { sheet, step }
      }
      return tip
    } }
  }
  const main = makePage(1)
  const others = [-2, -1, 1, 2].map(x => ({ x, ...makePage(0.5) }))

  // Steam and dust
  const puff = texture(64, 64, g => {
    const fade = g.createRadialGradient(32, 32, 0, 32, 32, 32)
    fade.addColorStop(0, '#fff')
    fade.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = fade
    g.fillRect(0, 0, 64, 64)
  })
  const steam = Array.from({ length: 9 }, () => {
    const sprite = new T.Sprite(new T.SpriteMaterial({ map: puff, transparent: true, depthWrite: false }))
    scene.add(sprite)
    return sprite
  })
  const specks = Array.from({ length: 220 }, () => [random(-2.6, 3), random(0.3, 3.3), random(-2.9, 2.4), random(0, 6)])
  const speckPlaces = new T.BufferAttribute(new Float32Array(specks.length * 3), 3)
  const dust = new T.Points(
    new T.BufferGeometry().setAttribute('position', speckPlaces),
    new T.PointsMaterial({ map: puff, size: 0.022, transparent: true, depthWrite: false, color: '#fff0c8', blending: T.AdditiveBlending }),
  )
  dust.frustumCulled = false
  scene.add(dust)

  // Size
  let [width, height] = [1, 1]
  let sharpness = Math.min(devicePixelRatio, small ? 1.5 : 2)
  const resize = () => {
    width = Math.max(1, container.clientWidth)
    height = Math.max(1, container.clientHeight)
    renderer.setPixelRatio(sharpness)
    renderer.setSize(width, height, false)
    camera.aspect = width / height
  }
  const sizes = new ResizeObserver(resize)
  sizes.observe(container)
  resize()

  // Pointer: the view leans after it, and the lamp can be switched.
  const pointer = { x: 0, y: 0 }
  const lean = { x: 0, y: 0 }
  const swing = { angle: 0, speed: 0 }
  let [lampWanted, lampLevel, hovering]: [boolean | null, number, boolean] = [null, 0, false]
  const ray = new T.Raycaster()
  const overLamp = (event: PointerEvent | MouseEvent) => {
    if ((event.target as Element).closest?.('a, button, .glass, .panel, [role=dialog]')) return false
    const area = canvas.getBoundingClientRect()
    const at = new T.Vector2(((event.clientX - area.left) / area.width) * 2 - 1, 1 - ((event.clientY - area.top) / area.height) * 2)
    if (Math.abs(at.x) > 1 || Math.abs(at.y) > 1) return false
    ray.setFromCamera(at, camera)
    return ray.intersectObjects([room.lamp.shade, room.lamp.bulb]).length > 0
  }
  const move = (event: PointerEvent) => {
    pointer.x = (event.clientX / innerWidth) * 2 - 1
    pointer.y = (event.clientY / innerHeight) * 2 - 1
    const over = overLamp(event)
    if (over === hovering) return
    hovering = over
    if (over) swing.speed += 0.35
    document.body.style.cursor = over ? 'pointer' : ''
  }
  const click = (event: MouseEvent) => {
    if (!overLamp(event)) return
    lampWanted = lampLevel < 0.5
    swing.speed += 1.1
  }
  addEventListener('pointermove', move)
  addEventListener('click', click)

  const [eye, focus, sunColor, top, bottom] = [vector(0, 0, 0), vector(0, 0, 0), new T.Color(), new T.Color(), new T.Color()]
  let time = 0
  let open = 0
  let view: { fov: number; away: number; x: number; y: number } | undefined

  function draw(dt: number) {
    const now = motion(dt)
    drawPosting(posting())
    time += dt
    open = Math.min(1, open + dt / 2.8)
    const curtain = smooth(0, 1, open)
    lean.x += (pointer.x - lean.x) * (1 - Math.exp(-4 * dt))
    lean.y += (pointer.y - lean.y) * (1 - Math.exp(-4 * dt))

    // Camera
    const shot = clamp(now.shot, 0, 3.9999)
    const [a, b, part] = [SHOTS[Math.floor(shot)], SHOTS[Math.floor(shot) + 1], shot % 1]
    const steady = 1 - 0.8 * smooth(2.3, 3, shot) * (1 - smooth(3.1, 3.7, shot))
    eye.copy(a.from).lerp(b.from, part)
    focus.copy(a.to).lerp(b.to, part)
    if (shot < 1) eye.y += Math.sin(part * Math.PI) * 0.15
    eye.x += (lean.x * 0.22 + Math.sin(time * 0.35) * 0.03) * steady
    eye.y += (-lean.y * 0.09 + Math.sin(time * 0.5) * 0.015) * steady
    const area = clear()
    const phone = !area && width < 760
    const wanted = { fov: phone ? 50 : 42, away: phone ? mix(a.phone, b.phone, part) : 1, x: 0, y: phone ? mix(a.drop, b.drop, part) : 0 }
    if (area) {
      const seen = 2 * eye.distanceTo(focus) * Math.tan((42 * Math.PI) / 360)
      const wide = mix(a.wide, b.wide, part)
      // Looking down at the whole table, only its depth has to fit, so a narrow phone isn't pushed back off the table.
      const across = area.width * area.height > 0.9 ? 0 : wide / (seen * camera.aspect * area.width)
      wanted.away = clamp(Math.max(across, mix(a.tall, b.tall, part) / (seen * area.height)), 0.78, mix(a.most, b.most, part))
      wanted.x = 0.5 - area.x - area.width / 2
      wanted.y = 0.5 - area.y - area.height / 2
    } else if (!phone) wanted.x = -mix(a.shift, b.shift, part) * Math.min(1, camera.aspect / 1.5)
    // The view glides when a sheet grows or another page opens.
    const glide = view ? 1 - Math.exp(-5 * dt) : 1
    view ??= wanted
    for (const key of ['fov', 'away', 'x', 'y'] as const) view[key] = mix(view[key], wanted[key], glide)
    camera.fov = view.fov
    eye.sub(focus).multiplyScalar(view.away).add(focus)
    camera.setViewOffset(width, height, view.x * width, view.y * height, width, height)
    camera.position.copy(eye)
    camera.lookAt(focus)
    camera.updateProjectionMatrix()

    // Time of day
    const day = clamp(now.day, 0, 3.9999)
    const [c, d, hour] = [LIGHT[Math.floor(day)], LIGHT[Math.floor(day) + 1], day % 1]
    const [evening, night] = [mix(c.evening, d.evening, hour), mix(c.night, d.night, hour)]
    sun.color.copy(sunColor.copy(c.sun).lerp(d.sun, hour))
    sun.intensity = mix(c.strength, d.strength, hour)
    sun.position.copy(c.place).lerp(d.place, hour)
    fill.intensity = mix(c.fill, d.fill, hour) * mix(0.35, 1, curtain)
    scene.environmentIntensity = mix(0.33, 0.1, night) * mix(0.4, 1, curtain)
    drawCity(time, day, evening, night, top.copy(c.top).lerp(d.top, hour), bottom.copy(c.bottom).lerp(d.bottom, hour))
    const minutes = mix(9 * 60, 20 * 60 + 25, day / 4) + time / 60
    room.hands.hour.rotation.z = (-minutes / 720) * Math.PI * 2
    room.hands.minute.rotation.z = (-minutes / 60) * Math.PI * 2
    room.hands.second.rotation.z = (-Math.floor(time) * Math.PI) / 30

    // Lamp
    const { lamp } = room
    const lampAim = lampWanted === null ? smooth(1.68, 2.48, day) : Number(lampWanted)
    lampLevel += (lampAim - lampLevel) * (1 - Math.exp(-9 * dt))
    lamp.beam.intensity = lampLevel * mix(5, 24, night)
    lamp.glow.intensity = lampLevel * mix(0.6, 3.4, night)
    lamp.glowing.emissiveIntensity = lampLevel * 5
    swing.speed += (-swing.angle * 7 - swing.speed * 0.55) * dt
    swing.angle += swing.speed * dt
    lamp.group.rotation.set(Math.sin(time * 0.63) * 0.008 + swing.angle * 0.12, 0, swing.angle * 0.35 + Math.sin(time * 0.8) * 0.008)

    // Breeze
    room.drawCurtains(curtain, time)
    for (const { group, lean: forward, around, offset } of room.leaves) {
      group.rotation.set(forward + Math.sin(time * 0.9 + offset) * 0.025, around, Math.sin(time * 0.7 + offset * 1.7) * 0.03)
    }
    room.coat.rotation.y = Math.sin(time * 0.6) * 0.05

    // Chairs
    room.yours.position.set(mix(0.3, 2.3, now.sit), 0, mix(1.2, 3.6, now.sit))
    room.yours.rotation.y = Math.PI - mix(0.5, 1.2, now.sit)
    room.theirs.position.z = mix(-1.35, -1.02, now.sit)
    room.theirs.rotation.y = mix(-0.45, 0, now.sit) + Math.sin(time * 0.5) * 0.02

    // Notes
    const { sheets, current } = notes()
    const { fan } = now
    const gone = smooth(0, 1, now.gone ?? 0)
    const turn = smooth(0, 1, now.turn)
    const lift = Math.sin(turn * Math.PI)
    const nib = main.write(sheets[current], now.write)
    main.mesh.position.set(mix(turn * 0.1, 0, fan), 0.804 + lift * 0.2 + gone * 0.5, mix(mix(-0.3, 0, turn), 0.12, fan) + gone * 1.2)
    main.mesh.rotation.set(lift * 0.5, Math.PI * (1 - turn) + 0.03 * (1 - fan), lift * 0.25)
    others.forEach(({ x, mesh, write }, i) => {
      const away = Math.abs(x)
      const extra = sheets[current + x] // The pages before the current one lie to its left.
      const slide = smooth(away * 0.13, 0.55 + away * 0.2, fan)
      mesh.visible = slide > 0 && extra !== undefined
      if (!mesh.visible) return
      write(extra, 1)
      // Last of all they slide off toward the visitor, the outer ones first.
      const off = smooth(away * 0.12, 0.6 + away * 0.1, gone)
      mesh.position.set(x * 0.5 * slide * (1 + off), 0.806 + i * 0.001 + Math.sin(slide * Math.PI) * 0.16 + off * 0.5, mix(-1.1, 0.12 + away * 0.035, slide) + off * 1.3)
      mesh.rotation.y = mix(1.4 * x, -x * 0.07, slide)
    })
    const lifted = Math.sin(now.pen * Math.PI) * 0.12
    room.pen.visible = gone < 0.5
    room.pen.position.set(mix(0.42, -(nib.x - 0.5) * 0.48, now.pen), 0.81 + lifted, mix(-0.36, -0.3 - (nib.y - 0.5) * 0.656, now.pen))
    room.pen.rotation.set(mix(-1.57, -0.5, now.pen), 0, mix(0.3, -0.45, now.pen))
    postedPage.position.x = mix(-0.42, -1.05, smooth(0, 0.6, now.turn))
    postedPage.visible = now.turn < 0.99 && fan < 0.5
    room.mug.position.x = mix(0.86, 1.24, fan)
    room.mug.position.z = mix(0.3, -0.42, fan)

    // Air
    steam.forEach((sprite, i) => {
      const age = (time * 0.16 + i / 9) % 1
      sprite.position.set(room.mug.position.x + Math.sin(age * 5 + i) * 0.05 * age, 0.9 + age * 0.36, room.mug.position.z + Math.cos(age * 4) * 0.02)
      sprite.scale.setScalar(0.04 + age * 0.13)
      sprite.material.opacity = Math.sin(age * Math.PI) * 0.17
    })
    specks.forEach(([x, y, z, offset], i) => {
      speckPlaces.setXYZ(i, x + Math.sin(time * 0.13 + offset) * 0.5, 0.2 + ((y + time * 0.03) % 3.2), z + Math.cos(time * 0.11 + offset * 2) * 0.4)
    })
    speckPlaces.needsUpdate = true
    dust.material.opacity = curtain * mix(0.75, 0.25, night)
    renderer.render(scene, camera)
  }

  let [frame, last, drawn, slowest] = [0, 0, 0, 0]
  let onScreen = true
  function tick(at: number) {
    frame = 0
    const gap = (at - last) / 1000
    const hidden = drawn > 1 && covered()
    if (!hidden) draw(Math.min(0.1, last ? gap : 0))
    if (drawn++ === 1) onReady()
    // On a struggling device, draw fewer pixels first, then give up and show the picture.
    if (last && drawn > 20 && gap < 1) {
      slowest += gap
      if (drawn % 60 === 0) {
        const average = slowest / 60
        slowest = 0
        if (average > 0.045 && sharpness > 1) {
          sharpness = 1
          resize()
        } else if (average > 0.08) return onFail()
      }
    }
    last = at
    if (onScreen) frame = requestAnimationFrame(tick)
  }
  const visibility = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting
    if (onScreen && !frame) {
      last = 0
      frame = requestAnimationFrame(tick)
    }
  })
  visibility.observe(container)
  canvas.addEventListener('webglcontextlost', onFail)

  return () => {
    onScreen = false
    cancelAnimationFrame(frame)
    visibility.disconnect()
    sizes.disconnect()
    removeEventListener('pointermove', move)
    removeEventListener('click', click)
    canvas.removeEventListener('webglcontextlost', onFail)
    if (hovering) document.body.style.cursor = ''
    scene.traverse(object => {
      if (!(object instanceof T.Mesh || object instanceof T.Points || object instanceof T.Sprite)) return
      object.geometry.dispose()
      for (const surface of [object.material].flat() as (T.Material & { map?: T.Texture | null })[]) {
        surface.map?.dispose()
        surface.dispose()
      }
    })
    generator.dispose()
    renderer.dispose()
    renderer.forceContextLoss()
    canvas.remove()
  }
}

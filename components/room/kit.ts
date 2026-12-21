import * as T from 'three'

/** Small building blocks shared by the furniture and the city. */
export const material = (color: string, options: T.MeshStandardMaterialParameters = {}) =>
  new T.MeshStandardMaterial({ color, roughness: 0.75, ...options })
export const box = (w: number, h: number, d: number) => new T.BoxGeometry(w, h, d)
export const cylinder = (top: number, bottom: number, height: number, sides = 24) => new T.CylinderGeometry(top, bottom, height, sides)

export function add(parent: T.Object3D, geometry: T.BufferGeometry, surface: T.Material | T.Material[], x = 0, y = 0, z = 0, shadow = true) {
  const mesh = new T.Mesh(geometry, surface)
  mesh.position.set(x, y, z)
  mesh.castShadow = mesh.receiveShadow = shadow
  parent.add(mesh)
  return mesh
}

export function texture(width: number, height: number, draw: (g: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  draw(canvas.getContext('2d')!)
  const result = new T.CanvasTexture(canvas)
  result.colorSpace = T.SRGBColorSpace
  result.anisotropy = 12
  return result
}

/** The same "random" numbers on every visit, so the room always looks the same. */
export function seeded(seed = 7) {
  return (min = 0, max = 1) => {
    seed = (seed * 16807) % 2147483647
    return min + ((max - min) * seed) / 2147483647
  }
}
export type Random = ReturnType<typeof seeded>

export const paper = (top: T.Material): T.Material[] => {
  const edge = material('#fffdf8')
  return [edge, edge, top, edge, edge, edge]
}

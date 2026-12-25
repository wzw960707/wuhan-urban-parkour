import * as T from 'three'

// Fixed scenery is baked once per tile. Each material costs one draw per tile,
// irrespective of the number of windows, rivets, railings or tree branches.
const unitBox = new T.BoxGeometry()
const plane = new T.PlaneGeometry()
const primitives = new Map()
const memo = (key, make) => {
  if (!primitives.has(key)) primitives.set(key, make())
  return primitives.get(key)
}
const up = new T.Vector3(0, 1, 0)
const a = new T.Vector3(), b = new T.Vector3()
const v = new T.Vector3(), normal = new T.Matrix3()
const q = new T.Quaternion(), matrix = new T.Matrix4()
const colors = new Map()

// A small, tileable micro-surface is shared by every baked mesh.  The game
// deliberately stays procedural, but a normal and roughness response gives
// the existing geometry a much more believable material break-up than a flat
// vertex colour can provide on its own.  DataTexture keeps this independent of
// external files and avoids creating a canvas during headless tests.
function microSurface(size = 64) {
  // RGBA is intentional.  WebGL2's immutable texture path rejects the
  // unsized RGB internal format on a number of ANGLE software drivers.
  const normal = new Uint8Array(size * size * 4)
  const roughness = new Uint8Array(size * size * 4)
  for(let y = 0; y < size; y++) for(let x = 0; x < size; x++) {
    const i = (y * size + x) * 4
    const wave = Math.sin(x * .71) * Math.cos(y * .53) + Math.sin((x + y) * .19)
    const slopeX = Math.cos(x * .71) * .045 + Math.cos((x + y) * .19) * .012
    const slopeY = -Math.sin(y * .53) * .04 + Math.cos((x + y) * .19) * .012
    normal[i] = 128 + slopeX * 255
    normal[i + 1] = 128 + slopeY * 255
    normal[i + 2] = 255
    normal[i + 3] = 255
    const value = 132 + wave * 24
    roughness[i] = roughness[i + 1] = roughness[i + 2] = Math.max(48, Math.min(220, value))
    roughness[i + 3] = 255
  }
  const normalMap = new T.DataTexture(normal, size, size, T.RGBAFormat)
  normalMap.wrapS = normalMap.wrapT = T.RepeatWrapping
  normalMap.needsUpdate = true
  normalMap.colorSpace = T.NoColorSpace
  const roughnessMap = new T.DataTexture(roughness, size, size, T.RGBAFormat)
  roughnessMap.wrapS = roughnessMap.wrapT = T.RepeatWrapping
  roughnessMap.needsUpdate = true
  roughnessMap.colorSpace = T.NoColorSpace
  return { normalMap, roughnessMap }
}
const surfaceMaps = microSurface()
const standard = (opts = {}) => new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: .73,
  metalness: .06,
  normalMap: surfaceMaps.normalMap,
  roughnessMap: surfaceMaps.roughnessMap,
  normalScale: new T.Vector2(.22, .22),
  ...opts
})
export const solid = standard()
export const light = new T.MeshBasicMaterial({ vertexColors: true })
export const twoSided = standard({ side: T.DoubleSide, roughness: .8 })

export class Kit {
  constructor() {
    this.batches = new Map()
  }

  put(shape, color, material = solid, repeatX = 1, repeatY = 1) {
    const region=material.atlas ? material : null
    if(region) material=region.atlas
    if (!this.batches.has(material)) {
      this.batches.set(material, { vertices: [], normals: [], uvs: [], colors: [], indices: [] })
    }
    const data = this.batches.get(material)
    if (!colors.has(color)) colors.set(color, new T.Color(color))
    const c = colors.get(color)
    const { position, uv, normal: n } = shape.attributes
    const offset = data.vertices.length / 3
    normal.getNormalMatrix(matrix)
    for (let i = 0; i < position.count; i++) {
      v.fromBufferAttribute(position, i).applyMatrix4(matrix)
      data.vertices.push(v.x, v.y, v.z)
      v.fromBufferAttribute(n, i).applyNormalMatrix(normal)
      data.normals.push(v.x, v.y, v.z)
      const u=uv?uv.getX(i)*repeatX:0, vCoord=uv?uv.getY(i)*repeatY:0
      if(region) {
        const {x,y,w,h,vertical}=region
        data.uvs.push(x+w*(vertical?vCoord:u),y+h*(vertical?1-u:vCoord))
      } else data.uvs.push(u,vCoord)
      data.colors.push(c.r, c.g, c.b)
      if (!shape.index) data.indices.push(offset + i)
    }
    if (shape.index) {
      for (let i = 0; i < shape.index.count; i++) data.indices.push(offset + shape.index.getX(i))
    }
    return this
  }

  shape(shape, x, y, z, w, h, d, color, material, rx = 0, ry = 0, rz = 0, u, t) {
    q.setFromEuler(new T.Euler(rx, ry, rz, 'YXZ'))
    matrix.compose(a.set(x, y, z), q, b.set(w, h, d))
    return this.put(shape, color, material, u, t)
  }

  box(x, y, z, w, h, d, color, material, rx, ry, rz) {
    return this.shape(unitBox, x, y, z, w, h, d, color, material, rx, ry, rz)
  }

  panel(x, y, z, w, h, material, color = 0xffffff, ry = 0, rx = 0, rz = 0, u, t) {
    return this.shape(plane, x, y, z, w, h, 1, color, material, rx, ry, rz, u, t)
  }

  tube(x, y, z, rTop, rBottom, height, color, material, sides = 12, rx, ry, rz) {
    const ratio = rTop / rBottom
    const geo = memo('c' + ratio + '/' + sides, () => new T.CylinderGeometry(ratio, 1, 1, sides))
    return this.shape(geo, x, y, z, rBottom, height, rBottom, color, material, rx, ry, rz)
  }

  ball(x, y, z, w, h, d, color, material, detail = 0, rx, ry, rz) {
    const geo = memo('s' + detail, () => new T.IcosahedronGeometry(1, detail))
    return this.shape(geo, x, y, z, w, h, d, color, material, rx, ry, rz)
  }

  ring(x, y, z, radius, thickness, color, material, rx, ry, rz, arc = 2 * Math.PI, steps = 24) {
    const geo = memo('r' + [radius, thickness, arc, steps], () => new T.TorusGeometry(radius, thickness, 6, steps, arc))
    return this.shape(geo, x, y, z, 1, 1, 1, color, material, rx, ry, rz)
  }

  beam(from, to, width, depth, color, material, round = false) {
    a.fromArray(from)
    b.fromArray(to).sub(a)
    const length = b.length()
    a.addScaledVector(b, 0.5)
    q.setFromUnitVectors(up, b.normalize())
    matrix.compose(a, q, b.set(width, length, depth))
    const rod = round ? memo('rod', () => new T.CylinderGeometry(0.5, 0.5, 1, 8)) : unitBox
    return this.put(rod, color, material)
  }

  bake() {
    const group = new T.Group()
    for (const [material, batch] of this.batches) {
      const geo = new T.BufferGeometry()
      for (const [attr, key, size] of [['position','vertices',3],['normal','normals',3],['uv','uvs',2],['color','colors',3]]) {
        geo.setAttribute(attr, new T.Float32BufferAttribute(batch[key], size))
      }
      geo.setIndex(batch.indices)
      const mesh=new T.Mesh(geo,material)
      // Pooled tiles and biomes are instantiated after World construction.
      mesh.receiveShadow=!!material.isMeshStandardMaterial
      group.add(mesh)
    }
    this.batches.clear()
    return group
  }
}

export function random(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

export function canvas(w, h, paint) {
  const el = document.createElement('canvas')
  el.width = w
  el.height = h
  paint(el.getContext('2d'), w, h)
  return el
}

export function texture(el, repeat = false) {
  const map = new T.CanvasTexture(el)
  map.colorSpace = T.SRGBColorSpace
  if (repeat) map.wrapS = map.wrapT = T.RepeatWrapping
  map.anisotropy = 4
  return map
}

export function mapped(el, { lit = false, repeat = false, ...opts } = {}) {
  const Mat = lit ? T.MeshStandardMaterial : T.MeshBasicMaterial
  return new Mat({
    map: texture(el, repeat),
    vertexColors: true,
    ...(lit ? {
      roughness: .78,
      metalness: .03,
      normalMap: surfaceMaps.normalMap,
      roughnessMap: surfaceMaps.roughnessMap,
      normalScale: new T.Vector2(.17, .17)
    } : {}),
    ...opts
  })
}

function halo(shadow) {
  return mapped(canvas(128, 128, ctx => {
    const g = ctx.createRadialGradient(64,64,0,64,64,64)
    const stops = shadow ? [1,0.87,0.55,0.22,0] : [1,0.47,0.17,0.052,0.015,0]
    stops.forEach((s, i) => g.addColorStop(i/(stops.length-1), 'rgba(255,255,255,' + s + ')'))
    ctx.fillStyle = g
    ctx.fillRect(0,0,128,128)
  }), { transparent: true, depthWrite: false, opacity: shadow ? 0.85 : 0.8, fog: false,
    blending: shadow ? T.NormalBlending : T.AdditiveBlending })
}
export const glow = halo(false)
export const shade = halo(true)
export const PI = Math.PI

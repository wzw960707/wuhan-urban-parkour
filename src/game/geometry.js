import * as T from 'three'

// Fixed scenery is baked once per tile. Each material costs one draw per tile,
// irrespective of the number of windows, rivets, railings or tree branches.
const unitBox = new T.BoxGeometry()
const plane = new T.PlaneGeometry()
const strip = new T.PlaneGeometry(1,1,1,8)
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

// Slopes and grain are periodic across UV seams. Shader data stays linear
// and RGBA, including on ANGLE's immutable texture path.
function microSurface(fx,fy,relief,grain,size=64) {
  const normal=new Uint8Array(size*size*4), rough=new Uint8Array(normal.length)
  const noise=random(fx*391+fy*133)
  for(let y=0;y<size;y++) for(let x=0;x<size;x++) {
    const i=(y*size+x)*4, u=x*2*Math.PI/size, v=y*2*Math.PI/size
    const a=u*fx+Math.sin(2*v), b=v*fy+Math.sin(u*3)
    const grit=()=>grain*(noise()-.5)
    const nx=relief*(Math.cos(a)+grit()), ny=relief*(Math.sin(b)+grit())
    const h=127/Math.hypot(nx,ny,1)
    normal.set([128+h*nx,128+h*ny,128+h,255],i)
    const value=Math.min(255,Math.max(90,207+22*(Math.sin(a)+Math.cos(b))+52*grit()))
    rough.set([value,value,value,255],i)
  }
  const data=bytes=>{
    const map=new T.DataTexture(bytes,size,size,T.RGBAFormat)
    map.wrapS=map.wrapT=T.RepeatWrapping
    map.magFilter=T.LinearFilter
    map.minFilter=T.LinearMipmapLinearFilter
    map.generateMipmaps=map.needsUpdate=true
    return map
  }
  return {normalMap:data(normal),roughnessMap:data(rough)}
}

function preset(name,roughness,metalness,...pattern) {
  return new T.MeshStandardMaterial({name,vertexColors:true,roughness,metalness,...microSurface(...pattern)})
}
export const matteStone=preset('matteStone',.9,.035,5,7,.057,2.3)
export const wetAsphalt=preset('wetAsphalt',.43,.13,13,3,.038,2.7)
export const paintedMetal=preset('paintedMetal',.38,.59,2,16,.014,.53)
export const glassGloss=preset('glassGloss',.16,.26,2,1,.008,.25)
export const warmWood=preset('warmWood',.74,.045,15,2,.048,.72)
export const softCloth=preset('softCloth',.99,0,21,22,.073,.82)
export const light = new T.MeshBasicMaterial({ vertexColors: true })
export const twoSided=matteStone.clone()
twoSided.side=T.DoubleSide

// The camera stays close to world z=0. Bend only distant projected vertices,
// never CPU transforms, raycasts, lane centres or the near collision window.
export const curvePhase={value:0}
const curved=new WeakSet()
export function curveMaterial(material) {
  if(curved.has(material)||material.isShaderMaterial) return material
  curved.add(material)
  const previous=material.onBeforeCompile, key=material.customProgramCacheKey()
  material.onBeforeCompile=function(shader,renderer) {
    previous.call(this,shader,renderer)
    shader.uniforms.curvePhase=curvePhase
    shader.vertexShader='uniform float curvePhase;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      vec4 trackPoint=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        trackPoint=instanceMatrix*trackPoint;
      #endif
      float farZ=clamp(-(modelMatrix*trackPoint).z-26.,0.,145.);
      float curveX=.00086*farZ*farZ*sin(curvePhase+farZ*.022);
      mvPosition+=viewMatrix*vec4(curveX,-.00068*farZ*farZ,0.,0.);
      gl_Position=projectionMatrix*mvPosition;
    `)
  }
  material.customProgramCacheKey=()=>key+'-curved-v1'
  return material
}

export class Kit {
  constructor(material=matteStone) {
    this.base=material
    this.batches = new Map()
  }

  put(shape, color, material = this.base, repeatX = 1, repeatY = 1) {
    const region=material.atlas ? material : null
    if(region) material=region.atlas
    if(!material.isMaterial) throw Error("Invalid material "+material)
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
    return this.shape(h>=16&&Math.abs(rx)>1.5?strip:plane, x, y, z, w, h, 1, color, material, rx, ry, rz, u, t)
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
      const mesh=new T.Mesh(geo,curveMaterial(material))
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

export function mapped(el, {lit=false,repeat=false,preset=matteStone,...opts}={}) {
  const mat=lit?preset.clone():new T.MeshBasicMaterial({vertexColors:true})
  mat.map=texture(el,repeat)
  mat.setValues(opts)
  return mat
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

// A lathed profile can be stretched into an elliptical garment or a dome.
// Profiles run from the lower rim toward the crown for outward normals.
export function profile(points,segments=16) {
  return new T.LatheGeometry(points.map(([radius,y])=>new T.Vector2(radius,y)),segments)
}

// Bake contact occlusion into linear vertex colours once. The falloff is
// elliptical in model space, so creases survive merged batches and shadows-off.
export function contactShade(group,volumes) {
  for(const mesh of group.children) {
    if(!mesh.material?.isMeshStandardMaterial) continue
    const {position,color}=mesh.geometry.attributes
    for(let i=0;i<position.count;i++) {
      const x=position.getX(i),y=position.getY(i),z=position.getZ(i)
      let light=1
      for(const [cx,cy,cz,w,h,d,strength] of volumes) {
        const r=((x-cx)/w)**2+((y-cy)/h)**2+((z-cz)/d)**2
        if(r<1) light*=1-strength*(1-r)**2
      }
      color.setXYZ(i,color.getX(i)*light,color.getY(i)*light,color.getZ(i)*light)
    }
  }
  return group
}

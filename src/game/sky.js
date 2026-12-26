import * as T from 'three'
import { cycleAt } from './display.js'
import { canvas, Kit, light, random, texture } from './geometry.js'

export const weather = [
  { name:'江城暮色', icon:'sunset', fog:0xe1a5a5, density:0.0088, ambient:0xffecff, ground:0xafa8d4, sun:0xffb26c, fill:0x82bfff, intensity:2.02, key:2.55,
    sky:[[39,69,145],[101,126,196],[234,140,163],[255,195,128]], cloud:[78,77,148], rim:[255,179,137], buildings:['#aa7793','#735d85','#404772','#202e53'] },
  { name:'霓虹雨夜', icon:'rain', fog:0x58528d, density:0.0101, ambient:0x9baeff, ground:0x9280c6, sun:0xf555a6, fill:0x29bbff, intensity:1.59, key:1.45,
    sky:[[9,15,52],[32,39,93],[97,60,148],[209,95,161]], cloud:[15,24,62], rim:[90,58,143], buildings:['#5f4784','#463666','#2e2958','#161b3a'] },
  { name:'晨雾过早', icon:'sun', fog:0xfbe3ce, density:0.0123, ambient:0xfff9ed, ground:0xbabedd, sun:0xffdb9f, fill:0xa7dfff, intensity:2.17, key:2.39,
    sky:[[64,139,200],[139,200,228],[252,201,165],[255,238,179]], cloud:[131,162,204], rim:[255,245,215], buildings:['#e1aea0','#b39ca9','#737f9b','#405475'] }
]

export const automatic=3
export const weatherOptions=[...weather,{name:'昼夜流转',icon:'restart'}]
const rng = random(798)
const table = Float32Array.from({ length:65536 }, rng)
function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y)
  let u = x-i, v = y-j
  u *= u*(3-2*u)
  v *= v*(3-2*v)
  const k = (i & 255) + ((j & 255)<<8)
  return (table[k]*(1-u) + table[(k+1)&65535]*u)*(1-v) +
    (table[(k+256)&65535]*(1-u) + table[(k+257)&65535]*u)*v
}
function cloud(x, y) {
  let value = 0
  for(let i=0, amp=0.55; i<6; i++, amp*=0.5) {
    value += amp * noise(x,y)
    x = x*2.13+4
    y = y*2.06+9
  }
  return value
}

const clamp = x => Math.max(0,Math.min(x,1))
const mix = (a,b,t) => a+(b-a)*t
// Coordinates are slopes relative to the horizon. Cache the two layers of
// cloud noise so changing the time of day just recolors the same formations.
const W = 1024, H = 480
let clouds
function getClouds() {
  if (clouds) return clouds
  clouds = new Float32Array(W*H)
  for(let j=0;j<H;j++) {
    const y = (355-j)/320
    if(y<0) break
    for(let i=0;i<W;i++) {
      const x = (i-512)/320
      const p = 1/(y+0.31)
      const n = cloud(5*x*p+1,13*p-0.75*x)
      const s = cloud(12*x+23, 85*y+2*x)
      clouds[j*W+i] = n*0.85+s*0.24-0.05
    }
  }
  return clouds
}

function paintSky(ctx,w,h,id,rural=false) {
  const { sky, rim, cloud:shade, buildings } = rural&&id===0?{
    sky:[[37,115,192],[74,178,238],[151,223,255],[241,249,218]],rim:[255,255,255],cloud:[189,219,244]
  }:weather[id]
  const data = getClouds()
  const bitmap = canvas(W,H,c=>{
    const pixels = c.createImageData(W,H)
    for(let j=0;j<H;j++) {
      const y = (355-j)/320
      const f = clamp((0.67-y)/0.42)
      const g = clamp((0.32-y)/0.19)
      const l = clamp((0.16-y)/0.14)
      for(let i=0;i<W;i++) {
        const x = (i-512)/320
        const d = Math.hypot(x+0.225, y-0.16)
        const amount = data[j*W+i]
        const opacity = clamp((amount-0.477)*9) * clamp(y*9) * (1-clamp((0.24-d)*4))
        const lit = clamp(1.1-(amount-0.44)*4.9+(amount-data[(j+1)*W+i])*4.6-y*0.84)
        for(let k=0;k<3;k++) {
          const base = mix(mix(mix(sky[0][k],sky[1][k],f),sky[2][k],g),sky[3][k],l)
          const cloudColor = mix(shade[k],rim[k],lit)
          pixels.data[(j*W+i)*4+k] = mix(base,cloudColor,opacity*0.88)
        }
        pixels.data[(j*W+i)*4+3] = 255
      }
    }
    c.putImageData(pixels,0,0)
  })
  ctx.drawImage(bitmap,0,0,w,h)
  const rand = random(6623)
  ctx.scale(w/3200,h/1500)
  ctx.translate(1600,1109.375)
  const night = id===1
  function aura(x,y,radius,color) {
    const grad = ctx.createRadialGradient(x,y,0,x,y,radius)
    grad.addColorStop(0,color+'f8')
    grad.addColorStop(0.16,color+'97')
    grad.addColorStop(0.43,color+'42')
    grad.addColorStop(1,color+'00')
    ctx.fillStyle = grad
    ctx.fillRect(x-radius,y-radius,radius*2,radius*2)
  }
  if(night) {
    for(let i=0;i<1600;i++) {
      ctx.fillStyle = 'rgba(205,230,255,' + rand()*0.7 + ')'
      ctx.fillRect(rand()*3200-1600,-rand()*1000,1.3,1.3)
    }
  }
  aura(-225,-160,night ? 190 : 550,night ? '#99a2fc' : '#ff9951')
  aura(-225,-160,night ? 120 : 260,night ? '#9fd8ff' : '#ffc35a')
  ctx.fillStyle = night ? '#d3f9ff' : '#fffddd'
  ctx.beginPath()
  ctx.arc(-225,-160,night ? 26 : 44,0,Math.PI*2)
  ctx.fill()
  if(!night) {
    for(let i=0;i<50;i++) {
      ctx.fillStyle = 'rgba(255,217,149,'+rand()*0.53+')'
      ctx.fillRect(-225-rand()*180,-115-rand()*36,rand()*240,rand()*2)
    }
  }
  if(rural) {
    for(let layer=0;layer<4;layer++) {
      ctx.fillStyle=(night?['#60558e','#473e74','#3e3c63','#24294d']:['#9bc9cf','#79adb0','#639c91','#467d75'])[layer]
      ctx.beginPath();ctx.moveTo(-1610,420)
      for(let x=-1610;x<=1610;x+=5) {
        const y=noise(x/126,5+layer)*96+noise(x/34,layer)*16
        ctx.lineTo(x,-y*(1-layer*.19)-35+layer*22)
      }
      ctx.lineTo(1610,420);ctx.fill()
    }
    return
  }
  // Four overlapping banks. Spires, setbacks and rooftop beacons are
  // silhouettes here, so the distant skyline costs a single draw call.
  buildings.forEach((col,layer) => {
    for(let x=-1650;x<1650;) {
      const width = 11+rand()*29
      const peak = Math.exp(-Math.pow((x+468)/155,2)) + Math.exp(-Math.pow((x-350)/145,2))
      const height = (27+rand()*74+peak*146*rand())*(1-layer*0.19)
      const y = -height+layer*4
      ctx.fillStyle = col
      ctx.fillRect(x,y,width,height+60)
      const taper = rand()
      if (taper>0.43) ctx.fillRect(x+4,y-6,width-8,7)
      if (taper>0.7) {
        ctx.fillRect(x+width*0.55,y-21,1,21)
        ctx.fillStyle = '#ff7550'
        ctx.fillRect(x+width*0.55,y-22,1.9,2)
      }
      const accent = rand()
      if(accent>0.82) {
        ctx.fillStyle = accent>0.93 ? '#ffc584' : '#87d0f8'
        ctx.fillRect(x,y,width,1.6)
        ctx.fillRect(x+1,y,1,-y)
      }
      if (layer>0) {
        const tint = rand()>0.6 ? '#b1e6ff' : '#ffcc8c'
        for(let yy=y+4;yy<0;yy+=5) for(let xx=x+2;xx<x+width-1;xx+=4) {
          if(rand()<0.6) continue
          ctx.fillStyle = rand()>0.5 ? tint+'ad' : tint+'55'
          ctx.fillRect(xx,yy,2,2)
        }
      }
      x+=width+rand()*6
    }
  })
  const gradient = ctx.createLinearGradient(0,-6,0,190)
  gradient.addColorStop(0,buildings[3])
  gradient.addColorStop(1,buildings[2])
  ctx.fillStyle = gradient
  ctx.fillRect(-1610,-6,3220,400)
  for(let i=0;i<3400;i++) {
    const x = rand()*3200-1600
    ctx.fillStyle = rand()>0.45 ? '#ffcb7b' : '#8cd3ec'
    ctx.globalAlpha = rand()*0.84
    ctx.fillRect(x,-9-rand()*4,4,2)
    ctx.globalAlpha *= 0.22
    ctx.fillRect(x,-7,3,rand()*65)
  }
  ctx.globalAlpha = 1
  if(!night) {
    ctx.globalCompositeOperation='screen'
    aura(-225,-108,305,'#fc7928')
    aura(-225,-140,123,'#ffc669')
  }
}

// Fog, fill, sky filter and haze density. Blend through the passage
// using precomputed linear colours, including during weather changes.
const atmospheres=[
  [0xffb688,0xffdfb3,0xffedd5,.0098],[0xcbabdf,0x91cfff,0xffffff,.0077],
  [0xf9ab63,0xffb675,0xffd6a3,.0104],[0x8875dd,0x659cff,0xbbbaff,.0092],
  [0x28527a,0x65ddff,0x78ceff,.015],[0x93bfda,0xe1faff,0xd4faff,.011],
  [0xd88645,0xffbb6e,0xffbe72,.014],[0xb3e3e6,0xb1f9ec,0xd6ffff,.0088],
  [0xc3dea6,0xd0ffad,0xfaffce,.011],[0xbce9ff,0xfff8d2,0xffffff,.0073],
  [0x95ced8,0x85e0ff,0xb2e3ff,.012],[0xc95aba,0xff75c1,0xd59cff,.0093]
].map(([fog,fill,sky,density],id)=>({
  fog:new T.Color(fog),fill:new T.Color(fill),sky:new T.Color(sky),density,
  rural:id>=7&&id<=10?1:0,indoor:id>=4&&id<=6?1:0
}))

export class Sky {
  constructor(scene) {
    this.scene = scene
    this.maps = []
    this.back = new T.Mesh(new T.PlaneGeometry(480,225),new T.MeshBasicMaterial({ fog:false,depthWrite:false }))
    this.hills={value:null}
    this.mix={value:0}
    this.tint=new T.Color()
    this.sunset={value:null}
    this.horizon={value:null}
    this.fade={value:0}
    this.back.material.onBeforeCompile=shader=>{
      shader.uniforms.uNextSky=this.sunset
      shader.uniforms.uNextHills=this.horizon
      shader.uniforms.uFade=this.fade
      shader.uniforms.uHills=this.hills
      shader.uniforms.uRural=this.mix
      shader.fragmentShader='uniform sampler2D uHills, uNextSky, uNextHills; uniform float uRural, uFade;\n'+shader.fragmentShader.replace(
        '#include <map_fragment>', 'diffuseColor *= mix(mix(texture2D(map,vMapUv),texture2D(uHills,vMapUv),uRural),mix(texture2D(uNextSky,vMapUv),texture2D(uNextHills,vMapUv),uRural),uFade);')
    }
    this.back.renderOrder = -2
    this.back.position.set(0,53.90625,-150)
    this.hemi = new T.HemisphereLight()
    this.sun = new T.DirectionalLight()
    this.sun.position.set(-6,7,-9)
    this.sun.castShadow=true
    this.sun.shadow.mapSize.set(1024,1024)
    this.sun.shadow.camera.near=.5
    this.sun.shadow.camera.far=180
    this.sun.shadow.camera.left=-28
    this.sun.shadow.camera.right=28
    this.sun.shadow.camera.top=32
    this.sun.shadow.camera.bottom=-12
    this.sun.shadow.bias=-0.00035
    this.fill = new T.DirectionalLight()
    this.fill.position.set(5,4,6)
    this.rim=new T.DirectionalLight(0xffddaa,0.6)
    this.rim.position.set(-3,2,5)
    scene.fog = new T.FogExp2()
    scene.add(this.back,this.hemi,this.sun,this.fill,this.rim)
    const k = new Kit()
    const rand = random(943)
    for(let i=0;i<12;i++) {
      const x = rand()*16, y = 0.16*x+rand()*3.8
      for(const side of [-1,1]) {
        k.beam([x,y,0],[x+0.26*side,y+0.13,0],0.058,0.03,0x453146,light)
        k.beam([x+0.26*side,y+0.13,0],[x+0.47*side,y+0.09,0],0.038,0.03,0x453146,light)
      }
    }
    this.birds = k.bake()
    scene.add(this.birds)
    this.set(2)
  }

  prepare(id) {
    this.maps[id] ??= {
      city:texture(canvas(2560,1200,(...args)=>paintSky(...args,id))),
      hills:texture(canvas(1536,720,(...args)=>paintSky(...args,id,true)))
    }
    return this.maps[id]
  }
  cycle(distance) {
    const {id,next,blend}=cycleAt(distance)
    if(this.mode!==id) this.set(id)
    if(blend) {
      const maps=this.prepare(next)
      this.sunset.value=maps.city
      this.horizon.value=maps.hills
    }
    this.fade.value=blend
    this.nextMode=next
  }
  set(id) {
    const p=weather[id]
    this.nextMode=id
    this.fade.value=0
    const maps=this.prepare(id)
    this.sunset.value=this.back.material.map=maps.city
    this.horizon.value=maps.hills
    this.hills.value=this.maps[id].hills
    this.scene.background = new T.Color(p.fog)
    this.scene.fog.color.set(p.fog)
    this.scene.fog.density = p.density
    this.hemi.color.set(p.ambient)
    this.hemi.groundColor.set(p.ground)
    this.hemi.intensity = p.intensity
    this.sun.color.set(p.sun)
    this.sun.intensity = p.key
    this.fill.color.set(p.fill)
    this.fill.intensity = id===1?1.41:1.17
    this.mode=id
    this.birds.visible = id!==1
  }
  update(t,zone,mist=false,dt=0,area=0,next=area,f=0) {
    const a=atmospheres[area], b=atmospheres[next], p=weather[this.mode]
    const indoor=mix(a.indoor,b.indoor,f)
    const target=weather[this.nextMode], fade=this.fade.value
    const night=this.night=mix(Number(this.mode===1),Number(this.nextMode===1),fade)
    this.morning=mix(Number(this.mode===2),Number(this.nextMode===2),fade)
    this.sun.color.set(p.sun).lerp(this.tint.set(target.sun),fade)
    this.sun.intensity=mix(p.key,target.key,fade)
    this.hemi.groundColor.set(p.ground).lerp(this.tint.set(target.ground),fade)
    this.mix.value=mix(a.rural,b.rural,f)
    this.back.material.color.lerpColors(a.sky,b.sky,f)
    this.birds.visible=night<.5&&indoor<.5&&zone!=='rest'
    const fog=this.scene.fog
    this.tint.set(p.fog).lerp(this.scene.background.set(target.fog),fade)
    fog.color.lerpColors(a.fog,b.fog,f).lerp(this.tint,(.32+.28*night)*(1-indoor)*(1-this.mix.value*.74))
    this.scene.background.copy(fog.color)
    this.tint.set(p.fill).lerp(this.fill.color.set(target.fill),fade)
    this.fill.color.lerpColors(a.fill,b.fill,f).lerp(this.tint,.26)
    this.fill.intensity=1.14+.82*indoor
    this.hemi.color.set(p.ambient).lerp(this.tint.set(target.ambient),fade).lerp(this.tint.set(0xfffaff),indoor*.82)
    this.hemi.intensity=mix(p.intensity,target.intensity,fade)+indoor*.84
    const density=mix(a.density,b.density,f)+(mix(p.density,target.density,fade)-.0088)*(1-indoor)
    this.mist=T.MathUtils.damp(this.mist??0,mist?1:0,6,dt)
    fog.density=mix(density,.022,this.mist)
    const hue=zone==='rain'?0xffc344:zone==='narrow'?0xac76ff:zone==='carnival'?0xff654a:zone==='rest'?0x43f6ee:null
    if(hue) this.rim.color.set(hue)
    else this.rim.color.set(0xffdec6).lerp(this.tint.set(0xff91cc),night)
    this.rim.intensity=hue?1.16+Math.sin(t*5)*0.15:0.54
    this.birds.position.set((t*1.48+96)%200-100,22.6+Math.sin(t*0.33),-92)
  }
}

import * as T from 'three'
import { Kit, PI, light, glow, mapped, canvas, random, shade, paintedMetal, warmWood, profile, contactShade } from './geometry.js'
import { brick, tile, facades, label, uniforms } from './textures.js'
import { lamp } from './bridge.js'

const cream=0xffe4ba, red=0xad2419, gold=0xffb42e, yellow=0xffd579, stone=0xb5a195
const signs=['热干面','江汉步行街','三镇豆皮','汉口茶楼','面窝','武昌鱼','老街过早','卤鸭脖']
const neon=[['#771922','#ffce6e'],['#123743','#80fff0'],['#4f2415','#ffdaba'],['#3a1f46','#ff95c7']]

function tree(k,x,z,seed,ancient=false) {
  const rand=random(seed)
  const bark=ancient?0x674334:0x827060
  k.panel(x,0.19,z,3.5,5.1,shade,0x232331,0,-PI/2)
  k.tube(x,1.95,z,0.125,0.28,3.9,bark,undefined,7)
  for(let i=0;i<7;i++) {
    const a=2.4*i, d=0.8+rand()*1.12
    const bx=x+Math.cos(a)*d, bz=z+Math.sin(a)*d, by=4+rand()*2.18
    k.beam([x,2.35+rand(),z],[bx,by,bz],0.16,0.16,bark)
    for(let j=0;j<3;j++) {
      k.ball(bx+rand()-0.5,by+rand(),bz+rand()-0.5,1.15+rand(),0.75+rand()*0.7,1.76,
        (ancient?[0x154435,0x296453,0x76823a,0x285840]:[0x557446,0x9b963e,0xd4812b,0x64814a])[Math.floor(rand()*4)])
    }
  }
}

function lantern(k,x,y,z) {
  k.tube(x,y+0.55,z,0.014,0.013,0.7,0x302333,undefined,5)
  k.ball(x,y,z,0.34,0.385,0.34,0xff3916,light,1)
  for(const dir of [-1,1]) k.tube(x,y+dir*0.327,z,0.184,0.184,0.077,yellow,light)
  k.tube(x,y-0.54,z,0.062,0.032,0.39,gold,light,6)
  k.panel(x,y,z+0.37,2.4,2.4,glow,0xff5318)
}

export function street(k,variant) {
  for(const s of [-1,1]) {
    const yaw=-s*PI/2
    k.box(s*7.5,0,-20,4.62,0.28,40,stone)
    k.box(s*5.27,0.103,-20,0.17,0.16,40,cream)
    if(variant===2&&s===-1) {
      // Lower cornice and colonnade below the clock leave an open sightline.
      k.box(-14,4.95,-20,9,9.9,40,0xc49c7d)
      k.panel(-9.48,5.15,-20,40,9.1,facades[0],0xffffff,yaw,0,0,4,1)
      for(let j=0;j<=10;j++) {
        const z=-4*j
        k.tube(-8,4.35,z,0.38,0.51,8.7,cream)
        for(const y of [0.56,8.15]) k.box(-8,y,z,1.05,1.1,1.13,stone)
        k.panel(-7.68,3.73,z,3.58,7,glow,0x703811,yaw)
      }
      for(const y of [8.84,9.74,10.04]) k.box(-8.34,y,-20,2.61,0.24,40,cream)
      k.panel(-7,9.34,-27,5.56,1.36,label('江汉关','#432a23','#ffe6af'),0xffffff,yaw)
      for(const z of [-7,-21,-34]) lamp(k,-5.6,z)
      continue
    }
    for(let i=0;i<4;i++) {
      const z=-5-i*10, id=(i+variant*4+(s===1?2:0))%8
      const high=(s===-1?10:12)+(id%3)*2, tint=id%2 ? 0xd1a686 : 0xefd1a8
      k.box(s*14.5,high/2,z,10,high,9.98,tint)
      k.panel(s*9.48,2.36,z,9.8,4.66,facades[0],0xffffff,yaw,0,0,1,1/3)
      k.box(s*9.95,high*0.5+2.54,z,4.52,high-5.08,10,tint)
      k.panel(s*7.68,high*0.5+2.6,z,9.97,high-5.25,facades[id%2],0xffffff,yaw)
      for(const y of [4.74,5.07,high-0.22,high+0.18]) k.box(s*7.93,y,z,1.2,0.21,10,cream)
      for(let h=1;h<3;h++) k.box(s*7.72,5.2+h*(high-5.2)/3,z,0.38,0.11,10,cream)
      for(let j=0;j<2;j++) {
        const p=z+j*5-2.5
        k.tube(s*7.54,2.25,p-2.5,0.21,0.27,4.5,cream)
        for(const y of [0.49,3.62,4.45]) k.box(s*7.54,y,p-2.5,0.77,0.34,0.77,cream)
        k.ring(s*7.53,2.34,p,2.33,0.18,cream,undefined,0,yaw,0,PI,14)
        k.ring(s*7.5,2.34,p,2.13,0.032,yellow,light,0,yaw,0,PI,14)
        k.box(s*7.58,high/2+2.5,p-2.5,0.48,high-5,0.43,cream)
        k.panel(s*8.52,3.29,p,4.15,0.98,label(signs[(id+j)%8],...neon[id%4]),0xffffff,yaw)
      }
      k.box(s*6.99,5.35,z,1.87,0.092,0.105,0x412f3e)
      k.box(s*6.38,3.84,z,0.82,2.95,0.17,0x201f30)
      k.panel(s*6.38,3.84,z+0.094,0.8,2.88,label(signs[id],...neon[id%4],true))
      k.panel(s*6.38,3.84,z+0.1,2.2,5,glow,id%4===1?0x0d897f:0xa63013)
      if(i%2===0) tree(k,6.65*s,z+2.45,id+138)
      lamp(k,5.53*s,z-3.24)
    }
  }
  if(variant===1) {
    // Strings of warm bulbs in the arcade. Clear the full double jump.
    for(let i=-8;i<8;i++) {
      const y=8.4+i*i*0.025, x=i*0.91
      k.beam([x,y,-31],[x+0.91,8.4+(i+1)**2*0.025,-31],0.038,0.038,0x59352b)
      k.ball(x,y-0.1,-31,0.088,0.16,0.088,0xffe0a3,light)
      k.panel(x,y-0.09,-30.91,1.42,1.42,glow,0xff9044)
    }
    k.panel(-5.77,6.34,-31,3.29,0.87,label('江汉路','#752115','#ffe6a8'))
    k.beam([-7.54,6.83,-31],[-4.08,6.83,-31],0.09,0.11,0x412f3e)
  }
}

export function customsHouse() {
  const face=mapped(canvas(256,256,c=>{
    c.fillStyle='#503932';c.fillRect(0,0,256,256)
    c.translate(128,128)
    c.fillStyle='#fffddd';c.beginPath();c.arc(0,0,122,0,7);c.fill()
    c.fillStyle='#302539'
    for(let i=0;i<60;i++) {
      c.rotate(PI/30)
      c.fillRect(i%5?-1.5:-4,-115,i%5?3:8,i%5?7:22)
    }
    c.rotate(PI/3);c.fillRect(-4,-92,8,105);c.rotate(-2.45);c.fillRect(-6,-67,12,81)
    c.beginPath();c.arc(0,0,10,0,7);c.fill()
  }))
  const k=new Kit()
  k.box(0,17,0,7.6,29,7.6,0xe0bf9d)
  const column=profile([[.84,0],[.84,.19],[.72,.24],[.76,.35],[.59,.56],[.49,1.05],
    [.46,5.77],[.54,5.85],[.52,6.05],[.66,6.16],[.77,6.48],[.77,6.69]],16)
  for(const s of [-1,1]) {
    for(let j=-2;j<=2;j++) {
      k.box(j*1.32,19,s*3.84,0.8,6,0.16,0x975a38)
      k.box(s*3.84,19,j*1.32,0.16,6,0.8,0x975a38)
      k.box(j*1.32,19,s*3.96,0.46,5.85,0.1,yellow,light)
      k.box(s*3.96,19,j*1.32,0.1,5.85,0.46,yellow,light)
    }
    for(const t of [-1,1]) {
      // Fluted columns, stepped abaci and a second order framing the clock.
      const x=s*3.58,z=t*3.58
      for(const y of [15.59,23.23]) {
        k.shape(column,x,y,z,1,1,1,cream)
        k.box(x,y+6.63,z,1.58,.24,1.56,stone)
        for(let n=0;n<12;n++) {
          const a=n*PI/6
          k.tube(x+.453*Math.cos(a),y+3.38,z+.453*Math.sin(a),.057,.087,4.82,0xe7c8a3,undefined,6)
        }
        for(const dir of [-1,1]) k.ring(x+dir*.434,y+6.276,z+t*.644,.164,.06,0xc39763,undefined,0,0,0,PI*2,10)
      }
      k.tube(s*2.71,31.33,t*2.71,0.4,0.41,4.5,cream)
    }
    k.ring(0,26.3,s*3.87,2.61,0.127,gold,light)
    k.ring(s*3.87,26.3,0,2.61,0.127,gold,light,0,PI/2)
    k.panel(0,26.3,3.83*s,5.13,5.13,face,0xffffff,s===1?0:PI)
    k.panel(3.83*s,26.3,0,5.13,5.13,face,0xffffff,s*PI/2)
  }
  for(const y of [15.4,22.69,23.32,29.32,29.87,33.28]) {
    k.box(0,y,0,8.6,0.45,8.6,cream)
    k.box(0,y+0.27,0,8.35,0.12,8.35,yellow,light)
  }
  k.panel(0,13.67,3.85,6.12,1.8,label('江汉关','#503932','#ffe3a0'))
  k.box(0,31.28,0,4.55,4.08,4.55,gold,light)
  const dome=[[4.12,0],[4.18,.22],[3.71,.43],[3.67,.66],[3.49,1.47],
    [3.03,2.27],[2.33,2.96],[1.37,3.45],[.82,3.57],[.81,3.96],[.63,4.21],[0,4.37]]
  k.shape(profile(dome,32),0,33.41,0,1,1,1,0x448383,paintedMetal)
  for(let i=0;i<16;i++) {
    const a=i*PI/8
    const point=([r,h])=>[r*Math.sin(a),33.46+h,r*Math.cos(a)]
    for(let n=2;n<9;n++) k.beam(point(dome[n]),point(dome[n+1]),.093,.11,0xf7bf72,paintedMetal)
    k.box((i-7.5)*.51,29.595,4.189,.245,.397,.338,cream)
  }
  k.shape(profile([[.67,0],[.7,.13],[.37,.27],[.28,.91],[.08,1.98]]),0,37.57,0,1,1,1,gold,paintedMetal)
  k.ball(0,39.5,0,0.25,0.25,0.25,yellow,light)
  k.panel(0,31.57,4.5,13,10,glow,0xf7902a)
  return contactShade(k.bake(),[15.4,22.69,23.32,29.32,29.87,33.28].map(y=>[0,y-.34,0,8,.84,8,.68]))
}

// Each side of the roof is a ruled surface with a raised corner and
// progressively steeper pitch. Tiles follow the slope up to the ridge.
function roof(k,y,rise,radius) {
  const pts=[],uv=[],index=[]
  const steps=16
  for(let i=0;i<=steps;i++) {
    const x=i/steps*2-1
    for(let j=0;j<=4;j++) {
      const f=j/4
      pts.push(x*(1-0.66*f),Math.pow(x,6)*0.54*(1-f)+f*f*0.63+f*0.37,1-0.66*f)
      uv.push(i/steps*4,f)
      if(i&&j) {
        const p=i*5+j
        index.push(p-6,p-1,p,p-6,p,p-5)
      }
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pts,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(index);geo.computeVertexNormals()
  for(let i=0;i<4;i++) {
    const angle=i*PI/2, c=Math.cos(angle), s=Math.sin(angle)
    k.shape(geo,0,y,0,radius,rise,radius,0xffffff,tile,0,angle)
    const point=f=>[radius*(f*c+s),y+rise*0.54*f**6,radius*(c-f*s)]
    const lower=pt=>[pt[0],pt[1]-.184,pt[2]]
    for(let j=0;j<steps;j++) {
      const p=point(j/8-1),q=point((j+1)/8-1)
      k.beam(p,q,.154,.18,yellow,light)
      k.beam(lower(p),lower(q),.214,.267,0x732922,warmWood)
      if(j%2) k.ball(p[0],p[1]-.047,p[2],.124,.129,.127,gold,paintedMetal)
    }
    const tip=point(1)
    k.beam(tip,[tip[0]*0.34,y+rise,tip[2]*0.34],0.21,0.21,gold,light)
    let start=tip
    for(let j=1;j<=5;j++) {
      const f=j/5, scale=1+.085*(2*f-f*f)
      const end=[tip[0]*scale,tip[1]+.87*f*f,tip[2]*scale]
      k.beam(start,end,.274-.147*f,.27-.1*f,gold,paintedMetal)
      start=end
    }
    k.tube(tip[0],tip[1]-.454,tip[2],.053,.192,.404,0xffbc37,paintedMetal,8)
    k.ball(tip[0],tip[1]-.736,tip[2],.088,.128,.088,yellow,light)
  }
}
function brackets(k,y,r) {
  // Each of the five galleries has an interlocking three-course bracket.
  for(const side of [-1,1]) for(let post=-2;post<=2;post++) {
    const along=post*r*.442
    for(let layer=0;layer<3;layer++) {
      const out=side*(r+.158*layer), width=.52+layer*.43,depth=.45+.24*layer
      const h=y+2.925+.272*layer, tint=[0x194547,0xfbbc51,0x8b3022][layer]
      k.box(along,h,out,width,.212,depth,tint,warmWood)
      k.box(out,h,along,depth,.212,width,tint,warmWood)
    }
    for(const f of [-1,1]) {
      const u=along+f*.59
      k.beam([along,y+2.8,side*r],[u,y+3.539,side*r*1.18],.145,.172,red,warmWood)
      k.beam([side*r,y+2.8,along],[side*r*1.18,y+3.539,u],.145,.172,red,warmWood)
    }
  }
}
export function yellowCrane() {
  const k=new Kit()
  k.box(0,4,0,21,8,22,stone)
  for(let i=0;i<5;i++) {
    const y=8+i*5.4, r=6.2-i*0.56
    k.box(0,y+2.47,0,r*1.75,5.46,r*1.75,red)
    for(const dir of [-1,1]) {
      for(let n=-3;n<=3;n++) {
        const x=r*n/3
        k.tube(x,y+1.96,dir*r,0.18,0.2,4,red,undefined,8)
        k.tube(dir*r,y+1.96,x,0.18,0.2,4,red,undefined,8)
        if(Math.abs(n)<3) {
          k.box(x,y+2.11,dir*r*0.878,r/4,2.82,0.1,yellow,light)
          k.box(dir*r*0.878,y+2.11,x,0.1,2.82,r/4,yellow,light)
        }
      }
      for(let j=-8;j<=8;j++) {
        const x=j*r*0.15
        k.box(x,y+0.53,dir*r*1.2,0.109,1.08,0.109,red)
        k.box(dir*r*1.2,y+0.53,x,0.109,1.08,0.109,red)
      }
      for(const h of [0.21,1.03,3.66]) {
        k.box(0,y+h,dir*r*1.2,r*2.42,0.12,0.14,h===1.03?gold:red,light)
        k.box(dir*r*1.2,y+h,0,0.14,0.12,r*2.42,h===1.03?gold:red,light)
      }
    }
    k.box(0,y,0,r*2.51,0.33,r*2.51,0x913523)
    k.box(0,y+3.74,0,r*2.38,0.47,r*2.38,red)
    brackets(k,y,r)
    roof(k,y+3.78,i===4?3:2.03,r*1.43)
    for(const side of [-1,1]) lantern(k,side*r*1.31,y+3.45,r*1.31)
    if(i===4) {
      k.box(0,y+6.31,0,4.32,1.96,4.32,red)
      roof(k,y+6.59,3.67,r*1.06)
      k.tube(0,y+11.34,0,0.04,0.84,2.87,gold,light)
      k.panel(0,y+2.12,r*1.21,4,1.51,label('黄鹤楼','#24233a','#ffde74'))
    }
  }
  return contactShade(k.bake(),Array.from({length:5},(_,i)=>[0,11.66+i*5.4,0,12,1.5,12,.86]))
}

export function hill(k,variant) {
  for(const s of [-1,1]) {
    const yaw=-s*PI/2
    k.box(s*7.6,0,-20,4.8,0.26,40,stone)
    for(let i=0;i<5;i++) k.box(s*(5.65+i*0.51),0.16+i*0.18,-20,0.56,0.33,40,i%2?0x89868a:0x747479)
    k.box(s*8.21,2.56,-20,0.58,3.54,40,red)
    k.panel(s*7.91,2.6,-20,40,3.33,brick,0xffffff,yaw,0,0,8,1)
    k.box(s*8.21,4.4,-20,1.53,0.39,40,0x474452)
    k.box(s*8.21,4.78,-20,0.31,0.42,40,0x656069)
    for(let j=0;j<130;j++) k.box(s*8.16,4.57,-j*40/130,1.49,0.12,0.1,0x777177)
    for(let j=0;j<4;j++) {
      const z=-j*10-4
      k.ball(s*17,0.1,z,9.9,6.35,10,0x39533e,undefined,1)
      if(s<0||variant!==2) tree(k,s*6.94,z,123*j+35*(variant+1)+s,true)
      k.box(s*5.46,2.2,z-2,0.18,4.4,0.18,red)
      k.box(s*5.24,4.23,z-2,1.35,0.12,0.14,red)
      lantern(k,s*4.86,3.41,z-2)
      k.panel(s*4.7,0.024,z-2,3.7,5.8,glow,0xc14617,0,-PI/2)
    }
  }
}
export function gate() {
  const k=new Kit()
  for(const s of [-1,1]) {
    k.tube(s*4.82,3,0,0.296,0.32,6,red)
    k.tube(s*4.82,0.52,0,0.41,0.54,1.05,stone)
    k.beam([s*4.82,3.39,0],[s*3.48,5.01,0],0.24,0.3,red)
    lantern(k,3.9*s,4.41,0)
  }
  k.box(0,5.46,0,12.4,1.05,0.64,red)
  k.box(0,6.39,0,13.66,0.84,1.94,0x4d4250)
  k.box(0,6.04,0,13.82,0.12,2.08,yellow,light)
  k.panel(0,5.49,0.34,3.43,0.97,label('蛇山古道','#293041','#ffdf85'))
  const arch=k.bake()
  arch.scale.y=1.44
  return arch
}

export function modern(k,variant) {
  const rand=random(variant*153+92)
  for(const s of [-1,1]) {
    k.box(s*8.72,0,-20,7.12,0.29,40,0x807e99)
    if(variant===2&&s===1) {
      k.box(17,0,-20,10,0.29,40,0x6f809f)
      for(let i=0;i<6;i++) {
        k.box(5.59,0.46,-3.33-6.66*i,0.22,0.69,6.6,0x293260)
        k.box(5.59,0.83,-3.33-6.66*i,0.22,0.05,6.6,i%2?0xff61ac:0x36f2fa,light)
        k.panel(5,0.04,-3.33-6.66*i,4,8,glow,i%2?0xae2565:0x1383a0,0,-PI/2)
      }
      continue
    }
    for(let i=0;i<4;i++) {
      const x=s*(13+rand()*3), z=-i*10-5, h=12+rand()*26
      const color=i%2?0x5efaff:0xf849b5
      k.box(x,h/2,z,8,h,9.83,0x192451)
      k.panel(x-4.02*s,h/2,z,9.83,h,facades[2],0xffffff,-s*PI/2,0,0,1,Math.ceil(h/13))
      k.panel(x,h/2,z+4.94,8,h,facades[2],0xffffff,0,0,0,1,Math.ceil(h/13))
      for(const f of [-1,1]) k.box(x-4.06*s,h/2,z+f*4.85,0.12,h,0.12,color,light)
      k.box(x-4.07*s,h-0.22,z,0.14,0.36,9.92,color,light)
      k.box(x-4.12*s,4,z,0.27,0.25,9.92,color,light)
      k.panel(x-4.2*s,2.43,z,7.65,2.14,label(['光谷广场','星河漫步','东湖高新','未来之城'][i],'#1b1840',i%2?'#83fff6':'#ff75ba'),0xffffff,-s*PI/2)
      k.panel(s*5.03,0.027,z,5,9,glow,i%2?0x0277b4:0xb3185a,0,-PI/2)
      k.box(s*5.5,0.61,z,0.08,0.09,10,color,light)
      for(const p of [-4,-2,0,2,4]) k.box(s*5.5,0.38,z+p,0.1,0.62,0.1,0x566486)
    }
    lamp(k,s*5.74,-5,true);lamp(k,s*5.74,-25,true)
  }
  for(const z of [-10,-30]) {
    k.box(-7,4,z,0.94,8,1.12,0x87889b)
    k.box(-7,7.28,z,3.47,0.62,1.31,0x686e86)
  }
  k.box(-7,7.98,-20,4.1,0.95,40,0x50516a)
  k.box(-4.94,8.25,-20,0.12,0.16,40,0x2beafa,light)
}
export function galaxy() {
  const k=new Kit(paintedMetal)
  const flow=light.clone()
  // Pulse the two interlaced ribbons in object space. Geometry, time uniform
  // and all three bands are shared, even across a WebGL context restore.
  flow.onBeforeCompile=shader=>{
    shader.uniforms.uTime=uniforms.uTime
    shader.vertexShader='varying vec3 arcPosition;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\narcPosition=position;')
    shader.fragmentShader='varying vec3 arcPosition; uniform float uTime;\n'+shader.fragmentShader.replace(
      '#include <color_fragment>',`#include <color_fragment>
      float arc=atan(arcPosition.z,arcPosition.x);
      float shimmer=.5+.5*cos(3.*arc+arcPosition.y*.48-uTime*3.7);
      diffuseColor.rgb*=.56+3.5*pow(shimmer,6.);`)
  }
  k.shape(profile([[4.15,0],[4.31,.24],[3.19,.96],[2.35,3.4],[2.12,6.7],[2.87,8.21],[0,8.4]],32),
    0,0,0,1,1,1,0x3a526f)
  for(let i=0;i<4;i++) k.ring(0,1+i*1.3,0,3.31-i*.34,.083,0x51eeff,light,PI/2)
  k.panel(-1.42,4.42,3.17,6.22,1.55,label('光谷广场','#1d2347','#a1fbff'),0xffffff,-.42)
  const point=(angle,h)=>{
    const radius=Math.sqrt(10.6+.77*h*h)
    return [radius*Math.cos(angle),14+h+.99*Math.cos(angle),radius*Math.sin(angle)]
  }
  // Two families of oblique ribs around a narrow hyperboloid waist.
  for(let i=0;i<36;i++) {
    const a=i*PI/18
    for(const s of [-1,1]) k.beam(point(a-s*1.055,-6.6),point(a+s*1.055,6.6),
      .087,.104,i%4?0x85b6d9:0xffdb94)
  }
  for(let band=-2;band<=2;band++) {
    const path=[]
    for(let i=0;i<80;i++) {
      const a=i*PI/40
      const h=band*3.3+(Math.abs(band)===1?Math.sin(a*2+.83*band)*2.65:0)
      path.push(new T.Vector3(...point(a,h)))
    }
    const tube=new T.TubeGeometry(new T.CatmullRomCurve3(path,true),96,band===0?.105:.216,6,true)
    k.shape(tube,0,0,0,1,1,1,band<0?0xff569b:band?0x4aedff:0xffcf7b,flow)
  }
  k.ball(0,14,0,1.26,1.26,1.26,0xeaffff,light,2)
  k.panel(0,14,0,21,21,glow,0x38a3fa)
  return contactShade(k.bake(),[[0,7.78,0,7,1.84,7,.61]])
}
export function train() {
  const k=new Kit()
  for(let i=0;i<3;i++) {
    const z=-i*9
    k.box(0,0,z,2.95,2.61,8.89,0xb2bfcb)
    k.box(0,0,z,2.98,0.87,8.95,0x152141)
    k.box(0,-0.57,z,3.01,0.173,8.94,0x55e4ff,light)
    for(let j=-3;j<=3;j++) k.box(1.5,0.02,z+j*1.15,0.06,0.64,0.85,yellow,light)
  }
  k.panel(0,0.9,4.46,2.14,0.5,label('光谷专线','#10283d','#8ffffa'))
  for(const s of [-1,1]) {
    k.box(s, -0.73,4.45,0.51,0.16,0.12,0xfff6c3,light)
    k.panel(s, -0.73,4.54,3.2,2.2,glow,0xffe282)
  }
  return k.bake()
}

// A single instanced batch per vignette, shared along the full station.
export function vignette(id) {
  const fireworks=id===11, crowd=id===2
  const k=new Kit()
  if(crowd) {
    k.ball(0,1.47,0,.19,.23,.19,0x29354a,light,1)
    k.box(0,1.03,0,.43,.61,.24,0x354465,light)
    for(const s of [-1,1]) {
      k.box(.13*s,.44,0,.14,.72,.17,0x192039,light)
      k.beam([.16*s,1.21,0],[s*.47,1.79,0],.095,.1,0x17162a,light)
      k.box(s*.49,1.89,0,.08,.38,.08,0xffc56c,light,0,0,-s*.19)
    }
  } else if(fireworks) k.box(0,0,0,.094,.42,.094,0xffffff,light)
  else k.ball(0,0,0,.13,.045,.08,0xffb6d5,light)
  const [form]=k.bake().children
  const group=new T.InstancedMesh(form.geometry,form.material,crowd?18:64)
  group.frustumCulled=false
  group.visible=false
  const node=new T.Object3D()
  const color=new T.Color()
  if(fireworks) for(let i=0;i<group.count;i++) group.setColorAt(i,color.set(i%3?0xffcf57:0xff73ec))
  const move=(t,d)=>{
    for(let i=0;i<group.count;i++) {
      const s=i%2?1:-1
      if(crowd) {
        node.position.set(s*5.18,.22+.21*Math.abs(Math.sin(i+t*6)),d-54-i*2.2)
        node.rotation.set(0,-s*.88,.12*Math.sin(t*5+i))
      } else if(fireworks) {
        const u=(t*.55+(s+1)*.24)%1, a=i*Math.PI/32, r=7*u*(i%5?.95:.55)
        node.position.set(s*11+r*Math.cos(a),16+r*Math.sin(a)-3*u*u,d-120-s*23)
        node.rotation.z=a-Math.PI/2
        node.scale.setScalar(Math.sin(u*Math.PI)*2)
      } else {
        node.position.set(7-(t*3+i*1.45)%14,1+(i*1.9+45-t*.65%5)%5,d-18-i*1.98)
        node.rotation.set(t*2+i,0,t*3+i)
      }
      node.updateMatrix()
      group.setMatrixAt(i,node.matrix)
    }
    group.instanceMatrix.needsUpdate=true
  }
  return {group,move,id}
}

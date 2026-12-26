import { Kit, light, PI, glow } from './geometry.js'
import { label } from './textures.js'
import { areas } from './route.js'
import { eventEnd, eventStart, events } from './events.js'

export const accents={rain:0xffc344,carnival:0xff5448,narrow:0xbc82ff,rest:0x43f6ee}

// Edge furniture and the gantry live in track space, so the player can see
// the next lighting change approaching before crossing the timing line.
export function eventLights(id) {
  const k=new Kit(), color=accents[id]
  const rain=id==='rain', narrow=id==='narrow'
  const span=eventEnd-eventStart
  for(const side of [-1,1]) {
    const x=side*(narrow?4.23:4.56)
    k.box(x,0.12,-span/2,0.13,0.18,span,0x233149)
    k.box(x,0.23,-span/2,0.1,0.05,span,color,light)
    for(let i=0;i<span;i+=8) {
      const h=narrow?2.52:1.04
      k.box(x,h/2,-i,0.18,h,0.22,0x28344b)
      k.box(x-side*0.09,h/2+0.12,-i+0.02,0.04,h*0.81,0.24,color,light)
      if(rain) {
        k.ring(x,1.48,-i,0.31,0.055,color,light,0,0,0,PI*2,12)
        k.box(x,1.48,-i,0.2,0.2,0.07,0xfffbd8,light,0,0,PI/4)
      } else if(narrow) {
        for(const dir of [-1,1]) k.beam([x,1.6+dir*0.42,-i],[x-side*0.36,1.6,-i],0.11,0.1,color,light)
      } else {
        for(let j=0;j<3;j++) k.box(x,1.22,-i-j*0.75,0.13,1.14,0.23,color,light,-0.44)
      }
      k.panel(x,1.34,-i+0.18,2.7,3.3,glow,color)
      k.panel(x,0.04,-i,3.2,6,glow,color,0,-PI/2)
    }
    k.box(x,3.78,0,0.25,7.56,0.41,0x1c2438)
    k.box(x,3.78,0.22,0.095,7.56,0.04,color,light)
    k.beam([x,6,0],[side*2.74,7.63,0],0.19,0.22,color,light)
  }
  k.box(0,7.57,0,9.5,0.31,0.41,0x1c2438)
  k.box(0,7.36,0.19,9.44,0.085,0.074,color,light)
  k.panel(0,7.87,0.28,5.33,1.28,label(events[id].name,'#121933','#'+color.toString(16).padStart(6,'0')))
  const group=k.bake()
  group.visible=false
  return group
}

const tips=['雾中认橙灯','侧风来袭','腾空接叶','踩拍加分','踩拍加分','雾中认橙灯',
  '腾空接叶','滑铲回能','腾空接叶','侧风来袭','滑铲回能','踩拍加分']
export function routeSigns() {
  return areas.map((name,i)=>{
    const k=new Kit()
    const text=name.split(' · ')[0].replace(/^武汉(?=长江)/,'')+' · '+tips[i]
    k.panel(0,6.47,0,8.1,1.12,label(text,'#082844','#a9fff0'))
    for(const s of [-1,1]) k.box(s*3.75,7.18,0,.07,1.02,.11,0x6cdef4,light)
    const sign=k.bake()
    sign.visible=false
    return sign
  })
}

export function threshold(kind) {
  const k=new Kit(), palace=kind==='palace', bridge=kind==='bridge'
  const stone=palace?0xb9271c:bridge?0x2d496e:0x387473
  const trim=palace?0xffbd44:bridge?0xffecbc:0xaafbc2
  for(const s of [-1,1]) {
    k.box(s*4.74,.47,-20,.21,.9,40,stone)
    k.box(s*4.74,.94,-20,.24,.09,40,trim,light)
    for(let i=0;i<5;i++) {
      const z=-i*8
      const height=bridge?7.8-i*1.55:palace?8:6.9
      k.tube(s*4.75,height/2,z,.22,.27,height,stone)
      k.tube(s*4.75,height-.29,z,.32,.32,.22,trim,light)
      k.panel(s*4.75,height-.25,z,2,3,glow,trim)
      if(palace) {
        k.box(0,7.82,z,9.66,.61,.43,stone)
        for(let j=0;j<8;j++) k.box(s*(.31+j*.57),7.71,z+.25,.35,.35,.19,trim,light,0,0,PI/4)
        k.box(s*4.56,4,z-3.9,.22,7,7.2,0x861512)
        for(let h=1;h<7;h++) k.box(s*4.4,h,z-4,.14,.06,7.8,trim)
      } else if(!bridge||!i) k.beam([s*4.75,height,z],[0,height+1.63,z],.28,.26,stone)
    }
  }
  return k.bake()
}

export function underpass(k,station=false) {
  k.box(0,7.96,-20,18,0.56,40,0x1c273e)
  k.box(0,7.92,0,12.2,1.42,0.55,0x183c54)
  k.panel(0,7.92,0.29,5.2,1.28,label(station?'车站通道':'桥下补给','#0b3646','#97fff1'))
  for(const side of [-1,1]) {
    if(station) for(let j=0;j<8;j++) {
      k.box(side*5.12,3.11,-j*5-2.5,.1,4.4,4.67,0x4a6792,light)
      k.box(side*5.03,1.48,-j*5-2.5,.12,.22,4.76,0xffc855,light)
      k.panel(side*5.01,4.82,-j*5-2.5,3.68,.82,label('出口  ↑  EXIT','#0a5549','#efffff'),0xffffff,-side*PI/2)
    }
    k.box(side*5.53,3.74,-20,0.68,7.48,40,0x203650)
    k.box(side*5.13,1.01,-20,0.12,0.07,40,0x54fcfd,light)
    k.box(side*5.13,0.44,-20,0.12,0.48,40,0x131f36)
    k.box(side*2.85,7.17,-20,0.18,0.09,40,0x7cf9ff,light)
    for(let i=0;i<40;i+=5) {
      k.box(side*2.94,7.49,-i,6,0.36,0.47,0x304366)
      k.box(side*5.1,3.6,-i,0.33,7.2,0.64,0x284461)
      k.box(side*4.91,3.6,-i,0.08,6.6,0.36,0x49faea,light)
      k.beam([side*4.96,5.72,-i],[side*3.35,7.24,-i],0.21,0.34,0x43ebed,light)
      k.box(side*1.84,7.25,-i,1.45,0.09,0.22,0xffdd8c,light)
      k.panel(side*4.87,3.5,-i+0.19,2,8,glow,0x0fabae)
      for(let j=0;j<3;j++) for(const dir of [-1,1]) {
        k.beam([side*5.09,3+dir*0.68,-i-j-1],[side*5.09,3,-i-j-1.62],0.09,0.16,j===0?0xf8fff0:0x43e6d4,light)
      }
    }
  }
}

export function finishLine() {
  const k=new Kit()
  for(const s of [-1,1]) k.box(s*4.7,3.8,0,0.17,7.6,0.34,0xffcf60,light)
  for(let i=0;i<24;i++) for(let j=0;j<3;j++) {
    k.box((i-11.5)*0.4,0.018,j*0.4,0.4,0.013,0.4,(i+j)%2?0xffffff:0x172038,light)
  }
  k.panel(0,7.43,0.34,6.3,1.48,label('终点 · FINISH','#402233','#ffe48b'))
  return k.bake()
}

// Shared by the road shader. Values are mixed into the final sRGB colour.
export function setAccent(accent,id) {
  const color=accents[id]??0
  accent.set(color>>16,(color>>8)&255,color&255).multiplyScalar(1/255)
}

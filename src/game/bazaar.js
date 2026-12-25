import { Kit, light, glow, PI } from './geometry.js'
import { SECTION, mod } from './route.js'
import { streets } from './environment.js'

const gold=0xffbb26, cream=0xfff2b8, red=0xf5412a, dark=0x582238, blue=0x47ebff
const circle=2*PI

// The decorative pieces share vertex colors. Only the soft halo needs
// a second material. The kite can also be drawn without its pickup halo.
export function kite() {
  const k=new Kit()
  for(const s of [-1,1]) {
    k.box(s*0.27,0.11,0,0.56,0.32,0.063,s===1?red:blue,light,0,0,s*0.5)
    k.box(s*0.38,0.15,0.04,0.22,0.31,0.03,gold,light,0,0,s*0.5)
    k.beam([0,-0.04,0],[s*0.33,-0.52,0],0.13,0.05,0x00e2b2,light)
    k.beam([s*0.33,-0.52,0],[s*0.36,-0.7,0],0.055,0.04,red,light)
    k.ball(s*0.11,0.16,0.09,0.06,0.068,0.033,cream,light)
  }
  k.ball(0,0.03,0,0.16,0.31,0.09,dark,light,1)
  k.box(0,0,0.093,0.034,0.51,0.02,cream,light)
  return k.bake()
}

function bowl(k,soup) {
  const color=soup?0xaf4350:0x3686cc
  k.tube(0,-0.08,0,0.52,0.28,0.42,color,light)
  k.ring(0,0.13,0,0.51,0.036,cream,light,PI/2)
  k.ring(0,-0.22,0,0.33,0.027,gold,light,PI/2)
  k.tube(0,0.113,0,0.48,0.48,0.045,soup?0xae5521:0xffcd64,light)
  if(soup) {
    for(const s of [-1,1]) {
      k.box(s*0.26,0.21,-0.17,0.26,0.19,0.23,0x843625,light,0,s*0.4)
      k.tube(s*0.26,0.315,-0.17,0.062,0.063,0.04,cream,light)
      k.tube(s*0.19,0.27,0.19,0.195,0.195,0.076,0xffd5a1,light,12,1.02)
      for(let i=0;i<7;i++) {
        const a=i*circle/7
        k.ball(s*0.19+0.124*Math.cos(a),0.3+0.066*Math.sin(a),0.23-0.106*Math.sin(a),0.033,0.033,0.033,dark,light)
      }
    }
  } else {
    k.ball(-0.04,0.16,0,0.38,0.095,0.32,0xffffff,light,1)
    k.ball(-0.05,0.235,0.03,0.16,0.104,0.16,0xff8b05,light,1)
    k.beam([0.26,0.13,0],[0.6,0.54,0],0.088,0.07,cream,light)
    for(let i=0;i<3;i++) k.box(-0.29+i*0.17,0.42+i%2*0.09,0,0.028,0.19,0.024,0xfff9db,light,0,0,0.21)
  }
}

export function specialModel(kind) {
  const k=new Kit()
  if(kind==='boost') {
    const stripes=[0xff478f,0xffbc32,0xbaff52,blue,0x9b78ff]
    k.box(0,0,0,1.98,0.05,2.9,0x122c51,light)
    for(let i=0;i<5;i++) for(const s of [-1,1]) {
      k.beam([0,0.04,i*0.486-1.23],[s*0.78,0.04,i*0.486-0.89],0.18,0.09,stripes[i],light)
      k.box(s*0.94,0.07,i*0.57-1.14,0.07,0.12,0.51,stripes[i],light)
    }
    k.panel(0,0.07,0,3.2,4.2,glow,blue,0,-PI/2)
    return k.bake()
  }
  if(kind==='egg'||kind==='soup') bowl(k,kind==='soup')
  if(kind==='sesame') {
    k.ball(0,0,0,0.46,0.46,0.46,0xe68c0d,light,2)
    for(let i=0;i<88;i++) {
      const y=(2*i+1)/88-1,a=i*2.4,r=Math.sqrt(1-y*y)
      k.ball(0.461*r*Math.sin(a),0.461*y,0.461*r*Math.cos(a),0.025,0.044,0.024,cream,light,0,0,a,a)
    }
  }
  if(kind==='duck') {
    k.beam([-0.46,-0.48,0],[0.5,0.56,0],0.045,0.045,cream,light,true)
    for(let i=-1;i<=1;i++) {
      k.tube(i*0.213,i*0.23,0,0.215,0.189,0.26,i?0xb53b15:0xe65921,light,9,0.15,0,-0.74)
      k.ring(i*0.213+0.07,i*0.23+0.075,0,0.185,0.028,0xffaf43,light,PI/2,0.74)
      k.box(i*0.213,i*0.23,0.202,0.105,0.045,0.04,red,light,0,0,i)
    }
    k.ring(-0.31,0.32,0,0.145,0.062,red,light,0,0,2.9,2.68)
    k.box(-0.45,0.39,0,0.053,0.13,0.05,0x9ae13c,light)
  }
  if(kind==='mini') {
    k.ring(0,0.425,0,0.117,0.036,red,light)
    k.ball(0,0.13,0,0.338,0.293,0.338,gold,light,1)
    k.tube(0,-0.068,0,0.31,0.456,0.34,gold,light)
    k.ring(0,-0.23,0,0.441,0.038,cream,light,PI/2)
    k.ball(0,-0.31,0,0.115,0.128,0.115,red,light,1)
    for(const s of [-1,1]) k.beam([0,0.015,0.37],[s*0.19,0.145,0.313],0.051,0.05,dark,light)
  }
  if(kind==='gong') {
    k.tube(0,0,0,0.49,0.49,0.1,0xe39525,light,20,PI/2)
    k.ring(0,0,0,0.48,0.047,cream,light)
    k.ring(0,0,0.061,0.265,0.021,dark,light)
    k.ball(0,0,0.072,0.17,0.17,0.085,gold,light,1)
    k.beam([0.54,-0.4,0.17],[0.16,0.19,0.17],0.05,0.05,dark,light)
    k.ball(0.16,0.19,0.17,0.124,0.124,0.124,red,light,1)
  }
  k.panel(0,0,-0.38,2.5,2.5,glow,({mini:0xc46aff,egg:blue,soup:0xff75ad,duck:red,kite:0x39ffc3})[kind]??gold)
  const group=k.bake()
  if(kind==='kite') group.add(kite())
  return group
}

function scenery(id,span) {
  const k=new Kit()
  for(const s of [-1,1]) {
    if(id==='steam') for(let z=0;z<span;z+=9) {
      for(let j=0;j<4;j++) {
        k.tube(s*4.66,0.27+j*0.4,-z,0.69,0.68,0.4,0xbc661a,light)
        k.tube(s*4.66,0.42+j*0.4,-z,0.701,0.7,0.066,cream,light)
      }
      for(let j=0;j<4;j++) k.panel(s*(4.68-0.18*j),1.97+j*0.62,-z,2+j*0.78,2.45,glow,0xeeeaff)
    }
    if(id==='wet') for(let z=0;z<span;z+=5) {
      for(let j=0;j<7;j++) {
        const x=5-j*0.32,y=0.19+Math.sin(j*PI/7)*0.94
        k.beam([s*x,y,-z],[s*(x-0.31),0.19+Math.sin((j+1)*PI/7)*0.94,-z],0.05,0.046,blue,light)
      }
      k.panel(2*s,0.035,-z,7.4,8,glow,0x41bdf7,0,-PI/2)
      for(let j=0;j<6;j++) k.box(s*(0.38+j*0.67),0.021,-z-j*0.45,0.46,0.018,0.06,blue,light)
    }
    if(id==='leaves') for(let j=0;j<154;j++) {
      const a=j*2.4
      const x=s*(3.72+1.77*Math.sin(a)),y=2.78+2.4*Math.cos(a)
      k.ball(x,y,-j*span/154,0.146,0.04,0.082,j%3?gold:0xff6419,light,0,a,j,a)
    }
    if(id==='neon') for(let z=0;z<span;z+=10) {
      k.box(s*4.56,1.42,-z,1.15,2.84,0.8,0x291444,light)
      for(const y of [0.76,2.05]) k.ring(s*4.56,y,0.421-z,0.45,0.067,s>0?blue:0xff52d7,light)
      for(let j=0;j<6;j++) k.box(s*2.21,0.03,-z-j*0.89,4.32,0.04,0.082,j%2?blue:0xff52d7,light)
    }
  }
  const group=k.bake()
  group.visible=false
  return group
}

export class StreetShow {
  constructor(scene) {
    this.sets={}
    for(const {id,end,start} of streets) this.sets[id]??=scenery(id,end-start)
    const k=new Kit()
    k.ring(0,0,0,1,0.052,gold,light,PI/2)
    k.ring(0,0.024,0,0.82,0.017,cream,light,PI/2)
    this.wave=k.bake()
    this.sail=kite()
    scene.add(...Object.values(this.sets),this.sail,this.wave)
  }
  update(p,time,menu) {
    const offset=mod(p.distance,SECTION)
    const {start}=streets[p.area]
    for(const id in this.sets) {
      const group=this.sets[id]
      group.visible=!menu&&(p.street===id||p.preview?.id===id)
      if(!group.visible) continue
      group.position.z=offset-start
      if(id==='leaves') group.position.x=1.2*Math.sin(time*2.4)
      if(id==='neon') group.scale.y=p.onBeat?1.33:0.91
      if(id==='steam') group.scale.y=1+0.054*Math.sin(time*4)
    }
    this.sail.visible=!menu&&p.flight>0
    this.sail.position.set(p.x,p.y+2.61,0.1)
    this.sail.scale.setScalar(1.73)
    this.sail.rotation.set(-0.37,0,Math.sin(time*5)*0.17)
    this.wave.visible=!menu&&p.wave>0
    this.wave.position.set(p.x,0.11,-32*(1-p.wave*2))
    this.wave.scale.setScalar(1+4.2*(1-p.wave*2))
  }
}

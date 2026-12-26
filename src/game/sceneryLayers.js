import * as T from 'three'
import { Kit, PI, light, random, glow, paintedMetal } from './geometry.js'
import { decals } from './textures.js'
import { SECTION, TILE, mod, indoors, sectionAt } from './route.js'

const hues=[0xffc56e,0x69f7ff,0xffac55,0xff69cf,0x7bf7ff,0xf2ce82,0xffac43,0x88ffc6,0xfcdb85,0xffda75,0x80ffff,0xfe79df]
const runes=[0x83ffb0,0xff7532,0x70ddff,0xffcb59,0xffffd1,0x48ffe0,0xbb8cff,0xfebc54]
const sides=[-1,1]

export function layout(seed,index) {
  const roll=random(seed^Math.imul(index+7,0x5bd1e995))
  return Array.from({length:3},()=>Math.floor(roll()*3))
}

// Each attachment has its own local origin. Scenery recycles five mounts
// and shares the geometry of a finite set of socket pieces across all laps.
function fixture(id,ruins,slot,choice) {
  const k=new Kit(), tint=(ruins?runes:hues)[id], dark=ruins?0x413344:0x284260
  if(slot===2) {
    if(choice===0) {
      for(const s of sides) for(let j=0;j<7;j++) {
        const x=s*(j*.71+.35), y=7.38+x*x*.05
        k.beam([x-.38,y-s*.09,0],[x+.38,y+s*.09,0],.044,.044,dark)
        k.ball(x,y-.17,0,.095,.175,.1,j%2?tint:0xffe89c,light)
      }
    } else if(choice===1) {
      for(const s of sides) {
        k.beam([s*5,6.87,0],[0,8.25,0],.21,.28,dark)
        k.beam([s*5,6.76,.13],[0,8.14,.13],.045,.07,tint,light)
      }
      k.ring(0,7.53,0,.61,.068,tint,light)
      k.box(0,7.53,0,.6,.6,.16,tint,light,0,0,PI/4)
    } else for(const s of sides) for(let j=0;j<3;j++) {
      k.beam([s*4.76,5.85,-j],[s*3.32,7.59,-j],.15,.22,dark)
      k.box(s*3.57,7.36,-j,.11,.66,.14,tint,light,0,0,-s*.68)
    }
  } else if(ruins) {
    k.tube(0,.74,0,.38,.56,1.48,dark,undefined,6)
    if(!choice) {
      for(let j=-1;j<=1;j++) k.tube(j*.28,2,0,.01,.34,2.7-Math.abs(j),tint,light,5,0,0,-j*.28)
    } else if(choice===1) {
      k.ring(0,2.61,0,1,.15,dark)
      k.ring(0,2.61,.14,.84,.038,tint,light)
      k.box(0,2.61,0,.85,.85,.47,tint,light,0,0,PI/4)
    } else {
      for(let j=0;j<5;j++) k.box(0,1.54+j*.57,0,.78,.46,.73,j%2?tint:dark,j%2?light:undefined,0,j*.56)
    }
    k.panel(0,2.33,.14,2.88,3.4,glow,tint)
  } else if(!choice) {
    k.tube(0,1.62,0,.07,.13,3.24,dark)
    for(let j=0;j<3;j++) {
      k.box(0,3.22+j*.4,0,.82,.27,.22,j%2?dark:tint,j%2?undefined:light)
      k.box(0,3.22+j*.4,.13,.47,.04,.035,0xfffaf3,light)
    }
  } else if(choice===1) {
    k.box(0,.54,0,.97,1.08,.86,dark)
    for(let j=0;j<6;j++) k.ball(Math.sin(j)*.34,1.42+j*.12,Math.cos(j)*.26,.39,.5,.4,j%2?0x278671:0x79b262)
    k.box(0,.8,.45,.83,.061,.08,tint,light)
  } else {
    k.tube(0,2.45,0,.035,.092,4.9,dark)
    for(let j=0;j<3;j++) {
      k.ball(0,4.34-j*.73,0,.29,.36,.27,j%2?tint:0xf34b29,light)
      k.box(0,4-j*.73,0,.22,.06,.23,0xffd35c)
    }
  }
  return k.bake()
}

function pavementMarks(id) {
  const k=new Kit()
  const pool=id===0?[0,1,4]:id===1?[3,2,0]:id===2?[4,5,6]:[2,5,6]
  pool.forEach((n,i)=>{
    const w=[1.22,8.3,1.7,1.42,2.6,1.64,2.61][n]
    k.panel(n===1?0:(i%2?1:-1)*(n===0?1.38:3.24),.022,-7-i*12,w,n===3?6:2.75,decals[n],0xffffff,0,-PI/2)
  })
  return k.bake()
}

function flight() {
  const k=new Kit()
  for(let i=0;i<7;i++) for(const s of sides) {
    const x=(i%2?1:-1)*i*.74,y=Math.cos(i)*.58
    k.beam([x,y,-i],[x+s*.42,y+.19,-i],.089,.13,0xfff8ee)
    k.beam([x+s*.42,y+.19,-i],[x+s*.73,y+.08,-i],.061,.12,0xd5deff)
  }
  return k.bake()
}
function train() {
  const k=new Kit(paintedMetal)
  for(let i=0;i<4;i++) {
    k.box(i*7,0,0,6.84,1.55,1.8,0xd7e6f8)
    k.box(i*7,-.51,1,6.84,.19,.18,0x268af1,light)
    for(let j=-2;j<=2;j++) k.box(i*7+j*1.3,.18,.93,1.07,.66,.08,0xffd17f,light)
  }
  k.box(10,-1.25,0,151,.52,2,0x42436c)
  return k.bake()
}

function horizon(ruins) {
  const k=new Kit(), rng=random(318)
  for(let i=0;i<31;i++) {
    const x=(i-15)*5.4,h=5+rng()*35
    if(ruins) k.tube(x,h/2-10,0,.25,9,h,0x54497c,undefined,5)
    else {
      k.box(x,h/2-7,0,4.65,h,6,0x4a5678)
      for(let j=0;j<h-8;j+=3) k.box(x,j-3,3.1,3,.31,.14,0xffba7b,light)
    }
  }
  return k.bake()
}
function skyObjects(ruins) {
  const k=new Kit()
  for(const s of sides) for(let i=0;i<6;i++) {
    const x=s*(5+i*2.2), y=6+Math.sin(i*5)*3
    if(ruins) {
      k.ball(x,y,-i*3,1.6,1.01,1.4,0x584472)
      k.ring(x,y,-i*3,1.85,.055,0xf8a9ff,light,PI/2)
    } else {
      k.ball(x,y,-i*3,.68,.95,.68,i%2?0xf85fa2:0xffbf44,light,1)
      k.beam([x,y,-i*3],[x,y-3,-i*3],.024,.024,0xffd377)
    }
  }
  return k.bake()
}

export class SceneryLayers {
  constructor(scene) {
    this.cache=new Map()
    this.mounts=Array.from({length:5},()=>new T.Group())
    this.horizons=[horizon(false),horizon(true)]
    this.festival=[skyObjects(false),skyObjects(true)]
    this.flock=flight()
    this.train=train()
    const burst=new Kit()
    for(let i=0;i<15;i++) {
      const a=i*PI*2/15,x=Math.cos(a),y=Math.sin(a)
      burst.beam([x*1.6,y*1.6,0],[x*3.2,y*3.2,0],.09,.099,i%2?0xff73ae:0xffdc65,light)
    }
    this.firework=burst.bake()
    const plume=new Kit(), lights=new Kit()
    for(let i=0;i<16;i++) {
      const x=(i%2?1:-1)*(6+i*.91)
      plume.tube(x,4,-i,0,.42,9+i%4*4,i%2?0xff5724:0xffc847,light,6,0,0,Math.sin(i)*.16)
      lights.box(x,i*.84,-i,.47,.72,.48,0xff8a3c,light)
      lights.panel(x,i*.84,-i,2.4,2.4,glow,0xffc053)
    }
    this.plume=plume.bake()
    this.lights=lights.bake()
    scene.add(...this.mounts,...this.horizons,...this.festival,this.firework,this.plume,this.lights,this.train,this.flock)
  }
  part(key,make) {
    if(!this.cache.has(key)) this.cache.set(key,make())
    return this.cache.get(key).clone()
  }
  update(p,distance,t,menu) {
    const {ruins,seed,route}=p, first=Math.floor(distance/TILE)-1
    for(let i=first;i<=first+4;i++) {
      const group=this.mounts[mod(i,5)]
      const area=menu?(ruins?p.area:1):sectionAt(Math.max(0,i*TILE),route)
      group.visible=ruins||mod(i,5)!==4
      if(!group.visible) continue
      group.position.z=distance-i*TILE
      const key=[seed,i,area,ruins].join('/')
      if(group.userData.key===key) continue
      group.clear()
      group.userData.key=key
      const choices=layout(seed,i)
      choices.forEach((choice,slot)=>{
        const piece=this.part([area,ruins,slot===2,choice].join('/'),()=>fixture(area,ruins,slot,choice))
        const x=ruins?4.95:indoors(area)?4.61:4.91
        piece.position.set(slot===2?0:slot?x:-x,0,-7-slot*10-choice*2.2)
        group.add(piece)
      })
      if(!ruins&&!indoors(area)) {
        const style=area>=7?2+choices[0]%2:area===1?1:choices[0]%2
        group.add(this.part('decals'+style,()=>pavementMarks(style)))
      }
    }
    const lap=!menu&&!p.lap&&distance>=p.finish
    const open=ruins||(!indoors(p.area)&&p.zone!=='rest')
    for(const i of [0,1]) {
      const active=i===Number(ruins)&&open
      const back=this.horizons[i], festival=this.festival[i]
      back.visible=active
      // The near layer is fixed to the track, the skyline travels at 8%,
      // and the middle layer passes at 35% of the player's pace.
      back.position.set(-p.x*.08,0,-155+mod(distance*.08,24))
      festival.visible=active&&lap
      festival.position.set(-p.x*.35,mod(distance*.14,23)-4,-66+mod(distance*.35,42))
    }
    this.flock.visible=!ruins&&open&&mod(distance,280)<64
    this.flock.position.set(mod(distance,280)*.4-14,5.4+Math.sin(t*2),-26+mod(distance,280)*.47)
    this.flock.rotation.z=.18*Math.sin(t*7)
    this.train.visible=!ruins&&open&&[0,1,3,11].includes(p.area)
    this.train.position.set(44-mod(distance*1.6,110),10,-74+mod(distance*.35,34))
    this.lights.visible=!ruins&&open&&[0,2,7,9].includes(p.area)
    this.lights.position.set(0,mod(t*1.7,16),-58+mod(distance*.35,39))
    this.plume.visible=ruins&&p.area===1
    this.plume.position.z=-56+mod(distance*.35,36)
    this.plume.scale.y=.48+.39*Math.sin(t*3)
    this.firework.visible=lap&&!ruins&&open
    const f=t*.71%1
    this.firework.position.set(10*Math.sin(Math.floor(t*.71)*4),12+f*4,-31)
    this.firework.scale.setScalar(Math.sin(PI*f)*2.1)
  }
}

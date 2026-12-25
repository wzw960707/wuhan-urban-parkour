import * as T from 'three'
import { Kit, light, glow, shade, PI, mapped, canvas } from './geometry.js'
import { label, font } from './textures.js'
import { hazard } from './bridge.js'
import { LANE } from './route.js'

const dark=0x12172a, silver=0xaabaca, sunny=0xffbf12, white=0xfff6e4
function shadow(k,w,d) {
  k.panel(0,0.047,0,w,d,shade,0x0c0e1b,0,-PI/2)
}
function barrier() {
  const k=new Kit()
  shadow(k,3.15,1.83)
  for(const s of [-1,1]) {
    k.box(s*0.85,0.091,0,0.43,0.182,0.93,dark)
    k.box(s*0.85,0.65,0,0.14,1.2,0.14,sunny)
    k.tube(s*0.85,1.33,0,0.09,0.11,0.2,0xff5815,light)
    k.panel(s*0.85,1.35,0.15,1.1,1.05,glow,0xff5319)
  }
  k.box(0,0.76,0,2.13,0.85,0.274,0xff8618)
  k.panel(0,0.74,0.144,2.1,0.65,hazard)
  k.box(0,0.36,0.15,1.95,0.09,0.05,white,light)
  return k.bake()
}
function lowGate() {
  const k=new Kit()
  shadow(k,3.7,1.65)
  for(const s of [-1,1]) {
    k.box(s*1.13,1.54,0,0.164,3.08,0.31,0xd94416)
    k.box(s*1.13,0.107,0,0.274,0.21,0.89,dark)
    for(let i=0;i<5;i++) k.box(s*1.13,0.4+i*0.55,0,0.176,0.23,0.32,white)
    k.box(s*1.13,3.12,0,0.22,0.17,0.29,0xff4814,light)
    k.panel(s*1.13,3.15,0.18,1.4,1.33,glow,0xff4015)
  }
  k.box(0,2.19,0,2.28,1.58,0.292,0xd94812)
  k.panel(0,1.58,0.159,2.29,0.34,hazard)
  k.panel(0,2.645,0.159,2.14,0.57,label('限高滑行','#991820','#fff2a8'))
  for(const i of [-1,0,1]) for(const s of [-1,1]) k.beam([0.66*i,1.84,0.174],[0.66*i+s*0.24,2.17,0.174],0.118,0.055,white,light)
  return k.bake()
}
function bikes() {
  const k=new Kit()
  shadow(k,3.1,2.77)
  for(let i=0;i<3;i++) {
    const x=i===1?-0.21:0.11, z=(i-1)*0.47, color=i===1?0x14ccff:0xffca0e
    const from=[x-0.53,0.35,z],to=[x+0.53,0.35,z],crank=[x-0.09,0.32,z]
    const seat=[x-0.23,0.83,z], front=[x+0.44,0.83,z]
    for(const p of [from,to]) {
      k.ring(...p,0.317,0.04,dark)
      k.ring(...p,0.275,0.027,color)
      for(let j=0;j<4;j++) {
        const a=j*PI/4,dx=0.28*Math.cos(a),dy=0.28*Math.sin(a)
        k.beam([p[0]-dx,0.35-dy,z],[p[0]+dx,0.35+dy,z],0.01,0.015,silver)
      }
    }
    for(const [a,b] of [[from,seat],[from,crank],[crank,seat],[seat,front],[crank,front],[front,to]]) k.beam(a,b,0.067,0.066,color)
    k.box(x-0.225,0.91,z,0.302,0.097,0.18,dark)
    k.box(x+0.427,0.931,z,0.05,0.26,0.064,silver)
    k.box(x+0.427,1.05,z,0.128,0.068,0.38,dark)
    k.box(x+0.642,0.797,z,0.276,0.23,0.254,color)
    for(let n=0;n<3;n++) k.box(x+0.642,0.749+0.053*n,z+0.13,0.22,0.027,0.018,dark)
  }
  return k.bake()
}
function vehicle(bus) {
  const k=new Kit()
  const l=bus?3.55:2.04, color=bus?0x277cbe:0x36dba2, w=bus?1.13:1.01
  shadow(k,3.6,l*2+2.62)
  k.box(0,0.788,0,w*2,0.96,l*2,color)
  k.box(0,0.47,0,w*2+0.03,0.227,l*2+0.08,white)
  k.box(0,0.717,l+0.06,0.74,0.25,0.09,dark)
  k.box(0,0.725,l+0.115,0.43,0.143,0.087,0xffb721)
  const front=bus?l:l-0.886, top=bus?3.37:1.87
  k.box(0,(top+1.19)/2,0,2*w-0.12,top-1.19,front*2,0x1e2e49)
  k.box(0,top,0,2*w,0.15,front*2+0.07,white)
  if(bus) {
    k.panel(0,3.02,l+0.017,1.92,0.47,label('江城公交','#171530','#ffc64c'))
    k.box(0,1.74,l+0.012,2.05,0.07,0.028,silver)
  } else {
    k.box(0,2.07,0,0.79,0.289,0.47,white,light)
    k.panel(0,2.08,0.244,0.72,0.25,label('出租','#0b7062','#f2ffdd'))
  }
  for(const s of [-1,1]) {
    k.box(s*w,1.1,0,0.047,0.141,l*2,white)
    k.box(s*(w-0.07),0.96,l+0.043,0.34,0.228,0.112,0xfff5cb,light)
    k.panel(s*(w-0.11),0.96,l+0.12,2.57,1.65,glow,0xffda8d)
    k.panel(s*0.69,0.025,l+1.44,1.42,5.32,glow,0xb99a72,0,-PI/2)
    k.box(s*0.776,0.94,-l-0.043,0.41,0.294,0.12,0xff2112,light)
    k.panel(s*0.78,0.97,-l-0.117,1.57,1.08,glow,0xff2d12,0,PI)
    k.box(s*(w+0.06),1.56,front-0.11,0.22,0.25,0.24,dark)
    for(let i=0;i<=(bus?5:2);i++) k.box(s*(w-0.068),(top+1.13)/2,front-2*front*i/(bus?5:2),0.126,top-1.13,0.093,white)
    for(const t of [-1,1]) {
      k.tube(s*w,0.39,t*l*0.639,0.39,0.39,0.12,dark,undefined,12,0,0,PI/2)
      k.tube(s*(w+0.079),0.39,t*l*0.639,0.22,0.22,0.06,silver,undefined,12,0,0,PI/2)
    }
  }
  return k.bake()
}
// A stamped, bevelled face is much cheaper than two torus meshes on every
// coin. All coins share three batches even during a full three-lane shower.
function coin() {
  const face=mapped(canvas(128,128,c=>{
    const metal=c.createLinearGradient(25,0,100,128)
    ;['#fffbc3','#ffec60','#ffa00b','#ffd943','#ff8809'].forEach((col,i)=>metal.addColorStop(i/4,col))
    c.translate(64,64)
    c.fillStyle=metal
    c.beginPath();c.arc(0,0,63,0,PI*2);c.fill()
    c.strokeStyle='#c46a0c';c.lineWidth=4
    c.beginPath();c.arc(0,0,50,0,PI*2);c.stroke()
    c.strokeStyle='#fff6a1';c.lineWidth=3
    c.beginPath();c.arc(0,0,46,0,PI*2);c.stroke()
    c.rotate(PI/4)
    c.fillStyle='#b8580b';c.fillRect(-19,-19,41,41)
    c.strokeStyle='#fffaca';c.lineWidth=8;c.strokeRect(-19,-19,38,38)
    c.fillStyle='#fff4a6'
    for(let i=0;i<4;i++) {c.rotate(PI/2);c.fillRect(29,-3,8,6)}
  }),{alphaTest:0.55})
  const k=new Kit()
  k.tube(0,0,0,0.32,0.32,0.094,0xd67409,light,16,PI/2)
  for(const side of [-1,1]) k.panel(0,0,side*0.05,0.66,0.66,face,0xffffff,side===1?0:PI)
  k.panel(0,0,-0.06,1.42,1.42,glow,0xc3790e)
  return k.bake()
}
function pickup(type) {
  const k=new Kit()
  if(type==='bowl') {
    k.tube(0,-0.079,0,0.461,0.26,0.45,0xe93712,light)
    k.tube(0,-0.284,0,0.29,0.3,0.084,white,light)
    k.ring(0,0.151,0,0.45,0.043,white,light,PI/2)
    k.ball(0,0.159,0,0.39,0.144,0.39,0xff8b10,light,1)
    for(let i=0;i<6;i++) k.ring(0,0.178,i*0.051-0.11,0.25,0.026,0xffcf36,light,1.2,i*0.22)
    for(const x of [0.07,0.169]) k.beam([0.03,0.13,0],[x+0.39,0.69,0],0.032,0.029,0x79231c)
    for(let i=-1;i<=1;i++) for(let j=0;j<5;j++) k.beam([i*0.13+0.033*Math.sin(j*1.6),0.35+j*0.071,0],[i*0.13+0.033*Math.sin((j+1)*1.6),0.421+j*0.071,0],0.021,0.021,white,light)
    k.panel(0,0,0.4,1.99,1.97,glow,0xf9811a)
  } else if(type==='magnet') {
    k.ring(0,-0.071,0,0.31,0.135,0xff3644,light,0,0,PI,PI,16)
    for(const s of [-1,1]) {
      k.box(s*0.31,0.072,0,0.269,0.34,0.26,0xff3644,light)
      k.box(s*0.31,0.303,0,0.269,0.174,0.26,white,light)
    }
    k.panel(0,0,0.17,1.94,1.92,glow,0x435ee1)
  } else {
    const face=mapped(canvas(192,192,c=>{
      c.fillStyle='#6639cf';c.fillRect(0,0,192,192)
      c.strokeStyle='#f7d9ff';c.lineWidth=9;c.strokeRect(9,9,174,174)
      c.fillStyle='white';c.font='900 96px '+font;c.textAlign='center';c.fillText('×2',96,137)
    }))
    k.box(0,0,0,0.78,0.78,0.18,0xb458ff,light)
    k.panel(0,0,0.1,0.78,0.78,face)
    k.panel(0,0,0.15,1.94,1.94,glow,0x9d35ef)
  }
  return k.bake()
}

// The simulation owns collision state. Here only the visible models are pooled.
export class Props {
  constructor(scene) {
    this.scene=scene
    this.templates={ barrier:barrier(), low:lowGate(), bikes:bikes(), taxi:vehicle(false), bus:vehicle(true),
      bowl:pickup('bowl'),magnet:pickup('magnet'),double:pickup('double') }
    this.transform=new T.Object3D()
    this.coins=coin().children.map(({geometry,material})=>{
      // 102 m visible, at most three coins per two metres plus a magnet trail.
      const batch=new T.InstancedMesh(geometry,material,192)
      batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
      batch.frustumCulled=false
      scene.add(batch)
      return batch
    })
    this.used=new Map()
    this.free=Object.fromEntries(Object.keys(this.templates).map(k=>[k,[]]))
  }
  update(items,distance,time,playerX=0) {
    const turn=this.transform
    let count=0
    for(const model of this.used.values()) model.visible=false
    for(const item of items) {
      const dz=item.z-distance
      if(item.gone||dz>=93||dz<=-9) continue
      const x=item.lane*LANE, phase=time*3+item.z*0.09
      if(item.kind==='coin') {
        turn.position.set(x,item.y+Math.sin(phase)*0.061,-dz)
        turn.rotation.y=Math.sin(phase+item.lane*0.3)*1.05
        turn.updateMatrix()
        for(const batch of this.coins) batch.setMatrixAt(count,turn.matrix)
        count++
        continue
      }
      // Once cleared, a gate or vehicle must never pass between the camera
      // and the runner. The simulation still owns its full collision volume.
      if(!item.pickup&&dz < -item.length-0.27&&Math.abs(x-playerX)<1.48) continue
      let model=this.used.get(item)
      if(!model) {
        model=this.free[item.kind].pop()??this.templates[item.kind].clone()
        this.used.set(item,model)
        this.scene.add(model)
      }
      model.visible=true
      model.position.set(x,item.y,-dz)
      if(item.pickup) {
        model.rotation.y=Math.sin(phase)*0.52
        model.position.y+=Math.sin(phase)*0.122
      }
    }
    for(const batch of this.coins) {
      batch.count=count
      batch.visible=count>0
      if(count) batch.instanceMatrix.needsUpdate=true
    }
    for(const [item,model] of this.used) {
      if(model.visible) continue
      this.scene.remove(model)
      this.used.delete(item)
      this.free[item.kind].push(model)
    }
  }
}

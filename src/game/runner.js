import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { Kit, light, PI, shade, random } from './geometry.js'

const red=0xff3513, hot=0xff5618, darkRed=0x9b231e, white=0xfff4dc
const fabric=0x182039, leather=0x101527, cloth=0x2a344e, seam=0x535a71, skin=0xda7950, hair=0x211625
function rounded(k,x,y,z,w,h,d,r,c,rz=0,rx=0) {
  k.shape(new RoundedBoxGeometry(w,h,d,2,r),x,y,z,1,1,1,c,undefined,rx,0,rz)
}
function pivot(parent,x,y,z,k) {
  const group=k ? k.bake() : new T.Group()
  group.position.set(x,y,z)
  parent.add(group)
  return group
}
function head() {
  const k=new Kit()
  k.tube(0,0,0,0.091,0.098,0.24,skin)
  rounded(k,0,0.178,-0.024,0.296,0.33,0.292,0.105,skin)
  k.ball(0,0.279,0.012,0.208,0.204,0.216,hair,undefined,2)
  k.ball(0,0.177,0.097,0.174,0.13,0.103,hair,undefined,1)
  const rand=random(535)
  for(let i=0;i<28;i++) {
    const angle=rand()*PI*2
    const r=0.035+rand()*0.136
    const x=Math.sin(angle)*r,z=Math.cos(angle)*r
    k.ball(x,0.41-r*0.54+rand()*0.04,z,0.073,0.105+rand()*0.047,0.069,
      [0x19131c,0x2e1e26,0x352433,0x241827][i%4],undefined,0,0.3+z*4,0,0.35-x*3)
  }
  // Over-ear headphones with a narrow illuminated ring.
  for(const s of [-1,1]) {
    k.tube(s*0.177,0.205,0,0.085,0.085,0.091,leather,undefined,16,0,0,PI/2)
    k.tube(s*0.228,0.205,0,0.067,0.067,0.018,red,undefined,16,0,0,PI/2)
    k.tube(s*0.24,0.205,0,0.049,0.049,0.019,cloth,undefined,16,0,0,PI/2)
  }
  k.ring(0,0.238,0,0.21,0.023,leather,undefined,0,0,0,PI)
  return k
}
function jacket(red,hot,darkRed) {
  const k=new Kit()
  rounded(k,0,0.062,0,0.432,0.26,0.32,0.084,fabric)
  rounded(k,0,0.306,0,0.483,0.494,0.335,0.115,red)
  k.ball(0,0.455,0,0.32,0.213,0.195,hot,undefined,2)
  rounded(k,0,0.12,0,0.5,0.103,0.37,0.042,darkRed)
  rounded(k,0,0.147,0,0.513,0.036,0.378,0.014,hot)
  for(const s of [-1,1]) {
    k.beam([s*0.195,0.55,-0.13],[s*0.212,0.17,-0.11],0.071,0.081,leather)
    k.beam([s*0.2,0.55,0.15],[s*0.197,0.148,0.104],0.051,0.095,leather)
    rounded(k,s*0.233,0.26,0.125,0.052,0.115,0.099,0.018,seam)
  }
  // Hood folds over the shoulder straps.
  k.ball(0,0.596,0.105,0.305,0.143,0.219,darkRed,undefined,2)
  k.ball(0,0.638,0.094,0.29,0.114,0.231,red,undefined,2)
  k.ball(0,0.675,0.033,0.269,0.081,0.196,hot,undefined,2)
  // Two zip compartments, piping, reflective chevron and loose pulls.
  rounded(k,0,0.318,0.244,0.406,0.488,0.216,0.078,leather)
  rounded(k,0,0.345,0.285,0.382,0.432,0.16,0.062,seam)
  rounded(k,0,0.343,0.301,0.378,0.43,0.156,0.061,cloth)
  rounded(k,0,0.213,0.333,0.346,0.181,0.124,0.041,leather)
  k.box(0,0.255,0.399,0.275,0.011,0.012,0x989099)
  for(const s of [-1,1]) {
    k.beam([s*0.133,0.312,0.379],[s*0.155,0.459,0.37],0.015,0.02,seam)
    k.box(s*0.118,0.168,0.398,0.027,0.044,0.013,cloth)
    k.box(s*0.203,0.304,0.31,0.025,0.141,0.046,leather)
    k.box(s*0.205,0.309,0.318,0.028,0.044,0.052,red)
  }
  for(let i=0;i<2;i++) {
    const y=0.371+i*0.061
    for(const s of [-1,1]) k.beam([s*0.076,y-0.02,0.388],[0,y+0.017,0.388],0.028,0.012,i?white:hot,light)
  }
  k.box(-0.097,0.222,0.407,0.019,0.069,0.01,hot,undefined,0,0,-0.24)
  k.box(0,0.172,0.405,0.091,0.035,0.012,red)
  k.box(0,0.172,0.414,0.057,0.008,0.007,white)
  return k
}
function arm(torso,s) {
  const k=new Kit()
  k.ball(0,-0.032,0,0.121,0.151,0.121,hot,undefined,2)
  k.tube(0,-0.178,0,0.113,0.092,0.295,red)
  for(const y of [-0.115,-0.17]) k.tube(0,y,0,0.118,0.116,0.029,white)
  k.ball(0,-0.309,0,0.098,0.104,0.099,darkRed,undefined,1)
  const upper=pivot(torso,s*0.28,0.515,0,k)
  k.tube(0,-0.134,0,0.107,0.073,0.288,red)
  k.tube(0,-0.212,0,0.086,0.082,0.059,darkRed)
  k.tube(0,-0.27,0,0.078,0.076,0.04,fabric)
  k.tube(0,-0.306,0,0.057,0.054,0.058,skin)
  rounded(k,0,-0.385,0,0.115,0.153,0.135,0.046,leather)
  rounded(k,-s*0.054,-0.361,-0.036,0.057,0.088,0.066,0.024,skin)
  k.box(0,-0.345,0.068,0.072,0.019,0.01,hot)
  const lower=pivot(upper,0,-0.311,0,k)
  return {upper,lower}
}
function leg(root,s) {
  const k=new Kit()
  k.tube(0,-0.193,0,0.139,0.105,0.418,fabric)
  k.ball(0,-0.422,0,0.106,0.115,0.105,fabric,undefined,1)
  rounded(k,s*0.112,-0.209,0,0.076,0.196,0.185,0.024,cloth)
  k.box(s*0.145,-0.164,0,0.02,0.042,0.184,leather)
  k.box(s*0.117,-0.19,0.098,0.037,0.071,0.009,hot)
  const hip=pivot(root,s*0.129,0,0,k)
  k.tube(0,-0.172,0,0.107,0.075,0.355,fabric)
  k.ball(0,-0.138,0.016,0.103,0.2,0.106,cloth,undefined,1)
  k.tube(0,-0.296,0,0.094,0.081,0.086,leather)
  k.tube(0,-0.331,0,0.085,0.085,0.024,white)
  k.tube(0,-0.38,0,0.067,0.058,0.095,white)
  k.tube(0,-0.369,0,0.068,0.067,0.017,red)
  const knee=pivot(hip,0,-0.434,0,k)
  rounded(k,0,-0.077,-0.063,0.183,0.073,0.351,0.031,white)
  rounded(k,0,-0.018,-0.06,0.177,0.104,0.33,0.041,red)
  rounded(k,0,0.018,0,0.17,0.108,0.196,0.029,leather)
  k.box(0,-0.02,0.106,0.11,0.064,0.024,hot)
  k.box(0,0.014,0.106,0.062,0.033,0.022,white)
  for(let i=0;i<4;i++) k.box(0,-0.116,0.042-i*0.073,0.143,0.008,0.04,i%3?0xb8361a:leather)
  for(const d of [-1,1]) k.box(d*0.085,-0.009,-0.095,0.017,0.033,0.141,white,undefined,-0.39)
  const ankle=pivot(knee,0,-0.42,0,k)
  return {hip,knee,ankle}
}

export class Runner {
  constructor(scene) {
    this.group=pivot(scene,0,0,0)
    this.pelvis=pivot(this.group,0,1,0)
    this.torso=pivot(this.pelvis,0,0,0)
    this.outfits={}
    for(const [id,palette] of Object.entries({runner:[red,hot,darkRed],guard:[0x197cec,0x49fcff,0x12246f],
      courier:[0x00ba85,0x9aff6c,0x126357],neon:[0xac32ff,0xffdc33,0x45167e]})) {
      this.outfits[id]=pivot(this.torso,0,0,0,jacket(...palette))
    }
    this.boards={}
    for(const [id,color] of Object.entries({wave:0x26eafc,crane:0xffce42})) {
      const deck=new Kit()
      rounded(deck,0,0.12,0,0.52,0.09,1.48,0.04,color)
      for(const side of [-1,1]) {
        deck.box(side*0.21,0.1,0,0.05,0.06,1.45,color,light)
        for(const end of [-1,1]) deck.tube(side*0.21,0.07,end*0.52,0.065,0.065,0.083,leather,undefined,10,0,0,PI/2)
      }
      this.boards[id]=pivot(this.group,0,0,0,deck)
    }
    this.head=pivot(this.torso,0,0.627,-0.028,head())
    this.arms=[-1,1].map(s=>arm(this.torso,s))
    this.legs=[-1,1].map(s=>leg(this.pelvis,s))
    this.shadow=new Kit().panel(0,0.04,0,1.6,2.05,shade,0x0a0813,0,-PI/2)
      .panel(0.25,0.037,0.96,1.06,3.51,shade,0x15101e,0,-PI/2,-0.21).bake()
    scene.add(this.shadow)
    this.phase=0
    this.slide=0
    this.jump=0
  }
  update(p,dt) {
    const damp=(a,b,f)=>T.MathUtils.damp(a,b,f,dt)
    this.phase+=dt*(p.dash>0?17.5:12.6+0.085*(p.speed-13))*(p.y>0?0.36:1)
    const phase=this.phase
    const wave=Math.sin(phase),stride=Math.cos(phase)
    const outfit=p.gear.skin==='classic'?p.gear.hero:p.gear.skin
    for(const id in this.outfits) this.outfits[id].visible=id===outfit
    for(const id in this.boards) this.boards[id].visible=id===p.gear.board
    const riding=p.gear.board!=='shoes'
    this.slide=damp(this.slide,p.slide>0?1:0,23)
    this.jump=damp(this.jump,p.y>0?1:0,16)
    const j=this.jump, s=this.slide, d=p.dash>0?1:0
    const pose=(run,air,slide)=>T.MathUtils.lerp(T.MathUtils.lerp(run,air,j),slide,s)
    const turn=T.MathUtils.clamp((p.lane*2.65-p.x)*0.38,-0.44,0.44)
    this.group.position.set(p.x,p.y,0)
    this.group.rotation.z=damp(this.group.rotation.z,-turn,12)
    this.group.rotation.y=damp(this.group.rotation.y,-turn*0.74,10)
    this.group.visible=p.grace<=0 || (Math.floor(p.grace*12)%3!==0)
    this.pelvis.position.y=pose(riding?1.02:0.89+0.084*wave*wave,0.911,0.216)-p.land*0.14
    this.pelvis.rotation.x=p.flip>0 ? -PI*2*(1-p.flip/0.5) : 0
    this.torso.rotation.set(pose(-0.21-d*0.26,-0.37,1.02)-p.land*0.22,wave*0.18*(1-s),-stride*0.046)
    this.head.rotation.set(0.13+0.1*d, -wave*0.08,0)
    for(let i=0;i<2;i++) {
      const side=i*2-1, f=side*wave, t=side*stride
      const {upper,lower}=this.arms[i]
      upper.rotation.set(pose(-0.37-0.96*f-0.39*d,-0.29-side*0.96,-1.64),0,
        side*pose(0.23+0.096*t,0.61,0.36))
      lower.rotation.x=pose(1.32+0.15*f,1.06,0.22)
      const {hip,knee,ankle}=this.legs[i]
      const lift=(1+f)/2
      const flex=0.42+0.63*(1+t)+0.38*Math.max(0,-f)
      hip.rotation.set(pose(riding?0.31+side*0.25:0.27+0.8*f,0.57+side*0.83,1.45+i*0.69)+p.land*0.5,0,side*pose(0.078,0.15,0.17))
      knee.rotation.x=pose(riding?-0.62:-flex,-1.48+0.24*side,-0.1-i*1.23)-0.6*p.land
      ankle.rotation.x=pose(-0.11-lift*0.31+0.3*t,0.08,0.1)
    }
    this.shadow.position.x=p.x
    this.shadow.scale.setScalar(1/(1+p.y*0.19))
  }
}

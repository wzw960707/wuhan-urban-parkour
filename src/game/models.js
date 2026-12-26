import { body, wheel, fascia } from './vehicles.js'
import { heroAssets } from './heroAssets.js'
import * as T from 'three'
import { Kit, light, glow, shade, contactShade, paintedMetal, glassGloss, warmWood, PI, mapped, canvas, texture } from './geometry.js'
import { label, font } from './textures.js'
import { hazard } from './bridge.js'
import { LANE, floorAt, deck, deckAt } from './route.js'
import { specialModel } from './bazaar.js'
import { medallion, ruinModel, animateTrap } from './ruinsProps.js'
import { citySkin, streetModel } from './cityProps.js'
import { hazards } from './ruins.js'
import { gates } from './patterns.js'
import { toys } from './market.js'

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
function taxi() {
  const k=new Kit(paintedMetal)
  const l=2.04, color=0x27c49a, w=1.01
  shadow(k,3.6,l*2+2.62)
  body(k,[[-1.95,.4],[-1.98,.89],[-1.74,1.086],[-.96,1.14],[.98,1.14],
    [1.77,1.02],[1.976,.91],[1.976,.48],[1.81,.36],[-1.77,.33]],2.03,.073,color)
  body(k,[[-1.59,1.075],[-1.04,1.65],[-.76,1.772],[.42,1.772],[.65,1.73],
    [1.417,1.099]],1.897,.042,0x254660,glassGloss)
  body(k,[[-1.12,1.693],[-.81,1.796],[.49,1.796],[.703,1.707]],1.94,.043,white)
  k.box(0,1.967,-.14,.766,.246,.414,white,light)
  k.panel(0,1.967,.074,.708,.206,label('出租','#0b7062','#f2ffdd'))
  fascia(k,l+.024,.777,.774)
  k.box(0,.418,2.04,1.83,.071,.068,silver)
  for(const s of [-1,1]) {
    k.box(s*w,.97,0,.032,.107,3.77,white)
    k.box(s*w,.514,0,.036,.043,3.88,dark)
    k.box(s*w,.841,-.23,.033,.444,.91,white)
    k.box(s*(w+.024),.842,-.228,.025,.331,.76,0x128565)
    k.beam([s*.948,1.12,1.43],[s*.936,1.743,.644],.068,.084,white)
    k.beam([s*.948,1.1,-1.575],[s*.949,1.732,-.976],.078,.164,white)
    k.box(s*.951,1.456,-.29,.064,.588,.079,dark)
    k.beam([s*.97,1.158,.962],[s*1.1,1.246,.868],.051,.061,dark)
    k.ball(s*1.131,1.274,.835,.129,.083,.13,white,undefined,1)
    k.beam([s*.75,1.175,1.393],[s*.18,1.565,.916],.038,.018,0x6397b5,glassGloss)
    k.panel(s*.78,.76,l+.1,1.83,1.14,glow,0xffda8d)
    k.panel(s*.69,.025,l+1.44,1.42,5.32,glow,0xb99a72,0,-PI/2)
    k.box(s*.776,.812,-l,.41,.174,.085,0xff2112,light)
    for(const t of [-1,1]) {
      wheel(k,s*.976,t*l*.639,.394)
      k.box(s*1.028,.914,t*.958,.016,.045,.178,silver)
    }
  }
  return contactShade(k.bake(),[[0,1.12,0,1.7,.28,2.12,.54],[0,.38,0,2.1,.39,3.3,.56]])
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
function doupi(k) {
  // A crisp egg crust over sticky rice. The garnish shares the same
  // vertex-colour batch, including the curled shrimp and their tails.
  k.box(0,-0.19,0,1.02,0.09,0.86,0xba5711,light)
  k.box(0,-0.034,0,0.98,0.23,0.83,0xffedba,light)
  k.box(0,0.14,0,1.04,0.14,0.88,0xffac10,light)
  k.box(0,0.21,0,1.01,0.04,0.85,0xffd33b,light)
  for(let i=0;i<8;i++) {
    const x=i*0.122-0.424
    k.box(x,-0.08+(i%3)*0.042,0.417,0.081,0.064,0.02,i%2?0xdb8133:0xfffcde,light,0,0,i*0.64)
    k.box(x,0.233,Math.sin(i*4)*0.34,0.075,0.012,0.05,0xe78209,light,0,i)
  }
  for(const [x,z] of [[-0.35,-0.23],[-0.08,0.2],[0.05,-0.12],[0.31,0.23],[0.44,-0.19]]) {
    k.ball(x,0.264,z,0.08,0.076,0.08,0x56b92c,light,1)
    k.ball(x,0.31,z+0.03,0.038,0.03,0.038,0xcaff58,light)
  }
  for(const s of [-1,1]) {
    const x=s*0.23, z=-s*0.09
    k.ring(x,0.285,z,0.12,0.065,0xff693d,light,PI/2,s*0.35,0,PI*1.44,10)
    k.ball(x+0.105,0.29,z,0.082,0.074,0.089,0xffa07c,light,1)
    k.box(x-0.1,0.294,z-0.114,0.116,0.05,0.087,0xfc4934,light,0,s*0.77)
  }
  k.panel(0,0,0.51,2.05,2.05,glow,0x55c587)
}

function plum(k) {
  const glass=new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:0.28,depthWrite:false})
  k.tube(0,-0.04,0,0.34,0.245,0.8,0x79eaff,glass,16)
  k.tube(0,-0.096,0,0.307,0.23,0.63,0x9a134b,light,16)
  k.tube(0,0.204,0,0.306,0.3,0.049,0xf74476,light,16)
  for(const [x,y,r] of [[0,0.37,0.345],[0,0.328,0.335],[0,-0.432,0.24]]) {
    k.ring(x,y,0,r,0.024,0xcdfaff,light,PI/2,0,0,PI*2,16)
  }
  for(let i=0;i<4;i++) {
    k.box(0.16*Math.sin(i*1.57),0.24,0.16*Math.cos(i*1.57),0.138,0.119,0.14,0xacfbff,light,i,0.4,0.17*i)
  }
  k.beam([0.03,0.18,0],[0.19,0.68,0],0.064,0.064,0x35efff,light,true)
  k.beam([0.19,0.68,0],[0.41,0.75,0],0.064,0.064,white,light,true)
  k.beam([-0.18,-0.31,0.2],[-0.225,0.24,0.25],0.035,0.021,0xe0ffff,light)
  k.ball(0,0,0.306,0.126,0.126,0.02,0xffc6c9,light,1)
  k.ball(0,0,0.33,0.078,0.078,0.02,0xb52461,light,1)
  k.ball(0.04,0.09,0.344,0.058,0.026,0.014,0x78cd27,light,1,0,0,0.6)
  k.panel(0,0,-0.32,2.04,2.04,glow,0x47edff)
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
  } else if(type==='doupi') {
    doupi(k)
  } else if(type==='plum') {
    plum(k)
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

// One camera-facing, depth-tested key, anchored just above the near face.
// The arrow is drawn as a path so mobile font coverage does not matter.
function keycap(direction) {
  return texture(canvas(160,160,c=>{
    c.lineJoin=c.lineCap='round'
    c.fillStyle='#092441e3'
    c.strokeStyle='#8dfdff'
    c.lineWidth=6
    c.beginPath();c.roundRect(13,6,134,124,28);c.fill();c.stroke()
    c.fillStyle=c.strokeStyle
    c.beginPath();c.moveTo(60,131);c.lineTo(80,153);c.lineTo(100,131);c.fill()
    c.translate(80,68)
    c.lineWidth=13
    c.strokeStyle='#ffffff'
    if(direction==='either') {
      for(const s of [-1,1]) {
        c.beginPath();c.moveTo(15*s,-25);c.lineTo(43*s,0);c.lineTo(15*s,25);c.stroke()
      }
    } else if(direction.endsWith('2')) {
      const s=direction==='left2'?-1:1
      for(const x of [-33,2]) {
        c.beginPath();c.moveTo(x*s,-27);c.lineTo((x+26)*s,0);c.lineTo(x*s,27);c.stroke()
      }
    } else {
      c.rotate(({jump:0,slide:PI,left:-PI/2,right:PI/2})[direction])
      c.beginPath();c.moveTo(0,36);c.lineTo(0,-35)
      c.moveTo(-31,-4);c.lineTo(0,-35);c.lineTo(31,-4);c.stroke()
    }
  }))
}

export function boardwalk(type='open') {
  const k=new Kit(), open=type==='open', glass=type==='glass'
  const trim=glass?0xa1faff:open?0xffc350:0x69edff
  for(const lane of open?[-1,0,1]:[1]) {
    const x=lane*LANE
    for(let i=1;i<deck.length;i++) {
      const a=deck[i-1], b=deck[i], y=deckAt(type,a,lane), h=deckAt(type,b,lane)
      if(!y&&!h) continue
      const angle=Math.atan2(h-y,b-a), length=Math.hypot(b-a,h-y)
      k.box(x,(h+y)/2-.09,-(a+b)/2,LANE-.02,.18,length,glass?0x88e6f1:open?0x354263:0xa4b0c4,glass?glassGloss:open?warmWood:paintedMetal,angle)
      for(const s of [-1,1]) {
        const edge=x+s*(LANE/2-.06)
        k.beam([edge,y+.03,-a],[edge,h+.03,-b],.07,.055,trim,light)
        if(lane*s===1) k.beam([edge,y+.47,-a],[edge,h+.47,-b],.08,.08,trim,light)
        for(let z=a+1;z<b-.5;z+=2.5) {
          const level=deckAt(type,z,lane)
          if(lane*s===1) k.box(edge,level/2+.22,-z,.11,level+.45,.1,0x6faec2)
          if(h>y) k.beam([x,level+.06,-z],[x+s*.62,deckAt(type,z-.48,lane)+.06,.48-z],.14,.09,trim,light)
          if(!open&&h===y) {
            k.box(x+s*1.17,y/2,-z,.13,y,2.5,glass?0x568ab7:0x2c5477)
            k.box(x+s*1.25,y*.52,-z,.02,y*.58,2.14,glass?0xbef8ff:0x6cfbff,light)
          }
        }
      }
    }
  }
  return k.bake()
}

export function supplyGates() {
  const group=new T.Group()
  const cards=gates.map(({title,color})=>{
    const k=new Kit(), x=0
    for(const s of [-1,1]) {
      k.box(x+s*1.24,2,0,.09,4,.15,color,light)
      k.panel(x+s*1.24,2,.1,1.25,6,glow,color)
      k.beam([x,.07,0],[x+s*.8,.07,.72],.11,.13,color,light)
    }
    k.box(x,4.05,0,2.56,.14,.18,color,light)
    k.panel(x,3.58,.15,2.42,.71,label(title,'#101837','#'+color.toString(16)))
    k.panel(x,.05,0,3.25,4.7,glow,color,0,-PI/2)
    const model=k.bake()
    model.visible=false
    group.add(model)
    return model
  })
  group.offer=choices=>{
    for(const card of cards) card.visible=false
    choices.forEach((choice,i)=>{
      const model=cards[gates.indexOf(choice)]
      model.visible=true
      model.position.x=(i-1)*LANE
    })
  }
  return group
}

function sweepModel() {
  const k=new Kit()
  for(const s of [-1,1]) {
    k.box(1.17*s,.76,0,.12,1.52,.14,0xff451f,light)
    for(let j=0;j<3;j++) k.beam([s*.83,.06,.75+j*.65],[0,.06,.44+j*.65],.075,.07,0xff6542,light)
  }
  k.panel(0,.1,0,3.35,5.2,glow,0xff3b12,0,-PI/2)
  const group=k.bake(), arm=new Kit()
  arm.box(0,.68,0,2.33,.62,.44,0x682437)
  for(const y of [.4,.8,1]) arm.box(0,y,.24,2.38,.08,.08,0xff6531,light)
  arm.panel(0,.72,.25,3,1.68,glow,0xff3412)
  group.add(arm.bake())
  return group
}

function bonusModel(lantern) {
  const k=new Kit()
  if(lantern) {
    k.ball(0,0,0,.52,.59,.52,0xff3416,light,1)
    for(const s of [-1,1]) k.tube(0,s*.51,0,.25,.25,.12,sunny,light,10)
    k.tube(0,-.74,0,.035,.09,.36,sunny,light)
  } else {
    k.box(0,0,0,.89,.74,.66,sunny,light)
    k.box(0,0,0,.91,.11,.69,0xe7391b,light)
    k.box(0,0,0,.13,.78,.7,0xe7391b,light)
    for(const s of [-1,1]) k.ring(s*.17,.47,0,.14,.049,0xff562b,light)
  }
  k.box(0,0,lantern?.51:.36,.36,.36,.05,white,light,0,0,PI/4)
  k.panel(0,0,0,2.4,2.4,glow,0xffaa39)
  return k.bake()
}

const cueHeights={...Object.fromEntries(Object.entries(hazards).map(([kind,h])=>[kind,h.cue])),barrier:1.52,bikes:1.21,low:3.27,taxi:2.28,bus:3.54}

// The simulation owns collision state. Here only the visible models are pooled.
export class Props {
  constructor(scene) {
    this.scene=scene
    this.templates={sweep:sweepModel(),lantern:bonusModel(true),packet:bonusModel(false),barrier:barrier(), low:lowGate(), bikes:bikes(), taxi:heroAssets.model('taxi',taxi),
      bowl:pickup('bowl'),doupi:pickup('doupi'),plum:pickup('plum'),magnet:pickup('magnet'),double:pickup('double') }
    for(const kind of ['duck','egg','soup','sesame',...toys]) this.templates[kind]=specialModel(kind)
    const lights=new Kit()
    for(const s of [-1,1]) {
      lights.box(s*0.87,0,0,0.099,1,0.064,0xff8315,light)
      lights.box(s*0.87,0.49,0,0.18,0.08,0.1,0xffff8d,light)
    }
    const [post]=lights.bake().children
    this.posts=new T.InstancedMesh(post.geometry,post.material,16)
    this.posts.frustumCulled=false
    this.posts.visible=false
    scene.add(this.posts)
    this.keys={}
    this.cue=new T.Sprite(new T.SpriteMaterial({sizeAttenuation:false,depthWrite:false,fog:false}))
    this.cue.center.set(0.5,0)
    this.cue.visible=false
    this.pulse=new T.Mesh(new T.RingGeometry(.8,1,36),
      new T.MeshBasicMaterial({color:0xffbf41,transparent:true,depthWrite:false,side:T.DoubleSide}))
    this.pulse.rotation.x=-PI/2
    this.pulse.visible=false
    scene.add(this.cue,this.pulse)
    this.transform=new T.Object3D()
    const instances=model=>model.children.map(({geometry,material})=>{
      // 102 m visible, at most three coins per two metres plus a magnet trail.
      const batch=new T.InstancedMesh(geometry,material,192)
      batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
      batch.frustumCulled=false
      batch.visible=false
      scene.add(batch)
      return batch
    })
    this.coins=instances(coin())
    this.gold=instances(medallion())
    this.used=new Map()
    this.free=Object.fromEntries(Object.keys(this.templates).map(k=>[k,[]]))
  }
  release(item,model) {
    this.scene.remove(model)
    this.used.delete(item)
    this.free[model.userData.key].push(model)
  }
  update(items,distance,time,playerX=0,cue=null,mist=false,ruins=false,route) {
    this.cue.visible=!!cue
    this.pulse.visible=!!cue?.ruins
    if(this.pulse.visible) {
      const phase=time*2%1
      this.pulse.scale.setScalar(.52+.75*phase)
      this.pulse.position.set(cue.item.lane*LANE,.16,distance-cue.item.z+cue.item.length+.6)
      this.pulse.material.opacity=1-.78*phase
      this.pulse.material.color.setHex(cue.ready?0x59ffdd:0xffbf41)
    }
    if(cue) {
      const {item,direction,ready}=cue
      const sprite=this.cue
      sprite.material.map=this.keys[direction]??=keycap(direction)
      sprite.material.opacity=ready?0.95:0.61
      sprite.scale.setScalar((ready?0.092:0.078)*Math.max(1,510/innerHeight))
      sprite.position.set(item.lane*LANE,cueHeights[item.kind]+(ruins?0:floorAt(item.z,route,item.lane))+0.08+0.045*Math.sin(time*6),distance-item.z+item.length+0.16)
    }
    const turn=this.transform
    const currency=ruins?this.gold:this.coins
    for(const batch of ruins?this.coins:this.gold) batch.visible=false
    let count=0,posts=0
    for(const model of this.used.values()) model.visible=false
    for(const item of items) {
      const dz=item.z-distance
      if(item.gone||dz>=93||dz<=-9) continue
      const floor=ruins?0:floorAt(item.z,route,item.lane)
      const x=item.lane*LANE, phase=time*3+item.z*0.09
      if(item.kind==='coin') {
        turn.position.set(x,floor+item.y+Math.sin(phase)*0.061,-dz)
        turn.rotation.y=Math.sin(phase+item.lane*0.3)*1.05
        turn.scale.setScalar(item.prize?1.48:item.value===2?1.24:1)
        turn.updateMatrix()
        for(const batch of currency) batch.setMatrixAt(count,turn.matrix)
        count++
        continue
      }
      // Once cleared, a gate or vehicle must never pass between the camera
      // and the runner. The simulation still owns its full collision volume.
      if(!item.pickup&&item.kind!=='chasm'&&dz < -item.length-0.27&&(ruins||Math.abs(x-playerX)<1.48)) continue
      if(mist&&!item.pickup&&dz>item.length&&dz<46&&posts<16) {
        const h=cueHeights[item.kind]
        turn.position.set(x,floor+h/2,-dz+item.length+0.22)
        turn.scale.set(1,h,1)
        turn.rotation.y=0
        turn.updateMatrix()
        this.posts.setMatrixAt(posts++,turn.matrix)
      }
      let model=this.used.get(item)
      // The third serving can change after it has entered the camera view.
      if(model&&item.spare&&model.userData.key!==item.kind) {
        this.release(item,model)
        model=null
      }
      if(!model) {
        const skin=item.sweep?'sweep':citySkin(item)
        const key=skin??(item.biome!=null&&!this.templates[item.kind]?item.kind+'-'+item.biome:item.kind)
        this.templates[key]??=skin?streetModel(skin):ruinModel(item.kind,item.biome)
        this.free[key]??=[]
        model=this.free[key].pop()??this.templates[key].clone()
        model.userData.key=key
        model.traverse(object=>{
          if(object.isMesh) {
            object.castShadow=true
            object.receiveShadow=true
          }
        })
        if(skin&&['barrier','bikes'].includes(item.kind)) model.scale.y=item.kind==='barrier'?1.06:.94
        this.used.set(item,model)
        this.scene.add(model)
      }
      model.visible=true
      model.position.set(x,item.y+floor,-dz)
      if(item.sweep) {
        const arm=model.children.at(-1)
        arm.scale.x=Math.max(.05,Math.min(1,(19-dz)/11))
        arm.position.x=(1-arm.scale.x)*(item.lane||1)*1.15
      } else if(!item.pickup&&item.biome!=null) animateTrap(model,item,time)
      if(item.kind==='boost'||item.kind==='rune') model.position.y=floor+0.045
      else if(item.pickup) {
        model.rotation.y=Math.sin(phase)*0.52
        if(item.kind==='doupi') model.rotation.x=0.4
        if(item.kind==='egg'||item.kind==='soup') model.rotation.x=0.34
        if(item.kind==='kite'||item.kind==='mini') model.rotation.z=Math.sin(phase)*0.19
        model.position.y+=Math.sin(phase)*0.122
      }
    }
    this.posts.count=posts
    this.posts.visible=posts>0
    if(posts) this.posts.instanceMatrix.needsUpdate=true
    for(const batch of currency) {
      batch.count=count
      batch.visible=count>0
      if(count) batch.instanceMatrix.needsUpdate=true
    }
    for(const [item,model] of this.used) {
      if(model.visible) continue
      this.release(item,model)
    }
  }
}

import * as T from 'three'
import { Kit, PI, light, glow, paintedMetal } from './geometry.js'
import { railStart, railEnd, railOffset, railHeight, rhythmPoint } from './moves.js'
import { LANE, SECTION, mod, floorAt } from './route.js'

function rails(kind) {
  const k=new Kit(paintedMetal), chain=kind==='chain'
  const ink=chain?0xf8d85a:kind==='metro'?0x55faff:0xff9228
  const length=railEnd-(chain?173:160)
  for(const lane of [-1,0,1]) {
    const x=lane*LANE+railOffset
    k.box(x,railHeight-.038,-length/2,.105,.075,length,ink,light)
    for(let j=0;j<length;j+=chain?.55:2) {
      if(chain) k.ring(x,railHeight-.13,-j,.27,.043,0xf19a37,undefined,0,PI/2,j,PI*2,8)
      else {
        k.box(x,railHeight/2,-j,.053,railHeight,.089,0x44719f)
        k.box(x,railHeight-.13,-j,.18,.17,.23,ink)
        if(kind==='metro') k.box(x,.09,-j,.54,.17,.28,0x7595bb)
      }
    }
    k.panel(x,railHeight,0,1.3,1.3,glow,ink)
  }
  return k.bake()
}

function beat() {
  const k=new Kit()
  for(const x of [-LANE,0,LANE]) {
    for(const r of [.69,.96]) k.ring(x,.06,0,r,.042,0x66ffce,light,PI/2)
    k.panel(x,.04,0,3.4,3.4,glow,0x00b99f,0,-PI/2)
    for(const s of [-1,1]) k.beam([x,.09,-.35],[x+s*.46,.09,.29],.086,.086,0xf8ffae,light)
  }
  return k.bake()
}

function portal() {
  const k=new Kit()
  for(const r of [4.73,5.18]) k.ring(0,0,0,r,.065,0xf7ca65,light)
  for(let i=0;i<24;i++) {
    const a=i*PI/12,x=4.94*Math.sin(a),y=4.94*Math.cos(a)
    k.box(x,y,0,.28,.28,.09,i%2?0x90fffd:0xffc765,light,0,0,PI/4-a)
    if(i%3===0) k.panel(x,y,0,3,3,glow,0x38ffd7)
  }
  return k.bake()
}

function pursuit() {
  const k=new Kit()
  for(const s of [-1,1]) {
    k.box(.68*s,0,0,1.36,2.18,1.67,0x39304a)
    k.box(1.34*s,.03,.19,.19,2.5,1.48,0xdd9235)
    k.beam([1.19*s,1,0],[1.81*s,2.22,0],.44,.43,0xb7732e)
    k.box(.64*s,.27,.87,.85,.17,.12,0xff482a,light,0,0,.25*s)
    k.panel(.64*s,.27,1,2,1.6,glow,0xff3711)
    for(let i=0;i<3;i++) k.box((.26+i*.28)*s,-.73,.84,.11,.45,.18,0xa8673e)
  }
  k.box(0,.91,.88,.45,.45,.13,0xffce65,light,0,0,PI/4)
  return k.bake()
}

export class CourseView {
  constructor(scene) {
    this.rails={chain:rails('chain'),metro:rails('metro'),bridge:rails('bridge')}
    this.portal=portal()
    this.beat=beat()
    this.boss=pursuit()
    this.rubble=new T.InstancedMesh(new T.DodecahedronGeometry(.48),paintedMetal.clone(),26)
    this.rubble.material.vertexColors=false
    this.rubble.material.color.setHex(0x75444b)
    this.rubble.frustumCulled=false
    this.transform=new T.Object3D()
    const k=new Kit()
    for(const x of [-1,1]) for(let j=0;j<3;j++)
      k.beam([0,.075,j*.73],[x*.59,.075,j*.73+.45],.11,.075,0x69ffbf,light)
    this.guide=k.bake()
    scene.add(...Object.values(this.rails),this.portal,this.beat,this.boss,this.rubble,this.guide)
  }
  update(p,menu,items,t) {
    const z=mod(p.distance,SECTION)
    const kind=p.ruins?'chain':p.area===4?'metro':'bridge'
    for(const [id,rail] of Object.entries(this.rails)) {
      rail.visible=!menu&&id===kind&&z>railStart(p)-82
      if(rail.visible) rail.position.z=z-railStart(p)
    }
    this.beat.visible=!menu&&Math.abs(z-rhythmPoint(p))<58
    this.beat.position.set(0,.035+.026*Math.sin(t*10),z-rhythmPoint(p))
    this.portal.visible=!menu&&p.ruins&&z>90&&(!p.lap||p.distance<p.finish-SECTION)
    this.portal.position.set(0,3.12,z-198)
    this.portal.rotation.z=t*.56
    const marker=!menu&&items.find(item=>item.marker&&!item.gone&&item.z-p.distance>3&&item.z-p.distance<28)
    this.guide.visible=!!marker&&marker.lane!==p.lane
    if(this.guide.visible) {
      this.guide.position.set(marker.lane*LANE,p.ruins?0:floorAt(marker.z,p.route,marker.lane),p.distance-marker.z)
      this.guide.rotation.y=(p.lane-marker.lane)*.32
    }
    this.boss.visible=this.rubble.visible=!menu&&!!p.boss
    if(!this.boss.visible) return
    const recoil=p.boss.stun/4
    this.boss.position.set(Math.sin(t*1.4)*.48,5.95+recoil*3+.25*Math.cos(t*5),-17-recoil*21)
    this.boss.rotation.z=.13*Math.sin(t*2)+recoil*.5
    for(let i=0;i<this.rubble.count;i++) {
      const f=(t*1.45+i*.214)%1, side=i%2?1:-1
      const m=this.transform
      m.position.set(side*(1.54+i%6*.48),.23-4*f*f+(i%4)*.31,1+3.8*f+(i%5)*.15)
      m.rotation.set(f*3.4,i,f*5)
      m.scale.set(1.24,.42+i%3*.24,1.2)
      m.updateMatrix()
      this.rubble.setMatrixAt(i,m.matrix)
    }
    this.rubble.instanceMatrix.needsUpdate=true
  }
}

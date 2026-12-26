import * as T from 'three'
import { Kit, light, glow, PI } from './geometry.js'
import { label } from './textures.js'
import { LANE, floorAt } from './route.js'
import { pacer } from './rivals.js'

function arch(personal) {
  const k=new Kit(), tint=personal?0x5fffe7:0xffbe39
  for(const side of [-1,1]) {
    k.box(side*4.28,3.2,0,.13,6.4,.15,tint,light)
    k.panel(side*4.28,3,0,1.9,8,glow,tint)
    for(let j=0;j<4;j++) k.box(side*4.28,1.1+j*.93,0,.38,.38,.28,tint,light,0,0,PI/4)
  }
  k.box(0,6.46,0,8.7,.16,.18,tint,light)
  k.panel(0,6.52,.13,4.6,.92,label(personal?'突破 · 最佳':'突破 · NPC','#162541',personal?'#7dfff0':'#ffdc7c'))
  for(let i=-7;i<=7;i++) k.box(i*.57,.05,0,.38,.035,.23,tint,light)
  return k.bake()
}

// A lightweight articulated silhouette shares geometry and one transparent
// material. It never participates in collision, depth writes or shadows.
export class RaceView {
  constructor(scene) {
    this.arches=[arch(false),arch(true)]
    this.ghost=new T.Group()
    this.ink=new T.MeshBasicMaterial({transparent:true,depthWrite:false})
    const body=new Kit()
    body.ball(0,1.74,-.16,.22,.26,.22,0xffffff,this.ink,1)
    body.box(0,1.21,-.05,.53,.68,.32,0xffffff,this.ink,-.19)
    this.ghost.add(body.bake())
    this.limbs=[]
    for(const arm of [false,true]) for(const s of [-1,1]) {
      const k=new Kit()
      const l=arm?.31:.43, z=arm?-.28:.17
      k.tube(0,-l/2,0,.096,.08,l,0xffffff,this.ink,6)
      k.beam([0,-l,0],[0,-l*1.85,z],.13,.15,0xffffff,this.ink)
      const joint=k.bake()
      joint.position.set(s*(arm?.32:.14),arm?1.43:.9,-.04)
      this.ghost.add(joint)
      this.limbs.push(joint)
    }
    scene.add(this.ghost,...this.arches)
  }
  update(p,menu) {
    for(const arch of this.arches) arch.visible=false
    this.ghost.visible=false
    if(menu) return
    for(const mark of p.marks) {
      const ahead=mark.z-p.distance
      if(ahead>95||ahead<0||p.lap&&mark.z>p.finish) continue
      const arch=this.arches[Number(!!mark.personal)]
      arch.visible=true
      arch.position.set(0,p.ruins?0:floorAt(mark.z,p.route,0),-ahead)
    }
    const rival=pacer(p)
    if(!rival||p.lap&&rival.z>=p.finish) return
    const lead=rival.z-p.distance
    if(lead< -1||lead>75) return
    this.ghost.visible=true
    this.ink.color.setHex(rival.npc?0xffca72:0x79ffff)
    this.ink.opacity=.14+Math.min(.24,Math.abs(lead)*.07)
    const phase=rival.z*.84
    this.ghost.position.set(rival.lane*LANE,(p.ruins?0:floorAt(rival.z,p.route,rival.lane))+.08*Math.cos(phase)**2,-lead)
    this.limbs.forEach((joint,i)=>joint.rotation.x=Math.sin(phase)*([1,2].includes(i)?.68:-.68))
  }
}

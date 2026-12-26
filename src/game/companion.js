import * as T from 'three'
import { Kit, light, glow, PI, paintedMetal } from './geometry.js'
import { LANE } from './route.js'

function pet(spirit) {
  const k=new Kit(paintedMetal)
  const ink=spirit?0xffec8b:0x64fffd
  k.ball(0,0,0,.2,.17,.23,spirit?0x8755dc:0xeafaff,undefined,1)
  k.ball(0,.02,.125,.175,.095,.123,0x122445)
  for(const s of [-1,1]) {
    k.ball(s*.068,.024,.24,.021,.038,.02,ink,light)
    if(spirit) k.beam([0,.13,0],[s*.14,.33,0],.06,.06,ink,light)
    else k.ring(s*.18,.03,0,.107,.02,ink,light,0,PI/2)
  }
  if(spirit) k.ring(0,.035,0,.278,.012,ink,light,0,.36)
  else k.beam([0,0,-.18],[0,-.06,-.38],.078,.077,0xffb328,light)
  k.panel(0,0,.02,1.16,1.16,glow,ink)
  const bird=k.bake()
  const wings=[-1,1].map(s=>{
    const wing=new Kit()
    for(let i=0;i<3;i++) wing.beam([0,0,i*.04],[s*(.31-i*.06),.12-i*.022,i*.09],.06,.065,i?ink:0xfffcff,light)
    const limb=wing.bake()
    limb.position.x=s*.15
    bird.add(limb)
    return limb
  })
  return {bird,wings}
}

export class Companion {
  constructor(scene) {
    this.forms=[pet(false),pet(true)]
    this.group=new T.Group()
    const mark=new Kit()
    for(const s of [-1,1]) mark.beam([0,0,-.32],[s*.24,0,.06],.065,.07,0xffed63,light)
    this.arrow=mark.bake()
    this.arrow.position.set(0,-.26,-.07)
    this.group.add(...this.forms.map(f=>f.bird),this.arrow)
    scene.add(this.group)
  }
  update(p,t,dt,menu,items) {
    const pos=this.group.position, form=this.forms[Number(p.ruins)]
    for(const f of this.forms) f.bird.visible=f===form
    const marker=!menu&&items.find(o=>o.marker&&!o.gone&&o.z>p.distance&&o.z-p.distance<24)
    const guide=this.arrow.visible=!!(marker||p.dash)
    const x=guide?(marker?.lane??p.lane)*LANE:p.x-.88
    const y=p.floor+(guide?2.27:1.52+p.y)+.11*Math.sin(t*4)
    const z=guide?-3.8:.44
    const f=this.last!==p||!dt?1:1-Math.exp(-dt*9)
    this.last=p
    pos.set(pos.x+(x-pos.x)*f,pos.y+(y-pos.y)*f,pos.z+(z-pos.z)*f)
    this.group.rotation.z=(pos.x-x)*.17
    form.wings.forEach((wing,i)=>wing.rotation.z=(i*2-1)*Math.sin(t*15)*.54)
  }
}

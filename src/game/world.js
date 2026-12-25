import * as T from 'three'
import { Kit, PI, light } from './geometry.js'
import { roads, uniforms } from './textures.js'
import { Sky } from './sky.js'
import { bridgeTile, bridgehead, river } from './bridge.js'
import { street, hill, modern, customsHouse, yellowCrane, galaxy, gate, train } from './landmarks.js'
import { TILE, SECTION, mod, sectionAt } from './route.js'
import { Runner } from './runner.js'

function tile(type,variant) {
  const k=new Kit()
  k.panel(0,0,-20,10.44,40,roads[type%2],0xffffff,0,-PI/2,0,1,2)
  if(type===4) {
    k.box(0,7.75,-20,18,0.55,40,0x203349)
    for(let offset=0;offset<40;offset+=5) {
      k.box(0,7.3,-offset,12,0.36,0.45,0x324366)
      for(const side of [-1,1]) {
        k.box(side*5.55,3.6,-offset,0.68,7.2,0.68,0x294564)
        k.box(side*5.18,3.6,-offset,0.1,6.6,0.36,0x49faea,light)
        k.box(side*3.68,7.05,-offset,2.65,0.12,0.18,0xffcb52,light)
        k.box(side*5,0.36,-offset-2.5,0.22,0.7,5,0x345275)
        k.box(side*5,0.76,-offset-2.5,0.22,0.08,5,0x6ce2ff,light)
      }
    }
  } else [street,bridgeTile,hill,modern][type](k,variant)
  return k.bake()
}

export class World {
  constructor(canvas) {
    this.renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'})
    this.camera=new T.PerspectiveCamera(55,1,0.07,230)
    this.camera.rotation.order='YXZ'
    this.scene=new T.Scene()
    this.sky=new Sky(this.scene)
    this.runner=new Runner(this.scene)
    this.landmarks=[customsHouse(),bridgehead(),yellowCrane(),galaxy()]
    this.gate=gate();this.train=train()
    const {boat,surface}=river()
    this.boat=boat
    this.scene.add(...this.landmarks,this.gate,this.train,boat,surface)
    this.templates=[0,1,2,3,4].map(i=>{
      const first=tile(i,0)
      return [first,i===1||i===4?first:tile(i,1)]
    })
    this.sections=new Map()
    this.pool=new Map()
    this.scale=1
    this.time=0
    this.fovBoost=0
    this.shake=0
    this.resize()
  }
  resize() {
    const aspect=innerWidth/innerHeight
    this.camera.aspect=aspect
    this.renderer.setPixelRatio(Math.min(devicePixelRatio,1.65,Math.sqrt(2800000/(innerHeight*innerWidth)))*this.scale)
    this.renderer.setSize(innerWidth,innerHeight,false)
    this.camera.updateProjectionMatrix()
    this.sky.back.scale.x=Math.max(1,aspect*0.77)
  }
  weather(id) {
    this.sky.set(id)
    uniforms.uMode.value=id
  }
  updateStreet(distance,menu) {
    const first=Math.floor(distance/TILE)-1
    // Recycle tile groups. Only the introductory cruise overrides the route.
    for(const [index,block] of this.sections) {
      if(index<first || index>first+4 || block.userData.menu!==menu) {
        this.scene.remove(block)
        this.pool.get(block.userData.key).push(block)
        this.sections.delete(index)
      }
    }
    for(let i=first;i<=first+4;i++) {
      let block=this.sections.get(i)
      if(!block) {
        const type=menu?1:i>=0&&mod(i+1,SECTION/TILE)===0?4:sectionAt(i*TILE)
        const variant=mod(i,2), key=type*2+variant
        if(!this.pool.has(key)) this.pool.set(key,[])
        block=this.pool.get(key).pop()??this.templates[type][variant].clone()
        block.userData={menu,key}
        this.scene.add(block)
        this.sections.set(i,block)
      }
      block.position.z=distance-i*TILE
    }
    const offsets=[-12.6,0,16.9,10.56]
    for(let id=0;id<4;id++) {
      const obj=this.landmarks[id]
      // The two sightings are spaced farther apart than the visible fog range.
      let z=mod(distance-id*SECTION-94+SECTION*2,SECTION*4)-SECTION*2
      if(z>13) z-=132
      if(menu) z=id===1?-53+Math.sin(this.time*0.24)*5:100
      obj.visible=z<14&&z>-141
      obj.position.set(offsets[id],0,z)
      if(id===0) obj.children[2].scale.setScalar(1+Math.sin(this.time*2)*0.008)
    }
    const d=distance-2*SECTION
    this.gate.position.z=mod(d+13,120)-106
    this.gate.visible=!menu&&d>-90&&d<SECTION
    this.train.visible=!menu&&distance>3*SECTION-70
    this.train.position.set(-7,9.8,mod((distance-3*SECTION)*2.3+25,183)-132)
    this.boat.visible=menu || (distance>SECTION-125&&distance<2*SECTION+40)
    this.boat.position.set(34+9*Math.cos(this.time*0.122),-12,-37+Math.sin(this.time*0.13)*10)
  }
  draw(player,dt,menu=false) {
    this.time+=dt
    this.sky.update(this.time)
    uniforms.uTime.value=this.time
    const distance=menu?mod(this.time*6.3+14,240):mod(player.distance,SECTION*4)
    this.updateStreet(distance,menu)
    this.runner.update(player,dt)
    const cam=this.camera, t=this.time, aspect=cam.aspect
    const portrait=aspect<0.93
    this.fovBoost=T.MathUtils.damp(this.fovBoost,player.dash>0?12:0,6,dt)
    this.shake=Math.max(0,this.shake-dt*2.5)
    if(menu) {
      cam.fov=portrait?64:50+Math.sin(t*0.23)*1.3
      const yaw=portrait?0.016:Math.min(0.34,Math.atan(aspect*0.138))
      cam.position.set(portrait?-0.06:-0.48+Math.sin(t*0.26)*0.28,portrait?1.97:1.81+0.12*Math.sin(t*0.38),portrait?4.06:4.81+0.18*Math.cos(t*0.4))
      cam.rotation.set(portrait?0.054:-0.047+Math.sin(t*0.32)*0.014,yaw,0)
    } else {
      cam.fov=56+Math.max(0,1-aspect)*18+this.fovBoost
      const lean=(player.lane*2.65-player.x)*0.033
      cam.position.set(player.x*(portrait?0.72:0.56)+this.shake*(Math.random()-0.5)*0.49,
        3.34+player.y*0.37-player.land*0.095-this.runner.slide*0.43+this.shake*(Math.random()-0.5)*0.54,6.05+Math.max(0,0.87-aspect)*7)
      cam.rotation.set(-0.193+player.y*0.009,player.x*0.018,lean)
    }
    cam.updateProjectionMatrix()
    this.renderer.render(this.scene,cam)
  }
}

import * as T from 'three'
import { Kit, PI, glow } from './geometry.js'
import { roads, uniforms } from './textures.js'
import { Sky } from './sky.js'
import { bridgeTile, bridgehead, river } from './bridge.js'
import { street, hill, modern, customsHouse, yellowCrane, galaxy, gate, train } from './landmarks.js'
import { LANE, TILE, SECTION, mod, sectionAt } from './route.js'
import { Runner } from './runner.js'
import { StreetShow } from './bazaar.js'
import { eventStart, eventFor, events } from './events.js'
import { trainVisible, trainZ } from './environment.js'
import { eventLights, finishLine, setAccent, underpass } from './zones.js'

const lap=SECTION*4
const placements=[-11.7,0,14.9,11.9]
const depths=[110,98,116,109]
const damp=T.MathUtils.damp

function tile(type,variant) {
  const k=new Kit()
  k.panel(0,0,-20,10.44,40,roads[type%2],0xffffff,0,-PI/2,0,1,2)
  if(type===4) underpass(k)
  else [street,bridgeTile,hill,modern][type](k,variant)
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
    this.show=new StreetShow(this.scene)
    this.landmarks=[customsHouse(),bridgehead(),yellowCrane(),galaxy()]
    this.landmarks[2].scale.setScalar(0.84)
    this.gate=gate();this.train=train()
    const {boat,surface}=river()
    this.boat=boat
    const beacon=new Kit()
    beacon.panel(0,0,0,1,1,glow,0x88faff)
    this.beacon=beacon.bake()
    this.scene.add(this.beacon)
    this.scene.add(...this.landmarks,this.gate,this.train,boat,surface)
    this.templates=[0,1,2,3,4].map(i=>{
      const first=tile(i,0)
      return i===1||i===4?[first]:[first,tile(i,1),tile(i,2)]
    })
    this.lights=Object.fromEntries(Object.keys(events).map(id=>[id,eventLights(id)]))
    this.finish=finishLine()
    this.scene.add(...Object.values(this.lights),this.finish)
    this.sections=new Map()
    this.pool=new Map()
    this.scale=1
    this.time=0
    this.reset()
    this.resize()
  }
  reset() {
    this.fovBoost=this.shake=this.roll=this.lift=this.look=0
    this.runner.reset()
    this.lastSection=-1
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
  updateStreet(distance,menu,player) {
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
        const type=menu?1:i<0?0:mod(i+1,SECTION/TILE)===0?4:sectionAt(i*TILE)
        const variant=this.templates[type].length===1?0:mod(i,SECTION/TILE)===2?2:mod(i,2)
        const key=type*3+variant
        if(!this.pool.has(key)) this.pool.set(key,[])
        block=this.pool.get(key).pop()??this.templates[type][variant].clone()
        block.userData={menu,key}
        this.scene.add(block)
        this.sections.set(i,block)
      }
      block.position.z=distance-i*TILE
    }
    const section=Math.floor(distance/SECTION)
    const offset=distance-section*SECTION
    if(section!==this.lastSection) {
      this.lastSection=section
      this.special=eventFor(player.seed,section)
    }
    for(const key in this.lights) {
      const group=this.lights[key]
      group.visible=!menu&&this.special===key
      if(group.visible) group.position.z=offset-eventStart
    }
    setAccent(uniforms.uAccent.value,menu?null:this.special)
    uniforms.uDistance.value=menu?SECTION+80:mod(distance,lap)
    this.finish.visible=!menu&&player.mode==='tour'&&distance>lap-132
    this.finish.position.z=distance-lap
    for(let id=0;id<4;id++) {
      const obj=this.landmarks[id]
      const z=menu?(id===1?(this.camera.aspect<0.93?-64:-50)+Math.sin(this.time*0.24)*3:100)
        :mod(distance-id*SECTION-depths[id]+lap/2,lap)-lap/2
      obj.visible=z<14&&z>-159
      obj.position.set(placements[id],0,z)
    }
    const d=mod(distance,lap)
    const hill=d-2*SECTION
    this.gate.position.z=hill-164
    this.gate.visible=!menu&&hill>20&&hill<179
    const plaza=d-3*SECTION
    const z=trainZ(plaza)
    this.train.visible=!menu&&trainVisible(plaza,z)
    this.train.position.set(-7,9.8,z)
    this.boat.visible=menu||(d>SECTION-125&&d<2*SECTION+40)
    this.boat.position.set(23+5*Math.cos(this.time*0.122),-6,-40+Math.sin(this.time*0.13)*10)
    const ferry=player.signal==='ferry'
    this.beacon.visible=!menu&&(ferry||player.signal==='train')
    if(this.beacon.visible) {
      const pos=ferry?this.boat.position:this.train.position
      this.beacon.position.set(pos.x+(ferry?7.44:0),pos.y+(ferry?7:-0.73),pos.z+(ferry?1.25:4.64))
      this.beacon.scale.setScalar(5+2*Math.sin(this.time*10))
    }
  }
  draw(player,dt,menu=false,shop=false) {
    this.time+=dt
    this.show.update(player,this.time,menu)
    this.sky.update(this.time,menu?null:player.zone,!menu&&player.street==='steam',dt)
    uniforms.uTime.value=this.time
    const distance=menu?mod(this.time*6.3+14,240):player.distance
    this.updateStreet(distance,menu,player)
    this.runner.update(player,dt)
    const cam=this.camera, t=this.time, aspect=cam.aspect
    const portrait=aspect<0.93
    if(menu) {
      const sway=Math.sin(t*0.26)
      const close=shop&&!portrait
      cam.fov=portrait?64:close?43:50+Math.sin(t*0.23)*1.25
      const yaw=portrait?0:Math.min(0.36,Math.atan(aspect*(shop?0.155:0.139)))
      if(portrait) {
        cam.position.set(sway*0.16,shop?1.43:1.8,shop?5.22:5.78+0.1*Math.cos(t*0.42))
        cam.rotation.set(shop?-0.076:-0.053,sway*0.01,0)
      } else {
        cam.position.set(close?-0.24+0.47*sway:-0.49+sway*0.31,
          close?1.38:1.73+0.11*Math.sin(t*0.38),close?4.57:4.75+0.17*Math.cos(t*0.4))
        cam.rotation.set(close?-0.079:-0.042+Math.sin(t*0.32)*0.014,yaw,0)
      }
    } else {
      const turn=player.lane*LANE-player.x
      const speedFov=Math.min(3,(player.speed-12)*0.29)
      const targetFov=player.dash?11:player.boost?9:player.flight?6:player.mini?-3:player.focus?-4:speedFov
      this.fovBoost=damp(this.fovBoost,targetFov,player.focus?19:7,dt)
      this.shake=Math.max(0,this.shake-dt*3.45)
      this.roll=damp(this.roll,turn*0.029,13,dt)
      this.look=damp(this.look,player.x,14,dt)
      this.lift=damp(this.lift,player.y*(player.flight?0.77:0.45)-player.land*0.2-(player.mini?0.63:0),12,dt)
      cam.fov=58+Math.max(0,1-aspect)*16+this.fovBoost
      const bump=this.shake*this.shake
      const z=6.1+Math.max(0,0.87-aspect)*5.6
      cam.position.set(this.look*(portrait?0.66:0.56)+bump*Math.sin(t*107)*0.19,
        (portrait?3.72:3.36)+this.lift-this.runner.slide*0.45+bump*Math.cos(t*81)*0.22,
        z+bump*0.35-player.land*0.092)
      cam.rotation.set((portrait?-0.127:-0.168)+player.y*0.007+this.runner.slide*0.029,
        this.look*0.018,this.roll)
    }
    if(shop&&portrait) cam.setViewOffset(innerWidth,innerHeight,0,innerHeight*0.28,innerWidth,innerHeight)
    else {
      if(cam.view) cam.view.enabled=false
      cam.updateProjectionMatrix()
    }
    this.renderer.render(this.scene,cam)
  }
}

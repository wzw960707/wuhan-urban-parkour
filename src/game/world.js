import { Highlights } from './poster.js'
import { ChaseLens } from './camera.js'
import { heroAssets } from './heroAssets.js'
import * as T from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js'
import { PoseTrail, VFX3D } from './vfx3d.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { createProbes, probeIndex } from './probes.js'
import { Kit, PI, glow, light, curvePhase } from './geometry.js'
import { uniforms } from './textures.js'
import { RaceView } from './raceView.js'
import { Sky, automatic } from './sky.js'
import { bridgehead, river } from './bridge.js'
import { customsHouse, yellowCrane, galaxy, gate, train } from './landmarks.js'
import { LANE, SECTION, mod, sectionAt, deckType, deckNames } from './route.js'
import { supplyGates, boardwalk } from './models.js'
import { CourseView } from './courseView.js'
import { Companion } from './companion.js'
import { Runner } from './runner.js'
import { StreetShow } from './bazaar.js'
import { restStart, eventStart, eventFor, events } from './events.js'
import { trainVisible, trainZ } from './environment.js'
import { eventLights, finishLine, setAccent } from './zones.js'

import { RuinsScenery } from './ruinsScenery.js'
import { SceneryLayers } from './sceneryLayers.js'
import { Scenery } from './scenes.js'
import { speedRatio, projectedLanding } from './run.js'
import { displaySettings, sceneExposure, sceneBloom, rushShader, rushStrength } from './display.js'
const placements=[-11.7,0,14.9,11.9]
const depths=[110,98,116,109]
const damp=T.MathUtils.damp

export class World {
  constructor(canvas,vfx=new VFX3D()) {
    this.renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'})
    this.renderer.outputColorSpace=T.SRGBColorSpace
    this.renderer.toneMapping=T.ACESFilmicToneMapping
    this.renderer.toneMappingExposure=1.08
    this.renderer.shadowMap.enabled=true
    this.renderer.shadowMap.type=T.PCFSoftShadowMap
    this.renderer.info.autoReset=false
    this.camera=new T.PerspectiveCamera(55,1,0.07,230)
    this.camera.rotation.order='YXZ'
    this.lens=new ChaseLens()
    this.highlights=new Highlights()
    this.subject=new T.Vector3()
    this.motion=window.matchMedia('(prefers-reduced-motion: reduce)')
    this.scene=new T.Scene()
    this.createLighting()
    this.sky=new Sky(this.scene)
    this.runner=new Runner(this.scene)
    this.vfx=vfx
    this.echo=new PoseTrail(this.runner.group)
    this.scene.add(this.vfx.group,this.echo.group)
    this.pet=new Companion(this.scene)
    this.course=new CourseView(this.scene)
    this.race=new RaceView(this.scene)
    this.city=new T.Group()
    this.scene.add(this.city)
    this.show=new StreetShow(this.city)
    this.landmarks=[customsHouse,bridgehead,yellowCrane,galaxy].map((make,i)=>
      heroAssets.model(['customsHouse','bridgehead','yellowCrane','galaxy'][i],make))
    this.landmarks[2].scale.setScalar(0.84)
    this.gate=gate();this.train=train()
    this.trainBeams=new T.Group()
    for(const x of [-.72,.72]) {
      const beam=new T.Mesh(new T.ConeGeometry(.85,5.2,24,1,true),new T.MeshBasicMaterial({
        color:0xffe7a3,transparent:true,opacity:.16,depthWrite:false,blending:T.AdditiveBlending,
        side:T.DoubleSide,fog:true
      }))
      beam.rotation.x=-Math.PI/2
      beam.position.set(x,0,-2.6)
      this.trainBeams.add(beam)
    }
    const {boat,surface}=river()
    this.boat=boat
    const beacon=new Kit()
    beacon.panel(0,0,0,1,1,glow,0x88faff)
    this.beacon=beacon.bake()
    this.city.add(this.beacon)
    this.city.add(...this.landmarks,this.gate,this.train,this.trainBeams,boat,surface)
    this.surface=surface
    this.layers=new SceneryLayers(this.scene)
    this.scenery=new Scenery(this.city)
    const hand=new Kit()
    hand.box(0,.91,0,.12,2.15,.1,0xc82929,light)
    this.hand=hand.bake()
    this.hand.position.set(0,26.3,3.97)
    if(!heroAssets.templates.has('customsHouse')) this.landmarks[0].add(this.hand)
    this.lights=Object.fromEntries(Object.keys(events).map(id=>[id,eventLights(id)]))
    this.finish=finishLine()
    this.city.add(...Object.values(this.lights))
    this.decks=Object.keys(deckNames).map(type=>({type,model:boardwalk(type)}))
    this.city.add(...this.decks.map(d=>d.model))
    this.supply=supplyGates()
    this.scene.add(this.finish,this.supply)
    this.time=0
    this.hitStop=0
    this.quality='high'
    this.renderStats={frames:0,calls:0,triangles:0,points:0,lines:0,fps:0}
    this.renderSampleStart=typeof performance==='undefined'?0:performance.now()
    this.reset()
    this.resize()
  }
  releaseLighting() {
    // Dispose against the lost context. Its handles are invalid once a
    // replacement context has been bound by the renderer.
    for(const probe of this.probes??[]) probe.dispose()
    this.scene.environment=null
    this.probes=null
    if(this.composer) {
      for(const pass of this.composer.passes) pass.dispose()
      this.composer.dispose()
    }
    this.composer=this.bloom=this.rush=null
  }
  createLighting() {
    // Rebuild the GPU-only reflection probe and post-processing targets.
    const renderer=this.renderer
    if(!renderer.extensions.has('EXT_color_buffer_float')&&!renderer.extensions.has('EXT_color_buffer_half_float')) return
    try {
      this.probes=createProbes(renderer)
      this.scene.environment=this.probes[0].texture
    } catch(error) {
      console.warn('环境反射不可用',error)
      this.scene.environment=null
    }
    try {
      this.composer=new EffectComposer(renderer)
      this.composer.addPass(new RenderPass(this.scene,this.camera))
      this.bloom=new UnrealBloomPass(new T.Vector2(1,1),.42,.42,1.04)
      this.composer.addPass(this.bloom)
      this.rush=new ShaderPass(rushShader)
      this.rush.enabled=false
      this.composer.addPass(this.rush)
      this.composer.addPass(new OutputPass())
    } catch {
      this.composer=this.bloom=this.rush=null
    }
  }
  reset(best=0) {
    this.highlights.reset(best)
    this.hitStop=0
    this.sky.mist=0
    this.fovBoost=this.shake=this.roll=this.lift=this.look=0
    this.runner.reset()
    this.lens.reset()
    this.vfx.clear()
    this.echo.reset()
    this.rushAmount=0
    this.lastSection=-1
  }
  resize() {
    const aspect=innerWidth/innerHeight
    this.camera.aspect=aspect
    this.camera.updateProjectionMatrix()
    this.sky.back.scale.x=Math.max(1,aspect*.77)
    this.setQuality(this.quality)
  }
  setQuality(level='high') {
    const {quality,ratio,bloom,radius,environment}=displaySettings(level,innerWidth,innerHeight,devicePixelRatio)
    this.quality=quality
    this.renderer.setPixelRatio(ratio)
    this.renderer.setSize(innerWidth,innerHeight,false)
    this.renderer.shadowMap.enabled=quality!=='smooth'
    if(this.composer) {
      // Composer resolution is independent of the renderer pixel ratio.
      this.composer.setPixelRatio(ratio)
      this.composer.setSize(innerWidth,innerHeight)
      this.bloom.enabled=bloom>0
      if(!bloom) this.rush.enabled=false
      this.bloomStrength=bloom
      this.bloom.radius=radius
    }
    this.environment=environment
    this.scene.environmentIntensity=environment
  }
  weather(id) {
    this.weatherMode=id
    this.sky.set(id===automatic?2:id)
  }
  updateStreet(distance,menu,player) {
    this.scenery.update(distance,menu,player.route,this.time,player.lap&&distance>=player.finish-SECTION)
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
    uniforms.uDistance.value=menu?80:offset
    uniforms.uPace.value=menu?0:speedRatio(player.speed)
    const area=menu?1:sectionAt(distance,player.route)
    const next=menu?-1:sectionAt(distance+SECTION,player.route)
    for(let id=0;id<4;id++) {
      const obj=this.landmarks[id]
      const d=area===id?offset:next===id?offset-SECTION:-SECTION
      const z=menu&&id===1?(this.camera.aspect<.93?-64:-50)+Math.sin(this.time*.24)*3:d-depths[id]
      obj.visible=z<14&&z>-159
      obj.position.set(placements[id],0,z)
    }
    this.hand.rotation.z=-this.time*PI/30
    this.gate.position.z=offset-144
    this.gate.visible=area===2&&offset<158
    const z=trainZ(offset)
    this.train.visible=area===3&&trainVisible(offset,z)
    this.train.position.set(-7,9.8,z)
    this.trainBeams.visible=this.train.visible
    this.trainBeams.position.copy(this.train.position)
    this.boat.visible=menu||area===1&&offset<165
    this.surface.visible=this.boat.visible||next===1&&offset>80
    this.boat.position.set(23+5*Math.cos(this.time*0.122),-6,-40+Math.sin(this.time*0.13)*10)
    const ferry=player.signal==='ferry'
    this.beacon.visible=!menu&&(ferry||player.signal==='train')
    if(this.beacon.visible) {
      const pos=ferry?this.boat.position:this.train.position
      this.beacon.position.set(pos.x+(ferry?7.44:0),pos.y+(ferry?7:-0.73),pos.z+(ferry?1.25:4.64))
      this.beacon.scale.setScalar(5+2*Math.sin(this.time*10))
    }
  }
  draw(player,dt,menu=false,shop=false,items=[]) {
    const freeze=this.hitStop>0
    const renderDt=freeze?dt*.12:dt
    this.hitStop=Math.max(0,this.hitStop-dt)
    this.time+=renderDt
    uniforms.uTime.value=this.time
    const distance=menu?mod(this.time*6.3+14,SECTION):player.distance
    this.finish.visible=!menu&&player.lap&&distance>player.finish-132
    this.finish.position.z=distance-player.finish
    this.supply.visible=!menu&&!!player.gate
    if(this.supply.visible) {
      this.supply.offer(player.offer)
      this.supply.position.z=distance-player.gate
    }
    const deckSection=Math.floor((distance+80)/SECTION), start=deckSection*SECTION
    const type=menu||player.ruins||player.lap&&start>=player.finish?null:deckType(deckSection,sectionAt(start,player.route))
    for(const deck of this.decks) {
      deck.model.visible=deck.type===type
      deck.model.position.z=distance-start
    }
    this.city.visible=!player.ruins
    this.sky.back.visible=!player.ruins
    const area=menu&&!player.ruins?1:player.area
    const finalStretch=player.lap&&distance>=player.finish-SECTION
    const next=menu||finalStretch?area:sectionAt(distance+SECTION,player.route)
    const blend=menu||player.finished||finalStretch?0:T.MathUtils.smoothstep(mod(distance,SECTION),player.ruins?153:restStart,SECTION)
    const exposure=sceneExposure(player.map,area,next,blend)
    this.renderer.toneMappingExposure=exposure
    if(this.bloom?.enabled) Object.assign(this.bloom,sceneBloom(exposure,this.bloomStrength))
    if(player.ruins) {
      this.ruins??=new RuinsScenery(this.scene)
      this.ruins.root.visible=true
      this.sky.birds.visible=false
      this.ruins.update(player,distance,this.time,menu,items,this.sky,blend)
    } else {
      if(this.ruins?.root.visible) {
        this.ruins.root.visible=false
        this.sky.set(this.sky.mode)
      }
      if(!menu&&!player.lap&&distance>=player.finish) {
        if(this.sky.mode!==1||this.sky.nextMode!==1) this.sky.set(1)
      } else if(this.weatherMode===automatic) this.sky.cycle(menu?0:distance)
      else if(this.sky.mode!==this.weatherMode) this.sky.set(this.weatherMode)
      this.show.update(player,this.time,menu)
      this.sky.update(this.time,menu?null:player.zone,!menu&&player.street==='steam',dt,area,next,blend)
      uniforms.uWeather.value.set(this.sky.night,this.sky.morning)
      this.updateStreet(distance,menu,player)
    }
    // Let the probe follow the blended sky, keeping highlight contrast
    // on ice and wet pavement without a second scene render.
    curvePhase.value=distance*PI/SECTION
    if(this.probes) {
      const weather=this.sky.fade.value>.5?this.sky.nextMode:this.sky.mode
      const probe=this.probes[probeIndex(player.ruins,blend>.5?next:area,weather)]
      if(this.scene.environment!==probe.texture) this.scene.environment=probe.texture
    }
    const fog=this.scene.fog.color
    const ambient=.2126*fog.r+.7152*fog.g+.0722*fog.b
    this.scene.environmentIntensity=this.environment*(1.08-.22*ambient)
    this.layers.update(player,distance,this.time,menu)
    this.course.update(player,menu,items,this.time)
    this.race.update(player,menu)
    this.runner.update(player,renderDt,menu?null:projectedLanding(player,items),menu)
    this.vfx.group.visible=!menu
    if(!menu) {
      this.runner.group.updateMatrixWorld()
      this.vfx.update(player,renderDt,this.runner)
      this.echo.update(player,renderDt)
    } else this.echo.group.visible=false
    this.pet.update(player,this.time,renderDt,menu,items)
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
      const lens=this.lens
      lens.update(player,renderDt,this.motion.matches)
      const turn=player.lane*LANE-player.x
      const speedFov=1.1+5.2*speedRatio(player.speed)
      const targetFov=player.dash||player.giant?12:player.boost?9.5:player.flight?7:player.mini?-3:player.focus?-4:speedFov
      this.fovBoost=damp(this.fovBoost,targetFov,player.focus?19:7,renderDt)
      this.shake=Math.max(0,this.shake-renderDt*3.45)
      this.roll=damp(this.roll,turn*0.029,13,renderDt)
      this.look=damp(this.look,player.x,14,renderDt)
      this.lift=damp(this.lift,player.floor+(player.giant?.53:0)+player.y*(player.flight?0.77:0.45)-player.land*0.2-(player.mini?0.63:0),12,renderDt)
      cam.fov=58+Math.max(0,1-aspect)*16+this.fovBoost+lens.fov
      const bump=this.shake*this.shake
      const z=6.1+Math.max(0,0.87-aspect)*5.6
      cam.position.set(this.look*(portrait?0.66:0.56)+bump*Math.sin(t*107)*0.19,
        Math.min(6.65,(portrait?3.72:3.36)+this.lift+lens.rise-this.runner.slide*0.45+bump*Math.cos(t*81)*0.22),
        z+lens.pull+bump*0.35-player.land*0.092)
      cam.rotation.set((portrait?-0.127:-0.168)+lens.pitch+player.y*0.007+this.runner.slide*0.029,
        this.look*0.018,this.roll)
    }
    if(shop&&portrait) cam.setViewOffset(innerWidth,innerHeight,0,innerHeight*0.28,innerWidth,innerHeight)
    else {
      if(cam.view) cam.view.enabled=false
      cam.updateProjectionMatrix()
    }
    this.renderer.info.reset()
    if(this.composer) {
      this.rushAmount=rushStrength(this.rushAmount,menu||this.motion.matches?null:player,renderDt,this.quality)
      this.rush.enabled=this.rushAmount>0
      this.rush.uniforms.strength.value=this.rushAmount
      this.composer.render(renderDt)
    }
    else this.renderer.render(this.scene,cam)
    if(!menu&&!player.settled&&this.highlights.check(player)) {
      const subject=this.subject.set(player.x,player.floor+player.y+1,0).project(cam)
      this.highlights.capture(player,this.renderer.domElement,.5+subject.x*.5,.5-subject.y*.5)
    }
    const stats=this.renderStats
    stats.frames++
    stats.calls=this.renderer.info.render.calls
    stats.triangles=this.renderer.info.render.triangles
    stats.points=this.renderer.info.render.points
    stats.lines=this.renderer.info.render.lines
    const elapsed=performance.now()-this.renderSampleStart
    if(elapsed>=1000) {
      stats.fps=stats.frames*1000/elapsed
      if(player.meter) {
        document.documentElement.dataset.renderStats=JSON.stringify({...stats,elapsed:Math.round(elapsed),gameplay:player.meter.summary()})
      }
      stats.frames=0
      this.renderSampleStart=performance.now()
    }
  }
}

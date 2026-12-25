import './style.css'
import { World } from './game/world.js'
import { Run, STEP, tier } from './game/run.js'
import { Meta } from './game/meta.js'
import { loadout } from './game/shop.js'
import { levels } from './game/events.js'
import { swipeDirection } from './game/controls.js'
import { Props } from './game/models.js'
import { AudioFX } from './game/audio.js'
import { Effects } from './game/effects.js'
import { UI } from './game/ui.js'

const $=id=>document.getElementById(id)
const audio=new AudioFX()
const meta=new Meta()
const profile=meta.data
const ui=new UI(action,meta)
const effects=new Effects($('effects'))
let world
try {
  world=new World($('world'))
} catch(error) {
  $('boot').textContent='场景加载失败，请使用支持 WebGL 2 的浏览器并开启硬件加速。'
  throw error
}
const props=new Props(world.scene)
const run=new Run((kind,message)=>{
  meta.learn(kind)
  audio.play(kind)
  ui.message(kind,message)
  effects.burst(kind,run.p,world.camera)
  if(kind==='hit'||kind==='crash') world.shake=1
  if(kind==='smash') world.shake=0.36
},{gear:loadout(profile)})
audio.mix(profile)
world.weather(profile.mode)
ui.set('title')
let previous=0, accumulated=0, crashTime=0, dirty=true
let gesture=null, wheelEnd=0
function settle() {
  meta.settle(run.p)
  ui.set('over',run.p)
  gesture=null
  accumulated=0
}
function action(name,value) {
  const state=ui.state
  if(name==='sound'||name==='volume') {
    if(name==='sound') profile.muted=!profile.muted
    audio.mix(profile)
    audio.unlock()
    if(name==='sound') audio.play('coin')
    ui.tools(); meta.save()
  } else if(name==='weather') {
    world.weather(value)
    profile.mode=value
    ui.tools(); meta.save()
    dirty=true
  } else if(['guide','shop','tasks','ranking','modes','settings'].includes(name)) {
    meta.refresh()
    ui.set(name,run.p)
  } else if(['category','period','board'].includes(name)) {
    ui[name]=value
    ui.set(state,run.p)
  } else if(name==='equip'||name==='buy') {
    if(meta.shop(name,value)) {
      audio.play('coin')
      run.p.gear=loadout(profile)
      dirty=true
      ui.set('shop')
    }
  } else if(['game','level','risk'].includes(name)) {
    if(name==='level'&&levels[value].unlock>profile.all.distance) return
    profile[name]=name==='risk'?!profile.risk:value
    meta.save()
    ui.set('modes')
  } else if(name==='finish'&&(state==='paused'||state==='revive')) {
    settle()
  } else if(name==='revive'&&state==='revive') {
    if(!meta.revive(run)) return ui.set('revive',run.p)
    crashTime=accumulated=0
    gesture=null
    previous=performance.now()
    ui.set('playing',run.p)
  } else if(name==='start'||name==='title') {
    const options=name==='start'?meta.begin(new Date(),profile.game==='endless'?ui.seed:undefined):{gear:loadout(profile)}
    if(!options) return ui.set('modes')
    run.reset(options); effects.clear(); ui.reset()
    gesture=null
    previous=performance.now()
    world.fovBoost=world.shake=world.runner.slide=world.runner.jump=0
    world.runner.group.rotation.set(0,0,0)
    accumulated=crashTime=0
    ui.set(name==='start'?'playing':'title',run.p)
    if(name==='start') {
      audio.play('start')
      ui.refresh(run.p,0)
    }
    dirty=true
  } else if(name==='pause'&&state==='playing'&&!run.p.dead) {
    gesture=null
    ui.set('paused',run.p)
  } else if((name==='resume'||name==='back')&&state==='paused') {
    ui.set('playing',run.p)
    previous=performance.now()
  } else if(name==='back'&&state!=='playing'&&state!=='revive') {
    action('title')
  } else if(state==='playing'&&!run.p.dead&&$('weathers').hidden) {
    run.input(name,value)
  }
}

const keyMap={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',
  ArrowUp:'jump',KeyW:'jump',Space:'jump',ArrowDown:'slide',KeyS:'slide',
  ShiftLeft:'slide',ShiftRight:'slide',KeyE:'dash',KeyF:'active'}
window.addEventListener('keydown',event=>{
  if(event.ctrlKey||event.metaKey||event.altKey) return
  audio.unlock()
  const key=event.code, state=ui.state
  if(event.target.matches?.('input')&&key!=='Escape') return
  if(key==='Tab') return
  if(event.target.closest?.('button:focus-visible')&&['Space','Enter'].includes(key)&&state!=='playing') return
  if(keyMap[key]||['Escape','KeyP','Enter'].includes(key)) event.preventDefault()
  if(event.repeat) return
  if(key==='Escape'&&!$('weathers').hidden) { ui.dropdown(false);return }
  if(key==='KeyP'||key==='Escape') {
    if(state==='playing') action('pause')
    else if(state==='over'&&key==='Escape') action('title')
    else action('back')
  } else if((key==='Space'||key==='Enter')&&['title','over','guide','paused','modes'].includes(state)) {
    action(state==='paused'?'resume':'start')
  } else if(keyMap[key]&&state==='playing') action(keyMap[key])
})
const swipe=(dx,dy)=>action(Math.abs(dx)>Math.abs(dy)?(dx<0?'left':'right'):(dy<0?'jump':'slide'))
window.addEventListener('pointerdown',e=>{
  audio.unlock()
  if(ui.state!=='playing'||!e.isPrimary||e.target.closest('button,nav')) return
  gesture={x:e.clientX,y:e.clientY,id:e.pointerId}
  e.target.setPointerCapture?.(e.pointerId)
},{capture:true})
function move(e) {
  if(!gesture||gesture.id!==e.pointerId) return
  const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y
  const direction=swipeDirection(dx,dy,innerWidth,innerHeight)
  if(direction) {
    action(direction,'touch')
    gesture=null
  }
}
window.addEventListener('pointermove',move)
window.addEventListener('pointerup',e=>{move(e);if(gesture?.id===e.pointerId) gesture=null})
window.addEventListener('pointercancel',()=>{gesture=null})
window.addEventListener('wheel',e=>{
  if(ui.state!=='playing'||e.ctrlKey) return
  e.preventDefault()
  const now=performance.now()
  if(now>wheelEnd && Math.max(Math.abs(e.deltaX),Math.abs(e.deltaY))>2) swipe(e.deltaX,e.deltaY)
  wheelEnd=now+110
},{passive:false})
window.addEventListener('resize',()=>{world.resize();effects.resize();dirty=true})
window.addEventListener('blur',()=>action('pause'))
window.addEventListener('pagehide',()=>{ profile.lastSeen=Date.now(); meta.save() })
document.addEventListener('visibilitychange',()=>{
  if(document.hidden) action('pause')
  else {
    meta.refresh()
    if(ui.state!=='playing') ui.set(ui.state,run.p)
  }
  previous=performance.now()
})

// Fixed physics steps keep collisions independent of frame rate. Skip GPU work
// under a frozen menu and never catch up time spent in a background tab.
function frame(now) {
  const dt=previous?Math.min(0.1,Math.max(0,(now-previous)/1000)):0
  previous=now
  const menu=!['playing','paused','revive','over'].includes(ui.state)
  const ticking=ui.state==='playing'&&$('weathers').hidden
  if(ticking) {
    accumulated+=dt
    while(accumulated>=STEP&&!run.p.dead&&!run.p.finished) {
      run.step()
      accumulated-=STEP
    }
    if(run.p.finished) settle()
    else if(run.p.dead) {
      crashTime+=dt
      if(crashTime>=0.37) {
        if(run.p.revived) settle()
        else { meta.refresh();ui.set('revive',run.p) }
      }
    } else audio.rhythm(run.p.speed,tier(run.p))
    ui.refresh(run.p,dt)
  }
  if(menu||ticking||dirty) {
    props.update(menu?[]:run.items,run.p.distance,world.time)
    world.draw(run.p,menu?dt:ticking?dt*run.p.scale:0,menu)
    effects.draw(run.p,world.time,dt,profile.mode,menu,world.camera)
    dirty=false
    $('boot').hidden=true
  }
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)

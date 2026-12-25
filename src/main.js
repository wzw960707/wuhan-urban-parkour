import './style.css'
import { World } from './game/world.js'
import { Run, STEP } from './game/run.js'
import { Props } from './game/models.js'
import { AudioFX } from './game/audio.js'
import { Effects } from './game/effects.js'
import { UI } from './game/ui.js'

const $=id=>document.getElementById(id)
const audio=new AudioFX()
const ui=new UI(action)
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
  audio.play(kind)
  ui.message(kind,message)
  effects.burst(kind,run.p,world.camera)
  if(kind==='hit'||kind==='crash') world.shake=1
  if(kind==='smash') world.shake=0.36
})
audio.muted=ui.records.muted
world.weather(ui.records.mode)
ui.set('title')
let previous=0, accumulated=0, crashTime=0, dirty=true
let gesture=null, wheelEnd=0
function action(name,value) {
  const state=ui.state
  if(name==='sound') {
    ui.records.muted=!ui.records.muted
    audio.mute(ui.records.muted)
    if(!audio.muted) audio.play('coin')
    ui.tools(); ui.save()
  } else if(name==='weather') {
    world.weather(value)
    ui.records.mode=value
    ui.tools(); ui.save()
    dirty=true
  } else if(name==='start'||name==='title') {
    run.reset(); effects.clear(); ui.reset()
    gesture=null
    world.fovBoost=world.shake=world.runner.slide=world.runner.jump=0
    world.runner.group.rotation.set(0,0,0)
    accumulated=crashTime=0
    ui.set(name==='start'?'playing':'title',run.p)
    if(name==='start') {
      audio.play('start')
      ui.refresh(run.p,0)
    }
    dirty=true
  } else if(name==='guide'&&state==='title') {
    ui.set('guide',run.p)
  } else if(name==='pause'&&state==='playing'&&!run.p.dead) {
    gesture=null
    ui.set('paused',run.p)
  } else if((name==='resume'||name==='back')&&state==='paused') {
    ui.set('playing',run.p)
    previous=performance.now()
  } else if(name==='back'&&state==='guide') {
    ui.set('title')
  } else if(state==='playing'&&!run.p.dead) {
    if(name==='dash'&&run.p.energy<100&&!run.p.dash) ui.message('energy','收集通币和热干面蓄能')
    run.input(name)
  }
}

const keyMap={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',
  ArrowUp:'jump',KeyW:'jump',Space:'jump',ArrowDown:'slide',KeyS:'slide',
  ShiftLeft:'slide',ShiftRight:'slide',KeyE:'dash'}
window.addEventListener('keydown',event=>{
  if(event.ctrlKey||event.metaKey||event.altKey) return
  audio.unlock()
  const key=event.code, state=ui.state
  if(key==='Tab') return
  if(event.target.closest?.('button:focus-visible')&&['Space','Enter'].includes(key)&&state!=='playing') return
  if(keyMap[key]||['Escape','KeyP','Enter'].includes(key)) event.preventDefault()
  if(event.repeat) return
  if(key==='Escape'&&!$('weathers').hidden) { ui.dropdown(false);return }
  if(key==='KeyP'||key==='Escape') {
    if(state==='playing') action('pause')
    else if(state==='over'&&key==='Escape') action('title')
    else action('back')
  } else if((key==='Space'||key==='Enter')&&state!=='playing') {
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
  if(Math.max(Math.abs(dx),Math.abs(dy))>Math.min(40,innerWidth*0.07)) {
    swipe(dx,dy)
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
document.addEventListener('visibilitychange',()=>{
  if(document.hidden) action('pause')
  previous=performance.now()
})

// Fixed physics steps keep collisions independent of frame rate. Skip GPU work
// under a frozen menu and never catch up time spent in a background tab.
function frame(now) {
  const dt=previous?Math.min(0.1,Math.max(0,(now-previous)/1000)):0
  previous=now
  const menu=ui.state==='title'||ui.state==='guide'
  const ticking=ui.state==='playing'&&$('weathers').hidden
  if(ticking) {
    accumulated+=dt
    while(accumulated>=STEP&&!run.p.dead) {
      run.step()
      accumulated-=STEP
    }
    if(run.p.dead) {
      crashTime+=dt
      if(crashTime>=0.37) ui.set('over',run.p)
    }
    ui.refresh(run.p,dt)
  }
  if(menu||ticking||dirty) {
    props.update(menu?[]:run.items,run.p.distance,world.time)
    world.draw(run.p,menu||ticking?dt:0,menu)
    effects.draw(run.p,world.time,dt,ui.records.mode,menu)
    dirty=false
    $('boot').hidden=true
  }
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)

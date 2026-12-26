import { heroAssets, localModels } from './game/heroAssets.js'
import { Coach } from './game/coaching.js'
import './style.css'
import { parseChallenge } from './game/challenge.js'
import { shareResult } from './game/poster.js'
import { World } from './game/world.js'
import { FrameMeter, watchContext, watchPage } from './game/display.js'
import { Run, STEP, tier, approaching, tutorialCue } from './game/run.js'
import { dailySeed, dailyStart } from './game/ruins.js'
import { Meta } from './game/meta.js'
import { loadout } from './game/shop.js'
import { levels } from './game/events.js'
import { keyMap, nativeActivation, swipeDirection, WheelGesture } from './game/controls.js'
import { Props } from './game/models.js'
import { AudioFX } from './game/audio.js'
import { Effects } from './game/effects.js'
import { UI } from './game/ui.js'

const $=id=>document.getElementById(id)
const diagnostic=new URLSearchParams(location.search).has('diagnostic')
if(Object.keys(localModels).length) await heroAssets.load(localModels)
const audio=new AudioFX()
const coach=new Coach()
const meta=new Meta()
const profile=meta.data
const ui=new UI(action,meta)
const effects=new Effects($('effects'))
let world
try {
  world=new World($('world'),effects)
} catch(error) {
  $('boot').textContent='场景加载失败，请使用支持 WebGL 2 的浏览器并开启硬件加速。'
  throw error
}
const props=new Props(world.scene)
const preview=()=>({gear:loadout(profile),map:profile.map,
  ruinsStart:profile.game==='daily'?dailyStart(dailySeed(profile.day.id)):profile.ruinsStart})
const run=new Run((kind,message)=>{
  if(!run.p.practice&&!run.p.ruins) meta.learn(kind)
  if(kind.startsWith('learn-')) {
    if(run.p.practice) run.p.ruinsTutorial[kind.slice(6)]=true
    else meta.learn(kind.slice(6))
  }
  audio.play(kind,run.p.dodgeChain)
  ui.message(kind,message)
  effects.burst(kind,run.p)
  world.highlights.offer(kind)
  if(kind==='hit'||kind==='crash') {
    world.shake=kind==='hit'?0.63:1
    world.hitStop=Math.max(world.hitStop,kind==='hit'?.034:.045)
  }
  if(kind==='smash') {
    world.shake=Math.max(world.shake,.36)
    world.hitStop=Math.max(world.hitStop,.025)
  }
},preview())
audio.mix(profile)
world.weather(profile.mode)
world.setQuality(profile.quality)
ui.set('title')
let previous=0, accumulated=0, crashTime=0, dirty=true
const wheel=new WheelGesture()
const noItems=[]
let gesture=null

const contextLost=watchContext($('world'),()=>{
  world.releaseLighting()
  suspendRun()
},()=>{
  world.createLighting()
  world.resize()
  effects.clear()
  accumulated=0
  previous=performance.now()
  dirty=true
},message=>{
  $('boot').textContent=message
  $('boot').hidden=!message
  $('overlay').inert=!!message
})

function clearInput() {
  run.p.meter?.pause()
  wheel.reset()
  gesture=null
  run.p.queuedTurn=null
}

function suspendRun() {
  clearInput()
  audio.transport(false)
  if(ui.state!=='playing') return
  if(!run.p.dead) ui.set('paused',run.p)
  else if(run.p.revived||run.p.practice) settle()
  else {
    meta.refresh()
    ui.set('revive',run.p)
  }
}

function restartCamera() {
  coach.reset()
  world.reset(run.p.ruins?profile.ruinsBest:profile.score)
  clearInput()
  previous=performance.now()
  accumulated=crashTime=0
}
function settle() {
  audio.transport(false)
  meta.settle(run.p)
  ui.set('over',run.p)
  clearInput()
  accumulated=0
}
function action(name,value) {
  if(contextLost()) return
  const state=ui.state
  if(['savePoster','copyPoster','copyLink'].includes(name)&&state==='over') {
    shareResult(name,run.p,$('share-note'),$('share-url'),$('poster'))
  } else if(name==='weeklyRule'&&(state==='modes'||state==='title')) {
    meta.refresh()
    profile.weeklyRule=!profile.weeklyRule
    meta.save()
    ui.set(state,run.p)
  } else if(name==='sound'||name==='volume') {
    if(name==='sound') profile.muted=!profile.muted
    audio.mix(profile)
    audio.unlock()
    if(name==='sound') audio.play('coin')
    ui.tools(); meta.save()
  } else if(name==='quality') {
    profile.quality=value
    world.setQuality(value)
    meta.save()
    ui.set('settings',run.p)
    dirty=true
  } else if(name==='weather') {
    world.weather(value)
    profile.mode=value
    ui.tools(); meta.save()
    dirty=true
  } else if(['guide','shop','tasks','ranking','modes','settings'].includes(name)) {
    meta.refresh()
    if(state==='over') run.reset(preview())
    if(name==='ranking') ui.rankMap=profile.map
    ui.set(name,run.p)
    dirty=true
  } else if(['category','period','board','rankMap','rankMode'].includes(name)) {
    ui[name]=value
    ui.set(state,run.p)
  } else if(name==='box'&&state==='shop') {
    const id=meta.box(value)
    run.p.gear=loadout(profile)
    ui.set('shop')
    if(id) {
      audio.play('chest')
      ui.purchase('box',id)
      dirty=true
    }
  } else if(name==='equip'||name==='buy') {
    if(meta.shop(name,value)) {
      audio.play('coin')
      run.p.gear=loadout(profile)
      dirty=true
      ui.set('shop')
      ui.purchase(name,value)
    } else ui.set('shop')
  } else if(name==='map'||name==='swapRun'||name==='ruinsStart') {
    meta.selectRoute(name==='ruinsStart'?name:'map',value)
    if(name==='swapRun') {
      if(profile.game==='timed'&&profile.day.timed) profile.game='endless'
      return action('start')
    }
    run.reset(preview())
    restartCamera()
    ui.set(state,run.p)
    dirty=true
  } else if(name==='theme'||name==='startArea') {
    meta.selectRoute(name,value)
    ui.set('modes')
  } else if(['game','level','risk'].includes(name)) {
    if(name==='level'&&levels[value].unlock>profile.all.distance) return
    profile[name]=name==='risk'?!profile.risk:value
    if(name==='game'&&profile.map==='ruins') {
      run.reset(preview())
      dirty=true
    }
    meta.save()
    ui.set('modes')
  } else if(name==='finish'&&(state==='paused'||state==='revive')) {
    settle()
  } else if(name==='revive'&&state==='revive') {
    if(!meta.revive(run)) return ui.set('revive',run.p)
    clearInput()
    crashTime=accumulated=0
    previous=performance.now()
    ui.set('playing',run.p)
  } else if(name==='start'||name==='title'||name==='revenge'&&state==='over'||name==='challenge'&&state==='title') {
    if(state==='playing'||state==='revive'||state==='paused') return
    if(name==='start'&&state==='modes'&&$('seed')&&!$('seed').reportValidity()) return
    const options=name==='challenge'?meta.challenge(value):name==='revenge'?meta.replay(run.p):name==='start'?meta.begin(new Date(),profile.game==='endless'?ui.seed:undefined):preview()
    if(!options) return ui.set('modes')
    const fromLink=name==='challenge'||name==='revenge'&&run.p.fromLink
    run.reset(options)
    run.p.fromLink=fromLink
    if(run.p.practice) {
      run.p.lessons={...profile.lessons}
      run.p.ruinsTutorial={...profile.ruinsTutorial}
    }
    if(diagnostic&&name!=='title') run.p.meter=new FrameMeter(profile.quality)
    restartCamera()
    ui.reset()
    ui.set(name==='title'?'title':'playing',run.p)
    if(name!=='title') {
      if(options.practice) ui.message('enter','同种子练习 · 不入榜、不结算奖励')
      audio.play('start')
      ui.refresh(run.p,0)
    }
    dirty=true
  } else if(name==='pause'&&state==='playing') {
    suspendRun()
  } else if((name==='resume'||name==='back')&&state==='paused') {
    ui.set('playing',run.p)
    previous=performance.now()
  } else if(name==='back'&&state!=='playing'&&state!=='revive') {
    action('title')
  } else if(state==='playing'&&!run.p.dead&&$('weathers').hidden) {
    run.input(name,value)
  }
}

window.addEventListener('keydown',event=>{
  if(contextLost()||event.ctrlKey||event.metaKey||event.altKey) return
  audio.unlock()
  const key=event.code, state=ui.state
  if(event.target.matches?.('input')&&key!=='Escape') {
    if(key==='Enter'&&state==='modes'&&!event.repeat) {
      event.preventDefault()
      action('start')
    }
    return
  }
  if(key==='Tab'||nativeActivation(event.target,key,state)) return
  if(keyMap[key]||['Escape','KeyP','Enter'].includes(key)) event.preventDefault()
  if(event.repeat) return
  if(key==='Escape'&&!$('weathers').hidden) { ui.dropdown(false);return }
  if(!$('weathers').hidden) return
  if(key==='KeyP'&&state!=='paused'&&state!=='playing') return
  if(key==='KeyP'||key==='Escape') {
    if(state==='playing') action('pause')
    else if(state==='over'&&key==='Escape') action('title')
    else if(state!=='title') action('back')
  } else if((key==='Space'||key==='Enter')&&['title','over','guide','paused','modes'].includes(state)) {
    action(state==='paused'?'resume':state==='over'&&(profile.game==='timed'||run.p.fromLink)?'modes':'start')
  } else if(keyMap[key]&&state==='playing') action(keyMap[key])
})
window.addEventListener('pointerdown',e=>{
  audio.unlock()
  if(ui.state!=='playing'||run.p.dead||!$('weathers').hidden||!e.isPrimary||e.button!==0||e.target.closest('button,nav')) return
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
window.addEventListener('pointercancel',e=>{if(gesture?.id===e.pointerId) gesture=null})
window.addEventListener('wheel',e=>{
  if(ui.state!=='playing'||e.ctrlKey) return
  e.preventDefault()
  const factor=e.deltaMode===0?1:e.deltaMode===1?16:innerHeight
  const direction=wheel.move(e.deltaX*factor,e.deltaY*factor,performance.now())
  if(direction) action(direction,'touch')
},{passive:false})
window.addEventListener('resize',()=>{
  if(!contextLost()) world.resize()
  effects.resize()
  if(ui.state==='title') ui.set('title')
  dirty=true
})
watchPage(window,suspendRun,()=>{
  audio.foreground(false)
  meta.leave()
},()=>{
  audio.foreground(true)
  meta.refresh(new Date(),true)
  if(ui.state!=='playing') ui.set(ui.state,run.p)
  previous=performance.now()
})

// Fixed physics steps keep collisions independent of frame rate. Skip GPU work
// under a frozen menu and never catch up time spent in a background tab.
function frame(now) {
  if(contextLost()) {
    requestAnimationFrame(frame)
    return
  }
  const dt=previous?Math.min(0.1,Math.max(0,(now-previous)/1000)):0
  previous=now
  const menu=ui.state!=='playing'&&ui.state!=='paused'&&ui.state!=='revive'&&ui.state!=='over'
  const animating=ui.state==='title'||ui.state==='shop'
  const ticking=ui.state==='playing'&&$('weathers').hidden&&!document.hidden
  if(ticking&&!run.p.dead) run.p.meter?.frame(now)
  else run.p.meter?.pause()
  audio.transport(ticking&&!run.p.dead)
  const coached=ticking&&!run.p.dead?dt*coach.tick(dt):dt
  if(ticking) {
    // Keep the 60-second challenge on its original clock.
    accumulated+=run.p.mode==='timed'?dt:coached
    while(accumulated>=STEP&&!run.p.dead&&!run.p.finished) {
      run.step()
      accumulated-=STEP
    }
    if(run.p.dead) {
      crashTime+=dt
      if(crashTime>=0.72) {
        if(run.p.revived||run.p.practice) settle()
        else { meta.refresh();ui.set('revive',run.p) }
      }
    } else if(!run.p.finished) audio.rhythm(run.p.speed,tier(run.p),run.p.area,run.p.ruins)
    ui.refresh(run.p,dt)
  }
  if(animating||ticking||dirty) {
    const p=run.p
    const delta=animating||ticking&&p.dead?dt:ticking?coached*p.scale:0
    const danger=ticking?approaching(p,run.items):null
    if(ticking) coach.prompt(p,danger,meta)
    const cue=tutorialCue(p,danger,run.items,p.ruins?p.ruinsTutorial??profile.ruinsTutorial:profile.tutorial)
    if(cue?.ruins&&p.distance>=150&&(p.practice?p.lessons:profile.lessons)[danger.kind]) cue.item.taught=true
    ui.prompt(p,cue,danger,run.items,coach.text)
    props.update(menu?noItems:run.items,p.distance,p.ruins?p.time:world.time,p.x,cue,p.street==='steam',p.ruins,p.route)
    world.draw(p,delta,menu,ui.state==='shop',menu?noItems:run.items)
    effects.morning=world.sky.morning
    effects.draw(p,world.time,delta,world.sky.night,menu,world.camera,cue?null:danger,run.items,world.runner)
    if(ticking&&p.finished) settle()
    dirty=false
    $('boot').hidden=true
  }
  requestAnimationFrame(frame)
}
const challenge=parseChallenge(location.search)
if(challenge) action('challenge',challenge)
requestAnimationFrame(frame)

import { icon } from './icons.js'
import { drawLogo } from './logo.js'
import { areas, sectionAt, SECTION } from './route.js'
import { weather } from './sky.js'
import { multi, tier } from './run.js'
import { catalog } from './shop.js'
import { events, eventStart, eventEnd, restStart } from './events.js'
import { goal } from './missions.js'
import { balance, ghostHint, revivePrice } from './meta.js'
import { integer, modeName, funds, mileage, modePanel, shopPanel, taskPanel, rankPanel, volumePanel } from './panels.js'

const $=id=>document.getElementById(id)
const messages=['announce','bonus','chain-pop']
const update=(el,value)=>{ if(el.textContent!==value) el.textContent=value }
const guide=
  '<div class="instructions">'+
    '<p><b>左右变道</b><span>A / D　← / →　左右滑动</span></p>'+
    '<p><b>跳跃</b><span>W / ↑ / 空格　上滑，连按二段跳</span></p>'+
    '<p><b>滑铲</b><span>S / ↓ / Shift　下滑，空中可速降</span></p>'+
    '<p><b>冲刺 / 取消</b><span>E 或点能量条 · 取消返还余量</span></p>'+
    '<p><b>主动道具</b><span>F 或点道具 · 每局一次</span></p>'+
    '<p><b>暂停</b><span>Esc / P　或点右上角暂停键</span></p>'+
  '</div><p class="hint">跟币变道，跳过单车和围挡，滑过限高杆。热干面补盾蓄能。每 6 连击升一档，最高 ×5，停 2.45s 开始衰减。满能量冲刺币值翻倍，撞障减速，×3 起冲刺再加 50% 分。无伤通过事件可得徽章。</p>'
function button(id,text,iconName,primary=false) {
  return '<button class="'+(primary?'primary':'secondary')+'" data-do="'+id+'">'+icon(iconName)+text+'</button>'
}

export class UI {
  constructor(action,meta) {
    this.meta=meta
    this.records=meta.data
    this.category='hero'
    this.period='day'
    this.board='top'
    this.action=action
    this.state='title'
    this.timer={bonus:0,announce:0,'chain-pop':0}
    this.buffs=[]
    this.dashBar=$('dash').querySelector('i')
    drawLogo($('logo'))
    document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon))
    $('start').onclick=()=>action('start')
    $('guide').onclick=()=>action('guide')
    $('dash').onclick=()=>action('dash')
    $('active').onclick=()=>action('active')
    $('pause').onclick=()=>action('pause')
    $('close').onclick=()=>action('back')
    $('choices').onclick=$('sections').onclick=$('content').onclick=event=>{
      const target=event.target.closest('button[data-do]')
      if(target) action(target.dataset.do,target.dataset.value)
    }
    $('content').oninput=event=>{
      const input=event.target
      if(input.id==='seed'&&input.validity.valid) this.seed=input.value===''?undefined:input.valueAsNumber
      if(input.dataset.volume) {
        this.records[input.dataset.volume]=input.valueAsNumber
        input.nextElementSibling.textContent=input.value+'%'
        action('volume')
      }
    }
    $('sound').onclick=()=>action('sound')
    $('atmosphere').onclick=()=>{
      this.dropdown($('weathers').hidden)
    }
    weather.forEach(({icon:name,name:text},index)=>{
      const btn=document.createElement('button')
      btn.innerHTML=icon(name)+text
      btn.onclick=()=>{
        action('weather',index)
        this.dropdown(false)
      }
      $('weathers').appendChild(btn)
    })
    document.addEventListener('pointerdown',e=>{
      if(!e.target.closest('#atmosphere,#weathers')) this.dropdown(false)
    })
    this.tools()
  }
  dropdown(open) {
    $('atmosphere').setAttribute('aria-expanded',String(open))
    $('weathers').hidden=!open
  }
  tools() {
    const {muted,mode}=this.records
    $('sound').innerHTML=icon(muted?'mute':'sound')
    $('sound').setAttribute('aria-label',muted?'开启声音':'静音')
    $('sound').setAttribute('aria-pressed',String(muted))
    $('atmosphere').innerHTML=icon(weather[mode].icon)+'<span>'+weather[mode].name+'</span>'+icon('chevron')
    ;[...$('weathers').children].forEach((b,i)=>b.classList.toggle('active',i===mode))
  }
  set(state,p) {
    this.dropdown(false)
    const changed=this.state!==state
    this.state=state
    $('game').dataset.state=state
    const profile=this.records, modal=state!=='title'&&state!=='playing'
    $('menu').hidden=state!=='title'
    $('hud').hidden=state!=='playing'
    $('pause').hidden=state!=='playing'
    $('overlay').hidden=!modal
    $('tools').hidden=modal
    $('best').textContent=integer(this.records.score)
    $('farthest').textContent=integer(this.records.distance)
    if(state==='title') {
      $('wallet').textContent=funds(profile)
      $('mode-label').textContent=modeName(profile.game,profile.level,profile.risk)+' ›'
      $('notice').textContent=this.meta.sessionOnly?'无法写入本地存档 · 仅本次有效':this.meta.notices.join(' · ')||mileage(profile)
      $('loadout').textContent=Object.values(profile.equipped).filter(id=>id!=='classic').map(id=>catalog[id].name).join('  /  ')+(this.meta.weekend?' · 周末双倍币':'')
      $('start-label').textContent=profile.game==='timed'&&profile.day.timed?'切换赛道':'开始奔跑'
    }
    if(!modal) return
    $('close').hidden=['over','revive'].includes(state)
    const start=profile.game==='timed'&&profile.day.timed?button('modes','切换赛道','flag',true):button('start','开始奔跑','play',true)
    const home=button('title','返回首页','home')
    const resume=button('resume','继续奔跑','play',true)
    const retry=profile.game==='timed'?button('modes','切换模式','flag',true):button('start','再跑一次','restart',true)
    const dialog=(eyebrow,title,content,choices)=>{
      $('eyebrow').textContent=eyebrow
      $('dialog-title').textContent=title
      const scroll=changed?0:$('content').scrollTop
      $('content').innerHTML=content
      $('content').scrollTop=scroll
      $('choices').innerHTML=choices
    }
    if(state==='guide') return dialog('WUHAN URBAN PARKOUR','操作指南',guide,start)
    if(state==='modes') return dialog('ROUTE / 01','选择赛道',modePanel(profile,this.seed),profile.game==='timed'&&profile.day.timed?home:start+home)
    if(state==='shop') return dialog(funds(profile),'跑者工坊',shopPanel(profile,this.category),start+home)
    if(state==='tasks') return dialog(funds(profile),'江城任务',taskPanel(profile,this.period),start+home)
    if(state==='ranking') return dialog('LOCAL / TOP 10','本机排行榜',rankPanel(profile,this.board),home)
    if(state==='settings') return dialog('SOUND MIX','音量设置',volumePanel(profile),home)
    const stats='<div class="stats"><div>本次得分<strong>'+integer(p.score)+'</strong></div><div>奔跑距离<strong>'+integer(p.distance)+' m</strong></div></div>'
    const summary=`<p class="recap">${modeName(p.mode,p.level,p.risk)} · 种子 ${p.seed}<br>通币 ${p.coins} · 闪避 ${p.dodges} · 徽章 ${p.badges} · 最高连击 ×${p.peak}</p>`
    const district=areas[p.mode==='tour'&&p.finished?3:sectionAt(p.distance)]
    const finish=button('finish','结束结算','flag')
    if(state==='paused') dialog(district,'已暂停',stats+summary,resume+finish)
    if(state==='revive') {
      const cost=revivePrice(profile), available=balance(profile,p)
      const offer=available>=cost?button('revive',`复活 ${cost} 币`,'restart',true):''
      dialog('每局一次 · 今日每次涨 10 币','继续奔跑？',stats+summary+`<p class="hint">可用 ${available} 币（含本局） · ${offer?'复活恢复一层盾，保护 2.5 秒。':`不足 ${cost} 币，暂不能复活。`}</p>`,offer+finish)
    }
    if(state==='over') {
      const result=p.settled
      const title=p.finished?(p.mode==='tour'?'巡礼通关！':'挑战完成！'):result.best?'刷新最高分！':'本次跑酷结束'
      const detail=`<p class="hint">入账 +${result.income} · 余额 ${profile.wallet} 币${result.feedback.length?'<br>'+result.feedback.join(' · '):''}<br>${mileage(profile)}</p>`
      dialog(result.best?'个人新纪录':district,title,stats+summary+detail,retry+home)
    }
  }
  message(kind,text) {
    if(!text) return
    const id=['soon','enter','event','preview'].includes(kind)?'announce':['tier','dodge'].includes(kind)?'chain-pop':'bonus'
    const el=$(id)
    el.textContent=text
    el.classList.add('on')
    this.timer[id]=id==='announce'?1.95:1.18
  }
  reset() {
    for(const id of messages) {
      this.timer[id]=0
      $(id).classList.remove('on')
    }
  }
  refresh(p,dt) {
    for(const id of messages) {
      if(this.timer[id]>0) {
        this.timer[id]-=dt
        if(this.timer[id]<=0) $(id).classList.remove('on')
      }
    }
    update($('score'),integer(p.score))
    update($('distance'),integer(p.distance))
    update($('multiplier'),'×'+multi(p))
    $('chain').firstElementChild.style.transform=`scaleX(${Math.min(1,p.streak/24)})`
    const stage=tier(p)
    const hud=$('hud')
    if(hud.dataset.stage!==String(stage)) hud.dataset.stage=stage
    if(hud.dataset.zone!==(p.zone??'')) hud.dataset.zone=p.zone??''
    $('multiplier').classList.toggle('hot',stage>=3)
    update($('area'),p.zone==='rest'?'桥下补给':events[p.zone]?.name??areas[sectionAt(p.distance)])
    update($('objective'),goal(this.records,p))
    const ghost=ghostHint(this.records,p)
    update($('race-info'),`通币 ${p.coins}`+(ghost?' · '+ghost:''))
    const done=this.records.tutorial
    update($('tutorial'),p.distance>=64?'':!done.turn?'← → 左右滑动 / A D 变道':!done.jump?'↑ 上滑 / 空格 跳跃':!done.slide?'↓ 下滑 / S 滑铲':'')
    if($('active').disabled===p.activeReady) $('active').disabled=!p.activeReady
    update($('active').lastElementChild,p.activeReady?catalog[p.gear.active].name:'已使用')
    const offset=p.distance%SECTION
    const progress=p.zone==='rest'?(offset-restStart)/(SECTION-restStart):
      p.zone?(offset-eventStart)/(eventEnd-eventStart):offset/SECTION
    $('progress').firstElementChild.style.transform='scaleX('+progress+')'
    const ready=p.energy===100&&!p.dash
    $('dash').classList.toggle('ready',ready)
    update($('power'),p.dash?Math.ceil(p.dash)+'s':ready?'冲刺！':p.energy+'%')
    update($('dash-label'),p.dash?'再按取消':'热干面能量')
    const fill=p.dash?p.dash/p.gear.duration:p.energy/100
    this.dashBar.style.transform='scaleX('+fill+')'
    update($('speed').firstElementChild,String(Math.round(p.speed*3.6)))
    const buffs=this.buffs
    buffs.length=0
    if(p.drag) buffs.push('减速')
    if(p.dash) buffs.push('通币 ×2')
    if(p.slow) buffs.push(`慢速 ${Math.ceil(p.slow)}s`)
    if(p.grace) buffs.push('保护 '+Math.ceil(p.grace)+'s')
    else buffs.push(p.shield?'护盾 ×'+p.shield:'无盾')
    if(p.magnet) buffs.push('磁铁 '+Math.ceil(p.magnet)+'s')
    if(p.double) buffs.push('双倍 '+Math.ceil(p.double)+'s')
    if(p.streak>=3) buffs.push(p.streak+' 连击')
    update($('status'),buffs.join(' · '))
  }
}

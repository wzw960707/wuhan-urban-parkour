import { icon } from './icons.js'
import { drawLogo } from './logo.js'
import { areas, sectionAt, SECTION } from './route.js'
import { weather } from './sky.js'
import { multi, dashDuration } from './run.js'

const $=id=>document.getElementById(id)
const integer=n=>Math.floor(n).toLocaleString('zh-CN')
const update=(el,value)=>{ if(el.textContent!==value) el.textContent=value }
const recordsKey='wuhan-parkour-v1'
const empty={score:0,distance:0,muted:false,mode:0}
function load() {
  try {
    const value=JSON.parse(localStorage.getItem(recordsKey))
    if(value && Number.isFinite(value.score)&&Number.isFinite(value.distance)&&Number.isInteger(value.mode)&&weather[value.mode]) return {...empty,...value}
  } catch { /* Private browsing may disable storage. */ }
  return {...empty}
}
const guide=
  '<div class="instructions">'+
    '<p><b>左右变道</b><span>A / D　← / →　左右滑动</span></p>'+
    '<p><b>跳跃</b><span>W / ↑ / 空格　上滑，连按二段跳</span></p>'+
    '<p><b>滑铲</b><span>S / ↓ / Shift　下滑，空中可速降</span></p>'+
    '<p><b>护盾冲刺</b><span>能量满后按 E 或点能量条</span></p>'+
    '<p><b>暂停</b><span>Esc / P　或点右上角暂停键</span></p>'+
  '</div><p class="hint">跟着通币变道，跳过单车和围挡，滑过限高杆。开局自带一层护盾，热干面可补盾并蓄能。磁铁吸币，紫色积分牌让得分翻倍。</p>'
function button(id,text,iconName,primary=false) {
  return '<button class="'+(primary?'primary':'secondary')+'" data-do="'+id+'">'+icon(iconName)+text+'</button>'
}

export class UI {
  constructor(action) {
    this.records=load()
    this.action=action
    this.state='title'
    this.timer={bonus:0,announce:0}
    drawLogo($('logo'))
    document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon))
    $('start').onclick=()=>action('start')
    $('guide').onclick=()=>action('guide')
    $('dash').onclick=()=>action('dash')
    $('pause').onclick=()=>action('pause')
    $('close').onclick=()=>action('back')
    $('choices').onclick=e=>{
      const button=e.target.closest('button')
      if(button) action(button.dataset.do)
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
  save() {
    try {localStorage.setItem(recordsKey,JSON.stringify(this.records))} catch { /* Session-only high scores. */ }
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
    this.state=state
    $('game').dataset.state=state
    const modal=['guide','paused','over'].includes(state)
    $('menu').hidden=state!=='title'
    $('hud').hidden=state!=='playing'
    $('pause').hidden=state!=='playing'
    $('overlay').hidden=!modal
    $('best').textContent=integer(this.records.score)
    $('farthest').textContent=integer(this.records.distance)
    if(!modal) return
    $('close').hidden=state==='over'
    const start=button('start','开始奔跑','play',true)
    const home=button('title','返回首页','home')
    const resume=button('resume','继续奔跑','play',true)
    const retry=button('start','再跑一次','restart',true)
    const dialog=(eyebrow,title,content,choices)=>{
      $('eyebrow').textContent=eyebrow
      $('dialog-title').textContent=title
      $('content').innerHTML=content
      $('choices').innerHTML=choices
    }
    if(state==='guide') {
      dialog('WUHAN URBAN PARKOUR','操作指南',guide,start)
      return
    }
    const best=p.score>this.records.score
    if(state==='over') {
      this.records.score=Math.max(this.records.score,Math.floor(p.score))
      this.records.distance=Math.max(this.records.distance,Math.floor(p.distance))
      this.save()
    }
    const stats='<div class="stats"><div>本次得分<strong>'+integer(p.score)+'</strong></div><div>奔跑距离<strong>'+integer(p.distance)+' m</strong></div></div>'
    const summary='<p class="recap">江城通币 '+p.coins+' 枚　·　极限闪避 '+p.dodges+' 次</p>'
    const district=areas[sectionAt(p.distance)]
    if(state==='paused') dialog(district,'已暂停',stats+summary,resume+home)
    if(state==='over') dialog(district,best?'刷新最高分！':'本次跑酷结束',stats+summary+'<p class="recap">最高分 '+integer(this.records.score)+'　·　最远 '+integer(this.records.distance)+' m</p>',retry+home)
  }
  message(kind,text) {
    if(!text) return
    const id=['soon','enter'].includes(kind)?'announce':'bonus'
    const el=$(id)
    el.textContent=text
    el.classList.add('on')
    this.timer[id]=id==='announce'?1.95:1.18
  }
  reset() {
    for(const id of Object.keys(this.timer)) {
      this.timer[id]=0
      $(id).classList.remove('on')
    }
  }
  refresh(p,dt) {
    for(const id of Object.keys(this.timer)) {
      if(this.timer[id]>0) {
        this.timer[id]-=dt
        if(this.timer[id]<=0) $(id).classList.remove('on')
      }
    }
    update($('score'),integer(p.score))
    update($('distance'),integer(p.distance))
    update($('multiplier'),'×'+multi(p))
    update($('area'),areas[sectionAt(p.distance)])
    $('progress').firstElementChild.style.transform='scaleX('+p.distance%SECTION/SECTION+')'
    const ready=p.energy===100&&!p.dash
    $('dash').classList.toggle('ready',ready)
    update($('power'),p.dash?Math.ceil(p.dash)+'s':ready?'冲刺！':p.energy+'%')
    const fill=p.dash?p.dash/dashDuration:p.energy/100
    $('dash').querySelector('i').style.transform='scaleX('+fill+')'
    update($('speed').firstElementChild,String(Math.round(p.speed*3.6)))
    const buffs=[]
    if(p.dash) buffs.push('无敌冲刺')
    if(p.shield) buffs.push('护盾 ×1')
    if(p.magnet) buffs.push('磁铁 '+Math.ceil(p.magnet)+'s')
    if(p.double) buffs.push('双倍 '+Math.ceil(p.double)+'s')
    if(p.streak>=3) buffs.push(p.streak+' 连击')
    update($('status'),buffs.join('　'))
  }
}

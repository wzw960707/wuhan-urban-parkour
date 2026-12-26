import { poster } from './poster.js'
import { finishing } from './moves.js'
import { rules, weekRule } from './challenge.js'
import { biomes, dailySeed, dailyStart, fragments } from './ruins.js'
import { icon } from './icons.js'
import { drawLogo } from './logo.js'
import { areas, themes } from './route.js'
import { weatherOptions as weather } from './sky.js'
import { compactCount, statusLine, ruinsPrompt, liveBuffs, diagnosis, highlights, raceStatus, briefNotice } from './readouts.js'
import { multi, tier } from './run.js'
import { dishes, partnerFor } from './market.js'
import { catalog } from './shop.js'
import { goal, currency } from './missions.js'
import { balance, ghostHint, revivePrice } from './meta.js'
import { atlas, nextRunPanel, mapNames, mapPicker, integer, modeName, funds, mileage, modePanel, shopPanel, taskPanel, rankPanel, volumePanel } from './panels.js'

const $=id=>document.getElementById(id)
const compact=()=>innerWidth<=780||innerHeight<=550
const pop=el=>{
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
    el.animate([{scale:'1.13',color:'#fff3a2'},{scale:'1'}],{duration:240,easing:'ease-out'})
}
const update=(el,value)=>{ if(el.textContent!==value) el.textContent=value }
const guide='<div class="instructions">'+
  '<p><b>变道</b><span>← →　A / D　左右滑</span></p>'+
  '<p><b>跳跃 / 二段跳</b><span>↑　空格　上滑</span></p>'+
  '<p><b>滑铲 / 速降</b><span>↓　Shift　下滑</span></p>'+
  '<p><b>冲刺 / 取消 / 终结</b><span>E　点能量条</span></p>'+
  '<p><b>主动道具</b><span>F　点道具</span></p>'+
  '<p><b>暂停</b><span>Esc　P</span></p></div>'
const actions={jump:'↑ 上滑跳跃',slide:'↓ 下滑滑铲',turn:'← → 左右变道'}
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
    this.timer=0
    this.lastStage=1
    this.dashBar=$('dash').querySelector('i')
    drawLogo($('logo'))
    document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon))
    $('weekly-rule').onclick=()=>action('weeklyRule')
    $('start').onclick=()=>action('start')
    $('guide').onclick=()=>action('guide')
    $('dash').onclick=()=>action('dash')
    $('active').onclick=()=>action('active')
    $('pause').onclick=()=>action('pause')
    $('close').onclick=()=>action('back')
    $('map-picker').onclick=$('choices').onclick=$('sections').onclick=$('content').onclick=event=>{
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
    const inRun=p&&['playing','paused','revive','over'].includes(state)
    const ruins=inRun?p.ruins:profile.map==='ruins'
    $('game').dataset.map=inRun?p.map:profile.map
    $('atmosphere').hidden=ruins||inRun
    const count=compact()?compactCount:integer
    $('best').textContent=count(ruins?profile.ruinsBest:profile.score)
    $('farthest').textContent=count(ruins?profile.ruinsDistance:profile.distance)
    $('dash').setAttribute('aria-label',ruins?'金徽冲刺或取消':'热干面冲刺或取消')
    $('dash').firstElementChild.innerHTML=icon(ruins?'sun':'bowl')
    if(state==='title') {
      const rule=rules[weekRule(profile.week.id)]
      update($('weekly-rule'),'本周 · '+rule.name+'　'+(profile.weeklyRule?'开':'关'))
      $('weekly-rule').title=rule.tip
      $('weekly-rule').setAttribute('aria-pressed',String(profile.weeklyRule))
      $('map-picker').innerHTML=mapPicker(profile.map)
      $('brand').textContent=ruins?'MYTHIC RUINS':'WUHAN URBAN PARKOUR'
      $('place').textContent=areas[profile.startArea]+'出发'
      $('wallet').textContent=funds(profile)
      $('mode-label').textContent='选赛道 ›'
      $('notice').textContent=this.meta.sessionOnly?'存档不可用 · 仅本次有效':this.meta.clockBehind?'本机日期较早 · 沿用存档日进度':this.meta.notices.join(' · ')||mileage(profile)
      $('loadout').textContent=modeName(profile.game,profile.level,profile.risk)+' · '+themes[profile.theme].name+' · '+areas[profile.startArea].split(' · ')[0]+'出发'+(this.meta.weekend?' · 周末双倍通币':'')
      if(ruins) {
        const daily=profile.game==='daily'
        const start=daily?dailyStart(dailySeed(profile.day.id)):profile.ruinsStart
        $('place').textContent=biomes[start]
        $('loadout').textContent=modeName(profile.game,profile.level,profile.risk)+' · '+biomes[start]+'出发 · 探索 '+profile.biomes.length+'/8'+(this.meta.weekend?' · 周末双倍金徽':'')
      }
      $('start-label').textContent=profile.game==='timed'&&profile.day.timed?'切换赛道':profile.game==='daily'?'挑战今日奇境':'开始奔跑'
    }
    if(!modal) return
    $('close').hidden=['over','revive'].includes(state)
    const start=profile.game==='timed'&&profile.day.timed?button('modes','切换赛道','flag',true):button('start','开始奔跑','play',true)
    const home=button('title','返回首页','home')
    const resume=button('resume','继续奔跑','play',true)
    const retry=profile.game==='timed'||p?.fromLink?button('modes','选择赛道','flag',true):button('start','再跑一次','restart',true)
    const dialog=(eyebrow,title,content,choices)=>{
      const focused=document.activeElement?.dataset
      const previous=focused?.do, value=focused?.value
      $('eyebrow').textContent=eyebrow
      $('dialog-title').textContent=title
      const scroll=changed?0:$('content').scrollTop
      $('content').innerHTML=content
      $('content').scrollTop=scroll
      $('choices').innerHTML=choices
      if(!changed&&previous) {
        const next=[...$('content').querySelectorAll('button')].find(b=>b.dataset.do===previous&&b.dataset.value===value)
        next?.focus({preventScroll:true})
      }
    }
    if(state==='guide') return dialog(mapNames[profile.map],'按键速查',guide,start)
    if(state==='modes') return dialog('ROUTE / 01','选择赛道',modePanel(profile,this.seed),profile.game==='timed'&&profile.day.timed?home:start+home)
    if(state==='shop') return dialog(funds(profile),'跑者工坊',shopPanel(profile,this.category),start+home)
    if(state==='tasks') return dialog(funds(profile),'任务与图鉴',taskPanel(profile,this.period),start+home)
    if(state==='ranking') return dialog('LOCAL / TOP 10','本机排行榜',rankPanel(profile,this.board,this.rankMap,this.rankMode),home)
    if(state==='settings') return dialog('SETTINGS','音量与画质',volumePanel(profile),home)
    const sample=p.meter?.summary()
    const diagnostic=sample?`<p class="recap">画质 ${sample.quality} · 最近 ${sample.samples} 帧 · ${sample.fps} FPS<br>帧间隔 P50 / P95 / P99　${sample.p50} / ${sample.p95} / ${sample.p99} ms</p>`:''
    const stats='<div class="stats"><div>本次得分<strong>'+integer(p.score)+'</strong></div><div>奔跑距离<strong>'+integer(p.distance)+' m</strong></div></div>'+(state==='over'?'':diagnostic)
    const found=Object.keys(dishes).filter(id=>p.breakfast[id])
    const menu=found.map(id=>`${dishes[id]} ×${p.breakfast[id]}`).join(' · ')
    const styles=[p.practice?'练习':'',rules[p.rule]?.name,...p.styles.map(card=>card.title),p.perfects?'精准落地 ×'+p.perfects:'',p.chainBest?'最高连闪 ×'+p.chainBest:''].filter(Boolean)
    const summary=(styles.length?`<p class="recap">${styles.join(' · ')}</p>`:'')+`<p class="recap">${mapNames[p.map]} · ${modeName(p.mode,p.level,p.risk)} · 种子 ${p.seed}<br>${p.ruins?'金徽':'通币'} ${p.coins} · 闪避 ${p.dodges} · 徽章 ${p.badges} · 最高连击 ×${p.peak}</p>`+
      (p.ruins?`<p class="tasting">本局探索 ${p.biomes.length}/8 · 碎片 ${p.relics.length}/8<small>${p.relics.map(i=>fragments[i]).join(' · ')||'跳过第二排断桥，收集悬空碎片'}</small></p>`:
        `<p class="tasting">江城食单 ${found.length}/7 · 套餐 ×${p.meals}<small>${menu||'沿通币路线寻找第一味'}</small></p>`)
    const unit=currency(p)
    const district=(p.ruins?biomes:areas)[p.area]
    const cause=p.fatal?`<p class="cause">${diagnosis(p)}</p>`:''
    const finish=button('finish','结束结算','flag')
    if(state==='paused') {
      const partner=partnerFor(p)
      const stateLines=[goal(profile,p),ghostHint(profile,p),raceStatus(p),statusLine(p),
        catalog[p.gear.active].name+(p.activeReady?' · 可用':' · 待充能'),
        partner&&`${partner.dish} + ${partner.partner}　${Math.ceil(partner.remaining)}s`,
        ...p.styles.map(card=>card.title+' · '+card.tip)].filter(Boolean)
      const badges=liveBuffs(p).map(b=>`<span title="${b.name}" class="${b.urgent?'urgent':''}" style="--arc:${b.ratio*360}deg">${icon(b.key)}<b>${b.seconds}</b></span>`).join('')
      dialog(district,'已暂停',stats+`<div id="buffs">${badges}</div><p class="hint">${stateLines.join('<br>')}</p>`+summary,resume+finish)
    }
    if(state==='revive') {
      const cost=revivePrice(profile), available=balance(profile,p)
      const offer=available>=cost?button('revive',`复活 ${cost} ${unit}`,'restart',true):''
      dialog(`每局一次 · 当天每次涨 10 ${unit}`,'继续奔跑？',cause+stats+summary+`<p class="hint">可用 ${available} ${unit}（含本局） · ${offer?'复活恢复一层盾，保护 2.5 秒。':`不足 ${cost} ${unit}，暂不能复活。`}</p>`,offer+finish)
    }
    if(state==='over') {
      const result=p.settled
      const title=p.finished?(p.mode==='tour'?'巡礼通关！':'挑战完成！'):result.best?'刷新最高分！':'本次跑酷结束'
      const detail=`<p class="hint">入账 +${integer(result.income)} · 余额 ${integer(profile.wallet)} ${unit}${result.feedback.length?'<br>'+result.feedback.join(' · '):''}${this.meta.sessionOnly?'<br>存档不可用 · 仅本次有效':''}</p>`
      $('game').dataset.record=String(result.best)
      const replay=`<div class="share-actions">${button('revenge',p.mode==='timed'||p.practice?'同种子复仇 · 练习':'同种子复仇','restart')}</div>`
      const sharing=`<div class="share-actions">${button('copyLink','复制挑战链接','flag')}${button('savePoster','下载海报','tasks')}${button('copyPoster','复制海报','pack')}</div>
        <p class="recap" id="share-note" role="status"></p><input id="share-url" aria-label="挑战链接" readonly hidden>`
      const details='<details class="results"><summary>详情与分享</summary>'+sharing+detail+summary+diagnostic+atlas(profile)+
        '<button class="chip swap" data-do="swapRun" data-value="'+(ruins?'wuhan':'ruins')+'">切换至'+(ruins?'江城大穿越':'奇境遗迹')+'开跑 →</button></details>'
      const preview='<div class="result-head"><button id="zoom" aria-label="放大成绩海报" aria-expanded="false"></button>'+stats+'</div>'
      dialog(result.best?'个人新纪录':district,title,preview+cause+nextRunPanel({...profile,map:p.map},p)+
        '<p class="recap">'+highlights(p)+'</p>'+replay+details,retry+home)
      const zoom=$('zoom')
      try {
        const image=poster(p)
        image.id='poster'
        image.setAttribute('aria-label',p.highlight?.label??'成绩海报')
        zoom.append(image)
        zoom.onclick=()=>{
          const open=zoom.parentElement.classList.toggle('expanded')
          zoom.setAttribute('aria-expanded',String(open))
          zoom.setAttribute('aria-label',open?'缩小成绩海报':'放大成绩海报')
          $('content').scrollTop=0
        }
      } catch { zoom.remove() }
    }
  }
  purchase(action,id) {
    const item=catalog[id], rank=this.records.ranks[id]
    const label=action==='equip'?'已装备':rank===1?'已解锁':'升级成功'
    const row=$('content').querySelector(`[data-item="${id}"]`)
    row.classList.add('purchased')
    const title=row.querySelector('b')
    title.setAttribute('role','status')
    update(title,label+' · '+item.name+(item.max>1?' Lv.'+rank:''))
    row.scrollIntoView({block:'nearest'})
    pop(title)
  }
  message(kind,text) {
    const notice=briefNotice(kind,text)
    if(!notice) return
    const priority=['hit','revive','meal','fragment','dodge','finisher','gate'].includes(kind)?2:1
    if(this.timer>.36&&priority<this.priority) return
    if(priority===2) pop($('score'))
    update($('feedback'),notice)
    this.timer=.88
    this.priority=priority
  }
  reset() {
    this.lastStage=1
    this.lastStreak=0
    this.timer=0
    $('feedback').hidden=true
    update($('tutorial'),'')
  }
  prompt(p,cue,danger,items=[],lesson='') {
    const el=$('tutorial')
    let text='',signal=''
    if(lesson&&!p.dead&&(!danger||cue?.ruins)) {
      text=lesson
      signal='lesson'
    } else if(cue) {
      const dir=cue.direction
      const action=dir.endsWith('2')?(dir==='left2'?'←← 左移两道':'→→ 右移两道'):actions[cue.action]
      text=(cue.ready?'':'准备 · ')+action
      if(cue.ready) signal='go'
    } else if(p.ruins&&danger) {
      const hint=ruinsPrompt(p,danger,items)
      text=p.distance<150?hint.text.split(' · ')[1]:hint.text
      if(hint.ready) signal='go'
    } else if(p.distance>=150&&!danger&&!p.dead) {
      if(p.gate>p.distance&&p.gate-p.distance<=52) {
        const card=p.offer[p.lane+1]
        text=card.icon+' · '+(p.styles.includes(card)?'重复 +160 分':card.tip)
      } else if(finishing(p)) text='E · 震波终结'
      else if(p.gong) text='↓ 鸣锣'
      else if(p.boss) text='守卫 '+p.boss.energy+'/3 · '+Math.ceil(p.boss.left)+'s'
      else if(p.windDirection) text=p.windDirection>0?'侧风 →':'← 侧风'
      else if(p.street==='neon'&&p.onBeat) text='亮拍 ×3'
      else if(p.lastDish) {
        const pair=partnerFor(p)
        if(pair) text='找'+pair.partner+' · '+Math.ceil(pair.remaining)+'s'
      }
    }
    if(el.dataset.signal!==signal) el.dataset.signal=signal
    update(el,text)
    $('feedback').hidden=!!(this.timer<=0||text||danger||p.distance<150||p.dead)
  }
  refresh(p,dt) {
    this.timer=Math.max(0,this.timer-dt)
    const count=compact()?compactCount:integer
    update($('score'),count(p.score))
    update($('multiplier'),'×'+multi(p))
    const shield=$('shield'), timer=$('timer')
    const label=p.grace?'保护 '+Math.ceil(p.grace)+'s':'护盾 ×'+p.shield
    update(shield.lastElementChild,p.grace?Math.ceil(p.grace)+'s':'×'+p.shield)
    shield.setAttribute('aria-label',label)
    shield.title=label
    shield.classList.toggle('empty',!p.shield&&!p.grace)
    timer.hidden=p.mode!=='timed'
    if(!timer.hidden) update(timer,Math.ceil(60-p.elapsed)+'s')
    const stage=tier(p)
    if(stage>this.lastStage) pop($('multiplier'))
    if(this.lastStreak&&p.streak===0&&!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      $('multiplier').animate([{translate:'-5px'},{translate:'5px'},{translate:'-3px'},{translate:'0'}],{duration:240})
    }
    this.lastStreak=p.streak
    $('multiplier').style.setProperty('--beat',String(1+(p.onBeat?.09:.012*stage)*Math.max(0,Math.cos(p.time*12.57))**4))
    this.lastStage=stage
    const hud=$('hud')
    if(hud.dataset.stage!==String(stage)) hud.dataset.stage=stage
    $('multiplier').classList.toggle('hot',stage>=3)
    const active=$('active')
    if(active.dataset.item!==p.gear.active) {
      active.title=''
      active.dataset.item=p.gear.active
      active.lastElementChild.innerHTML=icon(p.gear.active)
    }
    if(active.disabled===p.activeReady||!active.title) {
      active.disabled=!p.activeReady
      active.title=catalog[p.gear.active].name+(p.activeReady?' (F)':' · 待充能')
      active.setAttribute('aria-label',active.title)
    }
    const ready=p.energy===100&&!p.dash
    $('dash').classList.toggle('ready',ready)
    $('dash').classList.toggle('finish',finishing(p))
    update($('power'),p.dash?Math.ceil(p.dash)+'s':ready?'冲刺！':p.energy+'%')
    $('dash').setAttribute('aria-label',finishing(p)?'释放终结震波':p.dash?'取消冲刺':p.ruins?'金徽冲刺':'热干面冲刺')
    update($('dash-label'),finishing(p)?'震波终结':p.dash?'取消 · ×2':p.ruins?'金徽能量':'热干面能量')
    const fill=p.dash?p.dash/p.gear.duration:p.energy/100
    this.dashBar.style.transform='scaleX('+fill+')'
  }
}

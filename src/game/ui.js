import { biomes, dailySeed, dailyStart, hazards, fragments } from './ruins.js'
import { icon } from './icons.js'
import { drawLogo } from './logo.js'
import { areas, passage, SECTION, themes } from './route.js'
import { weather } from './sky.js'
import { multi, tier } from './run.js'
import { dishes, meals } from './market.js'
import { streets } from './environment.js'
import { catalog } from './shop.js'
import { events, eventStart, eventEnd, restStart } from './events.js'
import { goal } from './missions.js'
import { balance, ghostHint, revivePrice } from './meta.js'
import { atlas, mapNames, mapPicker, integer, modeName, funds, mileage, modePanel, shopPanel, taskPanel, rankPanel, volumePanel } from './panels.js'

const $=id=>document.getElementById(id)
const timedBuffs=[['giant','巨灵'],['boost','提速'],['mini','缩小'],['flight','滑翔'],['duck','麻辣'],['egg','暖胃'],['soup','藕丝']]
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
  '</div><p class="hint">跟币变道，跳过单车和围挡，滑过限高架，变道避开公交。落地前 100ms 可预按跳跃。大桥上逆风变道稍慢，顺风稍快。</p>'+
  '<p class="hint">热干面充能 40%，三鲜豆皮补足基础护盾，冰镇酸梅汤让全场半速 3 秒。极限闪避回能 8%，加 3 连击。满能量冲刺自动吸币、币值翻倍，撞障减速不掉盾。</p>'+
  '<p class="hint">每 6 连击升一档，最高 ×5，停 2.45s 开始衰减。×3 起冲刺再加 50% 分。无伤通过事件可得徽章。</p>'+
  '<h3>奇境遗迹 · Mythic Ruins</h3><p class="hint">跟着金徽走安全道。摆锤避开弧线，滚石和守卫换道，尖刺亮起一秒后升起。低梁下滑，图腾和断桥上跳。断桥边缘有 90ms 起跳宽限。第二排断桥上方藏着图鉴碎片。</p>'+
  '<p class="hint">宝箱随机开出五种奖励之一。圣羽和青色符文带你飞跃，向下滑可提前落地。雷霆巨灵破阵得三倍分，沙漏符印让时间减半。撞碎护盾后保持无伤跑 96 米甩开追兵，冲刺加快三倍。</p>'+
  '<h3>沿街吃一圈</h3><p class="hint">欢喜坨落地爆币，蛋酒抗风防撞击减速，香辣鸭脖让每币加 3 连击，排骨藕汤锁连击、远吸币。6 秒内连吃一对，还能拼套餐。</p>'+
  '<div class="instructions">'+meals.map(([a,b,name,effect])=>`<p><b>${name}</b><span>${dishes[a]} + ${dishes[b]} · ${effect}</span></p>`).join('')+'</div>'+
  '<p class="hint">踩上江风彩带提速，黄鹤铃能缩小穿限高架。拿到汉锣后下滑清障，沙燕风筝能飞过车流吃高空币，下滑提前落地。</p>'
const actions={jump:'↑ 上滑 / 空格 跳跃',slide:'↓ 下滑 / Shift 滑铲',turn:'← → 左右滑动 / A D 变道'}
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
    const ruins=profile.map==='ruins'
    $('game').dataset.map=profile.map
    $('atmosphere').hidden=ruins
    $('best').textContent=integer(ruins?profile.ruinsBest:profile.score)
    $('farthest').textContent=integer(ruins?profile.ruinsDistance:profile.distance)
    $('dash').setAttribute('aria-label',ruins?'金徽冲刺或取消':'热干面冲刺或取消')
    $('dash').firstElementChild.innerHTML=icon(ruins?'sun':'bowl')
    if(state==='title') {
      $('map-picker').innerHTML=mapPicker(profile.map)
      $('brand').textContent=ruins?'MYTHIC RUINS':'WUHAN URBAN PARKOUR'
      $('place').textContent=ruins?biomes[profile.ruinsStart]:'武汉长江大桥'
      $('wallet').textContent=funds(profile)
      $('mode-label').textContent='选赛道 ›'
      $('notice').textContent=this.meta.sessionOnly?'无法写入本地存档 · 仅本次有效':this.meta.notices.join(' · ')||mileage(profile)
      $('loadout').textContent=modeName(profile.game,profile.level,profile.risk)+' · '+themes[profile.theme].name+' · '+areas[profile.startArea].split(' · ')[0]+'出发'+(this.meta.weekend?' · 周末双倍币':'')
      if(ruins) {
        const daily=profile.game==='daily'
        const start=daily?dailyStart(dailySeed(profile.day.id)):profile.ruinsStart
        $('place').textContent=biomes[start]
        $('loadout').textContent=modeName(profile.game,profile.level,profile.risk)+' · '+biomes[start]+'出发 · 探索 '+profile.biomes.length+'/8'
      }
      $('start-label').textContent=profile.game==='timed'&&profile.day.timed?'切换赛道':profile.game==='daily'?'挑战今日奇境':'开始奔跑'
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
    if(state==='tasks') return dialog(funds(profile),'任务与图鉴',taskPanel(profile,this.period),start+home)
    if(state==='ranking') return dialog('LOCAL / TOP 10','本机排行榜',rankPanel(profile,this.board,this.rankMap),home)
    if(state==='settings') return dialog('SOUND MIX','音量设置',volumePanel(profile),home)
    const stats='<div class="stats"><div>本次得分<strong>'+integer(p.score)+'</strong></div><div>奔跑距离<strong>'+integer(p.distance)+' m</strong></div></div>'
    const found=Object.keys(dishes).filter(id=>p.breakfast[id])
    const menu=found.map(id=>`${dishes[id]} ×${p.breakfast[id]}`).join(' · ')
    const summary=`<p class="recap">${mapNames[p.map]} · ${modeName(p.mode,p.level,p.risk)} · 种子 ${p.seed}<br>${p.ruins?'金徽':'通币'} ${p.coins} · 闪避 ${p.dodges} · 徽章 ${p.badges} · 最高连击 ×${p.peak}</p>`+
      (p.ruins?`<p class="tasting">本局探索 ${p.biomes.length}/8 · 碎片 ${p.relics.length}/8<small>${p.relics.map(i=>fragments[i]).join(' · ')||'跳过第二排断桥，收集悬空碎片'}</small></p>`:
        `<p class="tasting">江城食单 ${found.length}/7 · 套餐 ×${p.meals}<small>${menu||'沿通币路线寻找第一味'}</small></p>`)
    const district=(p.ruins?biomes:areas)[p.area]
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
      dialog(result.best?'个人新纪录':district,title,stats+summary+atlas(profile)+detail+
        `<button class="chip swap" data-do="swapRun" data-value="${ruins?'wuhan':'ruins'}">切换至${ruins?'江城大穿越':'奇境遗迹'}开跑 →</button>`,retry+home)
    }
  }
  message(kind,text) {
    if(!text) return
    const id=['soon','enter','event','preview'].includes(kind)?'announce':['tier','dodge'].includes(kind)?'chain-pop':'bonus'
    const el=$(id)
    el.textContent=text
    el.classList.toggle('meal',kind==='meal')
    el.classList.add('on')
    this.timer[id]=id==='announce'?1.95:1.18
  }
  reset() {
    for(const id of messages) {
      this.timer[id]=0
      $(id).classList.remove('on')
    }
  }
  prompt(p,cue,danger) {
    const el=$('tutorial'), arrow=p.windDirection>0?'→':'←'
    let text=''
    if(cue) {
      text=(cue.ready?'':'准备 · ')+actions[cue.action]
      if(p.preview) update($('area'),`前方 · ${p.preview.name}`)
    }
    else if(p.ruins&&danger) {
      const kind=danger.kind
      const hint=kind==='lintel'?'↓ 滑铲':hazards[kind].height===Infinity?'左右避让':'↑ 跳跃'
      text=hazards[kind].name+' · '+hint
    } else if(p.chase) text=(p.ruins?'石像逼近':'疾风追击')+' · '+Math.ceil(p.chase)+' m'
    else if(p.signal==='windSoon') text=`${arrow} 侧风将至 · ${p.egg?'暖胃稳步':'逆风稍慢'}`
    else if(p.signal==='wind') text=`${arrow} ${arrow} ${p.area===9?'草原微风':'桥面侧风'} · 向${p.windDirection>0?'右':'左'}`
    else if(p.preview) text=`前方 · ${p.preview.name}`
    else if(p.street) {
      const scene=streets[p.area]
      text=scene.name+' · '+(p.onBeat?'亮拍 ×3':scene.hint)
    } else if(p.signal==='metro') text='← 地铁进站 · 小心风压'
    else if(p.signal==='express') text='高铁通过 · 右侧站台 →'
    else if(p.signal==='coaster') text='过山车飞越 · 抬头看！'
    else if(p.signal==='ferry') text='轮渡鸣笛 · 右侧江面 →'
    else if(p.signal==='train') text='← 光谷轻轨驶近 · 左侧高架'
    const signal=cue?(cue.ready?'go':''):p.preview?'windSoon':p.onBeat?'beat':p.street??p.signal??''
    if(el.dataset.signal!==signal) el.dataset.signal=signal
    update(el,text)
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
    update($('area'),p.ruins?biomes[p.area]:p.zone==='rest'?passage(p.area):events[p.zone]?.name??areas[p.area])
    update($('objective'),goal(this.records,p))
    const ghost=ghostHint(this.records,p)
    update($('race-info'),`${p.ruins?'金徽':'通币'} ${p.coins}`+(ghost?' · '+ghost:''))
    if($('active').disabled===p.activeReady) $('active').disabled=!p.activeReady
    update($('active').lastElementChild,p.activeReady?catalog[p.gear.active].name:'已使用')
    const offset=p.distance%SECTION
    const progress=p.ruins?offset/SECTION:p.zone==='rest'?(offset-restStart)/(SECTION-restStart):
      p.zone?(offset-eventStart)/(eventEnd-eventStart):offset/SECTION
    $('progress').firstElementChild.style.transform='scaleX('+progress+')'
    const ready=p.energy===100&&!p.dash
    $('dash').classList.toggle('ready',ready)
    update($('power'),p.dash?Math.ceil(p.dash)+'s':ready?'冲刺！':p.energy+'%')
    update($('dash-label'),p.dash?'再按取消':p.ruins?'金徽能量':'热干面能量')
    const fill=p.dash?p.dash/p.gear.duration:p.energy/100
    this.dashBar.style.transform='scaleX('+fill+')'
    update($('speed').firstElementChild,String(Math.round(p.speed*3.6)))
    const buffs=this.buffs
    buffs.length=0
    if(p.drag) buffs.push('减速')
    if(p.dash) buffs.push('吸币 ×2')
    if(p.gong) buffs.push('↓ 鸣锣')
    if(p.sesame) buffs.push(`爆币 ×${p.bounces}`)
    for(const [id,name] of timedBuffs) if(p[id]) buffs.push(name+Math.ceil(p[id])+'s')
    if(p.plum) buffs.push(`酸梅汤 · 半速 ${Math.ceil(p.plum)}s`)
    if(p.slow) buffs.push(`沙漏 ${Math.ceil(p.slow)}s`)
    if(p.grace) buffs.push('保护 '+Math.ceil(p.grace)+'s')
    else buffs.push(p.shield?'护盾 ×'+p.shield:'无盾')
    if(p.magnet) buffs.push('磁铁 '+Math.ceil(p.magnet)+'s')
    if(p.double) buffs.push('双倍 '+Math.ceil(p.double)+'s')
    if(p.streak>=3) buffs.push(p.streak+' 连击')
    update($('status'),buffs.join(' · '))
  }
}

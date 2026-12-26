import { finishing, railStart, rhythmPoint } from './moves.js'
import { rules, weekRule } from './challenge.js'
import { biomes, dailySeed, dailyStart, fragments } from './ruins.js'
import { icon } from './icons.js'
import { drawLogo } from './logo.js'
import { areas, passage, SECTION, themes } from './route.js'
import { weatherOptions as weather } from './sky.js'
import { compactCount, statusLine, ruinsPrompt, liveBuffs, diagnosis, highlights } from './readouts.js'
import { multi, tier, dashCoinLimit } from './run.js'
import { dishes, meals, partnerFor, mealWindow } from './market.js'
import { streets } from './environment.js'
import { catalog } from './shop.js'
import { events, eventStart, eventEnd, restStart } from './events.js'
import { goal, currency } from './missions.js'
import { balance, ghostHint, revivePrice } from './meta.js'
import { atlas, nextRunPanel, mapNames, mapPicker, integer, modeName, funds, mileage, modePanel, shopPanel, taskPanel, rankPanel, volumePanel } from './panels.js'

const $=id=>document.getElementById(id)
const compact=()=>innerWidth<=780||innerHeight<=550
const pop=el=>{
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
    el.animate([{scale:'1.13',color:'#fff3a2'},{scale:'1'}],{duration:240,easing:'ease-out'})
}
const messages=['announce','bonus','chain-pop']
const update=(el,value)=>{ if(el.textContent!==value) el.textContent=value }
const guide=ruins=>
  '<div class="instructions">'+
    '<p><b>左右变道</b><span>A / D　← / →　左右滑动</span></p>'+
    '<p><b>跳跃</b><span>W / ↑ / 空格　上滑，连按二段跳</span></p>'+
    '<p><b>滑铲</b><span>S / ↓ / Shift　下滑，空中可速降</span></p>'+
    '<p><b>冲刺 / 取消</b><span>E 或点能量条 · 取消返还余量</span></p>'+
    '<p><b>冲刺终结</b><span>最后 0.6 秒再按 E 或点能量条，清障并吸币</span></p>'+
    '<p><b>滑轨</b><span>跳上护栏或锁链，左右切轨。上滑跳离，下滑速降</span></p>'+
    '<p><b>精准落地</b><span>空中下滑踩中发光节拍环，加速弹起</span></p>'+
    '<p><b>流派门</b><span>左右预览契约，穿门生效。满三层盾后再加盾换 150 分</span></p>'+
    '<p><b>主动道具</b><span>F 或点道具 · 库存 1 次，无伤过事件、拼套餐或捡碎片补充</span></p>'+
    '<p><b>暂停</b><span>Esc / P　或点右上角暂停键</span></p>'+
  `</div><p class="hint">每 6 连击升一档，最高 ×5，停 2.45 秒开始衰减。极限闪避回能 8%，加 3 连击。满能冲刺自动吸附，拾取价值翻倍，单次冲刺拾取回能上限 ${dashCoinLimit}%，×3 起冲刺再加 50% 分。</p>`+
  `<p class="hint">破盾后无伤跑 96 米甩开追兵，${ruins?'冲刺或巨灵':'冲刺'}期间每米抵三米。取消冲刺返还剩余能量，保留的拾取回能不超过已消耗的一半。</p>`+
  (ruins?
  '<h3>奇境遗迹</h3><p class="hint">每 800 m 守卫追击 20 秒。避开红色横扫，沿安全道集齐三颗能量核击退守卫。</p><p class="hint">跟金徽走安全道，每区跑满 40 m 点亮图鉴。摆锤、滚石和守卫换道，双箭头表示连换两道。尖刺预热一秒，低梁下滑，滚筒和断桥上跳，滑翔将落入断桥时变道。桥边有 90ms 起跳宽限，第二排断桥碎片每区首次拾取加 15 金徽。</p>'+
  '<p class="hint">遗迹宝箱随机开出五种奖励之一。圣羽和青色符文带你飞跃，向下滑可提前落地。雷霆巨灵破阵得三倍分，沙漏符印让时间减半。无伤过区得徽章。</p>':
  '<h3>江城大穿越</h3><p class="hint">跟通币变道，双箭头表示连换两道。跳过单车和围挡，滑过限高架，变道避开公交。落地前 100ms 可预按跳跃。大桥上逆风变道稍慢，顺风稍快。</p>'+
  '<p class="hint">热干面充能 40%，三鲜豆皮补足基础护盾，冰镇酸梅汤让全场半速 3 秒。无伤通过事件可得徽章。</p>'+
  '<h3>沿街吃一圈</h3><p class="hint">欢喜坨落地爆币，蛋酒抗风防撞击减速，香辣鸭脖让每币加 3 连击，排骨藕汤锁连击、远吸币。6 秒内连吃一对，还能拼套餐。</p>'+
  '<div class="instructions">'+meals.map(([a,b,name,effect])=>`<p><b>${name}</b><span>${dishes[a]} + ${dishes[b]} · ${effect}</span></p>`).join('')+'</div>'+
  '<p class="hint">踩上江风彩带提速，黄鹤铃能缩小穿限高架。拿到汉锣后下滑清障，沙燕风筝能飞过车流吃高空币，下滑提前落地。</p>')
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
    this.lastStage=1
    this.badges=new Map()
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
    $('atmosphere').hidden=ruins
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
    if(state==='guide') return dialog(mapNames[profile.map],'操作指南',guide(ruins),start)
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
    if(state==='paused') dialog(district,'已暂停',stats+`<p class="hint">${statusLine(p)}</p>`+summary,resume+finish)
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
      dialog(result.best?'个人新纪录':district,title,stats+cause+nextRunPanel({...profile,map:p.map},p)+
        '<p class="recap">'+highlights(p)+'</p>'+replay+details,retry+home)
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
    if(!text) return
    const id=['soon','enter','event','preview','breakthrough'].includes(kind)?'announce':['tier','dodge'].includes(kind)?'chain-pop':'bonus'
    const el=$(id)
    // Preserve hit, meal and collectible feedback through simultaneous
    // lower-priority pickup events.
    if(id==='bonus') {
      const priority=['hit','revive','meal','fragment','escape','reward'].includes(kind)?2:1
      if(this.timer.bonus>.55&&priority<this.priority) return
      this.priority=priority
    }
    el.textContent=text
    el.classList.toggle('meal',kind==='meal')
    if(kind==='dodge'||kind==='meal'||kind==='smash'||kind==='fragment') pop($('score'))
    el.classList.add('on')
    this.timer[id]=id==='announce'?1.95:1.18
  }
  reset() {
    this.lastStage=1
    this.lastStreak=0
    for(const id of messages) {
      this.timer[id]=0
      $(id).classList.remove('on')
    }
  }
  prompt(p,cue,danger,items=[]) {
    const el=$('tutorial')
    let text='',go=false
    if(cue?.ruins) {
      text=ruinsPrompt(p,danger,items).text
      go=cue.ready
    } else if(cue) {
      text=(cue.ready?'':'准备 · ')+(cue.direction.endsWith('2')?(cue.direction==='left2'?'←← 左移两道':'→→ 右移两道'):actions[cue.action])
      if(p.preview) update($('area'),`前方 · ${p.preview.name}`)
    }
    else if(p.ruins&&danger) {
      const hint=ruinsPrompt(p,danger,items)
      text=hint.text
      go=hint.ready
    } else if(p.ruins&&p.distance<18) text=p.level==='normal'&&!p.risk?'跟金徽变道或上滑跳滚筒':'左右变道 · 跟金徽走安全道'
    else if(p.ruins&&p.distance<58&&!p.relics.length) text=p.complete?'第二排断桥 · 跃起拿秘宝':'第二排断桥 · 跃起拿碎片'
    else if(p.gate&&p.gate>p.distance&&p.gate-p.distance<52) {
      const card=p.offer[p.lane+1]
      text=card.icon+' · '+(p.styles.includes(card)?'已激活 +160 分':card.tip)
    }
    else if(finishing(p)) text='再按 E / 点能量 · 震波终结'
    else if(p.grinding) text='左右切轨 · 上滑跳离'
    else if(p.jumps&&Math.abs(rhythmPoint(p)-p.distance%200)<9) text='对准光圈 ↓ 速降弹射'
    else if(railStart(p)-p.distance%200<19&&p.distance%200<railStart(p)+5) text='↑ 跳上发光滑轨'
    else if(p.preview) text=`前方 · ${p.preview.name}`
    else if(p.street) {
      const scene=streets[p.area]
      text=scene.name+' · '+scene.hint
    } else if(p.signal==='metro') text='← 地铁进站 · 小心风压'
    else if(p.signal==='express') text='高铁通过 · 右侧站台 →'
    else if(p.signal==='coaster') text='过山车飞越 · 抬头看！'
    else if(p.signal==='ferry') text='轮渡鸣笛 · 右侧江面 →'
    else if(p.signal==='train') text='← 光谷轻轨驶近 · 左侧高架'
    const signal=go?'go':cue?(cue.ready?'go':''):p.preview?'windSoon':p.onBeat?'beat':p.street??p.signal??''
    if(el.dataset.signal!==signal) el.dataset.signal=signal
    update(el,text)
  }
  instruments(p) {
    const shield=p.shield?'护盾 ×'+p.shield:p.grace?'保护中':'无盾'
    update($('status'),shield+(p.streak>=3?' · '+compactCount(p.streak)+' 连击':''))
    const styles=$('styles')
    const icons=p.styles.map(card=>card.icon).join('')
    if(styles.dataset.active!==icons) {
      styles.dataset.active=icons
      styles.innerHTML=p.styles.map(card=>'<b style="--ink:#'+card.color.toString(16)+'" title="'+card.tip+'">'+card.icon+'</b>').join('')
    }
    const live=liveBuffs(p)
    for(const [key,el] of this.badges) if(!p[key]) {
      el.remove()
      this.badges.delete(key)
    }
    for(const {key,name,seconds,urgent,ratio} of live) {
      let el=this.badges.get(key)
      if(!el) {
        el=document.createElement('span')
        el.innerHTML=icon(key)+'<b></b>'
        el.setAttribute('role','img')
        this.badges.set(key,el)
        $('buffs').append(el)
      }
      if(el.lastChild.textContent!==String(seconds)) {
        el.lastChild.textContent=seconds
        el.title=name+' '+seconds+' 秒'
        el.setAttribute('aria-label',el.title)
      }
      el.classList.toggle('urgent',urgent)
      el.style.setProperty('--arc',Math.round(ratio*360)+'deg')
    }
    $('gong').hidden=!p.gong
    $('active').classList.toggle('resonant',p.gong)
    const wind=$('wind'), beat=$('beat'), chase=$('chase')
    wind.hidden=!p.windDirection
    if(!wind.hidden) update(wind,(p.windDirection>0?'→ ':'← ')+(p.signal==='windSoon'?'侧风将至':p.egg?'抗风':'侧风'))
    beat.hidden=p.street!=='neon'
    beat.classList.toggle('lit',p.onBeat)
    update(beat,p.onBeat?'● 亮拍 ×3':'○ 等拍')
    chase.hidden=!p.chase&&!p.boss
    if(p.boss) {
      const b=p.boss
      update(chase.firstChild,(b.stun?'击退 '+Math.ceil(b.stun)+'s':'守卫 '+b.energy+'/3')+' · '+Math.ceil(b.left)+'s')
      chase.lastChild.style.transform='scaleX('+b.left/20+')'
    } else if(p.chase) {
      update(chase.firstChild,(p.ruins?'石像 ':'追兵 ')+Math.ceil(p.chase)+'m')
      chase.lastChild.style.transform='scaleX('+p.chase/96+')'
    }
    const strip=$('pair'), pair=partnerFor(p), success=p.paired?.until>p.time
    strip.hidden=!pair&&!success
    strip.classList.toggle('paired',success)
    if(!strip.hidden) {
      update(strip.firstChild,success?'✦ '+p.paired.name+' · 配对成功':`${pair.dish} + ? ${pair.partner}　${Math.ceil(pair.remaining)}s`)
      strip.lastChild.style.transform='scaleX('+(success?1:pair.remaining/mealWindow)+')'
    }
  }
  refresh(p,dt) {
    for(const id of messages) {
      if(this.timer[id]>0) {
        this.timer[id]-=dt
        if(this.timer[id]<=0) $(id).classList.remove('on')
      }
    }
    const small=compact(), count=small?compactCount:integer
    update($('score'),count(p.score))
    update($('distance'),count(p.distance))
    update($('multiplier'),'×'+multi(p))
    $('chain').firstElementChild.style.transform=`scaleX(${Math.min(1,p.streak/24)})`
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
    if(hud.dataset.zone!==(p.zone??'')) hud.dataset.zone=p.zone??''
    $('multiplier').classList.toggle('hot',stage>=3)
    update($('area'),p.ruins?biomes[p.area]:p.zone==='rest'?passage(p.area):events[p.zone]?.name??areas[p.area])
    update($('objective'),(p.practice?'练习 · ':'')+goal(this.records,p))
    const ghost=ghostHint(this.records,p)
    update($('race-info'),`${currency(p)} ${count(p.coins)}`+(ghost?' · '+ghost:''))
    if($('active').disabled===p.activeReady) $('active').disabled=!p.activeReady
    update($('active').lastElementChild,p.activeReady?catalog[p.gear.active].name:'待充能')
    const offset=p.distance%SECTION
    const progress=p.ruins?offset/SECTION:p.zone==='rest'?(offset-restStart)/(SECTION-restStart):
      p.zone?(offset-eventStart)/(eventEnd-eventStart):offset/SECTION
    $('progress').firstElementChild.style.transform='scaleX('+progress+')'
    const ready=p.energy===100&&!p.dash
    $('dash').classList.toggle('ready',ready)
    $('dash').classList.toggle('finish',finishing(p))
    update($('power'),p.dash?Math.ceil(p.dash)+'s':ready?'冲刺！':p.energy+'%')
    $('dash').setAttribute('aria-label',finishing(p)?'释放终结震波':p.dash?'取消冲刺':p.ruins?'金徽冲刺':'热干面冲刺')
    update($('dash-label'),finishing(p)?'震波终结':p.dash?'取消 · ×2':p.ruins?'金徽能量':'热干面能量')
    const fill=p.dash?p.dash/p.gear.duration:p.energy/100
    this.dashBar.style.transform='scaleX('+fill+')'
    update($('speed').firstElementChild,String(Math.round(p.speed*3.6)))
    this.instruments(p)
  }
}

import { biomes, fragments, artifacts, ruinsRoute, paceModes, dailySeed, dailyStart } from './ruins.js'
import { rules, weekRule } from './challenge.js'
import { targets } from './rivals.js'
import { dishes, meals } from './market.js'
import { themes, routeFor, areas, SECTION } from './route.js'
import { catalog, groups, priceFor, trails, boxPrice } from './shop.js'
import { levels, modes } from './events.js'
import { missionsFor, progress, currency, taskTitle } from './missions.js'
import { dailyGifts, dailyClearReward, nextLevel } from './meta.js'

export const integer=value=>Math.floor(value).toLocaleString('zh-CN')
export const modeName=(mode,level,risk)=>mode==='endless'?`无尽 · ${levels[level].name}${risk?' +':''}`:modes[mode]??paceModes[mode]
export const funds=profile=>`${currency(profile)} ${integer(profile.wallet)}　·　徽章 ${integer(profile.badges)}`
export const mileage=profile=>{
  const next=nextLevel(profile)
  return next?`再跑 ${next.unlock-profile.all.distance}m 解锁${next.name}`:'已解锁所有难度'
}
const chip=(action,id,text,selected=false,disabled=false)=>`<button data-do="${action}" data-value="${id}" class="chip ${selected?'selected':''}" ${disabled?'disabled':''}>${text}</button>`
const row=(title,detail,buttons,item)=>`<div class="line"${item?' data-item="'+item+'"':''}><div><b>${title}</b><small>${detail}</small></div><div>${buttons}</div></div>`
const tabs=(action,options,selected)=>`<div class="tabs">${Object.entries(options).map(([id,name])=>chip(action,id,name,id===selected)).join('')}</div>`

export function shopPanel(profile,category) {
  let html=tabs('category',groups,category)
  if(category==='trail') {
    const left=Object.keys(trails).filter(id=>!profile.ranks[id]).length
    html+=`<div class="blind-box"><b>限定盲盒 · ${left?'随机抽取未拥有款，剩 '+left+' 款':'全套已集齐'}</b>`+
      (left?`<div class="tabs">${chip('box','badges',boxPrice.badges+' 徽章',false,profile.badges<boxPrice.badges)}
      ${chip('box','wallet',boxPrice.wallet+' '+currency(profile),false,profile.wallet<boxPrice.wallet)}</div>`:'')+'</div>'
  }
  for(const [id,item] of Object.entries(catalog)) {
    if(item.group!==category) continue
    const rank=profile.ranks[id], equipped=profile.equipped[category]===id
    const badges=category==='skin'||item.badges
    const account=badges?'badges':'wallet', price=priceFor(profile,id)
    const unit=badges?'徽章':currency(profile)
    const cost=`${price} ${unit}`
    const gap=price-profile[account]
    let buttons=rank&&category!=='power'?chip('equip',id,equipped?'已装备':'装备',equipped,equipped):''
    if(rank<item.max) buttons+=chip('buy',id,`${rank?'升级':'解锁'} ${cost}`,false,gap>0)
    else if(category==='power') buttons='已满级'
    const info=level=>item.info(level,profile.map==='ruins')
    const preview=rank&&rank<item.max?`<br>下级 · ${info(rank+1)}`:''
    const tint=trails[id]?`<i class="trail-sample" style="--a:${trails[id].color};--b:${trails[id].accent}"></i>`:''
    html+=row(`${tint}${item.name}${rank&&item.max>1?' Lv.'+rank:''}`,info(rank||1)+preview+(rank<item.max&&gap>0?`<br><em>还差 ${gap} ${unit}</em>`:''),buttons,id)
  }
  return html+'<p class="recap">解锁后自动装备 · 道具升级永久生效</p>'
}

export const mapNames={wuhan:'江城大穿越',ruins:'奇境遗迹'}
export function mapPicker(map,action='map') {
  return `<div class="worlds">${Object.entries(mapNames).map(([id,name])=>
    `<button data-do="${action}" data-value="${id}" aria-pressed="${map===id}"><svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="${id==='wuhan'?'M2 24h28M5 28V7h5v21M22 28V7h5v21M2 17Q5 17 5 7M10 7Q16 27 22 7M27 7Q27 17 30 17M16 17v7':'M2 27h28L26 22v-5h-4v-5h-4V7h-4v5h-4v5H6v5ZM12 27v-7h8v7M2 8h5M25 8h5M16 1v3'}"/></svg><span>${name}<small>${id==='wuhan'?'武汉 · 12 站':'MYTHIC RUINS'}</small></span></button>`).join('')}</div>`
}
export const discovery=p=>`奇境探索度 ${p.biomes.length}/8 · 遗迹碎片 ${p.relics.length}/8`
export function collectionHint(p) {
  const missing=fragments.findIndex((_,id)=>!p.relics.includes(id))
  const dish=Object.keys(dishes).find(id=>!p.discovered.includes(id))
  if(p.map==='wuhan'&&dish) {
    const stop=meals.findIndex(([a,b])=>dish===a||dish===b)+1
    return `找${dishes[dish]} · 江城无尽第 ${stop} 站跟随通币路线`
  }
  if(missing!==-1) return `${fragments[missing]} · 奇境无尽从${biomes[missing]}出发，跃过第二排断桥`
  const relic=Object.keys(artifacts).find(id=>!p.artifacts.includes(id))
  if(relic) return `找${artifacts[relic]} · 奇境每四区轮换一组遗物`
  if(dish) return '切换至江城 · '+collectionHint({...p,map:'wuhan'})
  const unexplored=biomes.find((_,id)=>!p.biomes.includes(id))
  if(unexplored) return `从${unexplored}出发，跑满 40 m 点亮图鉴`
  return '双图收藏已集齐'
}

export function nextRunPanel(profile,p) {
  const daily=p.mode==='daily'
  const best=daily?(profile.day.ruinsBest??0):p.ruins?profile.ruinsBest:profile.score
  const record=`${daily?'今日':'本图'}目标 ${integer(best+1)} 分`
  const diff=best+1-Math.floor(p.score)
  let hint
  if(daily&&!profile.day.dailyClear) hint=`跑完今日 1600 m · 首通 +${dailyClearReward} 金徽`
  else if(p.mode==='tour'&&!p.finished) hint=`距巡礼终点还差 ${Math.ceil(p.finish-p.distance)} m`+
    ((p.ruins?profile.ruinsWon:profile.tourWon)?'':` · 首通 +200 ${currency(p)}`)
  else if(daily) hint='同一条路线可不限次挑战'
  else if(nextLevel(profile)) hint=mileage(profile)
  else if(p.ruins?profile.relics.length<8||profile.artifacts.length<4:profile.discovered.length<7) hint=collectionHint(profile)
  else {
    const task=missionsFor(profile).find(t=>(!t.map||t.map===p.map)&&!t.collection&&progress(profile,t)<t.target)
    if(task) {
      const left=task.target-progress(profile,task)
      hint=`${taskTitle(task,p)} · ${task.best?'单局达到 '+task.target:'还差 '+left} · +${task.reward} ${currency(p)}`
    } else hint='挑战个人最高分 · 试试其他起点'
  }
  return `<div class="next-run"><b>下一局</b><strong>${hint}</strong><small>${record}${diff>0?' · 比本局多 '+integer(diff)+' 分':''}</small></div>`
}

export function atlas(p,open=false) {
  const badges=(title,items,seen)=>`<h3>${title} · ${seen.length}/${items.length}</h3><div class="collection">${items.map(([id,name])=>
    `<span class="${seen.includes(id)?'found':''}">${seen.includes(id)?'✓':'◇'} ${name}</span>`).join('')}</div>`
  return `<details class="atlas" ${open?'open':''}><summary>${discovery(p)}<small>江城美食 ${p.discovered.length}/7　·　遗物图鉴 ${p.artifacts.length}/4</small></summary>`+
    `<p class="atlas-tip">${collectionHint(p)}</p>`+
    badges('江城无伤印记',[...areas.entries()],p.stamps)+badges('奇境无伤印记',[...biomes.entries()],p.ruinsStamps)+
    badges('生态图鉴',[...biomes.entries()],p.biomes)+badges('遗迹图鉴',[...fragments.entries()],p.relics)+
    badges('奇境遗物',Object.entries(artifacts),p.artifacts)+badges('江城美食',Object.entries(dishes),p.discovered)+
    '<p class="recap">每区跑满 40 m 点亮生态图鉴。第 2 排断桥上方藏着碎片，腾空收集。<br>两张地图共用余额与装备。</p></details>'
}
export function modePanel(profile,seed) {
  const ruins=profile.map==='ruins', daily=profile.game==='daily'
  const rule=rules[weekRule(profile.week.id)]
  let html=mapPicker(profile.map)+tabs('game',modes,profile.game)+
    row('本周 · '+rule.name,rule.tip,chip('weeklyRule','',profile.weeklyRule?'已开启':'开启',profile.weeklyRule))
  const names=ruins?biomes:areas
  const route=ruins?ruinsRoute(profile.ruinsStart):routeFor(profile.theme,profile.startArea)
  if(ruins) {
    const code=dailySeed(profile.day.id)
    html+=`<div class="daily">${chip('game','daily','今日随机奇境挑战',daily)}<small>${biomes[dailyStart(code)]} · 最高 ${integer(profile.day.ruinsBest??0)}</small></div>`
    if(daily) return html+`<p class="hint">每日固定起点与机关 · 困难一圈 1600 m · 不限重试<br>${profile.day.dailyClear?'今日首通已领取':'今日首通 +'+dailyClearReward+' 金徽'} · 今日种子 ${code}，当地零点更新。选上方模式可切回自由起点。</p>`
    html+='<div class="route-picker mythic"><b>起点生态区</b>'
  } else html+='<div class="route-picker"><b>路线合集</b><div class="collections">'+
    Object.entries(themes).map(([id,theme])=>chip('theme',id,theme.name,id===profile.theme)).join('')+
    '</div><b>起点路段</b>'
  html+='<div class="stops">'+names.map((name,id)=>
      chip(ruins?'ruinsStart':'startArea',id,`<i>${String(id+1).padStart(2,'0')}</i>${name.split(' · ')[0]}${ruins&&profile.biomes.includes(id)?' ✓':''}`,id===route[0])).join('')+
    `</div><p class="recap">${route.length} 站 · 每圈 ${route.length*SECTION} m　下一站　${names[route[1]]}</p></div>`
  if(profile.game==='timed') return html+`<p class="hint">60 秒内尽量跑远、收集${currency(profile)}、冲分。两图合计每天一次，开跑消耗，复活不重置计时。${profile.day.timed?'今日已挑战，明日再来！':'今日可挑战'}</p>`
  if(profile.game==='tour') return html+`<p class="hint">从所选起点跑完一圈，固定种子 · 终点前经过${names[route.at(-1)]}。${(ruins?profile.ruinsWon:profile.tourWon)?'首通奖励已领取':'首通奖励 200 '+currency(profile)}</p>`
  for(const [id,level] of Object.entries(levels)) {
    const locked=profile.all.distance<level.unlock
    html+=row(level.name,`密度 ×${level.density} · ${currency(profile)}价值 ×${level.value}`,chip('level',id,locked?`${level.unlock}m 解锁`:id===profile.level?'已选':'选择',profile.level===id,locked))
  }
  html+=row('风险合约','常规段增密、连续换道 · 倍率 ×2',chip('risk','',profile.risk?'已开启':'开启',profile.risk))
  return html+`<label class="line">路线种子<input id="seed" type="number" min="0" max="4294967295" value="${seed??''}" placeholder="留空随机"></label><p class="recap">累计 ${profile.all.distance}m · ${mileage(profile)}</p>`
}

export function taskPanel(profile,period) {
  let html=tabs('period',{day:'每日',week:'每周',all:'成就',atlas:'图鉴'},period)+atlas(profile,period==='atlas')
  if(period==='atlas') return html
  for(const task of missionsFor(profile).filter(task=>task.period===period)) {
    const count=Math.min(task.target,progress(profile,task))
    html+=row(taskTitle(task,profile),`${count} / ${task.target}<progress value="${count}" max="${task.target}"></progress>`,count===task.target?'已领取':`+${task.reward} ${currency(profile)}`)
  }
  return html+`<p class="recap">结算自动领奖 · 当地零点 / 周一刷新</p><h3>连续签到 · 第 ${profile.streak} 天</h3><div class="gifts">${dailyGifts.map((gift,index)=>`<span class="${index<profile.streak?'lit':''}">${gift}</span>`).join('')}</div><p class="recap">第 7 天额外送徽章 · 今日首局${profile.day.first?'已领取':'+50'} · 周末双倍${currency(profile)}</p>`
}

// Targets belong to the view only. They never compete for a saved top-ten slot.
export function rankPanel(profile,board,map=profile.map,filter='all') {
  const ruins=map==='ruins'
  const key=ruins?(board==='top'?'ruinsTop':'ruinsWeekly'):board
  const filters={all:'全部',...modes,...(ruins?paceModes:{})}
  if(!Object.hasOwn(filters,filter)) filter='all'
  const entries=filter==='all'?profile[key]:profile.boards[key+'-'+filter]??[]
  const best=Math.max(0,...entries.map(entry=>entry.distance))
  const html=mapPicker(map,'rankMap')+atlas({...profile,map})+tabs('board',{top:'总榜 · 前十',weekly:'周榜 · 前十'},board)+
    tabs('rankMode',filters,filter)
  const records=entries.map((entry,index)=>row(`${index+1}. ${ruins?'奇境':'江城'} · ${modeName(entry.mode,entry.level,entry.risk)}${entry.rule?' · '+rules[entry.rule].name:''}`,`${integer(entry.distance)}m · 种子 ${entry.seed>>>0}`,`${integer(entry.score)} 分`)).join('')
  const goals=targets[map].map(([name,distance])=>{
    const reached=best>=distance
    return `<div class="target${reached?' reached':''}"><span>NPC 靶子</span><b>${name}</b><strong>${integer(distance)} m</strong><small>${reached?'✓ 已追上':`差 ${integer(distance-best)} m`}</small></div>`
  }).join('')
  return html+(ruins?`<p class="recap">今日奇境最高 ${integer(profile.day.ruinsBest??0)} 分</p>`:'')+(records||'<p class="recap">尚无个人记录，跑完一局即可上榜。</p>')+
    `<h3>${ruins?'奇境':'江城'}追赶目标</h3><p class="recap">本榜十局最远 ${integer(best)} m · 靶子不占名次</p><div class="targets">${goals}</div>`
}

export function volumePanel(profile) {
  const quality=[['smooth','流畅','较低分辨率 · 关闭辉光与实时阴影'],['high','高清','平衡画质与帧率 · 柔和辉光'],['cinema','电影','高分辨率 · HDR 辉光与软阴影']]
  return ['bgm','sfx'].map(key=>`<label class="line">${key==='bgm'?'动态音乐':'动作音效'}<input data-volume="${key}" type="range" min="0" max="100" value="${profile[key]}"><output>${profile[key]}%</output></label>`).join('')+
    `<div class="line quality-row"><div><b>画质</b><small>选择清晰度与特效强度</small></div><div class="quality-options">${quality.map(([id,name])=>chip('quality',id,name,profile.quality===id)).join('')}<small>${(quality.find(([id])=>id===profile.quality)??quality[1])[2]}</small></div></div>`+
    '<p class="hint">各项调至 0 可单独关闭。首页扬声器控制全部声音。</p>'
}

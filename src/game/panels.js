import { biomes, fragments, artifacts, ruinsRoute, paceModes, dailySeed, dailyStart } from './ruins.js'
import { dishes } from './market.js'
import { themes, routeFor, areas, SECTION } from './route.js'
import { catalog, groups, priceFor } from './shop.js'
import { levels, modes } from './events.js'
import { missions, progress } from './missions.js'
import { dailyGifts, nextLevel } from './meta.js'

export const integer=value=>Math.floor(value).toLocaleString('zh-CN')
export const modeName=(mode,level,risk)=>mode==='endless'?`无尽 · ${levels[level].name}${risk?' +':''}`:modes[mode]??paceModes[mode]
export const funds=profile=>`通币 ${integer(profile.wallet)}　·　徽章 ${integer(profile.badges)}`
export const mileage=profile=>{
  const next=nextLevel(profile)
  return next?`再跑 ${next.unlock-profile.all.distance}m 解锁${next.name}`:'已解锁所有难度'
}
const chip=(action,id,text,selected=false,disabled=false)=>`<button data-do="${action}" data-value="${id}" class="chip ${selected?'selected':''}" ${disabled?'disabled':''}>${text}</button>`
const row=(title,detail,buttons)=>`<div class="line"><div><b>${title}</b><small>${detail}</small></div><div>${buttons}</div></div>`
const tabs=(action,options,selected)=>`<div class="tabs">${Object.entries(options).map(([id,name])=>chip(action,id,name,id===selected)).join('')}</div>`

export function shopPanel(profile,category) {
  let html=tabs('category',groups,category)
  for(const [id,item] of Object.entries(catalog)) {
    if(item.group!==category) continue
    const rank=profile.ranks[id], equipped=profile.equipped[category]===id
    const currency=category==='skin'?'badges':'wallet', price=priceFor(profile,id)
    const cost=`${price}${category==='skin'?' 徽章':' 币'}`
    let buttons=rank&&category!=='power'?chip('equip',id,equipped?'已装备':'装备',equipped,equipped):''
    if(rank<item.max) buttons+=chip('buy',id,`${rank?'升级':'解锁'} ${cost}`,false,profile[currency]<price)
    else if(category==='power') buttons='已满级'
    const preview=rank&&rank<item.max?`<br>下级 · ${item.info(rank+1)}`:''
    html+=row(`${item.name}${rank&&item.max>1?' Lv.'+rank:''}`,item.info(rank||1)+preview,buttons)
  }
  return html+'<p class="recap">解锁后自动装备 · 道具升级永久生效</p>'
}

export const mapNames={wuhan:'江城大穿越',ruins:'奇境遗迹'}
export function mapPicker(map,action='map') {
  return `<div class="worlds">${Object.entries(mapNames).map(([id,name])=>
    `<button data-do="${action}" data-value="${id}" aria-pressed="${map===id}"><svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="${id==='wuhan'?'M2 24h28M5 28V7h5v21M22 28V7h5v21M2 17Q5 17 5 7M10 7Q16 27 22 7M27 7Q27 17 30 17M16 17v7':'M2 27h28L26 22v-5h-4v-5h-4V7h-4v5h-4v5H6v5ZM12 27v-7h8v7M2 8h5M25 8h5M16 1v3'}"/></svg><span>${name}<small>${id==='wuhan'?'武汉 · 12 站':'MYTHIC RUINS'}</small></span></button>`).join('')}</div>`
}
export const discovery=p=>`奇境探索度 ${p.biomes.length}/8 · 遗迹碎片 ${p.relics.length}/8`
export function atlas(p,open=false) {
  const badges=(title,items,seen)=>`<h3>${title} · ${seen.length}/${items.length}</h3><div class="collection">${items.map(([id,name])=>
    `<span class="${seen.includes(id)?'found':''}">${seen.includes(id)?'✓':'◇'} ${name}</span>`).join('')}</div>`
  return `<details class="atlas" ${open?'open':''}><summary>${discovery(p)}<small>江城美食 ${p.discovered.length}/7　·　遗物图鉴 ${p.artifacts.length}/4</small></summary>`+
    badges('生态图鉴',[...biomes.entries()],p.biomes)+badges('遗迹图鉴',[...fragments.entries()],p.relics)+
    badges('奇境遗物',Object.entries(artifacts),p.artifacts)+badges('江城美食',Object.entries(dishes),p.discovered)+
    '<p class="recap">每区第 2 排断桥上方藏着碎片，腾空收集。<br>金徽按通币入账，两张地图共用装备。</p></details>'
}
export function modePanel(profile,seed) {
  const ruins=profile.map==='ruins', daily=profile.game==='daily'
  let html=mapPicker(profile.map)+tabs('game',modes,profile.game)
  const names=ruins?biomes:areas
  const route=ruins?ruinsRoute(profile.ruinsStart):routeFor(profile.theme,profile.startArea)
  if(ruins) {
    const code=dailySeed(profile.day.id)
    html+=`<div class="daily">${chip('game','daily','今日随机奇境挑战',daily)}<small>${biomes[dailyStart(code)]} · 最高 ${integer(profile.day.ruinsBest??0)}</small></div>`
    if(daily) return html+`<p class="hint">每日固定起点与机关 · 困难一圈 1600 m · 不限重试<br>今日种子 ${code}，当地零点更新。选上方模式可切回自由起点。</p>`
    html+='<div class="route-picker mythic"><b>起点生态区</b>'
  } else html+='<div class="route-picker"><b>路线合集</b><div class="collections">'+
    Object.entries(themes).map(([id,theme])=>chip('theme',id,theme.name,id===profile.theme)).join('')+
    '</div><b>起点路段</b>'
  html+='<div class="stops">'+names.map((name,id)=>
      chip(ruins?'ruinsStart':'startArea',id,`<i>${String(id+1).padStart(2,'0')}</i>${name.split(' · ')[0]}${ruins&&profile.biomes.includes(id)?' ✓':''}`,id===route[0])).join('')+
    `</div><p class="recap">${route.length} 站 · 每圈 ${route.length*SECTION} m　下一站　${names[route[1]]}</p></div>`
  if(profile.game==='timed') return html+`<p class="hint">60 秒内尽量跑远、吃币、冲分。每天一次，开跑消耗，复活不重置计时。${profile.day.timed?'今日已挑战，明日再来！':'今日可挑战'}</p>`
  if(profile.game==='tour') return html+`<p class="hint">从所选起点跑完一圈，固定种子 · 终点前经过${names[route.at(-1)]}。${(ruins?profile.ruinsWon:profile.tourWon)?'首通奖励已领取':'首通奖励 200 通币'}</p>`
  for(const [id,level] of Object.entries(levels)) {
    const locked=profile.all.distance<level.unlock
    html+=row(level.name,`密度 ×${level.density} · 币值 ×${level.value}`,chip('level',id,locked?`${level.unlock}m 解锁`:id===profile.level?'已选':'选择',profile.level===id,locked))
  }
  html+=row('风险合约','常规路段密度 +20% · 积分翻倍',chip('risk','',profile.risk?'已开启':'开启',profile.risk))
  return html+`<label class="line">路线种子<input id="seed" type="number" min="0" max="4294967295" value="${seed??''}" placeholder="留空随机"></label><p class="recap">累计 ${profile.all.distance}m · ${mileage(profile)}</p>`
}

export function taskPanel(profile,period) {
  let html=tabs('period',{day:'每日',week:'每周',all:'成就',atlas:'图鉴'},period)+atlas(profile,period==='atlas')
  if(period==='atlas') return html
  for(const task of missions.filter(task=>task.period===period)) {
    const count=Math.min(task.target,progress(profile,task))
    html+=row(task.title,`${count} / ${task.target}<progress value="${count}" max="${task.target}"></progress>`,count===task.target?'已领取':`+${task.reward} 币`)
  }
  return html+`<p class="recap">结算自动领奖 · 当地零点 / 周一刷新</p><h3>连续签到 · 第 ${profile.streak} 天</h3><div class="gifts">${dailyGifts.map((gift,index)=>`<span class="${index<profile.streak?'lit':''}">${gift}</span>`).join('')}</div><p class="recap">第 7 天额外送徽章 · 今日首局${profile.day.first?'已领取':'+50'} · 周末双倍币</p>`
}

// Targets belong to the view only. They never compete for a saved top-ten slot.
const targets=[['蛇山夜跑侠',960],['汉口飞毛腿',1500],['轮渡老司机',2200],['光谷加班王',3200]]

export function rankPanel(profile,board,map=profile.map) {
  const ruins=map==='ruins'
  const entries=ruins?(board==='top'?profile.ruinsTop:profile.ruinsWeekly):profile[board]
  const best=Math.max(0,...entries.map(entry=>entry.distance))
  const html=mapPicker(map,'rankMap')+atlas(profile)+tabs('board',{top:'总榜 · 前十',weekly:'周榜 · 前十'},board)
  const records=entries.map((entry,index)=>row(`${index+1}. ${ruins?'奇境':'江城'} · ${modeName(entry.mode,entry.level,entry.risk)}`,`${integer(entry.distance)}m · 种子 ${entry.seed>>>0}`,`${integer(entry.score)} 分`)).join('')
  if(ruins) return html+`<p class="recap">今日奇境最高 ${integer(profile.day.ruinsBest??0)} 分</p>`+(records||'<p class="recap">尚无奇境记录</p>')
  const goals=targets.map(([name,distance])=>{
    const reached=best>=distance
    return `<div class="target${reached?' reached':''}"><span>NPC 靶子</span><b>${name}</b><strong>${integer(distance)} m</strong><small>${reached?'✓ 已追上':`差 ${integer(distance-best)} m`}</small></div>`
  }).join('')
  return html+(records||'<p class="recap">尚无个人记录，跑完一局即可上榜。</p>')+
    `<h3>江城追赶目标</h3><p class="recap">本榜十局最远 ${integer(best)} m · 靶子不占名次</p><div class="targets">${goals}</div>`
}

export function volumePanel(profile) {
  const quality=[['smooth','流畅','较低分辨率 · 关闭辉光与实时阴影'],['high','高清','平衡画质与帧率 · 柔和辉光'],['cinema','电影','高分辨率 · HDR 辉光与软阴影']]
  return ['bgm','sfx'].map(key=>`<label class="line">${key==='bgm'?'动态音乐':'动作音效'}<input data-volume="${key}" type="range" min="0" max="100" value="${profile[key]}"><output>${profile[key]}%</output></label>`).join('')+
    `<div class="line quality-row"><div><b>画质</b><small>根据设备选择渲染预算，设置会写入本地存档</small></div><div class="quality-options">${quality.map(([id,name])=>chip('quality',id,name,profile.quality===id)).join('')}<small>${(quality.find(([id])=>id===profile.quality)??quality[1])[2]}</small></div></div>`+
    '<p class="hint">调至 0 独立关闭。右上角扬声器控制全部声音。</p>'
}

import { catalog, groups, priceFor } from './shop.js'
import { levels, modes } from './events.js'
import { missions, progress } from './missions.js'
import { dailyGifts, nextLevel } from './meta.js'

export const integer=value=>Math.floor(value).toLocaleString('zh-CN')
export const modeName=(mode,level,risk)=>mode==='endless'?`无尽 · ${levels[level].name}${risk?' +':''}`:modes[mode]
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

export function modePanel(profile,seed) {
  let html=tabs('game',modes,profile.game)
  if(profile.game==='timed') return html+`<p class="hint">60 秒内尽量跑远、吃币、冲分。每天一次，开跑消耗，复活不重置计时。${profile.day.timed?'今日已挑战，明日再来！':'今日可挑战'}</p>`
  if(profile.game==='tour') return html+`<p class="hint">固定路线 960m · 江汉路 → 长江大桥 → 黄鹤楼 → 光谷广场。${profile.tourWon?'首通奖励已领取':'首通奖励 200 通币'}</p>`
  for(const [id,level] of Object.entries(levels)) {
    const locked=profile.all.distance<level.unlock
    html+=row(level.name,`密度 ×${level.density} · 币值 ×${level.value}`,chip('level',id,locked?`${level.unlock}m 解锁`:id===profile.level?'已选':'选择',profile.level===id,locked))
  }
  html+=row('风险合约','常规路段密度 +20% · 积分翻倍',chip('risk','',profile.risk?'已开启':'开启',profile.risk))
  return html+`<label class="line">路线种子<input id="seed" type="number" min="0" max="4294967295" value="${seed??''}" placeholder="留空随机"></label><p class="recap">累计 ${profile.all.distance}m · ${mileage(profile)}</p>`
}

export function taskPanel(profile,period) {
  let html=tabs('period',{day:'每日',week:'每周',all:'成就'},period)
  for(const task of missions.filter(task=>task.period===period)) {
    const count=Math.min(task.target,progress(profile,task))
    html+=row(task.title,`${count} / ${task.target}<progress value="${count}" max="${task.target}"></progress>`,count===task.target?'已领取':`+${task.reward} 币`)
  }
  return html+`<p class="recap">结算自动领奖 · 当地零点 / 周一刷新</p><h3>连续签到 · 第 ${profile.streak} 天</h3><div class="gifts">${dailyGifts.map((gift,index)=>`<span class="${index<profile.streak?'lit':''}">${gift}</span>`).join('')}</div><p class="recap">第 7 天额外送徽章 · 今日首局${profile.day.first?'已领取':'+50'} · 周末双倍币</p>`
}

export function rankPanel(profile,board) {
  const html=tabs('board',{top:'最佳十局',weekly:'本周前十'},board)
  if(!profile[board].length) return html+'<p class="hint">尚无记录，完成一局来占领榜首！</p>'
  return html+profile[board].map((entry,index)=>row(`${index+1}. ${modeName(entry.mode,entry.level,entry.risk)}`,`${integer(entry.distance)}m · 种子 ${entry.seed>>>0}`,`${integer(entry.score)} 分`)).join('')
}

export function volumePanel(profile) {
  return ['bgm','sfx'].map(key=>`<label class="line">${key==='bgm'?'动态音乐':'动作音效'}<input data-volume="${key}" type="range" min="0" max="100" value="${profile[key]}"><output>${profile[key]}%</output></label>`).join('')+
    '<p class="hint">调至 0 独立关闭。右上角扬声器控制全部声音。</p>'
}

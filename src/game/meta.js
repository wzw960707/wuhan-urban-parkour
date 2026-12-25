import { themes, routeFor } from './route.js'
import { modes, levels } from './events.js'
import { catalog, defaultGear, loadout, shopAction } from './shop.js'
import { awardMissions } from './missions.js'

const key='wuhan-parkour-v2'
export const dailyGifts=[30,35,40,45,50,60,100]
const dayNumber=date=>Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())/86400000
const amount=value=>Number.isSafeInteger(value)&&value>=0?value:0
const boardKey=player=>player.mode==='endless'?`${player.level}${player.risk?'-risk':''}`:player.mode
export const revivePrice=profile=>20+profile.day.revives*10
export const balance=(profile,player)=>profile.wallet+player.coins-player.spent
export const nextLevel=profile=>Object.values(levels).find(level=>level.unlock>profile.all.distance)

function defaults() {
  return {...defaultGear(),wallet:0,badges:0,score:0,distance:0,mode:0,muted:false,bgm:45,sfx:85,
    game:'endless',theme:'all',startArea:0,level:'normal',risk:false,day:{},week:{},all:{distance:0},streak:0,lastSeen:0,
    tutorial:{},top:[],weekly:[],ghosts:{},tourWon:false}
}

function load(storage) {
  const profile=defaults()
  const saved=JSON.parse(storage.getItem(key)??storage.getItem('wuhan-parkour-v1')??'{}')
  for(const field of ['wallet','badges','score','distance','lastSeen','streak']) profile[field]=amount(saved[field])
  for(const field of ['muted','risk','tourWon']) profile[field]=saved[field]===true
  for(const field of ['bgm','sfx']) if(Number.isFinite(saved[field])) profile[field]=Math.min(100,amount(saved[field]))
  if([0,1,2].includes(saved.mode)) profile.mode=saved.mode
  for(const name of ['day','week','all']) {
    for(const [field,value] of Object.entries(saved[name]??{})) {
      if(Number.isSafeInteger(value)||typeof value==='boolean') profile[name][field]=value
    }
  }
  if(typeof saved.theme==='string'&&Object.hasOwn(themes,saved.theme)) profile.theme=saved.theme
  profile.startArea=routeFor(profile.theme,saved.startArea)[0]
  if(Object.hasOwn(modes,saved.game)) profile.game=saved.game
  if(Object.hasOwn(levels,saved.level)&&levels[saved.level].unlock<=profile.all.distance) profile.level=saved.level
  for(const [id,item] of Object.entries(catalog)) {
    const rank=amount(saved.ranks?.[id])
    if(rank&&rank<=item.max) profile.ranks[id]=rank
    if(profile.ranks[id]&&saved.equipped?.[item.group]===id) profile.equipped[item.group]=id
  }
  for(const action of ['turn','jump','slide']) profile.tutorial[action]=!!saved.tutorial?.[action]
  profile.tutorial.started=!!(saved.tutorial?.started||profile.distance||profile.score||saved.top?.length)
  for(const name of ['top','weekly']) {
    if(Array.isArray(saved[name])) profile[name]=saved[name].filter(entry=>entry&&Object.hasOwn(modes,entry.mode)&&
      Object.hasOwn(levels,entry.level)&&Number.isFinite(entry.score)&&Number.isFinite(entry.distance)).slice(0,10)
  }
  for(const [id,ghost] of Object.entries(saved.ghosts??{})) {
    if(Array.isArray(ghost?.trace)&&ghost.trace.every(Number.isFinite)&&Number.isFinite(ghost.distance)) profile.ghosts[id]=ghost
  }
  return profile
}

export function ghostHint(profile,player) {
  const ghost=profile.ghosts[boardKey(player)]
  if(!ghost) return ''
  const second=Math.floor(player.elapsed), trace=ghost.trace
  if(player.distance>ghost.distance) return '超越最远纪录！'
  if(second+1>=trace.length) return `距纪录 ${Math.ceil(ghost.distance-player.distance)}m`
  const delta=Math.round(player.distance-trace[second]-(trace[second+1]-trace[second])*(player.elapsed-second))
  return `最佳影子 ${delta>=0?'+':''}${delta}m`
}

export class Meta {
  constructor(storage,date=new Date()) {
    try {
      this.storage=storage??globalThis.localStorage
      this.data=load(this.storage)
    } catch { this.data=defaults() }
    this.notices=[]
    this.refresh(date,true)
  }
  save() {
    try { this.storage.setItem(key,JSON.stringify(this.data)) }
    catch { this.sessionOnly=true }
  }
  refresh(date=new Date(),returning=false) {
    const profile=this.data, today=dayNumber(date), monday=today-(date.getDay()+6)%7
    this.weekend=[0,6].includes(date.getDay())
    if(profile.week.id!==monday) {
      profile.week={id:monday}
      profile.weekly=[]
    }
    if(profile.day.id!==today) {
      profile.streak=profile.day.id===today-1?profile.streak%7+1:1
      profile.day={id:today,revives:0}
      const gift=dailyGifts[profile.streak-1]
      profile.wallet+=gift
      if(profile.streak===7) profile.badges++
      this.notices=[`签到第 ${profile.streak} 天 +${gift}${profile.streak===7?' · 徽章 +1':''}`]
    }
    const hours=Math.floor((date.getTime()-profile.lastSeen)/3600000)
    if(returning&&profile.lastSeen&&hours>=2) {
      const income=Math.min(40,hours*3)
      profile.wallet+=income
      this.notices.push(`离线回来 +${income}`)
    }
    profile.lastSeen=date.getTime()
    this.save()
  }
  shop(action,id) {
    if(!shopAction(this.data,action,id)) return false
    this.save()
    return true
  }
  selectRoute(field,value) {
    const p=this.data
    if(field==='theme'&&Object.hasOwn(themes,value)) {
      p.theme=value
      p.startArea=routeFor(value,p.startArea)[0]
    } else if(field==='startArea'&&themes.all.stops.includes(Number(value))) {
      p.startArea=Number(value)
      if(!themes[p.theme].stops.includes(p.startArea)) p.theme='all'
    } else return
    this.save()
  }
  begin(date=new Date(),seed) {
    this.refresh(date)
    const profile=this.data
    if(profile.game==='timed') {
      if(profile.day.timed) return null
      profile.day.timed=true
    }
    const tutorial=!profile.tutorial.started
    profile.tutorial.started=true
    if(tutorial||profile.game==='timed') this.save()
    this.notices=[]
    return {mode:profile.game,theme:profile.theme,startArea:profile.startArea,level:profile.level,risk:profile.risk,gear:loadout(profile),weekend:this.weekend,seed,tutorial}
  }
  learn(action) {
    if(action==='drop') action='slide'
    if(!['turn','jump','slide'].includes(action)||this.data.tutorial[action]) return
    this.data.tutorial[action]=true
    this.save()
  }
  revive(run,date=new Date()) {
    this.refresh(date)
    const profile=this.data, cost=revivePrice(profile)
    if(balance(profile,run.p)<cost||!run.revive()) return false
    run.p.spent=Math.max(0,cost-profile.wallet)
    profile.wallet=Math.max(0,profile.wallet-cost)
    profile.day.revives++
    this.save()
    return true
  }
  settle(player,date=new Date()) {
    if(player.settled) return player.settled
    this.refresh(date)
    const profile=this.data, feedback=[], old=profile.wallet
    const score=Math.floor(player.score), distance=Math.floor(player.distance)
    const best=score>profile.score
    profile.wallet=balance(profile,player)
    profile.badges+=player.badges
    if(!profile.day.first) {
      profile.day.first=true
      profile.wallet+=50
      feedback.push('每日首局 +50')
    }
    if(player.mode==='tour'&&player.finished&&!profile.tourWon) {
      profile.tourWon=true
      profile.wallet+=200
      feedback.push('巡礼首通 +200')
    }
    awardMissions(profile,player,feedback)
    profile.score=Math.max(profile.score,score)
    profile.distance=Math.max(profile.distance,distance)
    const {mode,level,seed,risk}=player
    const entry={score,distance,mode,level,risk,seed,coins:player.coins,day:profile.day.id}
    for(const list of [profile.top,profile.weekly]) {
      list.push(entry)
      list.sort((first,second)=>second.score-first.score||second.distance-first.distance)
      list.splice(10)
    }
    const id=boardKey(player)
    if(distance>(profile.ghosts[id]?.distance??0)) profile.ghosts[id]={distance,trace:player.trace.slice()}
    player.settled={best,feedback,income:profile.wallet-old}
    this.save()
    return player.settled
  }
}

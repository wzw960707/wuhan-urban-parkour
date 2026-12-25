import { themes, routeFor } from './route.js'
import { biomes, artifacts, dailySeed, paceModes } from './ruins.js'
import { dishes } from './market.js'
import { modes, levels } from './events.js'
import { catalog, defaultGear, loadout, shopAction } from './shop.js'
import { awardMissions } from './missions.js'

const key='wuhan-parkour-v2'
export const dailyGifts=[30,35,40,45,50,60,100]
const dayNumber=date=>Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())/86400000
const amount=value=>Number.isSafeInteger(value)&&value>=0?value:0
const recordModes={...modes,...paceModes}
const boardKey=player=>(player.map==='ruins'?'ruins-':'')+(player.mode==='endless'?`${player.level}${player.risk?'-risk':''}`:player.mode)
export const revivePrice=profile=>20+profile.day.revives*10
export const balance=(profile,player)=>profile.wallet+player.coins-player.spent
export const nextLevel=profile=>Object.values(levels).find(level=>level.unlock>profile.all.distance)

function defaults() {
  return {...defaultGear(),wallet:0,badges:0,score:0,distance:0,mode:0,muted:false,bgm:45,sfx:85,
    game:'endless',theme:'all',startArea:0,level:'normal',risk:false,day:{},week:{},all:{distance:0},streak:0,lastSeen:0,
    map:'wuhan',quality:'high',ruinsStart:0,ruinsBest:0,ruinsDistance:0,ruinsTop:[],ruinsWeekly:[],ruinsWon:false,
    biomes:[],relics:[],artifacts:[],discovered:[],
    tutorial:{},top:[],weekly:[],ghosts:{},tourWon:false}
}

function load(storage) {
  const profile=defaults()
  const saved=JSON.parse(storage.getItem(key)??storage.getItem('wuhan-parkour-v1')??'{}')
  for(const field of ['wallet','badges','score','distance','ruinsBest','ruinsDistance','lastSeen','streak']) profile[field]=amount(saved[field])
  for(const field of ['muted','risk','tourWon','ruinsWon']) profile[field]=saved[field]===true
  for(const field of ['bgm','sfx']) if(Number.isFinite(saved[field])) profile[field]=Math.min(100,amount(saved[field]))
  if([0,1,2].includes(saved.mode)) profile.mode=saved.mode
  if(['smooth','high','cinema'].includes(saved.quality)) profile.quality=saved.quality
  for(const name of ['day','week','all']) {
    for(const [field,value] of Object.entries(saved[name]??{})) {
      if(Number.isSafeInteger(value)||typeof value==='boolean') profile[name][field]=value
    }
  }
  if(saved.map==='ruins') profile.map='ruins'
  if(Number.isInteger(saved.ruinsStart)&&biomes[saved.ruinsStart]) profile.ruinsStart=saved.ruinsStart
  const ids=biomes.map((_,i)=>i)
  for(const [key,valid] of Object.entries({biomes:ids,relics:ids,artifacts:Object.keys(artifacts),discovered:Object.keys(dishes)})) {
    if(Array.isArray(saved[key])) profile[key]=valid.filter(id=>saved[key].includes(id))
  }
  if(typeof saved.theme==='string'&&Object.hasOwn(themes,saved.theme)) profile.theme=saved.theme
  profile.startArea=routeFor(profile.theme,saved.startArea)[0]
  if(Object.hasOwn(profile.map==='ruins'?recordModes:modes,saved.game)) profile.game=saved.game
  if(Object.hasOwn(levels,saved.level)&&levels[saved.level].unlock<=profile.all.distance) profile.level=saved.level
  for(const [id,item] of Object.entries(catalog)) {
    const rank=amount(saved.ranks?.[id])
    if(rank&&rank<=item.max) profile.ranks[id]=rank
    if(profile.ranks[id]&&saved.equipped?.[item.group]===id) profile.equipped[item.group]=id
  }
  for(const action of ['turn','jump','slide']) profile.tutorial[action]=!!saved.tutorial?.[action]
  profile.tutorial.started=!!(saved.tutorial?.started||profile.distance||profile.score||saved.top?.length)
  for(const name of ['top','weekly','ruinsTop','ruinsWeekly']) {
    if(Array.isArray(saved[name])) profile[name]=saved[name].filter(entry=>entry&&Object.hasOwn(recordModes,entry.mode)&&
      Object.hasOwn(levels,entry.level)&&Number.isFinite(entry.score)&&Number.isFinite(entry.distance)).slice(0,10)
  }
  for(const [id,ghost] of Object.entries(saved.ghosts??{})) {
    if(Array.isArray(ghost?.trace)&&ghost.trace.every(Number.isFinite)&&Number.isFinite(ghost.distance)) profile.ghosts[id]=ghost
  }
  return profile
}

export function ghostHint(profile,player) {
  const ghost=profile.ghosts[boardKey(player)]
  if(!ghost||player.mode==='daily'&&ghost.seed!==player.seed) return ''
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
      profile.ruinsWeekly=[]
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
    if(field==='map'&&['ruins','wuhan'].includes(value)) {
      p.map=value
      if(value==='wuhan'&&p.game==='daily') p.game='endless'
    } else if(field==='ruinsStart'&&Number.isInteger(Number(value))&&biomes[Number(value)]) {
      p.ruinsStart=Number(value)
    } else if(field==='theme'&&Object.hasOwn(themes,value)) {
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
    if(profile.game==='daily') seed=dailySeed(profile.day.id)
    const tutorial=profile.map==='wuhan'&&!profile.tutorial.started
    if(tutorial) profile.tutorial.started=true
    if(tutorial||profile.game==='timed') this.save()
    this.notices=[]
    return {map:profile.map,ruinsStart:profile.ruinsStart,mode:profile.game,theme:profile.theme,startArea:profile.startArea,level:profile.level,risk:profile.risk,gear:loadout(profile),weekend:this.weekend,seed,tutorial}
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
    const ruins=player.map==='ruins'
    const high=ruins?'ruinsBest':'score', far=ruins?'ruinsDistance':'distance', won=ruins?'ruinsWon':'tourWon'
    const best=score>profile[high]
    profile.wallet=balance(profile,player)
    profile.badges+=player.badges
    if(!profile.day.first) {
      profile.day.first=true
      profile.wallet+=50
      feedback.push('每日首局 +50')
    }
    if(player.mode==='tour'&&player.finished&&!profile[won]) {
      profile[won]=true
      profile.wallet+=200
      feedback.push('巡礼首通 +200')
    }
    for(const key of ['biomes','relics','artifacts','discovered']) {
      const found=key==='discovered'?Object.keys(dishes).filter(id=>player.breakfast[id]):player[key]
      for(const id of found) if(!profile[key].includes(id)) profile[key].push(id)
    }
    awardMissions(profile,player,feedback)
    profile[high]=Math.max(profile[high],score)
    profile[far]=Math.max(profile[far],distance)
    const {map,mode,level,seed,risk}=player
    const today=mode==='daily'&&seed===dailySeed(profile.day.id)
    if(today&&score>(profile.day.ruinsBest??0)) {
      profile.day.ruinsBest=score
      feedback.push('今日奇境新高 '+score)
    }
    const entry={map,score,distance,mode,level,risk,seed,coins:player.coins,day:profile.day.id}
    for(const list of ruins?[profile.ruinsTop,profile.ruinsWeekly]:[profile.top,profile.weekly]) {
      list.push(entry)
      list.sort((first,second)=>second.score-first.score||second.distance-first.distance)
      list.splice(10)
    }
    const id=boardKey(player)
    const ghost=profile.ghosts[id]
    if((mode!=='daily'||today)&&(distance>(ghost?.distance??0)||today&&seed!==ghost?.seed))
      profile.ghosts[id]={distance,seed,trace:player.trace.slice()}
    player.settled={best,feedback,income:profile.wallet-old}
    this.save()
    return player.settled
  }
}

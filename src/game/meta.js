import { lessons } from './coaching.js'
import { rules, weekRule } from './challenge.js'
import { validTrace, ghostAt } from './rivals.js'
import { themes, routeFor } from './route.js'
import { biomes, artifacts, dailySeed, paceModes } from './ruins.js'
import { dishes } from './market.js'
import { modes, levels } from './events.js'
import { catalog, defaultGear, loadout, shopAction, openBox } from './shop.js'
import { awardMissions, currency } from './missions.js'

const key='wuhan-parkour-v2'
export const dailyClearReward=100
export const dailyGifts=[30,35,40,45,50,60,100]
const dayNumber=date=>Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())/86400000
const amount=value=>Number.isSafeInteger(value)&&value>=0?value:0
const recordModes={...modes,...paceModes}
const choice=(table,value)=>typeof value==='string'&&Object.hasOwn(table,value)
const validSeed=value=>Number.isInteger(value)&&value>=0&&value<=0xffffffff
// Keep each window's controls and route stable while another run settles.
const preferences=['weeklyRule','map','game','theme','startArea','ruinsStart','level','risk','mode','quality','muted','bgm','sfx']
function boardKey(player) {
  const map=player.map==='ruins'?'ruins-':''
  const mode=player.mode==='endless'?`${player.level}${player.risk?'-risk':''}`:player.mode
  // Keep the original full-route keys for v2 saves. Short tours have
  // different finish lines and cannot compete against a 2400 m ghost.
  const theme=player.route&&player.map==='wuhan'&&player.route.length<themes.all.stops.length
    ?Object.entries(themes).find(([,t])=>t.stops.length===player.route.length&&t.stops.every(id=>player.route.includes(id)))?.[0]:null
  return map+mode+(theme?'-'+theme:'')+(player.rule?'-'+player.rule:'')
}
export const revivePrice=profile=>20+amount(profile.day.revives)*10
export const balance=(profile,player)=>profile.wallet+player.coins-player.spent
export const nextLevel=profile=>Object.values(levels).find(level=>level.unlock>profile.all.distance)

function defaults() {
  return {...defaultGear(),wallet:0,badges:0,weeklyRule:false,score:0,distance:0,mode:3,muted:false,bgm:45,sfx:85,
    game:'endless',theme:'all',startArea:0,level:'normal',risk:false,day:{},week:{},all:{distance:0},streak:0,lastSeen:0,
    map:'wuhan',quality:'high',ruinsStart:0,ruinsBest:0,ruinsDistance:0,ruinsTop:[],ruinsWeekly:[],ruinsWon:false,
    biomes:[],relics:[],artifacts:[],discovered:[],stamps:[],ruinsStamps:[],
    boards:{},lessons:{},tutorial:{},ruinsTutorial:{},top:[],weekly:[],ghosts:{},tourWon:false}
}

function load(raw) {
  const profile=defaults()
  const saved=JSON.parse(raw)
  if(!saved||typeof saved!=='object'||Array.isArray(saved)) throw Error('Invalid profile')
  for(const field of ['wallet','badges','score','distance','ruinsBest','ruinsDistance','lastSeen','streak']) profile[field]=amount(saved[field])
  if(profile.lastSeen>8640000000000000) profile.lastSeen=0
  for(const field of ['muted','risk','tourWon','ruinsWon','weeklyRule']) profile[field]=saved[field]===true
  for(const field of ['bgm','sfx']) if(Number.isFinite(saved[field])) profile[field]=Math.min(100,amount(saved[field]))
  if([0,1,2,3].includes(saved.mode)) profile.mode=saved.mode
  if(['smooth','high','cinema'].includes(saved.quality)) profile.quality=saved.quality
  for(const name of ['day','week','all']) {
    for(const [field,value] of Object.entries(saved[name]??{})) {
      if(['first','timed','dailyClear'].includes(field)) profile[name][field]=value===true
      else if(Number.isSafeInteger(value)&&value>=0) profile[name][field]=value
    }
  }
  profile.day.revives=amount(profile.day.revives)
  if(profile.day.id>100000000) profile.day={}
  if(saved.map==='ruins') profile.map='ruins'
  if(Number.isInteger(saved.ruinsStart)&&biomes[saved.ruinsStart]) profile.ruinsStart=saved.ruinsStart
  const ids=biomes.map((_,i)=>i)
  for(const [key,valid] of Object.entries({stamps:themes.all.stops,ruinsStamps:ids,biomes:ids,relics:ids,artifacts:Object.keys(artifacts),discovered:Object.keys(dishes)})) {
    if(Array.isArray(saved[key])) profile[key]=valid.filter(id=>saved[key].includes(id))
  }
  if(typeof saved.theme==='string'&&Object.hasOwn(themes,saved.theme)) profile.theme=saved.theme
  profile.startArea=routeFor(profile.theme,saved.startArea)[0]
  if(choice(profile.map==='ruins'?recordModes:modes,saved.game)) profile.game=saved.game
  if(choice(levels,saved.level)&&levels[saved.level].unlock<=profile.all.distance) profile.level=saved.level
  for(const [id,item] of Object.entries(catalog)) {
    const rank=amount(saved.ranks?.[id])
    if(rank&&rank<=item.max) profile.ranks[id]=rank
    if(profile.ranks[id]&&saved.equipped?.[item.group]===id) profile.equipped[item.group]=id
  }
  for(const name of ['top','weekly','ruinsTop','ruinsWeekly']) {
    const ruins=name.startsWith('ruins')
    const clean=entries=>Array.isArray(entries)?entries.filter(entry=>entry&&
      choice(ruins?recordModes:modes,entry.mode)&&(entry.level==null||choice(levels,entry.level))&&
      amount(entry.score)===entry.score&&amount(entry.distance)===entry.distance&&
      (entry.map==null||entry.map===(ruins?'ruins':'wuhan'))).slice(0,10)
      .map(entry=>({...entry,level:entry.level??'normal',rule:choice(rules,entry.rule)?entry.rule:null,
        seed:validSeed(entry.seed)?entry.seed:0,risk:entry.risk===true})):[]
    profile[name]=clean(saved[name])
    for(const mode of Object.keys(ruins?recordModes:modes)) {
      const id=name+'-'+mode
      profile.boards[id]=clean(saved.boards?.[id]??profile[name]).filter(entry=>entry.mode===mode)
    }
  }
  for(const action of ['turn','jump','slide']) profile.tutorial[action]=saved.tutorial?.[action]===true
  for(const kind of ['spikes','hammer','chasm']) profile.ruinsTutorial[kind]=saved.ruinsTutorial?.[kind]===true
  for(const key of Object.keys(lessons)) {
    if(saved.lessons?.[key]===true||profile.ruinsTutorial[key]) profile.lessons[key]=true
  }
  profile.tutorial.started=!!(saved.tutorial?.started===true||profile.distance||profile.score||profile.top.length)
  for(const [id,ghost] of Object.entries(saved.ghosts??{})) {
    if(!Object.hasOwn(Object.prototype,id)&&validTrace(ghost?.trace)&&amount(ghost.distance)===ghost.distance) profile.ghosts[id]=ghost
  }
  return profile
}

export function ghostHint(profile,player) {
  const ghost=profile.ghosts[boardKey(player)]
  if(!ghost||player.mode==='daily'&&ghost.seed!==player.seed) return ''
  const split=ghostAt(ghost,player.elapsed)
  if(Math.floor(player.distance)>ghost.distance) return '超越最远纪录！'
  if(!split) return Math.floor(player.distance)===ghost.distance?'追平最远纪录！':`距纪录 ${Math.ceil(ghost.distance-player.distance)}m`
  const delta=Math.round(player.distance-split.z)
  return `最佳影子 ${delta>=0?'+':''}${delta}m`
}

export class Meta {
  constructor(storage,date=new Date()) {
    try {
      this.storage=storage??globalThis.localStorage
      this.snapshot=this.storage.getItem(key)
      this.data=load(this.snapshot??this.storage.getItem('wuhan-parkour-v1')??'{}')
    } catch {
      // Reading can be blocked independently of writes. Never overwrite
      // an unreadable profile with a fresh one on the very first refresh.
      this.storage=null
      this.sessionOnly=true
      this.data=defaults()
    }
    this.notices=[]
    this.refresh(date,true)
  }
  sync() {
    if(!this.storage) return
    try {
      const raw=this.storage.getItem(key)
      if(raw===this.snapshot) return
      const latest=load(raw)
      for(const field of preferences) latest[field]=this.data[field]
      Object.assign(this.data,latest)
      this.snapshot=raw
    } catch {
      this.storage=null
      this.sessionOnly=true
    }
  }
  save() {
    this.sync()
    if(!this.storage) return
    try {
      const raw=JSON.stringify(this.data)
      this.storage.setItem(key,raw)
      this.snapshot=raw
      this.sessionOnly=false
    }
    catch { this.sessionOnly=true }
  }
  refresh(date=new Date(),returning=false) {
    this.sync()
    const profile=this.data, today=dayNumber(date), monday=today-(date.getDay()+6)%7
    // Crossing a time zone or winding the clock backwards must not reset
    // today's purchases, challenge entry, gifts or the weekly leaderboard.
    this.clockBehind=profile.day.id>today
    this.weekend=!this.clockBehind&&[0,6].includes(date.getDay())
    if(this.clockBehind) return
    if(profile.week.id!==monday) {
      profile.week={id:monday}
      profile.weekly=[]
      profile.ruinsWeekly=[]
      for(const id in profile.boards) if(/weekly-/i.test(id)) profile.boards[id]=[]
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
    profile.lastSeen=Math.max(profile.lastSeen,date.getTime())
    this.save()
  }
  leave(date=new Date()) {
    this.sync()
    this.data.lastSeen=Math.max(this.data.lastSeen,date.getTime())
    this.save()
  }
  box(account) {
    this.sync()
    const id=openBox(this.data,account)
    if(id) this.save()
    return id
  }
  shop(action,id) {
    this.sync()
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
  challenge(options,date=new Date()) {
    this.refresh(date)
    const p=this.data
    // Shared routes can always be tried. Ineligible challenges never spend
    // today's entry, lift progression gates or pay out official results.
    const practice=!!options.practice||options.mode==='timed'||options.mode==='endless'&&levels[options.level].unlock>p.all.distance||
      options.mode==='daily'&&options.seed!==dailySeed(p.day.id)||
      !!options.rule&&options.rule!==weekRule(p.week.id)||
      options.map==='ruins'&&!!options.complete!==(p.relics.length===8)
    return this.race({...options,practice,gear:loadout(p),weekend:this.weekend})
  }
  race(options) {
    const route=options.map==='ruins'?null:routeFor(options.theme,options.startArea)
    const ghost=this.data.ghosts[boardKey({...options,route})]
    if(ghost&&(options.mode!=='daily'||ghost.seed===options.seed)) options.ghost=ghost
    return options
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
    return this.race({map:profile.map,ruinsStart:profile.ruinsStart,mode:profile.game,theme:profile.theme,startArea:profile.startArea,level:profile.level,risk:profile.risk,gear:loadout(profile),weekend:this.weekend,seed,tutorial,complete:profile.relics.length===8,rule:profile.weeklyRule?weekRule(profile.week.id):null})
  }
  replay(p,date=new Date()) {
    return this.challenge({map:p.map,mode:p.mode,level:p.level,risk:p.risk,seed:p.seed,theme:p.theme,
      ruinsStart:p.route[0],startArea:p.route[0],practice:p.practice,complete:p.complete,rule:p.rule},date)
  }
  showLesson(key) {
    if(!Object.hasOwn(lessons,key)) return false
    this.sync()
    if(this.data.lessons[key]) return false
    this.data.lessons[key]=true
    this.save()
    return true
  }
  learn(action) {
    if(action==='drop') action='slide'
    const ruins=['chasm','hammer','spikes'].includes(action)
    const key=ruins?'ruinsTutorial':'tutorial'
    if(!ruins&&!['turn','jump','slide'].includes(action)||this.data[key][action]) return
    this.sync()
    this.data[key][action]=true
    this.save()
  }
  revive(run,date=new Date()) {
    this.refresh(date)
    const profile=this.data, cost=revivePrice(profile)
    if(run.p.practice||balance(profile,run.p)<cost||!run.revive()) return false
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
    if(player.practice) return player.settled={best:false,feedback:['同种子练习 · 不入榜、不结算奖励'],income:0}
    const score=Math.floor(player.score), distance=Math.floor(player.distance)
    if(!distance&&!score&&!player.coins&&!player.finished) {
      return player.settled={best:false,feedback:['未起跑 · 本局不计入成绩'],income:0}
    }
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
      feedback.push('巡礼首通 +200 '+currency(player))
    }
    for(const key of ['biomes','relics','artifacts','discovered']) {
      const found=key==='discovered'?Object.keys(dishes).filter(id=>player.breakfast[id]):player[key]
      for(const id of found) if(!profile[key].includes(id)) profile[key].push(id)
    }
    const stamps=ruins?profile.ruinsStamps:profile.stamps
    const count=stamps.length
    for(const id of player.stamps) if(!stamps.includes(id)) stamps.push(id)
    if(stamps.length>count) feedback.push('无伤印记 +'+(stamps.length-count))
    awardMissions(profile,player,feedback)
    profile[high]=Math.max(profile[high],score)
    profile[far]=Math.max(profile[far],distance)
    const {map,mode,level,seed,risk}=player
    const today=mode==='daily'&&seed===dailySeed(profile.day.id)
    if(today&&player.finished&&!profile.day.dailyClear) {
      profile.day.dailyClear=true
      profile.wallet+=dailyClearReward
      feedback.push('今日奇境首通 +'+dailyClearReward+' 金徽')
    }
    if(today&&score>(profile.day.ruinsBest??0)) {
      profile.day.ruinsBest=score
      feedback.push('今日奇境新高 '+score)
    }
    const entry={map,score,distance,mode,level,risk,rule:player.rule,seed,coins:player.coins,day:profile.day.id}
    const names=ruins?['ruinsTop','ruinsWeekly']:['top','weekly']
    for(const name of names) for(const list of [profile[name],profile.boards[name+'-'+mode]??=[]]) {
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

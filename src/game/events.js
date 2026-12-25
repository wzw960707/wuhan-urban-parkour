import { SECTION, TILE, mod } from './route.js'

export const lengths={low:0.18,bikes:0.66,barrier:0.45,taxi:2.04,bus:3.55}
export const levels={
  normal:{name:'普通',unlock:0,density:1,value:1},
  hard:{name:'困难',unlock:1500,density:1.3,value:1.5},
  extreme:{name:'极限',unlock:5000,density:1.55,value:2}
}
export const modes={endless:'无尽模式',timed:'限时挑战',tour:'地标巡礼'}
export const events={
  rain:{name:'通币雨',hint:'三道铺币 · 试试冲刺'},
  carnival:{name:'障碍狂欢',hint:'密集障碍 · 积分翻倍'},
  narrow:{name:'极限窄道',hint:'双车封路 · 跟币变道'}
}
export const tourSeed=430100
export const eventStart=96, eventEnd=192, restStart=SECTION-TILE
const lanes=[-1,0,1]
const pick=(array,rand)=>array[Math.floor(rand()*array.length)]
const weights=[
  {barrier:6,bikes:3,low:1},
  {barrier:4,bikes:3,low:3,taxi:2,bus:2},
  {barrier:2,bikes:2,low:4,taxi:3,bus:5},
  {barrier:1,bikes:2,low:5,taxi:3,bus:7}
]

export function seeded(seed) {
  return ()=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return seed/4294967296
  }
}

export function eventFor(seed,section) {
  const lap=Math.floor(section/4)
  const rand=seeded(seed^Math.imul(lap+1,0x9e3779b9))
  rand();rand()
  const first=pick(Object.keys(events),rand)
  if(section%4===(lap===0?0:Math.floor(rand()*2))) return first
  if(rand()<0.7&&section%4===2+Math.floor(rand()*2)) return pick(Object.keys(events).filter(key=>key!==first),rand)
  return null
}

function weightedKind(stage,rand) {
  const table=weights[stage]
  let ticket=rand()*Object.values(table).reduce((sum,value)=>sum+value,0)
  for(const [kind,weight] of Object.entries(table)) {
    ticket-=weight
    if(ticket<0) return kind
  }
}

function pickup(lane,position,kind='coin') {
  return {kind,lane,z:position,y:kind==='coin'?1.01:1.18,pickup:true}
}

export function row(index,position,previous,rand,level='normal',event=null) {
  const stage=position<80?0:Math.min(3,1+Number(position>=420)+Number(position>=1200)+Object.keys(levels).indexOf(level))
  const change=lanes.filter(lane=>Math.abs(lane-previous)===1)
  const narrow=event==='narrow', carnival=event==='carnival'
  const safe=narrow||index===0||rand()<0.62+0.1*stage?pick(change,rand):previous
  const rest=lanes.filter(lane=>lane!==safe)
  if(rand()<0.5) rest.reverse()
  const objects=[]
  const count=narrow||carnival||rand()<[0,0.5,0.74,0.9][stage]?2:1
  for(const lane of rest.slice(0,count)) {
    let kind=narrow?'bus':weightedKind(stage,rand)
    if(!narrow&&kind===objects[0]?.kind) kind=kind==='low'?'bikes':'low'
    const speed=kind==='bus'?0.18:kind==='taxi'?0.23:0
    objects.push({kind,lane,z:position,y:0,target:position,speed,length:lengths[kind],closest:Infinity})
  }
  for(let offset=15;offset>=0;offset-=3) {
    const power=index%3===0&&offset===6
    objects.push(pickup(safe,position-offset,power?pick(['bowl','magnet','double'],rand):'coin'))
  }
  return {safe,objects}
}

export function generateSection(start,previous,seed,level,risk) {
  const section=start/SECTION, event=eventFor(seed,section)
  const rand=seeded(seed^Math.imul(section+1,0x85ebca6b))
  const objects=[]
  const density=levels[level].density*(risk?1.2:1)
  if(!start) for(let position=8;position<=20;position+=3) objects.push(pickup(0,position))
  let position=start?23:43, index=0
  while(position<eventEnd) {
    const special=position>=eventStart?event:null
    if(special==='rain') break
    const result=row(index++,start+position,previous,rand,level,special)
    previous=result.safe
    objects.push(...result.objects)
    const spacing=start+position<80?39:(start<SECTION*2?36:32)+rand()*4
    const gap=special==='carnival'?22:special==='narrow'?26:spacing/(start+position<80?1:density)
    position+=Math.max(21,gap)
  }
  if(event==='rain') {
    for(let offset=eventStart;offset<eventEnd;offset+=2) {
      for(const lane of lanes) objects.push(pickup(lane,start+offset))
    }
  }
  for(let offset=restStart;offset<SECTION;offset+=2) {
    for(const lane of lanes) objects.push(pickup(lane,start+offset))
  }
  return {objects,safe:previous}
}

export function updateZone(player,last,emit) {
  const offset=mod(player.distance,SECTION), before=mod(last,SECTION)
  const section=Math.floor(player.distance/SECTION)
  if(section!==player.section) {
    player.section=section
    player.event=eventFor(player.seed,section)
  }
  const event=player.event
  player.zone=offset>=restStart?'rest':offset>=eventStart&&offset<eventEnd?event:null
  if(!event) return
  if(before<eventStart-32&&offset>=eventStart-32) emit('preview',`前方 · ${events[event].name}`)
  if(before<eventStart&&offset>=eventStart) {
    player.eventHits=player.hits
    emit('event',events[event].hint)
  }
  if(before<eventEnd&&offset>=eventEnd) {
    const clean=player.hits===player.eventHits
    player.events++
    player.score+=250
    if(clean) player.badges++
    emit('reward',`完成${events[event].name} +250 分${clean?' · 徽章 +1':''}`)
  }
}

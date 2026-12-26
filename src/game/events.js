import { SECTION, TILE, mod, deckType, sectionAt } from './route.js'
import { pattern, waveAt } from './patterns.js'
import { meals, toys, refill } from './market.js'

export const lengths={low:0.18,bikes:0.66,barrier:0.45,taxi:2.04,bus:3.55}
export const levels={
  normal:{name:'普通',unlock:0,density:1,value:1},
  hard:{name:'困难',unlock:1500,density:1.3,value:1.5},
  extreme:{name:'极限',unlock:5000,density:1.55,value:2}
}
export const modes={endless:'无尽模式',timed:'限时挑战',tour:'地标巡礼'}
export const events={
  rain:{name:'通币雨',hint:'追红灯笼 · 跳跃变道'},
  carnival:{name:'障碍狂欢',hint:'密集障碍 · 积分翻倍'},
  narrow:{name:'极限窄道',hint:'双车封路 · 跟币变道'}
}
export const tourSeed=430100
export const eventStart=96, eventEnd=SECTION-TILE-8, restStart=SECTION-TILE
const lanes=[-1,0,1]
const pick=(array,rand)=>array[Math.floor(rand()*array.length)]
const weights=[
  {barrier:6,bikes:3,low:1},
  {barrier:4,bikes:3,low:3,taxi:2,bus:2},
  {barrier:2,bikes:2,low:4,taxi:3,bus:5},
  {barrier:1,bikes:2,low:5,taxi:3,bus:7},
  {bikes:3,low:5,taxi:6,bus:7},
  {barrier:2,low:4,taxi:7,bus:9},
  {bikes:1,low:3,taxi:9,bus:12}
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

function obstacle(kind,lane,position) {
  const speed=kind==='bus'?0.18:kind==='taxi'?0.23:0
  return {kind,lane,z:position,y:0,target:position,speed,length:lengths[kind],closest:Infinity}
}

function trail(objects,lane,position,power) {
  for(let offset=15;offset>=0;offset-=3) {
    objects.push({...pickup(lane,position-offset,offset===6?power:'coin'),marker:offset===0})
  }
}

export function row(index,position,previous,rand,level='normal',event=null,risk=false,beat=null) {
  const {pressure}=waveAt(Math.floor(position/SECTION))
  const stage=pressure?3+pressure:position<80?0:Math.min(3,1+Number(position>=420)+Number(position>=1200)+Object.keys(levels).indexOf(level))
  const change=lanes.filter(lane=>Math.abs(lane-previous)===1)
  const narrow=event==='narrow', carnival=event==='carnival'
  const safe=beat?(previous===0?-beat.rail:0):
    risk||narrow||index===0||rand()<0.62+0.1*stage?pick(change,rand):previous
  const rest=lanes.filter(lane=>lane!==safe)
  if(rand()<0.5) rest.reverse()
  const objects=[]
  if(beat&&rest[0]!==beat.lane) rest.reverse()
  const count=pressure||risk||narrow||carnival||rand()<[0,0.5,0.74,0.9][stage]?2:1
  for(const lane of rest.slice(0,count)) {
    let kind=beat&&lane===beat.lane?beat.kind:narrow?'bus':weightedKind(stage,rand)
    if(!narrow&&kind===objects[0]?.kind) kind=kind==='low'?'bikes':'low'
    objects.push(obstacle(kind,lane,position))
  }
  const power=index<2?meals[Math.floor(position/SECTION)%4][index]:
    index%3===0?pick(['magnet','double'],rand):'coin'
  trail(objects,safe,position,power)
  return {safe,objects}
}

export function generateSection(start,previous,seed,level,risk,area=sectionAt(start)) {
  const section=start/SECTION, event=eventFor(seed,section)
  const rand=seeded(seed^Math.imul(section+1,0x85ebca6b))
  const objects=[]
  const {pressure}=waveAt(section)
  const density=levels[level].density*(risk?1.2:1)*(1+.07*pressure)
  const script=event?null:pattern('wuhan',section,seed)
  const rail=previous||((seed+section)%2?1:-1)
  // Rotate toys independently of the obstacle RNG. Preserve every marker
  // at the end of a coin trail and keep the rest tunnel clear.
  const toy=toys[(section+Math.floor(section/4))%toys.length]
  let placed=false
  let position=23, index=0
  if(!start) {
    // Keep the opening reproducible on replays. The middle lane teaches
    // three actions before even a coin shower, with a clear side path.
    for(let z=8;z<20;z+=3) objects.push(pickup(0,z,z===14?'bowl':'coin'))
    previous=pick([-1,1],rand)
    for(const [kind,z] of [[pick(['barrier','bikes'],rand),35],['low',61],['bus',87]]) {
      objects.push(obstacle(kind,0,z))
      trail(objects,previous,z,kind==='bus'?pick(['magnet','double'],rand):kind==='low'?'sesame':'coin')
    }
    index=4
    position=112+rand()*4
  }
  while(position<=eventEnd-2) {
    // Reserve two full rows inside a challenge, including time to clear
    // the rear face of the last bus before the reward line.
    if(event&&position>86&&position<114) position=114
    const special=position>=eventStart?event:null
    if(special==='rain') break
    const beat=script?.kinds[index]?{rail,lane:script.stagger&&previous===0?0:rail,kind:script.kinds[index]}:null
    const result=row(index++,start+position,previous,rand,level,special,risk,beat)
    if(!placed&&position>=65) {
      const slot=result.objects.find(item=>item.pickup&&item.z===start+position-6)
      if(slot.kind==='coin') {
        slot.kind=toy
        slot.y=1.18
        placed=true
      }
    }
    previous=result.safe
    objects.push(...result.objects)
    // Bring the last ordinary row closer to the tunnel. Otherwise a
    // three-row section can leave over 110 m with no decisions.
    const spacing=(start<SECTION*2?41:39)+rand()*3
    // At 27.8 × 1.09 + 4 m/s, even two facing buses leave over
    // 0.59 s between contact volumes (3.82 / 1.18 m on each side).
    const gap=special==='carnival'?27:special==='narrow'?29:spacing/density
    if(event&&!special&&position+gap>86) position=114
    else {
      const advance=Math.max(27,gap)
      // Fit a final row only when there is still a full reaction window.
      const lastRow=eventEnd-2
      position=!event&&position+advance>lastRow&&position+27<=lastRow?lastRow:position+advance
    }
  }
  if(event==='rain') {
    for(let offset=eventStart;offset<eventEnd;offset+=2) {
      for(const lane of lanes) objects.push(pickup(lane,start+offset,
        !placed&&lane===previous&&offset===132?toy:'coin'))
    }
  }
  if(deckType(section,area)) {
    for(const [z,y] of [[30,2.5],[33,3.15],[36,3.32],[39,2.8]])
      objects.push({...pickup(1,start+z),y,sky:true,prize:true,value:2})
  }
  // A third serving backs up a missed half of the pair. It stays on
  // the second food lane, before the next change of direction.
  const [a,b]=meals[section%4]
  const second=objects.find(item=>item.kind===b)
  objects.push({...pickup(second.lane,second.z+13,a),spare:[a,b],section})
  if(event==='rain') {
    const side=(seed+section)%2?1:-1
    for(const [lane,z,y] of [[side,106,1.35],[0,125,2.95],[-side,145,1.35]]) {
      objects.push({...pickup(lane,start+z,'lantern'),y,sky:true})
    }
  }
  for(const hazard of objects.filter(o=>!o.pickup)) {
    if(['bikes','barrier','taxi'].includes(hazard.kind)&&(section+seed+Math.floor(hazard.z))%3!==0) {
      for(const d of [-4,0,4]) {
        objects.push({...pickup(hazard.lane,hazard.z+d),y:(hazard.kind==='taxi'?3.32:2.96)-.032*d*d,
          sky:true,prize:true,value:2})
      }
    }
    if(hazard.kind==='bus'&&objects.some(o=>o.kind==='bus'&&o.z===hazard.z&&o.lane>hazard.lane)) {
      // Cut behind the pair into a blocked lane, with time to turn back.
      const safe=objects.find(o=>o.marker&&o.z===hazard.z).lane
      const lane=safe===0?hazard.lane:0
      objects.push({...pickup(lane,hazard.z+11,'packet'),y:1.6})
    }
  }
  if(pressure) for(const o of objects) if(o.kind==='coin') o.value=2
  // Lead out on the same safe lane, through the last neon beat.
  for(const z of [eventEnd+2,eventEnd+5]) objects.push(pickup(previous,start+z))
  for(let offset=restStart;offset<SECTION;offset+=2) {
    for(const lane of lanes) objects.push(pickup(lane,start+offset))
  }
  return {objects,safe:previous,piece:script?.name}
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
    emit('reward',`完成${events[event].name} +250 分${clean?' · 徽章 +1'+refill(player):''}`)
  }
}

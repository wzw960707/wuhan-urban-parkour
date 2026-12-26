// All positions are relative to the chosen starting biome. Keep this module
// independent of WebGL so the same mechanisms can run in headless tests.
import { LANE, SECTION, mod } from './route.js'
import { refill } from './market.js'
import { pattern, waveAt, grantShield } from './patterns.js'
import { levels, seeded } from './events.js'

export const biomes=['藤蔓古林神庙','熔岩黑曜峡谷','极光冰川圣殿','流沙太阳神墓',
  '浮空云岛天阶','深海珊瑚遗城','翡翠荧光溶洞','雷云星象齿轮塔']
export const fragments=['森王面具','火山之心','霜月冠冕','日轮圣甲虫','虹羽罗盘','潮汐海螺','紫晶之眼','雷神星盘']
export const artifacts={chest:'遗迹宝箱',feather:'圣羽滑翔',titan:'雷霆巨灵',hourglass:'时光沙漏符印'}
export const hazards={
  hammer:{name:'摆荡巨锤',length:.57,height:Infinity,cue:2.45},
  boulder:{name:'滚动巨石',length:1.09,height:Infinity,cue:2.56},
  spikes:{name:'升降尖刺',length:.86,height:1.32,cue:1.86},
  chasm:{name:'断桥裂隙',length:2.65,height:0,cue:.66},
  lintel:{name:'低悬石门',length:.36,height:Infinity,cue:3.4},
  guardian:{name:'守卫石像',length:.83,height:Infinity,cue:3.26},
  drum:{name:'图腾滚筒',length:.54,height:1.09,cue:1.52}
}
export const COYOTE=.09
export const ARM=4.2
export const dailySeed=day=>Math.imul(day^0x52494e53,0x9e3779b1)>>>0
export const dailyStart=seed=>seed>>>29
export const ruinsRoute=start=>biomes.map((_,i)=>mod(i+(Number.isInteger(start)&&biomes[start]?start:0),biomes.length))
export const paceModes={daily:'今日奇境挑战'}
export const singleLap=mode=>mode==='tour'||mode==='daily'

const lanes=[-1,0,1]
// A characteristic encounter for each biome, followed by the seeded deck.
const signature=['hammer','boulder','lintel','spikes','chasm','drum','guardian','hammer']
export const ruinsRest=172
const outbreaks=['断桥连跳','巨石滚潮','星尘喷涌']
export const ruinEvent=(section,seed)=>section?outbreaks[(section-1+(seed>>>11))%3]:null
const pick=(list,rand)=>list[Math.floor(rand()*list.length)]
const treasure=(kind,lane,z,biome,y=kind==='coin'?1.02:1.14)=>({kind,lane,z,y,biome,pickup:true})
export function ruinObstacle(kind,lane,z,biome,phase=0) {
  return {kind,lane,z,y:0,target:z,biome,phase,speed:kind==='boulder'?.45:0,
    length:hazards[kind].length,closest:Infinity}
}

// A lane marker at every target is always traversable, including when a
// pendulum is at full extension. Never require a two-lane swipe at a single row.
export function ruinSection(start,previous,seed,level,risk,biome,complete=false) {
  const section=start/SECTION
  const rand=seeded(seed^Math.imul(section+1,0x632be5ab))
  const objects=[]
  const deck=['chasm','lintel','hammer','boulder','spikes','guardian','drum']
  for(let i=deck.length-1;i>0;i--) {
    const j=Math.floor(rand()*(i+1))
    ;[deck[i],deck[j]]=[deck[j],deck[i]]
  }
  const {pressure}=waveAt(section)
  const script=pattern('ruins',section,seed)
  const event=ruinEvent(section,seed)
  const density=levels[level].density*(risk?1.2:1)*(1+.07*pressure)
  const gift=pick(['magnet','double'],rand)
  const power=Object.keys(artifacts)[(section+(seed>>>16))%4]
  const intro=!start&&level==='normal'&&!risk
  const opener=intro?'drum':signature[biome]
  if(opener) deck.unshift(...deck.splice(deck.indexOf(opener),1))
  let z=start?24:35, index=0, cursor=0
  if(!start) {
    for(let i=6;i<=18;i+=3) objects.push(treasure('coin',0,i,biome))
  }
  while(z<=ruinsRest-hazards.chasm.length-.1) {
    // Each scripted trap occupies the preceding safe lane, so players can
    // play the three beats in order or follow the adjacent gold trail.
    const move=pressure||risk||index<=1||script?.kinds[index-1]||rand()<.6+density*.13
    const safe=move?pick(lanes.filter(l=>Math.abs(l-previous)===1),rand):previous
    const others=lanes.filter(l=>l!==safe)
    if(others[0]!==previous&&(others[1]===previous||rand()<.5)) others.reverse()
    const target=start+z
    // A raised shard above a broken lane is a voluntary precision jump.
    const shard=index===1
    // The shard stays one swipe from the previous line, even on the
    // outer lanes. Keep the alternative safe lane clear for non-jumpers.
    if(index===2&&deck[cursor%deck.length]==='chasm') cursor++
    const first=script?.kinds[index-1]??(shard?'chasm':deck[cursor++%deck.length])
    const pair=(start||index>0)&&(pressure||risk||rand()<(level==='normal'?.43:level==='hard'?.76:1))
    const kinds=[event==='断桥连跳'&&index===0?'chasm':event==='巨石滚潮'&&index===0?'boulder':first]
    if(pair&&kinds[0]!=='hammer') {
      let second=deck[cursor++%deck.length]
      if(second===first||second==='hammer') second=first==='guardian'?'drum':'guardian'
      kinds.push(second)
    }
    // Event variations only occupy the two lanes outside the marker.
    if(event==='巨石滚潮'&&index>0&&index<=3&&!['hammer','boulder'].includes(first)) kinds[1]='boulder'
    if(event==='星尘喷涌'&&index>0) {
      objects.push({...treasure('stardust',safe,target-10,biome,2.9),sky:true,eruption:true})
    }
    kinds.forEach((kind,i)=>objects.push(ruinObstacle(kind,others[i],target,biome,rand()*Math.PI*2)))
    if(shard) {
      const special=complete?((seed>>>5)+section)%3:0
      const prize=treasure(['fragment','stardust','chest'][special],others[0],target-.5,biome,2.96)
      prize.shardSlot=true
      if(special) {
        prize.sky=true
        if(special===2) prize.prize=0
      }
      objects.push(prize)
    }
    for(let offset=15;offset>=0;offset-=3) {
      // Teach two real encounters before granting flight or invincibility.
      const relic=intro?index===2&&offset===12:index===0&&offset===6
      const kind=relic?power:index===2&&offset===6?gift:'coin'
      const item=treasure(kind,safe,target-offset,biome)
      if(!offset) item.marker=true
      if(kind==='chest') item.prize=Math.floor(rand()*5)
      objects.push(item)
    }
    previous=safe
    z+=Math.max(28,(42+rand()*5)/density)
    index++
  }
  if(pressure) for(const o of objects) if(o.kind==='coin') o.value=2
  // A short, safe run-out gives a clean sight line into the next world.
  for(let i=175;i<SECTION;i+=3) {
    const rune=i===178&&section%2===0
    objects.push(treasure(rune?'rune':'coin',previous,start+i,biome,rune?.04:1))
  }
  return {safe:previous,objects,piece:script?.name}
}

// Both drawing and collision consume the simulation clock, even during
// bullet time or a pause. The 1.39 m sweep + .94 m hit radius < LANE.
export const hammerAngle=(item,t)=>.336*Math.sin(t*3.65+item.phase)
export const hammerX=(item,t)=>item.lane*LANE+ARM*Math.sin(hammerAngle(item,t))
export function spikeCycle(item,t) {
  if(item.armed==null) return -1
  return mod(t-item.armed,2.4)
}
export function spikeHeight(item,t) {
  const f=spikeCycle(item,t)
  return 1.32*Math.max(0,Math.min(1,(f-1)/.12,(1.92-f)/.19))
}

export function mechanism(run,item,dz) {
  const p=run.p
  if(item.kind==='spikes'&&item.armed==null&&(dz-item.length-.27)/p.speed<=1.18) {
    item.armed=p.time
    run.emit('arm')
  }
  if(item.kind==='boulder'&&!item.rumbling&&dz<36) {
    item.rumbling=true
    run.emit('rumble')
  }
}

export function useRelic(run,item) {
  const p=run.p
  const {kind,biome,prize}=item
  if(Object.hasOwn(artifacts,kind)&&!p.artifacts.includes(kind)) p.artifacts.push(kind)
  if(kind==='fragment'||item.shardSlot) p.shards++
  if(kind==='fragment') {
    const fresh=!p.relics.includes(biome), coins=p.rule==='feast'?30:15
    if(fresh) {
      p.relics.push(biome)
      p.coinValue+=coins
      p.coins=Math.floor(p.coinValue)
    }
    run.emit(kind,fragments[biome]+' +'+run.bonus(120,4)+' 分'+(fresh?' · 金徽 +'+coins:'')+refill(p))
  } else if(kind==='stardust') {
    const value=item.eruption?8:45
    p.coinValue+=value
    p.coins=Math.floor(p.coinValue)
    run.emit(kind,'星尘跃迁 · 金徽 +'+value+' · +'+run.bonus(item.eruption?50:180,5)+' 分')
  } else if(kind==='core'&&p.boss) {
    const boss=p.boss
    run.charge(10)
    if(++boss.energy===3) {
      boss.energy=0
      boss.stun=4
      boss.counters++
      p.wave=.5
      cancelVolley(run)
      run.emit('counter','能量反击 · 击退 4s · +'+run.bonus(200,4))
    } else run.emit('chargeCore','守卫能量 '+boss.energy+'/3 · 能量 +10%')
  } else if(kind==='chest') {
    const rewards=['金徽 +36','连击 +15','护盾 +1','圣光加速 3s','双倍积分 12s']
    if(prize===0) {
      p.coinValue+=36
      p.coins=Math.floor(p.coinValue)
    } else if(prize===1) run.bonus(0,15)
    else if(prize===2) rewards[prize]=grantShield(p)
    else if(prize===3) p.boost=Math.max(p.boost,3)
    else p.double=Math.max(p.double,12)
    run.emit(kind,'遗迹宝箱 · '+rewards[prize])
  } else if(kind==='hourglass') {
    p.slow=Math.max(4,p.slow)
    run.emit(kind,'时光沙漏符印 · 半速 4s')
  } else if(kind==='titan') {
    p.giant=3.8
    p.drag=0
    run.emit(kind,'雷霆巨灵 · 碾碎机关 ×3')
  } else if(kind==='feather'||kind==='rune') {
    const rune=kind==='rune'
    p.grinding=p.plunge=false
    p.flight=p.airTime=rune?1.48:3.25
    p.liftOff=p.y
    p.cruise=rune?4.45:3.6
    p.slide=p.vy=p.flip=p.jumps=p.buffer=0
    p.rune=rune
    for(let i=0;i<(rune?6:12);i++) {
      const coin=treasure('coin',p.lane,p.distance+p.speed*(.43+i*(rune?.12:.2)),biome,rune?5.35:4.53)
      coin.sky=true
      run.items.push(coin)
    }
    run.emit(kind,(rune?'弹跳符文':'圣羽滑翔')+' · 下滑落地')
  }
}

function cancelVolley(run) {
  for(const item of run.items) if(item.sweep||item.kind==='core') item.gone=true
}

// A volley uses a drum's jumpable collision volume and the existing row's
// timing. Never shift a gold marker, cover the shard, or crowd a hammer.
export function updateBoss(run,last,dt) {
  const p=run.p
  if(Math.floor(last/800)<Math.floor(p.distance/800)) {
    p.boss={left:20,energy:0,stun:0,counters:0,cooldown:0}
    run.emit('boss','遗迹守卫 · 跟金徽抢能量反击')
  }
  const boss=p.boss
  if(!boss) return
  boss.left-=dt
  if(boss.left<1e-8) {
    cancelVolley(run)
    p.score+=300
    p.boss=null
    run.emit('reward','逃离崩塌 +300 分 · 反击 '+boss.counters+' 次')
    return
  }
  boss.stun=Math.max(0,boss.stun-dt)
  boss.cooldown-=dt
  if(boss.stun||boss.cooldown>0||boss.left<1.8) return
  const marker=run.items.find(o=>o.marker&&!o.gone&&o.z>=p.distance+p.speed*1.25&&o.z<=p.distance+60)
  if(!marker) return
  const row=run.items.filter(o=>!o.pickup&&!o.gone&&o.target===marker.z)
  if(!row.length||row[0].kind==='hammer') return
  const lane=lanes.find(l=>l!==marker.lane&&l!==row[0].lane)
  if(row[1]) row[1].gone=true
  const strike=ruinObstacle('drum',lane,marker.z,marker.biome)
  strike.sweep=true
  boss.cooldown=2.25
  run.items.push(strike,treasure('core',marker.lane,marker.z-4.5,marker.biome,1.45))
  run.emit('sweep','横扫预警 · '+['左','中','右'][lane+1]+'道跳跃或绕行')
}

export function ruinsZone(run,last,atFinish) {
  const p=run.p
  p.section=Math.floor(p.distance/SECTION)
  const offset=mod(p.distance,SECTION)
  // The first row ends before 40 m in every biome, even at a custom start.
  if(offset>=40&&!p.biomes.includes(p.area)) p.biomes.push(p.area)
  p.zone=offset>=ruinsRest?'rest':null
  if(!atFinish&&mod(last,SECTION)<ruinsRest&&offset>=ruinsRest) {
    const clean=p.hits===p.eventHits
    p.events++
    if(clean) p.badges++
    run.emit('reward',clean?'无伤通过 · 徽章 +1'+refill(p):'穿越遗迹')
  }
  if(!atFinish&&offset<mod(last,SECTION)) p.eventHits=p.hits
}

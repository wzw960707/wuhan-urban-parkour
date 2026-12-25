import { LANE, SECTION, areas, sectionAt, routeFor, passage, mod } from './route.js'
import { eventFor, generateSection, levels, tourSeed, updateZone } from './events.js'
import { controls } from './controls.js'
import { steeringRate, updateEnvironment, updateStreet } from './environment.js'
import { dishes, eat, coinBurst, useToy } from './market.js'
import { defaultGear, loadout } from './shop.js'

export { lengths, row } from './events.js'
export const STEP=1/120
export const dashDuration=4
export const BASE_SPEED=15, TOP_SPEED=27.8
export const speedRatio=speed=>clamp((speed-BASE_SPEED)/(TOP_SPEED-BASE_SPEED),0,1)
export const paceAt=distance=>TOP_SPEED-(TOP_SPEED-BASE_SPEED)*Math.exp(-distance/770)
export const tourLength=SECTION*areas.length
export const tier=player=>Math.min(5,1+Math.floor(player.streak/6))
export const multi=player=>tier(player)*(player.double?2:1)*(player.zone==='carnival'?2:1)*
  (player.risk?2:1)*(player.dash&&tier(player)>=3?1.5:1)
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value))
const lerp=(from,to,ratio)=>from+(to-from)*ratio
const decay=(value,dt)=>value<=dt+1e-9?0:value-dt
const gravity=speed=>Math.abs(speed)<1.8?17:27
const durations=['magnet','double','flip','slide','grace','drag','dash','sesame','egg','duck','soup','boost','mini','wave']
const realtime=['focus','slow','plum','turn','glow']
const heights={barrier:1.11,bikes:0.96,taxi:1.83,bus:Infinity}

function landingSoon(player) {
  let height=player.y, speed=player.vy
  if(speed>=0) return false
  for(let frame=0;frame<12;frame++) {
    speed-=gravity(speed)*STEP
    height+=speed*STEP
    if(height<=0) return true
  }
  return false
}

export class Run {
  constructor(emit=()=>{},options={}) {
    this.emit=emit
    this.random=typeof options==='function'?options:Math.random
    this.reset(typeof options==='function'?{}:options)
  }
  reset(options={}) {
    const {mode='endless',gear=loadout(defaultGear()),weekend=false}=options
    const seed=mode==='tour'?tourSeed:(options.seed??this.random()*4294967296)>>>0
    const level=mode==='endless'?(options.level??'normal'):'normal'
    const risk=mode==='endless'&&!!options.risk
    const route=routeFor(options.theme,options.startArea)
    this.p={route,area:route[0],finish:route.length*SECTION,x:0,y:0,lane:0,vy:0,jumps:0,land:0,flip:0,slide:0,grace:0,dash:0,
      turn:0,queuedTurn:null,steer:controls.keyboard.steer,buffer:0,drag:0,slow:0,plum:0,focus:0,scale:1,glow:0,
      breakfast:{bowl:0,doupi:0,plum:0},signal:null,windDirection:0,tutorial:!!options.tutorial,
      street:null,preview:null,beat:-1,onBeat:false,meals:0,lastDish:null,lastBite:-Infinity,
      egg:0,sesame:0,bounces:0,duck:0,soup:0,boost:0,mini:0,gong:false,wave:0,flight:0,
      magnet:0,double:0,energy:gear.energy,shield:gear.shield+gear.extra,streak:0,comboTime:0,
      coins:0,picked:0,magnetCoins:0,coinValue:0,dodges:0,peak:1,hits:0,clean:0,events:0,badges:0,
      gear,activeReady:true,mode,level,risk,weekend,seed,section:0,event:eventFor(seed,0),zone:null,
      speed:BASE_SPEED*gear.pace,distance:0,score:0,time:0,elapsed:0,dead:false,finished:false,revived:false,spent:0,trace:[0]}
    this.items=[]
    this.next=0
    this.previous=0
    this.generate()
  }
  generate() {
    const player=this.p
    while(this.next<player.distance+135 && (player.mode!=='tour'||this.next<player.finish)) {
      const result=generateSection(this.next,this.previous,player.seed,player.level,player.risk)
      this.previous=result.safe
      this.items.push(...result.objects)
      this.next+=SECTION
    }
  }
  input(key,source='keyboard') {
    const player=this.p, tuning=controls[source]??controls.keyboard
    if(player.dead||player.finished||player.settled) return
    if(key==='left'||key==='right') {
      const lane=clamp(player.lane+(key==='left'?-1:1),-1,1)
      if(player.turn) {
        // Allow the second half of a rapid two-lane swipe to arrive early.
        if(player.turn<=0.075) {
          player.queuedTurn=lane===player.lane?null:key
          player.queuedSource=source
        }
        return
      }
      if(lane===player.lane) return
      player.lane=lane
      player.turn=tuning.turn
      player.steer=tuning.steer
      this.emit('turn')
    } else if(key==='jump'&&!player.flight) {
      if(player.jumps&&landingSoon(player)) player.buffer=0.1
      else if(player.jumps<2) {
        player.jumps++
        player.slide=0
        player.vy=(player.jumps===1?10.8:9.6)*player.gear.jump
        if(player.jumps===2) player.flip=0.5
        this.emit(player.jumps===1?'jump':'doubleJump')
      }
    } else if(key==='slide'&&player.slide<tuning.slide) {
      if(player.flight) {
        player.flight=0
        player.jumps=1
      }
      if(player.gong) {
        player.gong=false
        player.wave=0.5
        const count=this.clearAhead(32)
        if(count) this.bonus(60*count,count)
        this.emit('wave',`锣震江城 · 清障 ${count} 个`)
      }
      player.slide=player.gear.slide
      player.flip=player.buffer=0
      // A down swipe can arrive in the same physics tick as take-off.
      if(player.jumps) player.vy=-22
      this.emit(player.jumps?'drop':'slide')
    } else if(key==='dash') {
      if(player.dash) {
        player.energy=Math.min(100,player.energy+Math.round(100*player.dash/player.gear.duration))
        player.dash=0
        this.emit('cancel',`收势 · 保留 ${player.energy}% 能量`)
      } else if(player.energy>=100) {
        player.energy=0
        player.dash=player.gear.duration
        this.emit('dash','冲刺 · 吸币翻倍 · 再按取消')
      } else this.emit('energy','收集通币和热干面蓄能')
    } else if(key==='active'&&player.activeReady) {
      player.activeReady=false
      if(player.gear.active==='slow') {
        player.slow=player.gear.slow
        this.emit('slow',`时间减速 · ${player.slow}s`)
      } else {
        const count=this.clearAhead(player.gear.radius)
        this.emit('bomb',`脉冲清障 · ${count} 个`)
      }
    }
  }
  clearAhead(radius) {
    let count=0
    for(const item of this.items) {
      const ahead=(item.z??item.target)-this.p.distance
      if(!item.pickup&&!item.gone&&ahead>=-item.length&&ahead<=radius) {
        item.gone=true
        count++
      }
    }
    return count
  }
  revive() {
    const player=this.p
    if(!player.dead||player.revived||player.settled||player.finished) return false
    player.dead=false
    player.revived=true
    player.shield=1
    player.grace=2.5
    player.streak=player.buffer=player.turn=player.focus=player.glow=0
    player.queuedTurn=null
    // The crashed model stays on screen until the revive decision.
    for(const item of this.items) {
      if(!item.pickup&&Math.abs(item.z-player.distance)<=item.length+0.27&&Math.abs(item.lane*LANE-player.x)<1.37) item.gone=true
    }
    this.emit('revive','复活 · 保护 2.5s')
    return true
  }
  bonus(points,chain=1) {
    const player=this.p, old=tier(player)
    player.streak+=chain
    player.comboTime=2.45
    const stage=tier(player)
    player.peak=Math.max(player.peak,stage)
    if(stage!==old&&[2,3,5].includes(stage)) {
      player.glow=0.65
      this.emit('tier',`连击 ×${stage}${stage>=3?' · 冲刺加分':''}`)
    }
    const amount=points*multi(player)
    player.score+=amount
    return amount
  }
  charge(percent) {
    const player=this.p, old=player.energy
    player.energy=Math.min(100,old+percent)
    if(old<100&&player.energy===100&&!player.dash) this.emit('ready','能量已满 · 可冲刺')
    return player.energy-old
  }
  collect(item) {
    const player=this.p
    if(item.gone) return
    item.gone=true
    if(item.kind==='coin') {
      player.picked++
      if(item.pulled) player.magnetCoins++
      player.coinValue+=levels[player.level].value*(player.dash?2:1)*(player.weekend?2:1)
      player.coins=Math.floor(player.coinValue)
      this.charge(2)
      this.bonus(player.onBeat?30:10,player.duck?3:1)
      this.emit('coin')
    } else {
      this.bonus(30)
      if(Object.hasOwn(dishes,item.kind)) eat(this,item.kind)
      else if(item.kind==='magnet') {
        player.magnet=Math.max(player.magnet,player.gear.magnet)
        this.emit('magnet',`磁铁吸附 · ${player.magnet}s`)
      } else if(item.kind==='double') {
        player.double=Math.max(player.double,player.gear.double)
        this.emit('double',`双倍积分 · ${player.double}s`)
      } else useToy(this,item.kind)
    }
  }
  collision(item,dz,dx) {
    const player=this.p, overlap=item.length+0.27
    // Finishing a flight or growing back inside a vehicle must never hit.
    if(item.cleared) return
    if(Math.abs(dz)<=overlap&&(player.flight||(player.mini&&item.kind==='low'))) {
      item.cleared=true
      return
    }
    const side=dx-(item.kind==='bus'?1.36:1.26)
    const clearance=item.kind==='low'?(player.slide>0&&player.y<0.11?0.19:-1):player.y-heights[item.kind]
    const gap=Math.max(side,clearance)
    if(Math.abs(dz)<=overlap) {
      item.closest=Math.min(item.closest,gap)
      if(gap>0) return
      item.gone=true
      if(player.dash) {
        player.drag=player.egg?0:0.32
        this.emit('smash',(player.egg?'暖胃破障 +':'破障减速 +')+this.bonus(60))
      } else if(!player.grace) {
        player.hits++
        player.streak=0
        if(player.shield) {
          player.drag=player.egg?0:0.23
          player.glow=player.comboTime=0
          player.shield--
          player.grace=player.gear.protection
          this.emit('hit','护盾抵挡了一次碰撞')
        } else {
          player.dead=true
          item.gone=false
          this.emit('crash')
        }
      }
    } else if(dz < -overlap&&!item.scored) {
      item.scored=true
      if(item.closest<0.39&&item.closest>0&&!player.grace&&!player.dash) {
        player.dodges++
        player.focus=0.3
        const amount=this.bonus(80,3)
        const gained=this.charge(8)
        this.emit('dodge',`极限闪避 ×${multi(player)} · +${amount}`+(gained?` · 能量 +${gained}%`:''))
      }
    }
  }
  move(dt) {
    const player=this.p
    for(const key of durations) player[key]=decay(player[key],dt)
    if(!player.soup) player.comboTime=decay(player.comboTime,dt)
    if(!player.soup&&!player.comboTime&&player.streak) {
      player.streak=Math.max(0,Math.min(24,player.streak)-6)
      if(player.streak) player.comboTime=0.25
    }
    player.land=decay(player.land,dt*6.5)
    const target=player.lane*LANE
    player.x=lerp(player.x,target,1-Math.exp(-steeringRate(player,target-player.x)*dt))
    if(player.flight) {
      player.flight=decay(player.flight,dt)
      const rise=clamp((2.6-player.flight)/0.38,0,1)
      player.y=lerp(player.liftOff,3.6,rise)*Math.min(1,player.flight/0.38)
      if(!player.flight) this.land()
    } else if(player.jumps>0) {
      player.vy-=gravity(player.vy)*dt
      player.y+=player.vy*dt
      if(player.y<=0) {
        player.y=player.vy=player.jumps=player.flip=0
        this.land()
        if(player.buffer) this.input('jump')
        player.buffer=0
      }
    }
    player.buffer=decay(player.buffer,dt)
    const base=paceAt(player.distance)*player.gear.pace
    player.speed=base+(player.dash?9.4:player.boost?4:0)-player.drag*21
  }
  land() {
    const p=this.p
    p.land=1
    this.emit('land')
    if(p.sesame&&p.bounces>0) {
      coinBurst(this)
      p.bounces--
      if(!p.bounces) p.sesame=0
      this.emit('jackpot','欢喜落地 · 爆币 ×5')
    }
  }
  interact(dt) {
    const player=this.p
    for(const item of this.items) {
      if(item.gone) continue
      if(item.speed) item.z=item.target+clamp(item.target-player.distance,-9,86)*item.speed
      const dz=item.z-player.distance, dx=Math.abs(item.lane*LANE-player.x)
      if(item.pickup) {
        if((player.magnet||player.dash||player.soup||item.burst)&&item.kind==='coin'&&dz<(player.soup?12:10)&&dz>-1) {
          // Keep lateral capture reliable even at top speed, without moving
          // the pickup point forward faster than coins can cross the lanes.
          const pull=1-Math.exp(-dt*Math.max(14,player.speed))
          if(!item.burst) item.pulled=true
          item.lane=lerp(item.lane,player.x/LANE,pull)
          item.y=lerp(item.y,player.y+0.97,pull)
          item.z=lerp(item.z,player.distance,1-Math.exp(-dt*12))
        }
        const reachable=item.kind==='boost'?player.y<0.25:
          (player.flight&&!item.sky)||Math.abs(item.y-player.y-0.9)<1.11
        if(Math.abs(dz)<1.06&&dx<0.99&&reachable) this.collect(item)
      } else this.collision(item,dz,dx)
      if(player.dead) break
    }
    let count=0
    for(const item of this.items) {
      if(!item.gone&&item.z>player.distance-11) this.items[count++]=item
    }
    this.items.length=count
  }
  step(realDt=STEP) {
    const player=this.p
    if(player.dead||player.finished||player.settled) return
    player.scale=player.focus?0.35:player.slow||player.plum?0.5:1
    const dt=realDt*player.scale, last=player.distance
    player.elapsed+=realDt
    player.time+=dt
    for(const key of realtime) player[key]=decay(player[key],realDt)
    if(!player.turn&&player.queuedTurn) {
      const direction=player.queuedTurn
      player.queuedTurn=null
      this.input(direction,player.queuedSource)
    }
    this.move(dt)
    player.distance+=player.speed*dt
    if(player.mode==='tour') player.distance=Math.min(player.finish,player.distance)
    const atFinish=player.mode==='tour'&&player.distance>=player.finish
    if(!atFinish) player.area=sectionAt(player.distance,player.route)
    updateEnvironment(player,this.emit)
    updateStreet(this)
    player.score+=(player.distance-last)*multi(player)*(player.boost?3:1)
    if(!player.hits) player.clean=player.distance
    if(player.elapsed+1e-9>=player.trace.length&&player.trace.length<3601) player.trace.push(Math.round(player.distance))
    const area=player.area
    const finalStretch=player.mode==='tour'&&player.distance>=player.finish-SECTION
    if(mod(last,SECTION)<SECTION-42&&mod(player.distance,SECTION)>=SECTION-42) {
      this.emit('soon',finalStretch?'最后 42 m · 冲向终点':passage(area)+' · 下一站 '+areas[sectionAt(player.distance+SECTION,player.route)])
    }
    if(!atFinish&&sectionAt(last,player.route)!==area) this.emit('enter',areas[area])
    if(!atFinish) updateZone(player,last,this.emit)
    if((player.mode==='timed'&&player.elapsed>=60-1e-9)||atFinish) {
      player.finished=true
      this.emit('finish')
      return
    }
    this.generate()
    this.interact(dt)
  }
}

// Predict contact with the near face, not the centre of a moving vehicle.
// Use the intended lane so the cue clears as soon as the player commits.
export function approaching(player,items) {
  if(player.dead||player.finished||player.dash||player.grace||player.flight) return null
  let nearest=null, seconds=player.street==='steam'?1.42:1.16
  for(const item of items) {
    if(item.pickup||item.gone||item.cleared||item.lane!==player.lane) continue
    const gap=item.z-player.distance-item.length-0.27
    if(gap<=0) continue
    const eta=gap/(player.speed*(1+(item.speed||0)))
    if(eta>=seconds) continue
    if(item.kind==='low') {
      if(player.mini>eta||player.slide>eta&&player.y<0.11) continue
    } else if(player.y+player.vy*eta-13.5*eta*eta>heights[item.kind]) continue
    nearest=item
    seconds=eta
  }
  return nearest
}

export function evadeDirection(item,items) {
  if(item.kind==='low') return 'slide'
  if(item.kind!=='bus'&&item.kind!=='taxi') return 'jump'
  // A blocked outer lane may require crossing two lanes. Point inward first.
  if(item.lane) return item.lane===1?'left':'right'
  for(const other of items) {
    if(!other.gone&&!other.pickup&&other.target===item.target&&other.lane) return other.lane===1?'left':'right'
  }
  return 'either'
}

export function tutorialCue(player,item,items,learned) {
  if(!player.tutorial||player.distance>=150||!item||item.target>150) return null
  const direction=evadeDirection(item,items)
  const action=direction==='jump'||direction==='slide'?direction:'turn'
  if(learned[action]) return null
  // A take-off must clear the rear wheel too. At base jump speed the
  // runner stays above both low obstacles until at least 0.73 s.
  const exit=(item.z-player.distance+item.length+0.27)/(player.speed*(1+(item.speed||0)))
  const ready=action==='turn'||exit<=(action==='jump'?0.73:player.gear.slide-0.05)
  return {item,direction,action,ready}
}

import { LANE, SECTION, floorAt, deck, deckType, deckNames, areas, sectionAt, routeFor, passage, mod } from './route.js'
import { eventFor, generateSection, levels, tourSeed, updateZone } from './events.js'
import { biomes, hazards, COYOTE, ruinsRoute, ruinSection, ruinsZone, hammerX, spikeHeight,
  mechanism, useRelic, updateBoss, ruinEvent, dailyStart, singleLap } from './ruins.js'
import { finishDash, finishing, railContact, railHeight, railOffset, updateGrind, perfectLanding } from './moves.js'
import { controls } from './controls.js'
import { steeringRate, updateEnvironment, updateStreet } from './environment.js'
import { dishes, eat, coinBurst, useToy } from './market.js'
import { milestones } from './rivals.js'
import { waveAt, updateGate } from './patterns.js'
import { defaultGear, loadout } from './shop.js'

export { lengths, row } from './events.js'
export const STEP=1/120
export const dashDuration=4, dashCoinLimit=20
export const BASE_SPEED=15, TOP_SPEED=27.8
export const speedRatio=speed=>clamp((speed-BASE_SPEED)/(TOP_SPEED-BASE_SPEED),0,1)
export const paceAt=distance=>TOP_SPEED-(TOP_SPEED-BASE_SPEED)*Math.exp(-distance/770)
export const tourLength=SECTION*areas.length
export const tier=player=>Math.min(5,1+Math.floor(player.streak/6))
export const multi=player=>tier(player)*(player.double?2:1)*(player.zone==='carnival'?2:1)*
  (player.risk?2:1)*(player.giant?3:1)*(player.dash&&tier(player)>=3?1.5:1)
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value))
const lerp=(from,to,ratio)=>from+(to-from)*ratio
const decay=(value,dt)=>value<=dt+1e-9?0:value-dt
const gravity=(speed,p)=>(Math.abs(speed)<1.8?17:27)*(p.rule==='lift'&&speed>-12?.9:1)*
  (p?.gear.board==='crane'&&p.jumps===2&&speed>-12?.84:1)
const durations=['magnet','double','flip','slide','grace','drag','dash','sesame','egg','duck','soup','boost','mini','wave','giant']
const realtime=['focus','slow','plum','turn','glow']
const heights={barrier:1.11,bikes:0.96,taxi:1.83,bus:Infinity,
  ...Object.fromEntries(Object.entries(hazards).map(([id,h])=>[id,h.height]))}
const overhead=item=>item.kind==='low'||item.kind==='lintel'

function landingSoon(player) {
  return player.vy<0&&touchdown(player,.1)!==null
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
    const level=mode==='endless'?(options.level??'normal'):mode==='daily'?'hard':'normal'
    const risk=mode==='endless'&&!!options.risk
    const ruins=options.map==='ruins'||mode==='daily'
    const route=ruins?ruinsRoute(mode==='daily'?dailyStart(seed):options.ruinsStart):routeFor(options.theme,options.startArea)
    this.p={floor:0,grinding:false,perfects:0,plunge:false,rule:options.rule??null,stamps:[],sectionHits:0,cleanStops:0,jumpsMade:0,slidesMade:0,turnsMade:0,dashes:0,
      complete:!!options.complete,gates:0,dodgeBoost:false,magnetBoost:false,dodgeChain:0,chainBest:0,lastDodge:-Infinity,
      theme:options.theme??'all',practice:!!options.practice,buffLengths:{},fatal:null,map:ruins?'ruins':'wuhan',ruins,route,lap:singleLap(mode),eventHits:0,
      biomes:[],artifacts:[],relics:[],shards:0,giant:0,chase:0,heartbeat:0,gapTime:0,
      area:route[0],finish:route.length*SECTION,x:0,y:0,lane:0,vy:0,jumps:0,land:0,flip:0,slide:0,grace:0,dash:0,dashCharge:0,
      turn:0,queuedTurn:null,steer:controls.keyboard.steer,buffer:0,drag:0,slow:0,plum:0,focus:0,scale:1,glow:0,
      breakfast:{bowl:0,doupi:0,plum:0},signal:null,windDirection:0,tutorial:!!options.tutorial,
      street:null,preview:null,beat:-1,onBeat:false,meals:0,lastDish:null,lastBite:-Infinity,
      egg:0,sesame:0,bounces:0,duck:0,soup:0,boost:0,mini:0,gong:false,wave:0,flight:0,
      magnet:0,double:0,energy:gear.energy,shield:gear.shield+gear.extra,streak:0,comboTime:0,
      coins:0,picked:0,magnetCoins:0,coinValue:0,dodges:0,peak:1,hits:0,clean:0,events:0,badges:0,
      gear:{...gear},styles:[],activeReady:true,mode,level,risk,weekend,seed,section:0,event:ruins?null:eventFor(seed,0),zone:null,
      speed:BASE_SPEED*gear.pace,distance:0,score:0,time:0,elapsed:0,dead:false,finished:false,revived:false,spent:0,trace:[[0,0]],ghost:options.ghost,breaks:0}
    this.p.marks=milestones(this.p.map,options.ghost)
    this.items=[]
    this.pieces=new Map()
    this.next=0
    this.previous=0
    this.generate()
  }
  generate() {
    const player=this.p
    while(this.next<player.distance+135 && (!player.lap||this.next<player.finish)) {
      const generate=player.ruins?ruinSection:generateSection
      const id=sectionAt(this.next,player.route)
      const result=generate(this.next,this.previous,player.seed,player.level,player.risk,id,player.complete)
      if(result.piece) this.pieces.set(this.next/SECTION,result.piece)
      if(!player.ruins) for(const obj of result.objects) if(!obj.pickup) obj.district=id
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
      // A missed upper ledge costs combo, never a hit. Jump to cross cleanly.
      if(!player.ruins&&!player.jumps&&!player.flight&&player.floor-floorAt(player.distance,player.route,lane)>.85) {
        player.streak=Math.max(0,player.streak-2)
        player.land=1
        this.emit('dropLevel','落至下层 · 连击 −2')
      }
      player.turnsMade++
      player.lane=lane
      player.turn=tuning.turn
      player.steer=tuning.steer
      if(player.grinding) {
        this.bonus(35)
        this.emit('railTurn','切轨 +35')
      }
      this.emit('turn')
    } else if(key==='jump'&&!player.flight) {
      if(player.jumps&&landingSoon(player)) player.buffer=0.1
      else if(player.jumps<2) {
        player.grinding=player.plunge=false
        player.jumpsMade++
        player.jumps++
        player.slide=0
        player.vy=(player.jumps===1?10.8:9.6)*player.gear.jump
        if(player.jumps===2) player.flip=0.5
        this.emit(player.jumps===1?'jump':'doubleJump')
      }
    } else if(key==='slide'&&player.slide<tuning.slide) {
      if(player.flight||player.grinding) {
        player.grinding=false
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
      player.slideBoost=player.rule==='slide'&&!player.jumps&&!player.y&&!player.dash&&!player.giant&&!player.boost
      if(player.slideBoost) this.emit('boost','滑铲加速 · +3 m/s')
      player.slidesMade++
      player.slide=player.gear.slide
      player.flip=player.buffer=0
      // A down swipe can arrive in the same physics tick as take-off.
      if(player.jumps) {
        player.plunge=true
        player.vy=-22
      }
      this.emit(player.jumps?'drop':'slide')
    } else if(key==='dash') {
      if(finishing(player)) finishDash(this)
      else if(player.dash) {
        // A quick cancel must cost energy even in a three-lane coin shower.
        const refund=player.dash===player.gear.duration&&!player.dashSmashed?100:Math.min(99,Math.round(100*player.dash/player.gear.duration))
        const recovered=Math.min(player.dashCharge,Math.floor((100-refund)/2))
        player.energy=Math.min(100,player.energy-player.dashCharge+recovered+refund)
        player.dash=0
        this.emit('cancel',`收势 · 保留 ${player.energy}% 能量`)
      } else if(player.energy>=100) {
        player.energy=player.dashCharge=0
        player.dashSmashed=false
        player.dashes++
        player.dash=player.gear.duration
        this.emit('dash','冲刺 · 拾币翻倍 · 最后 0.6 秒再按终结')
      } else this.emit('energy',player.ruins?'拾取金徽蓄能':'收集通币和热干面蓄能')
    } else if(key==='active'&&player.activeReady) {
      if(player.gear.active==='slow'&&(player.slow||player.plum)) {
        this.emit('energy','已在半速中 · 沙漏已保留')
        return
      }
      if(player.gear.active==='slow') {
        player.activeReady=false
        player.buffLengths.slow=player.slow=player.gear.slow
        this.emit('slow',`时间减速 · ${player.slow}s`)
      } else {
        const count=this.clearAhead(player.gear.radius)
        if(!count) {
          this.emit('energy','范围内无障碍 · 脉冲已保留')
          return
        }
        player.activeReady=false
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
    player.fatal=null
    player.shield=1
    player.chase=96
    player.heartbeat=0
    player.buffLengths.grace=player.grace=2.5
    player.streak=player.comboTime=player.buffer=player.turn=player.focus=player.glow=0
    player.y=player.vy=player.jumps=player.flip=player.slide=player.gapTime=player.drag=0
    player.overGap=player.grinding=player.plunge=false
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
    player.comboTime=player.rage?1.35:2.45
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
    if(item.gone||player.dead||player.finished||player.settled) return
    item.gone=true
    if(item.kind==='coin') {
      player.picked++
      if(item.pulled) player.magnetCoins++
      player.coinValue+=levels[player.level].value*(player.greed?1.5:1)*(item.value??1)*(player.dash?2:1)*(player.weekend?2:1)
      player.coins=Math.floor(player.coinValue)
      const energy=player.vault?3:2
      if(player.dash) player.dashCharge+=this.charge(Math.min(energy,dashCoinLimit-player.dashCharge))
      else this.charge(energy)
      this.bonus((player.onBeat?30:10)-(player.vault?2:0),(player.duck?3:1)*(player.rage?2:1))
      this.emit('coin')
    } else if(item.kind==='lantern'||item.kind==='packet') {
      const lantern=item.kind==='lantern'
      const value=lantern?12:18
      player.coinValue+=value
      player.coins=Math.floor(player.coinValue)
      this.bonus(lantern?65:90,3)
      this.emit(item.kind,(lantern?'追上灯笼':'车阵金包')+' · 通币 +'+value)
    } else {
      const before={double:player.double,magnet:player.magnet,slow:player.slow,boost:player.boost}
      this.bonus(30)
      if(Object.hasOwn(dishes,item.kind)) eat(this,item.kind)
      else if(item.kind==='magnet') {
        player.magnet=Math.max(player.magnet,player.gear.magnet)
        this.emit('magnet',`磁铁吸附 · ${player.magnet}s`)
      } else if(item.kind==='double') {
        player.double=Math.max(player.double,player.gear.double)
        this.emit('double',`双倍积分 · ${player.double}s`)
      } else if(player.ruins) useRelic(this,item)
      else useToy(this,item.kind)
      // Store the actual duration, including shorter meal rewards or longer relics.
      for(const key of ['double','magnet','slow','boost']) {
        if(!player[key]) continue
        if(player[key]>before[key]||!player.buffLengths[key]) player.buffLengths[key]=player[key]
      }
    }
  }
  collision(item,dz,dx,dt=STEP) {
    const player=this.p, kind=item.kind
    const pit=kind==='chasm'
    const overlap=item.length+(pit?0:.27)
    // Finishing a flight or growing back inside a vehicle must never hit.
    if(item.cleared) return
    if(Math.abs(dz)<=overlap) {
      if(player.dash||player.giant||player.grace||player.flight) item.protected=true
      // A gap still has no floor if the player drops out of a glide.
      if(!pit&&(player.flight||(player.mini&&kind==='low'))) {
        item.cleared=true
        return
      }
    }
    if(kind==='hammer') dx=Math.abs(hammerX(item,player.time)-player.x)
    const side=dx-(kind==='bus'?1.36:kind==='hammer'?.94:pit?LANE/2:1.26)
    let clearance=overhead(item)?(player.slide>0&&player.y<0.11?.19:-1):player.y-heights[kind]
    if(kind==='spikes') {
      const h=spikeHeight(item,player.time)
      if(!h&&dz>=-overlap) return
      clearance=player.y-h
    }
    if(pit&&Math.abs(dz)<=overlap&&side<=0) {
      // No floor until the far lip. Retain a first jump for 90 ms after
      // leaving support. Once airborne, landing in the void is a fall.
      player.overGap=true
      if(player.flight) return
      if(player.y<=0&&!player.grace&&!player.dash&&!player.giant) {
        player.gapTime+=dt
        if(player.gapTime<=COYOTE&&!player.justLanded) return
      }
    }
    const gap=Math.max(side,clearance)
    if(Math.abs(dz)<=overlap) {
      item.closest=Math.min(item.closest,gap)
      if(gap>0) return
      item.gone=true
      if(player.giant) {
        this.emit('smash','雷霆破阵 +'+this.bonus(120,3))
      } else if(player.dash) {
        player.dashSmashed=true
        if(player.gear.hero==='courier') player.dash=Math.min(player.gear.duration,player.dash+.25)
        player.buffLengths.drag=player.drag=player.egg?0:0.32
        this.emit('smash',(player.egg?'暖胃破障 +':'破障减速 +')+this.bonus(60))
      } else if(!player.grace&&player.breaker&&player.energy>=8&&player.slide&&!player.y&&!pit) {
        player.energy-=8
        this.emit('smash','破障滑铲 · 能量 −8% · +'+this.bonus(55))
      } else if(!player.grace) {
        player.hits++
        player.dodgeChain=0
        player.streak=player.glow=player.comboTime=0
        if(player.shield) {
          player.buffLengths.drag=player.drag=player.egg?0:0.23
          player.shield--
          player.chase=96
          player.heartbeat=0
          player.buffLengths.grace=player.grace=player.gear.protection
          this.emit('hit','护盾抵挡了一次碰撞')
        } else {
          player.fatal={kind,direction:evadeDirection(item,this.items,player)}
          player.dead=true
          item.gone=false
          this.emit('crash')
        }
      }
    } else if(dz < -overlap&&!item.scored) {
      item.scored=true
      if(item.taught&&!item.protected) this.emit('learn-'+kind)
      if(item.closest<0.39&&item.closest>0&&!item.protected&&!player.grace&&!player.dash&&!player.giant&&!player.flight) {
        player.dodges++
        player.dodgeChain=player.time-player.lastDodge<=2.5?Math.min(5,player.dodgeChain+1):1
        player.chainBest=Math.max(player.chainBest,player.dodgeChain)
        player.lastDodge=player.time
        player.focus=Math.max(.08,.24-.04*(player.dodgeChain-1))
        const amount=this.bonus((player.pulse?160:80)*player.dodgeChain,3)
        const gained=this.charge(player.dodgeBoost?16:8)
        this.emit('dodge',`极限闪避 ×${player.dodgeChain} · +${amount}`+(gained?` · 能量 +${gained}%`:''))
      }
    }
  }
  move(dt) {
    const player=this.p
    const dashing=player.dash
    for(const key of durations) player[key]=decay(player[key],dt)
    if(dashing&&!player.dash&&player.energy===100) this.emit('ready','能量已满 · 可冲刺')
    if(!player.soup) player.comboTime=decay(player.comboTime,dt)
    if(!player.soup&&!player.comboTime&&player.streak) {
      player.streak=Math.max(0,Math.min(24,player.streak)-6)
      if(player.streak) player.comboTime=0.25
    }
    player.land=decay(player.land,dt*6.5)
    const target=player.lane*LANE+(player.grinding?railOffset:0)
    player.x=lerp(player.x,target,1-Math.exp(-steeringRate(player,target-player.x)*dt))
    const base=paceAt(player.distance)*player.gear.pace+(player.greed?2:0)+(player.grinding?2:0)
    player.speed=base+(player.dash?9.4:player.boost||player.giant?4:player.slideBoost&&player.slide&&!player.jumps&&!player.y?3:0)-player.drag*21
    const floor=player.ruins?0:floorAt(player.distance+player.speed*dt,player.route,player.x/LANE)
    if(player.jumps) player.y+=player.floor-floor
    player.floor=floor
    player.justLanded=false
    const z=player.distance+player.speed*dt
    if(player.grinding) updateGrind(this,dt,z)
    else if(player.flight) {
      player.flight=decay(player.flight,dt)
      const rise=clamp(((player.airTime??2.6)-player.flight)/0.38,0,1)
      // Cruise at a fixed world altitude. Ease into the local landing surface.
      const down=Math.min(1,player.flight/.38)
      const altitude=lerp(player.liftOff,player.cruise??(player.rune?4.45:3.6),rise*rise*(3-2*rise))
      player.y=Math.max(0,altitude-floor)*down*down*(3-2*down)
      if(!player.flight) this.land()
    } else if(player.jumps>0) {
      const previousY=player.y
      player.vy-=gravity(player.vy,player)*dt
      player.y+=player.vy*dt
      if(railContact(player,z,player.y,previousY)) {
        player.grinding=true
        player.spark=player.vy=player.jumps=player.flip=player.buffer=0
        player.y=railHeight
        this.emit('grind','滑轨 · 左右切轨加分')
      } else if(player.y<=0) {
        player.y=player.vy=player.jumps=player.flip=0
        this.land()
        perfectLanding(this,z)
        if(player.buffer) this.input('jump')
        player.buffer=0
      }
    }
    player.buffer=decay(player.buffer,dt)
  }
  land() {
    const p=this.p
    p.land=1
    p.justLanded=true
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
    player.overGap=false
    player.leftBus=false
    for(const item of this.items) {
      if(item.gone) continue
      if(item.speed) item.z=item.target+clamp(item.target-player.distance,-9,86)*item.speed
      const dz=item.z-player.distance, dx=Math.abs(item.lane*LANE-player.x)
      if(item.pickup) {
        if(item.spare&&dz<60) {
          if(item.section===player.mealSection) { item.gone=true;continue }
          const [a,b]=item.spare
          item.kind=player.lastDish===a?b:a
        }
        if(!item.prize&&(player.magnet||player.storm||player.dash||player.soup||item.burst)&&item.kind==='coin'&&dz<(item.marker?10:(player.soup?12:10)*(player.magnetBoost?1.5:1))&&dz>-1) {
          // Keep lateral capture reliable even at top speed, without moving
          // the pickup point forward faster than coins can cross the lanes.
          const pull=1-Math.exp(-dt*Math.max(14,player.speed))
          if(!item.burst) item.pulled=true
          item.lane=lerp(item.lane,player.x/LANE,pull)
          item.y=lerp(item.y,player.y+0.97,pull)
          item.z=lerp(item.z,player.distance,1-Math.exp(-dt*12))
        }
        const radius=player.gear.board==='crane'&&player.y>.5&&item.y>=2?1.35:1
        const reachable=item.kind==='boost'||item.kind==='rune'?player.y<0.25:
          (player.flight&&!item.sky)||Math.abs(item.y-player.y-0.9)<1.11*radius
        if(item.kind==='rune'&&(player.plunge||player.grinding)) continue
        if(Math.abs(dz)<1.06*radius&&dx<0.99*radius&&reachable) this.collect(item)
      } else {
        if(item.kind==='bus'&&item.lane*LANE<player.x&&dx<3.6&&dz<8&&dz>-3) player.leftBus=true
        if(player.ruins) mechanism(this,item,dz)
        this.collision(item,dz,dx,dt)
      }
      if(player.dead) break
    }
    if(!player.overGap) player.gapTime=0
    let count=0
    for(const item of this.items) {
      if(!item.gone&&item.z>player.distance-11) this.items[count++]=item
    }
    this.items.length=count
  }
  step(realDt=STEP) {
    const player=this.p
    if(player.dead||player.finished||player.settled) return
    player.scale=timeScale(player,0)
    const dt=realDt*player.scale, last=player.distance
    player.elapsed+=realDt
    player.time+=dt
    const meal=player.feastFX
    if(meal&&player.time>=meal.until) player.feastFX=null
    else if(meal&&player.time>=meal.beat) {
      meal.beat=player.time+.3125
      this.emit('feastBeat')
    }
    if(player.dodgeChain&&player.time-player.lastDodge>2.5) player.dodgeChain=0
    for(const key of realtime) player[key]=decay(player[key],realDt)
    if(!player.turn&&player.queuedTurn) {
      const direction=player.queuedTurn
      player.queuedTurn=null
      this.input(direction,player.queuedSource)
    }
    this.move(dt)
    player.distance+=player.speed*dt
    if(!player.ruins) {
      const start=player.section*SECTION, type=deckType(player.section,player.area)
      if(type&&last<start+deck[0]&&player.distance>=start+deck[0])
        this.emit('ramp',deckNames[type]+' · 右道上坡跳摘双倍币')
      if(type&&last<start+deck.at(-1)&&player.distance>=start+deck.at(-1)) {
        player.score+=120
        this.emit('reward','通过'+deckNames[type]+' · +120 分')
      }
    }
    if(player.lap) player.distance=Math.min(player.finish,player.distance)
    const atFinish=player.lap&&player.distance>=player.finish
    if(Math.floor(last/SECTION)<Math.floor(player.distance/SECTION)) {
      if(player.hits===player.sectionHits) {
        player.cleanStops++
        if(!player.stamps.includes(player.area)) {
          player.stamps.push(player.area)
          this.emit('stamp','无伤印记 · '+(player.ruins?biomes:areas)[player.area])
        }
      }
      player.sectionHits=player.hits
    }
    player.area=atFinish?player.route.at(-1):sectionAt(player.distance,player.route)
    if(player.ruins) ruinsZone(this,last,atFinish)
    else {
      updateEnvironment(player,this.emit)
      updateStreet(this)
    }
    updateGate(player,last,this.emit)
    if(player.chase) {
      player.chase=decay(player.chase,(player.distance-last)*(player.dash||player.giant?3:1))
      player.heartbeat=decay(player.heartbeat,dt)
      if(!player.chase) {
        player.score+=80
        this.emit('escape','甩开追兵 · +80 分')
      }
      else if(!player.heartbeat) {
        this.emit('heartbeat')
        player.heartbeat=.87-.004*player.chase
      }
    }
    player.score+=(player.distance-last)*multi(player)*(player.boost?3:1)
    if(!player.hits) player.clean=player.distance
    if(player.elapsed+1e-9>=player.trace.length&&player.trace.length<3601) player.trace.push([Math.round(player.distance),player.lane])
    for(const mark of player.marks) {
      if(last<mark.z&&player.distance>=mark.z) {
        player.breaks++
        player.salute=player.time+.72
        this.emit('breakthrough',`突破 ${mark.name} · ${mark.z} m`)
      }
    }
    const area=player.area, names=player.ruins?biomes:areas
    const finalStretch=player.lap&&player.distance>=player.finish-SECTION
    if(mod(last,SECTION)<SECTION-42&&mod(player.distance,SECTION)>=SECTION-42) {
      this.emit('soon',finalStretch?'最后 42 m · 冲向终点':(player.ruins?'星门':passage(area))+' · 下一站 '+names[sectionAt(player.distance+SECTION,player.route)])
    }
    if(!atFinish&&sectionAt(last,player.route)!==area) {
      player.washUntil=player.time+.4
      const index=Math.floor(player.distance/SECTION)
      const {number,pressure}=waveAt(index)
      const cue=player.ruins?ruinEvent(index,player.seed):pressure?`第 ${number} 波 · 双倍币`:this.pieces.get(index)
      this.emit('enter',names[area]+(cue?' · '+cue:''))
      this.pieces.delete(index)
    }
    if(!atFinish&&!player.ruins) updateZone(player,last,this.emit)
    if((player.mode==='timed'&&player.elapsed>=60-1e-9)||atFinish) {
      if(player.mode==='timed') player.elapsed=60
      player.finished=true
      this.emit('finish')
      return
    }
    this.generate()
    if(player.ruins) updateBoss(this,last,dt)
    this.interact(dt)
  }
}

function timeScale(p,elapsed) {
  return p.focus>elapsed+1e-9?.35:Math.max(p.slow,p.plum)>elapsed+1e-9?.5:1
}

// Mirror move() in world coordinates. Slow motion timers count real seconds,
// while flight, drag, boost and the jump buffer count simulation seconds.
function touchdown(p,limit) {
  let z=p.distance, y=p.y+p.floor, vy=p.vy, time=0
  for(let frame=0;time<limit;frame++) {
    const dt=STEP*timeScale(p,frame*STEP)
    time+=dt
    if(time>limit+1e-9) break
    const extra=p.dash>time+1e-9?9.4:Math.max(p.boost,p.giant)>time+1e-9?4:0
    z+=(paceAt(z)*p.gear.pace+(p.greed?2:0)+extra-Math.max(0,p.drag-time)*21)*dt
    if(p.flight) {
      if(time+1e-9>=p.flight) return z
    } else {
      vy-=gravity(vy,p)*dt
      const previousY=y
      y+=vy*dt
      if(railContact(p,z,y,previousY)) return z
      if(y<=(p.ruins?0:floorAt(z,p.route,p.lane))) return z
    }
  }
  return null
}

export function projectedLanding(p,items) {
  if(!p.flight&&!p.jumps) return null
  const z=touchdown(p,5)
  if(z===null||p.lap&&z>p.finish) return null
  const danger=items.some(o=>!o.gone&&o.kind==='chasm'&&o.lane===p.lane&&Math.abs(o.z-z)<=o.length)
  return {lane:p.lane,z,danger}
}

// Predict contact with the near face, not the centre of a moving vehicle.
// Use the intended lane so the cue clears as soon as the player commits.
export function approaching(player,items) {
  if(player.dead||player.finished||player.settled) return null
  const protection=Math.max(player.dash,player.giant,player.grace)
  let nearest=null, seconds=player.street==='steam'?1.42:1.16
  for(const item of items) {
    if(item.pickup||item.gone||item.cleared||item.lane!==player.lane) continue
    const pit=item.kind==='chasm'
    const reach=item.length+(pit?0:.27)
    const speed=player.speed*(1+(item.speed||0))
    const eta=(item.z-player.distance-reach)/speed, exit=eta+2*reach/speed
    if(eta>=seconds||exit<=0) continue
    // Gliding clears ordinary obstacles on entry. A chasm needs support
    // all the way to its far edge, including a touchdown inside the gap.
    if(pit&&player.flight) {
      if(player.flight>exit||protection>Math.max(eta,player.flight)) continue
    } else if(eta<=0||Math.max(protection,player.flight)>eta) continue
    if(overhead(item)) {
      if(item.kind==='low'&&player.mini>eta||player.slide>exit&&player.y<0.11) continue
    } else if(!player.flight&&player.y+player.vy*exit-13.5*exit*exit>heights[item.kind]) continue
    nearest=item
    seconds=eta
  }
  return nearest
}

export function evadeDirection(item,items,player) {
  if(overhead(item)) return 'slide'
  if(heights[item.kind]!==Infinity&&item.kind!=='taxi'&&!(item.kind==='chasm'&&player?.flight)) return 'jump'
  const other=items.find(o=>o!==item&&!o.gone&&!o.cleared&&!o.pickup&&(o.target??o.z)===(item.target??item.z))
  if(item.lane) {
    const turn=item.lane===1?'left':'right'
    return other?.lane===0?turn+'2':turn
  }
  return other?.lane?(other.lane===1?'left':'right'):'either'
}

export function tutorialCue(player,item,items,learned) {
  if(!item) return null
  if(player.ruins) {
    if(!['chasm','hammer','spikes'].includes(item.kind)||learned[item.kind]) return null
    const direction=evadeDirection(item,items,player)
    const jump=direction==='jump'
    const ready=!jump||(item.z-player.distance+item.length+.27)/player.speed<=.71
    return {item,direction,action:jump?'jump':'turn',ready,ruins:true}
  }
  if(!player.tutorial||player.distance>=150||item.target>150) return null
  const direction=evadeDirection(item,items)
  const action=direction==='jump'||direction==='slide'?direction:'turn'
  if(learned[action]) return null
  // A take-off must clear the rear wheel too. At base jump speed the
  // runner stays above both low obstacles until at least 0.73 s.
  const exit=(item.z-player.distance+item.length+0.27)/(player.speed*(1+(item.speed||0)))
  const ready=action==='turn'||exit<=(action==='jump'?0.73:player.gear.slide-0.05)
  return {item,direction,action,ready}
}

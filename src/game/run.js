import { LANE, SECTION, areas, sectionAt, mod } from './route.js'

export const lengths={low:0.18,bikes:0.66,barrier:0.45,taxi:2.04,bus:3.55}
export const STEP=1/120
const lanes=[-1,0,1]
const choice=(array,rand)=>array[Math.floor(rand()*array.length)]
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n))
const lerp=(a,b,t)=>a+(b-a)*t
export const dashDuration=4
export const multi=p=>Math.min(5,1+Math.floor(p.streak/6))*(p.double>0?2:1)

// A continuous lane-only solution exists without any pickups or jumping.
// Moving vehicles converge on their row's crossing point. No vehicle can
// enter the neighbouring row, even if the player boosts mid-approach.
export function row(index,z,previous,rand) {
  const allowed=lanes.filter(n=>Math.abs(n-previous)<=1)
  const change=allowed.filter(n=>n!==previous)
  const safe=index===0?1:rand()<0.78?choice(change,rand):previous
  const rest=lanes.filter(n=>n!==safe)
  if(index===0 || rand()<0.5) rest.reverse()
  const objects=[]
  const count=index<2 || rand()<0.21?1:2
  for(let i=0;i<count;i++) {
    let kind=choice(['barrier','bikes','low','bus','taxi'],rand)
    if(index<5 && i===0) kind=['barrier','bikes','low','taxi','bus'][index]
    if(i===1 && kind===objects[0].kind) kind=kind==='low'?'bikes':'low'
    const speed=kind==='bus'?0.18:kind==='taxi'?0.23:0
    objects.push({kind,lane:rest[i],z,y:0,target:z,speed,length:lengths[kind],closest:Infinity})
  }
  for(let i=0;i<6;i++) {
    const power=index%3===0&&i===3
    const kind=power?['bowl','magnet','bowl','double'][index/3%4]:'coin'
    objects.push({kind,lane:safe,z:z-15+i*3,y:power?1.18:1.01,pickup:true})
  }
  return {safe,objects}
}

export class Run {
  constructor(emit=()=>{},rand=Math.random) {
    this.emit=emit
    this.rand=rand
    this.reset()
  }
  reset() {
    this.p={x:0,y:0,lane:0,vy:0,jumps:0,land:0,flip:0,slide:0,grace:0,dash:0,
      magnet:0,double:0,energy:0,shield:1,streak:0,comboTime:0,coins:0,dodges:0,
      speed:12,distance:0,score:0,time:0,dead:false}
    this.items=[]
    this.next=43
    this.previous=0
    this.index=0
    for(let i=0;i<5;i++) this.items.push({kind:'coin',lane:0,z:8+i*3,y:1.01,pickup:true})
    this.generate()
  }
  generate() {
    while(this.next<this.p.distance+135) {
      const {safe,objects}=row(this.index,this.next,this.previous,this.rand)
      this.previous=safe
      this.items.push(...objects)
      this.index++
      this.next+=32+this.rand()*4
    }
  }
  input(key) {
    const p=this.p
    if(p.dead) return
    if(key==='left'||key==='right') {
      const old=p.lane
      p.lane=clamp(old+(key==='left'?-1:1),-1,1)
      if(p.lane!==old) this.emit('turn')
    } else if(key==='jump'&&p.jumps<2) {
      p.jumps++
      p.slide=0
      p.vy=p.jumps===1?10.8:9.6
      if(p.jumps===2) p.flip=0.5
      this.emit(p.jumps===1?'jump':'doubleJump')
    } else if(key==='slide'&&p.slide<0.25) {
      p.slide=0.85
      p.flip=0
      if(p.y>0) p.vy=-22
      this.emit('slide')
    } else if(key==='dash'&&p.energy>=100&&p.dash===0) {
      p.energy=0
      p.dash=dashDuration
      this.emit('dash','冲刺护盾')
    }
  }
  bonus(n) {
    const p=this.p
    p.streak++
    p.comboTime=2.45
    const amount=n*multi(p)
    p.score+=amount
    return amount
  }
  collect(o) {
    const p=this.p, old=p.energy
    o.gone=true
    if(o.kind==='coin') {
      p.coins++
      p.energy+=2
      this.bonus(10)
      this.emit('coin')
    } else {
      this.bonus(30)
      if(o.kind==='bowl') {
        p.energy+=40
        p.shield=1
        this.emit('bowl','热干面 +40% · 护盾恢复')
      } else if(o.kind==='magnet') {
        p.magnet=9
        this.emit('magnet','磁铁吸附 · 9 秒')
      } else {
        p.double=10
        this.emit('double','双倍积分 · 10 秒')
      }
    }
    p.energy=Math.min(100,p.energy)
    if(old<100&&p.energy===100) this.emit('ready','能量已满 · 可冲刺')
  }
  collision(o,dz,dx) {
    const p=this.p
    const overlap=o.length+0.27
    const side=dx-(o.kind==='bus'?1.36:1.26)
    const clearance=o.kind==='low' ? (p.slide>0&&p.y<0.11 ? 0.19:-1) : p.y-({barrier:1.11,bikes:0.96,taxi:1.83,bus:5})[o.kind]
    const gap=Math.max(side,clearance)
    if(Math.abs(dz)<=overlap) {
      o.closest=Math.min(o.closest,gap)
      if(gap<=0) {
        o.gone=true
        if(p.dash>0) {
          const amount=this.bonus(60)
          this.emit('smash','破障 +'+amount)
        } else if(p.grace===0) {
          if(p.shield) {
            p.shield=0
            p.grace=1.65
            p.streak=0
            this.emit('hit','护盾抵挡了一次碰撞')
          } else {
            p.dead=true
            o.gone=false
            this.emit('crash')
          }
        }
      }
    } else if(dz < -overlap&&!o.scored) {
      o.scored=true
      if(o.closest<0.39&&o.closest>0&&p.grace===0&&!p.dash) {
        p.dodges++
        this.emit('dodge','极限闪避 +'+this.bonus(80))
      }
    }
  }
  step(dt=STEP) {
    const p=this.p
    if(p.dead) return
    const last=p.distance
    p.time+=dt
    for(const key of ['magnet','double','flip','slide','comboTime','grace','dash']) p[key]=Math.max(0,p[key]-dt)
    if(!p.comboTime) p.streak=0
    p.land=Math.max(0,p.land-dt*6.5)
    p.x=lerp(p.x,p.lane*LANE,1-Math.exp(-14*dt))
    if(p.jumps>0) {
      p.vy-=(Math.abs(p.vy)<1.8?17:27)*dt
      p.y+=p.vy*dt
      if(p.y<=0) {
        p.y=p.vy=p.jumps=p.flip=0
        p.land=1
        this.emit('land')
      }
    }
    p.speed=12+10.8*(1-Math.exp(-p.distance/770))+(p.dash?9.4:0)
    p.distance+=p.speed*dt
    p.score+=p.speed*dt*multi(p)
    const area=sectionAt(p.distance)
    if(mod(last,SECTION)<SECTION-42&&mod(p.distance,SECTION)>=SECTION-42) this.emit('soon','即将驶入 · '+areas[(area+1)%4])
    if(sectionAt(last)!==area) this.emit('enter',areas[area])
    this.generate()
    for(const o of this.items) {
      if(o.gone) continue
      if(o.speed) o.z=o.target+clamp(o.target-p.distance,-9,86)*o.speed
      const dz=o.z-p.distance, dx=Math.abs(o.lane*LANE-p.x)
      if(o.pickup) {
        if(p.magnet>0&&o.kind==='coin'&&dz<10&&dz>-1) {
          const pull=1-Math.exp(-dt*12)
          o.lane=lerp(o.lane,p.x/LANE,pull)
          o.y=lerp(o.y,p.y+0.97,pull)
          o.z=lerp(o.z,p.distance,pull)
        }
        if(Math.abs(dz)<1.06&&dx<0.99&&Math.abs(o.y-p.y-0.9)<1.11) this.collect(o)
      } else this.collision(o,dz,dx)
      if(p.dead) break
    }
    this.items=this.items.filter(o=>!o.gone&&o.z>p.distance-11)
  }
}

import test from 'node:test'
import assert from 'node:assert/strict'
import { Run, STEP, approaching, tutorialCue, multi } from '../src/game/run.js'
import { keyMap } from '../src/game/controls.js'
import { LANE, SECTION, areas } from '../src/game/route.js'
import { eventFor, generateSection, lengths, restStart } from '../src/game/events.js'
import { trainVisible, trainZ, updateEnvironment } from '../src/game/environment.js'
import { defaultGear, loadout } from '../src/game/shop.js'

function empty(options={}) {
  const events=[]
  const run=new Run(kind=>events.push(kind),{seed:22,...options})
  run.items=[]
  run.next=Infinity
  return {run,p:run.p,events}
}
function advance(run,seconds) {
  for(let i=0;i<Math.round(seconds/STEP);i++) run.step()
}
const supply=(kind,z,lane=0)=>({kind,z,lane,y:1.18,pickup:true})
const bus=()=>({kind:'bus',length:lengths.bus,closest:Infinity})

test('Shift 只滑铲、E 只冲刺，同一步内起跳再下滑也能速降',()=>{
  for(const [action,keys] of Object.entries({
    left:['KeyA','ArrowLeft'],right:['KeyD','ArrowRight'],jump:['Space','KeyW','ArrowUp'],
    slide:['ShiftLeft','ShiftRight','KeyS','ArrowDown'],dash:['KeyE'],active:['KeyF']
  })) for(const key of keys) assert.equal(keyMap[key],action)
  const {run,p,events}=empty()
  p.energy=100
  run.input(keyMap.Space);run.input(keyMap.ShiftRight)
  run.step()
  assert.ok(events.includes('drop')&&p.slide>0&&p.y===0&&p.jumps===0)
  assert.equal(p.dash,0)
  run.input(keyMap.KeyE)
  assert.ok(p.dash)
})

test('三款过早随安全道分布，任意种子首圈都可集齐，补给区仍只有币',()=>{
  for(let seed=0;seed<40;seed++) {
    let previous=0
    const kinds=new Set()
    for(let start=0;start<4*SECTION;start+=SECTION) {
      const {objects,safe}=generateSection(start,previous,seed,'extreme',true)
      previous=safe
      for(const item of objects.filter(i=>i.pickup&&i.kind!=='coin')) {
        assert.ok(item.z<start+restStart)
        assert.ok(!objects.some(o=>!o.pickup&&o.lane===item.lane&&Math.abs(o.z-item.z)<7))
        kinds.add(item.kind)
      }
    }
    for(const kind of ['bowl','doupi','plum']) assert.ok(kinds.has(kind))
  }
})

test('实际碰撞拾取过早，热干面只充能，三鲜豆皮恢复基础盾并能抵挡致命撞击',()=>{
  const profile=defaultGear()
  profile.equipped.hero='guard';profile.ranks.guard=1;profile.ranks.shield=2
  const {run,p,events}=empty({gear:loadout(profile)})
  assert.equal(p.shield,3)
  run.collect({kind:'doupi'})
  assert.equal(p.shield,3,'不扣掉额外盾')
  p.shield=0
  run.items.push(supply('bowl',1),supply('doupi',3),supply('plum',5),supply('bowl',5,1))
  run.step()
  assert.equal(p.energy,40)
  assert.equal(p.shield,0)
  advance(run,0.2)
  assert.equal(p.shield,2)
  assert.equal(p.energy,40)
  run.collision(bus(),0,0)
  assert.ok(!p.dead&&p.shield===1&&p.grace>0)
  advance(run,0.6)
  assert.deepEqual(p.breakfast,{bowl:1,doupi:2,plum:1})
  assert.equal(p.energy,40)
  assert.ok(p.plum>0&&p.activeReady&&events.includes('plum'))
  run.reset()
  assert.deepEqual(run.p.breakfast,{bowl:0,doupi:0,plum:0})
  assert.equal(run.p.plum,0)
})

test('酸梅汤恰好半速 3 秒、刷新不累加，不消耗沙漏，闪避慢动作优先',()=>{
  const {run,p}=empty({mode:'timed'})
  run.collect({kind:'plum'})
  advance(run,3)
  assert.equal(p.plum,0)
  assert.ok(Math.abs(p.time-1.5)<1e-8&&Math.abs(p.elapsed-3)<1e-8)
  run.input('active');advance(run,0.75)
  run.collect({kind:'plum'});advance(run,0.25)
  assert.ok(Math.abs(p.slow-2)<1e-8&&Math.abs(p.plum-2.75)<1e-8)
  assert.equal(p.scale,0.5)
  run.collect({kind:'plum'})
  assert.equal(p.plum,3)
  p.focus=0.3
  advance(run,0.3)
  assert.equal(p.scale,0.35)
  run.step()
  assert.equal(p.scale,0.5)
  advance(run,2)
  assert.ok(!p.slow&&p.plum>0)
  p.dead=true
  const left=p.plum
  advance(run,1)
  assert.equal(p.plum,left)
})

test('同一障碍只奖励一次闪避，+8% 封顶提示，免伤或破障期间不给奖励',()=>{
  const {run,p,events}=empty()
  const dodge=()=>({...bus(),closest:0.1})
  const item=dodge()
  p.energy=88
  run.collision(item,-5,0);run.collision(item,-6,0)
  assert.equal(p.energy,96)
  assert.equal(p.streak,3)
  assert.equal(p.dodges,1)
  assert.equal(p.focus,0.24)
  run.collision(dodge(),-5,0);run.collision(dodge(),-5,0)
  assert.equal(p.energy,100)
  assert.equal(events.filter(e=>e==='ready').length,1)
  run.input('dash');run.collision(dodge(),-5,0)
  assert.equal(p.energy,0)
  p.dash=0;p.grace=1
  run.collision(dodge(),-5,0)
  assert.equal(p.energy,0)
})

test('极速冲刺跨两道吸币但不吸过早，不延长磁铁，取消后停止吸附',()=>{
  const {run,p}=empty()
  p.gear.pace=1.09
  Object.assign(p,{lane:-1,x:-LANE,energy:100,distance:9600})
  run.bonus(0,12);run.input('dash')
  assert.equal(multi(p),4.5)
  const plum=supply('plum',9610,1)
  run.items.push(supply('coin',9610,1),plum)
  advance(run,0.4)
  assert.ok(p.speed>34)
  assert.equal(p.coins,2)
  assert.equal(p.magnetCoins,1)
  assert.equal(p.magnet,0)
  assert.ok(!plum.pulled&&!p.plum)
  run.input('dash')
  assert.equal(p.energy,92)
  const coin=supply('coin',p.distance+7,1)
  run.items.push(coin);advance(run,0.5)
  assert.ok(!coin.pulled)
  assert.equal(p.coins,2)
  run.collect({kind:'magnet'})
  p.energy=100;run.input('dash');advance(run,0.5);run.input('dash')
  assert.ok(Math.abs(p.magnet-(p.gear.magnet-0.5))<1e-8)
})

test('桥面侧风先预告再起风，随圈换向，轮渡与两班光谷列车各只播报一次',()=>{
  const {run,p,events}=empty()
  let alert,begin,direction
  for(let d=0;d<4*SECTION;d++) {
    p.distance=d
    updateEnvironment(p,run.emit)
    if(p.signal==='windSoon'&&!alert) {
      alert=d;direction=p.windDirection
    }
    if(p.signal==='wind') {
      begin??=d
      assert.equal(p.windDirection,direction)
    }
    if(p.signal==='train') {
      const offset=d-3*SECTION,z=trainZ(offset)
      assert.ok(trainVisible(offset,z)&&z<-11)
    }
    if(d<SECTION||d>=2*SECTION) assert.equal(p.windDirection,0)
  }
  assert.ok(begin-alert>=40)
  assert.deepEqual(events,['ferry','windSoon','wind','train','train'])
  p.distance=begin+areas.length*SECTION;updateEnvironment(p,run.emit)
  assert.equal(p.windDirection,-direction)
  run.reset()
  assert.equal(run.p.signal,null)
})

test('逆风与顺风阻尼有别，预警时不干预，所有相邻安全道在高速下可达且不漂移',()=>{
  for(const source of ['keyboard','touch']) for(const from of [-1,0,1]) for(const to of [-1,0,1]) {
    if(Math.abs(to-from)!==1) continue
    const progress=[]
    for(const wind of [-1,0,1]) {
      const seed=wind*(to-from)>0?1:0
      const {run,p}=empty({seed})
      Object.assign(p,{lane:from,x:LANE*from,distance:4*areas.length*SECTION+SECTION+(wind?84:50),shield:0})
      p.gear.pace=1.09
      advance(run,0.1)
      assert.equal(p.x,LANE*from)
      assert.equal(p.signal,wind?'wind':'windSoon')
      run.input(to>from?'right':'left',source)
      advance(run,0.075)
      const moved=Math.abs(p.x-LANE*from)
      assert.ok(moved>1.36&&moved<LANE)
      progress.push(moved)
      advance(run,0.6)
      assert.equal(p.lane,to)
      assert.ok(Math.abs(p.x-LANE*to)<0.005)
    }
    assert.ok(progress[0]<progress[1]&&progress[1]<progress[2])
  }
})

test('极限风险合约满级踏浪板，无盾只变道穿过多圈双向侧风与窄道',()=>{
  const run=new Run(undefined,{seed:317,level:'extreme',risk:true})
  const p=run.p
  p.gear.pace=1.09
  let last=0,windTurns=0
  const directions=new Set()
  while(p.distance<areas.length*SECTION*4&&!p.dead) {
    p.shield=0
    const obstacle=run.items.find(o=>!o.pickup&&o.target>last)
    if(obstacle&&obstacle.target-p.distance<13) {
      last=obstacle.target
      const lane=run.items.find(o=>o.pickup&&o.z===last).lane
      if(lane!==p.lane) {
        if(p.signal==='wind') { windTurns++;directions.add(p.windDirection) }
        run.input(lane>p.lane?'right':'left')
      }
    }
    run.step()
  }
  assert.ok(!p.dead,'collision at '+p.distance)
  assert.ok(windTurns>=4&&directions.size===2)
})

test('首局浮标依次提示跳跃、滑铲、变道，完成即消失，通币雨种子同样有教学',()=>{
  for(const seed of [3,9,22,23]) {
    const done={},shown=[]
    const run=new Run(kind=>{done[kind]=true},{seed,tutorial:true})
    const p=run.p
    p.shield=0
    while(p.distance<94&&!p.dead) {
      const item=approaching(p,run.items)
      const cue=tutorialCue(p,item,run.items,done)
      if(cue?.ready) {
        shown.push(cue.direction)
        run.input(cue.action==='turn'?'right':cue.action)
        assert.equal(tutorialCue(p,item,run.items,done),null)
      }
      run.step()
    }
    assert.deepEqual(shown,['jump','slide','either'],eventFor(seed,0))
    assert.ok(!p.dead)
    const item={...bus(),target:140,z:140,lane:0},items=[item,{...item,lane:1}]
    assert.equal(tutorialCue(p,item,items,{}).direction,'left')
    p.distance=150
    assert.equal(tutorialCue(p,item,items,{}),null)
    run.reset({seed})
    assert.equal(tutorialCue(run.p,item,items,{}),null)
  }
})

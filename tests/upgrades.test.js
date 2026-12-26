import test from 'node:test'
import assert from 'node:assert/strict'
import { Run, STEP, paceAt, projectedLanding } from '../src/game/run.js'
import { LANE, deckType, deckAt, routeFor, floorAt } from '../src/game/route.js'
import { gates, gateChoices, takeGate, grantShield, maxShield } from '../src/game/patterns.js'
import { generateSection } from '../src/game/events.js'
import { ruinSection, ruinEvent, updateBoss } from '../src/game/ruins.js'
import { progress } from '../src/game/missions.js'
import { defaultGear, shopAction, loadout } from '../src/game/shop.js'
import { Meta } from '../src/game/meta.js'
import { rankPanel } from '../src/game/panels.js'
import { gradientMap, probeIndex } from '../src/game/probes.js'

function empty(options={},log=[]) {
  const run=new Run((kind,text)=>log.push([kind,text]),{seed:0,...options})
  run.next=Infinity
  run.items=[]
  return run
}
function until(run,when) {
  for(let i=0;i<5000&&!when()&&!run.p.dead;i++) run.step()
  assert.ok(when(),JSON.stringify([run.p.distance,run.p.fatal]))
}
test('三层护盾上限覆盖光门与宝箱，满盾折分',()=>{
  const run=empty({map:'ruins'}), p=run.p
  for(let i=0;i<2;i++) grantShield(p)
  assert.equal(p.shield,maxShield)
  takeGate(p,gates[1])
  assert.equal(p.score,150)
  run.collect({kind:'chest',prize:2})
  assert.equal(p.shield,3)
  assert.equal(p.score,330)
})
test('断桥三种等价任务奖励与普通宝箱、喷涌星尘分开计数',()=>{
  const run=empty({map:'ruins'})
  for(const seed of [0,32,64]) {
    const drop=ruinSection(0,0,seed,'normal',false,0,true).objects.find(o=>o.shardSlot)
    run.collect(drop)
  }
  run.collect({kind:'chest',prize:0})
  run.collect({kind:'stardust',eruption:true})
  assert.equal(progress({week:{shards:2}},{period:'week',key:'shards'},run.p),5)
  assert.deepEqual(run.p.relics,[0])
})
test('露天三层分道、室内车顶和玻璃连廊使用独立表面，跨坡滑翔世界高度稳定',()=>{
  const indoor=routeFor('indoor',4)
  assert.deepEqual([4,5,6].map(a=>deckType(1,a)),['metro','glass',null])
  for(let z=0;z<1200;z+=.5) assert.equal(floorAt(z,indoor),0)
  assert.ok(floorAt(253,indoor,1)>1)
  assert.equal(floorAt(453,indoor,1),0)
  assert.deepEqual([-1,0,1].map(l=>deckAt('open',54,l)),[0,1.65,2.7])
  const run=empty(), p=run.p
  Object.assign(p,{distance:277,floor:1.65})
  run.collect({kind:'kite'})
  const expected=projectedLanding(p,[]).z
  while(p.flight) {
    run.step()
    if(p.flight>.4&&p.flight<2.2) assert.ok(Math.abs(p.floor+p.y-5.25)<1e-8)
  }
  assert.ok(Math.abs(expected-p.distance)<.01)
  Object.assign(p,{distance:250,x:LANE,lane:1,floor:2.7,streak:7})
  run.input('left')
  assert.equal(p.streak,5)
  assert.equal(p.hits,0)
})
test('双车金包在封锁道车尾，绕行不自取，插入后能无盾取回',()=>{
  let objects
  for(let seed=0;seed<99;seed++) {
    objects=generateSection(0,0,seed,'extreme',true).objects
    if(objects.some(o=>o.kind==='packet')) break
  }
  const packet=objects.find(o=>o.kind==='packet')
  const row=objects.filter(o=>o.kind==='bus'&&o.target===packet.z-11)
  assert.equal(row.length,2)
  assert.ok(row.some(o=>o.lane===packet.lane))
  const safe=objects.find(o=>o.marker&&o.z===row[0].target).lane
  for(const enter of [false,true]) {
    const r=empty()
    r.items=structuredClone([...row,packet])
    Object.assign(r.p,{lane:safe,x:safe*LANE,shield:0,distance:packet.z-16})
    until(r,()=>r.p.distance>packet.z-7)
    if(enter) r.input(packet.lane>safe?'right':'left')
    until(r,()=>r.p.distance>packet.z+2)
    assert.equal(r.p.coins,enter?18:0)
  }
})
test('滑铲词缀只在贴地、无冲刺无其他加速时起效和播报',()=>{
  for(const state of ['ground','air','dash','boost','giant','flight']) {
    const log=[],run=empty({rule:'slide'},log)
    if(state==='air') run.input('jump')
    else if(state!=='ground') run.p[state]=1
    run.input('slide')
    run.step()
    assert.equal(log.some(([,text])=>text?.includes('滑铲加速')),state==='ground')
    assert.equal(run.p.speed===paceAt(0)+3,state==='ground')
  }
})
test('v2 旧榜不带词缀仍可读，新总榜与周榜保存难度和词缀',()=>{
  let raw=JSON.stringify({mode:0,top:[{score:77,level:'normal',distance:23,mode:'endless',seed:70}]})
  const store={getItem:()=>raw,setItem:(_,s)=>{raw=s}}
  const meta=new Meta(store),run=empty({level:'hard',rule:'slide'})
  run.p.score=175
  meta.settle(run.p)
  const saved=new Meta(store).data
  assert.equal(saved.mode,0)
  for(const name of ['top','weekly']) {
    assert.match(rankPanel(saved,name,'wuhan','endless'),/困难.*滑铲加速/)
  }
  assert.equal(saved.top[1].seed,70)
})
test('光门三选一确定且无重复，十二种效果生效且不会修改装备模板',()=>{
  const found=new Set()
  for(let i=0;i<64;i++) {
    const offer=gateChoices(i,1+i*3)
    assert.deepEqual(offer,gateChoices(i,1+i*3))
    assert.equal(new Set(offer).size,3)
    offer.forEach(card=>found.add(card))
  }
  assert.equal(found.size,12)
  const gear=loadout(defaultGear()), run=empty({gear}),p=run.p
  for(const card of gates) takeGate(p,card)
  assert.equal(p.styles.length,11)
  assert.equal(p.gear.duration,3.6)
  assert.equal(p.gear.jump,1.1)
  assert.equal(gear.jump,1)
  assert.equal(p.shield,0)
  run.collect({kind:'coin'})
  assert.equal(p.streak,2)
  assert.equal(p.energy,3)
  assert.equal(p.coinValue,1.5)
  run.step()
  assert.equal(p.speed,17)
  p.energy=10
  run.input('slide')
  run.collision({kind:'bus',length:3.55,closest:Infinity},0,0)
  assert.ok(!p.dead&&p.energy===2)
  const score=p.score
  takeGate(p,gates[0])
  assert.equal(p.score-score,160)
})
test('三类滑轨真实跳入、切轨、跳离，速降精准弹射与冲刺终结结算',()=>{
  for(const options of [{startArea:1},{startArea:4},{map:'ruins'}]) {
    const r=empty(options),p=r.p
    p.distance=options.map?165:153
    r.input('jump')
    until(r,()=>p.grinding)
    r.input('right')
    assert.equal(p.lane,1)
    assert.ok(p.score>=35)
    r.input('jump')
    assert.ok(!p.grinding&&p.vy>0)
  }
  const r=empty(),p=r.p
  Object.assign(p,{distance:166,y:2,jumps:1})
  r.input('slide')
  until(r,()=>p.perfects)
  assert.ok(p.vy>11&&p.boost>1)
  p.dash=.6
  const bus={kind:'bus',length:3.55,z:p.distance+12}
  r.items=[bus,{kind:'coin',pickup:true,lane:1,z:p.distance+17}]
  r.input('dash')
  assert.ok(bus.gone&&p.wave&&!p.dash)
  assert.equal(p.coins,2)
})
test('奇境事件与守卫追击保留标记道，抢三核清扫，20 秒后结束',()=>{
  for(const [i,kind] of ['chasm','boulder','stardust'].entries()) {
    const start=200*(i+1)
    const {objects}=ruinSection(start,0,0,'normal',false,i)
    assert.ok(ruinEvent(i+1,0))
    assert.ok(objects.filter(o=>o.kind===kind).length>=2)
  }
  const r=empty({map:'ruins'}),p=r.p
  p.distance=800.01
  r.items=ruinSection(800,0,5,'extreme',true,4).objects
  updateBoss(r,799.99,STEP)
  const sweep=r.items.find(o=>o.sweep)
  assert.ok(sweep)
  assert.notEqual(r.items.find(o=>o.marker&&o.z===sweep.z).lane,sweep.lane)
  for(let i=0;i<3;i++) r.collect({kind:'core'})
  assert.ok(p.boss.stun===4&&sweep.gone&&p.energy===30)
  for(let i=1;i<2400;i++) updateBoss(r,p.distance,STEP)
  assert.equal(p.boss,null)
})
test('限定行者仅扣徽章，食神连携鼓点持续五秒',()=>{
  const profile={...defaultGear(),wallet:999,badges:29}
  assert.equal(shopAction(profile,'buy','walker'),false)
  profile.badges++
  assert.equal(shopAction(profile,'buy','walker'),true)
  assert.equal(profile.wallet,999)
  assert.equal(profile.badges,0)
  const log=[],run=empty({gear:loadout(profile)},log)
  assert.equal(run.p.energy,15)
  run.collect({kind:'plum'});run.collect({kind:'duck'})
  assert.equal(run.p.feastFX.variant,'duck')
  until(run,()=>run.p.time>5.01)
  assert.ok(!run.p.feastFX&&log.filter(([id])=>id==='feastBeat').length>=15)
})
test('五套反射源独立，冰川和熔岩切换探针',()=>{
  const samples=new Set()
  for(let i=0;i<5;i++) {
    const map=gradientMap(i)
    samples.add(map.image.data[0])
    assert.equal(map.image.data.length,256*128*4)
    map.dispose()
  }
  assert.equal(samples.size,5)
  assert.equal(probeIndex(true,2,0),3)
  assert.equal(probeIndex(true,1,0),4)
})

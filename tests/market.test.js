import test from 'node:test'
import assert from 'node:assert/strict'
import { Run, STEP, approaching, paceAt } from '../src/game/run.js'
import { dishes, meals, toys } from '../src/game/market.js'
import { generateSection, levels, restStart } from '../src/game/events.js'
import { steeringRate, streets } from '../src/game/environment.js'
import { SECTION } from '../src/game/route.js'

function practice() {
  const events=[]
  const run=new Run(name=>events.push(name),{seed:13})
  run.items=[]
  run.next=Infinity
  return {run,p:run.p,events,take:kind=>run.collect({kind})}
}
function advance(run,seconds) {
  for(let i=0;i<Math.round(seconds/STEP);i++) run.step()
}
const bus=(z=0)=>({kind:'bus',z,lane:0,length:3.55,closest:Infinity})
const coin=(z,lane=0)=>({kind:'coin',pickup:true,z,lane,y:1})

test('每种难度和随机事件均生成七味、四道具，保留安全道与隧道',()=>{
  for(const level of Object.keys(levels)) for(let seed=0;seed<32;seed++) {
    const seen=new Set()
    let prev=0
    for(let start=0;start<4*SECTION;start+=SECTION) {
      const {safe,objects}=generateSection(start,prev,seed,level,!!(seed%2))
      prev=safe
      const pickups=objects.filter(o=>o.pickup)
      assert.equal(pickups.filter(o=>toys.includes(o.kind)).length,1)
      assert.deepEqual(pickups.filter(o=>dishes[o.kind]).map(o=>o.kind),[...meals[start/SECTION].slice(0,2),meals[start/SECTION][0]])
      for(const item of pickups) seen.add(item.kind)
      for(const hazard of objects.filter(o=>!o.pickup)) {
        const marker=pickups.find(o=>o.z===hazard.target)
        assert.ok(marker&&marker.lane!==hazard.lane)
      }
      assert.equal(objects.filter(o=>o.z>=start+restStart&&o.kind==='coin').length,60)
    }
    for(const id of [...toys,...Object.keys(dishes)]) assert.ok(seen.has(id),id)
  }
})

test('套餐可交换顺序、隔币配对，每份食物只用一次，过期及重开清空',()=>{
  for(const [a,b] of meals) for(const reverse of [false,true]) {
    const {p,run,take,events}=practice()
    take(reverse?b:a);advance(run,1);take('coin');take(reverse?a:b)
    assert.equal(p.meals,1)
    assert.equal(events.filter(e=>e==='meal').length,1)
    if(b==='sesame') assert.equal(p.double,5)
    if(b==='egg') assert.equal(p.magnet,6)
    if(b==='duck') assert.equal(p.energy,100)
    if(b==='soup') assert.ok(p.streak>=12)
    take(reverse?b:a)
    assert.equal(p.meals,1)
    run.reset()
    assert.equal(run.p.meals,0)
    assert.equal(run.p.lastDish,null)
  }
  const {run,take,p}=practice()
  take('bowl');advance(run,6.1);take('sesame')
  assert.equal(p.meals,0)
})

test('欢喜坨现爆五币，真实落地最多再爆两轮，二段跳不重复发奖',()=>{
  const {p,run,take}=practice()
  take('sesame');advance(run,0.6)
  assert.equal(p.picked,5)
  for(let i=0;i<3;i++) {
    run.input('jump');advance(run,0.13);run.input('jump')
    advance(run,1.6)
    assert.equal(p.picked,Math.min(15,10+5*i))
  }
  assert.equal(p.sesame,0)
  assert.equal(p.magnetCoins,0)
})

test('蛋酒免疫风阻湿滑和撞击拖速，仍扣盾，麻辣三连与藕丝远吸锁连击',()=>{
  const {p,run,take}=practice()
  Object.assign(p,{signal:'wind',windDirection:-1,drag:0.2})
  take('egg')
  assert.equal(steeringRate(p,1),p.steer)
  assert.equal(p.drag,0)
  p.signal=null;p.street='wet'
  assert.equal(steeringRate(p,1),p.steer)
  run.collision(bus(),0,0)
  assert.equal(p.shield,0)
  assert.equal(p.drag,0)
  take('duck');take('soup')
  const chain=p.streak,item=coin(11,1)
  run.items.push(item);run.step()
  assert.ok(item.pulled)
  advance(run,0.8)
  assert.equal(p.streak,chain+3)
  advance(run,5.8)
  assert.equal(p.streak,chain+3)
  assert.equal(p.duck,0)
  advance(run,3)
  assert.equal(p.streak,0)
  assert.equal(p.egg,0)
})

test('十二站两阶段预警各一次，场景只影响可控奖励或轻度阻尼，无盾穿过',()=>{
  for(const [i,scene] of streets.entries()) {
    const {p,run,events}=practice()
    p.distance=i*SECTION+scene.start-40;p.shield=0
    while(p.distance<i*SECTION+scene.start-1) run.step()
    assert.equal(p.preview.id,scene.id)
    assert.equal(p.street,null)
    advance(run,0.16)
    assert.equal(p.street,scene.id)
    if(p.street==='steam') assert.ok(approaching(p,[bus(p.distance+3.82+p.speed*1.2)]))
    if(p.street==='wet') {
      assert.ok(steeringRate(p,1)<p.steer)
      run.input('slide');run.step()
      assert.equal(p.energy,15)
    }
    if(p.street==='leaves') {run.input('jump');advance(run,0.35);assert.equal(p.streak,6)}
    if(p.street==='neon') {
      assert.ok(p.onBeat)
      const old=p.score
      run.collect(coin(p.distance))
      assert.equal(p.score-old,30)
    }
    while(p.distance<i*SECTION+scene.end+0.5) run.step()
    assert.ok(!p.street&&!p.dead&&!p.preview)
    assert.equal(events.filter(e=>e==='streetSoon').length,1)
    assert.equal(events.filter(e=>e===scene.id).length,1)
    if(scene.id==='neon') assert.equal(events.filter(e=>e==='bassHit').length,3)
  }
})

test('加速带只触地生效，里程分三倍，冲刺叠加只采用冲刺增量',()=>{
  const {run,p}=practice()
  run.items.push({...coin(0.1),kind:'boost'})
  run.step()
  assert.equal(p.boost,2.5)
  const old=p.score,d=p.distance
  advance(run,0.3)
  assert.ok(p.speed>=16&&Math.abs(p.score-old-3*(p.distance-d))<1e-6)
  p.energy=100;run.input('dash');run.step()
  assert.ok(Math.abs(p.speed-paceAt(p.distance-p.speed*STEP)-9.4)<1e-8)
  const other=practice()
  other.run.input('jump');advance(other.run,0.2)
  other.run.items.push({...coin(other.p.distance),kind:'boost'})
  advance(other.run,0.2)
  assert.equal(other.p.boost,0)
})

test('黄鹤铃穿限高架，长大时不二次碰撞，公交仍危险；汉锣下滑一次不耗主动槽',()=>{
  const {run,p,take}=practice()
  take('mini')
  const gate={...bus(),kind:'low',length:0.18}
  run.collision(gate,0,0)
  p.mini=0;run.collision(gate,0,0)
  assert.ok(gate.cleared&&p.shield===1)
  take('mini');run.collision(bus(),0,0)
  assert.equal(p.shield,0)
  take('gong')
  run.items=[bus(17),bus(38),coin(12)]
  run.input('slide')
  assert.deepEqual(run.items.map(o=>!!o.gone),[true,false,false])
  assert.ok(p.activeReady&&p.wave&&!p.gong)
})

test('风筝可吃完整空中币线，滑翔越车且落地不追撞，提前下滑仍可控',()=>{
  const {run,p,take}=practice()
  p.shield=0
  take('kite')
  assert.equal(run.items.filter(o=>o.sky).length,10)
  run.items.push(bus(30))
  advance(run,0.6)
  assert.ok(p.y>3&&p.flight)
  advance(run,2.3)
  assert.ok(!p.dead&&!p.flight&&p.y===0)
  assert.equal(p.picked,10)
  take('kite');advance(run,0.6);run.input('slide');advance(run,0.25)
  assert.ok(!p.flight&&p.slide&&p.y===0)
})

test('巡礼只跟安全道能集齐全食单和四套餐，实际触发全部机关并冲线',()=>{
  const events=[]
  const run=new Run(kind=>events.push(kind),{mode:'tour'})
  const p=run.p
  let last=0
  for(let tick=0;tick<120*150&&!p.finished&&!p.dead;tick++) {
    const obstacle=run.items.find(o=>!o.pickup&&o.target>last)
    if(obstacle&&obstacle.target-p.distance<13) {
      last=obstacle.target
      const lane=run.items.find(o=>o.pickup&&o.z===last).lane
      if(lane!==p.lane) run.input(lane>p.lane?'right':'left')
    }
    if(p.gong) run.input('slide')
    run.step()
  }
  assert.ok(p.finished&&!p.hits)
  for(const id of [...Object.keys(dishes),...toys,'wave']) assert.ok(events.includes(id),id)
  assert.equal(p.meals,12)
})

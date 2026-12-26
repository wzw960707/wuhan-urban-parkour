import test from 'node:test'
import assert from 'node:assert/strict'
import { Meta, ghostHint } from '../src/game/meta.js'
import { Run, STEP, paceAt, projectedLanding } from '../src/game/run.js'
import { defaultGear, loadout, openBox, trails, boxPrice } from '../src/game/shop.js'
import { goal, pool, rotation } from '../src/game/missions.js'
import { rankPanel } from '../src/game/panels.js'
import { validTrace, ghostAt, targets } from '../src/game/rivals.js'
import { cycleAt } from '../src/game/display.js'
import { floorAt } from '../src/game/route.js'
import { challengeLink, parseChallenge, weekRule } from '../src/game/challenge.js'
import { poster } from '../src/game/poster.js'

function local(initial={}) {
  let data=JSON.stringify(initial)
  return {getItem:()=>data,setItem:(key,value)=>{data=value}}
}
function empty(options={},emit) {
  const run=new Run(emit,options)
  run.next=Infinity
  run.items=[]
  return run
}

test('限定盲盒支持两种余额，无重复，不超扣，存档独立于外套和角色',()=>{
  const storage=local(), meta=new Meta(storage)
  const p=meta.data
  assert.equal(meta.box('wallet'),null)
  const total=Object.values(trails).reduce((n,t)=>n+t.price,0)
  assert.ok(boxPrice.wallet*4>=total*.9&&boxPrice.wallet*4<total)
  p.wallet=boxPrice.wallet*2;p.badges=30
  const ids=['badges','wallet','wallet','badges'].map(type=>meta.box(type))
  assert.deepEqual(new Set(ids),new Set(Object.keys(trails)))
  assert.equal(p.wallet+p.badges,0)
  p.wallet=9999
  assert.equal(openBox(p,'wallet'),null)
  assert.equal(p.wallet,9999)
  const gear=loadout(new Meta(storage).data)
  assert.equal(gear.trail,ids.at(-1))
  assert.equal(gear.skin,'classic')
})

test('信使破障延长冲刺，飞鹤板滞空延长且扩大高空拾取',()=>{
  const gear=loadout(defaultGear())
  gear.hero='courier'
  const run=empty({gear}), p=run.p
  p.dash=1
  run.collision({kind:'bus',length:3.55,closest:Infinity},0,0)
  assert.equal(p.dash,1.25)
  for(const board of ['crane','shoes']) {
    const trial=empty({gear:{...gear,board}})
    Object.assign(trial.p,{y:2,jumps:2,vy:2})
    const coin={kind:'coin',pickup:true,y:3,lane:.45,z:0}
    trial.items=[coin]
    trial.interact(STEP)
    assert.equal(!!coin.gone,board==='crane')
    trial.step()
    assert.equal(trial.p.vy,2-27*STEP*(board==='crane'?.84:1))
  }
})

test('每日与周常各抽低中高三项，任务池全覆盖，奇境无尽显示任务',()=>{
  assert.equal(pool.length,18)
  for(const period of ['day','week']) {
    const keys=new Set()
    for(let i=20000;i<20366;i++) {
      const tasks=rotation(period,i)
      assert.equal(tasks.length,3)
      assert.deepEqual(tasks,rotation(period,i))
      assert.ok(tasks[0].reward<tasks[1].reward&&tasks[1].reward<tasks[2].reward)
      tasks.forEach(t=>keys.add(t.key))
    }
    assert.equal(keys.size,18)
  }
  const profile=new Meta(local()).data
  assert.match(goal(profile,empty({map:'ruins'}).p),/还差/)
})

test('两图二十枚无伤印记仅过站时结算，受击站不计，重载去重',()=>{
  const storage=local(), meta=new Meta(storage)
  for(const map of ['wuhan','ruins']) {
    const run=empty({map,mode:'tour'})
    while(!run.p.finished) run.step()
    meta.settle(run.p)
    assert.equal(run.p.cleanStops,run.p.route.length)
  }
  const p=new Meta(storage).data
  assert.equal(p.stamps.length,12)
  assert.equal(p.ruinsStamps.length,8)
  const run=empty()
  run.p.hits=1
  while(run.p.distance<401) run.step()
  assert.deepEqual(run.p.stamps,[1])
})

test('影子支持旧版米数和新版位置对，突破事件与过滤榜单分开计数',()=>{
  assert.ok(validTrace([0,16,32]))
  assert.ok(!validTrace([[0,0],[16,2]]))
  assert.ok(!validTrace([[10,0],2]))
  const storage=local({ghosts:{normal:{distance:25,trace:[0,15,25]}}})
  const meta=new Meta(storage), signals=[]
  const run=empty(meta.begin(),name=>signals.push(name))
  assert.deepEqual(ghostAt(run.p.ghost,.5),{z:7.5,lane:0})
  run.input('left')
  while(run.p.distance<961) run.step()
  assert.equal(signals.filter(n=>n==='breakthrough').length,2)
  assert.equal(run.p.trace[1][1],-1)
  meta.settle(run.p)
  const data=new Meta(storage).data
  assert.equal(ghostAt(data.ghosts.normal,.5).lane,-.5)
  assert.match(ghostHint(data,{...run.p,elapsed:.5,distance:12}),/最佳影子/)
  for(let i=0;i<12;i++) {
    const other=empty({mode:'tour'})
    Object.assign(other.p,{score:5e5+i,distance:1250})
    meta.settle(other.p)
  }
  const board=new Meta(storage).data
  assert.ok(!board.top.some(x=>x.mode==='endless'))
  assert.ok(rankPanel(board,'top','wuhan','endless').includes('种子 '+run.p.seed))
  for(const map of ['wuhan','ruins']) assert.equal(targets[map].length,5)
})

test('默认昼夜联动，手动天气读档与 2400 米周期',()=>{
  assert.equal(new Meta(local()).data.mode,3)
  for(const mode of [0,1,2]) assert.equal(new Meta(local({mode})).data.mode,mode)
  assert.deepEqual([0,800,1600,2400].map(d=>cycleAt(d).id),[2,0,1,2])
  assert.ok(cycleAt(755).blend>.5)
})

test('挑战链接严格校验、路线上下文复现和难度锁练习',()=>{
  const example='?map=ruins&seed=12345&level=hard&risk=1'
  const opts=parseChallenge(example)
  assert.equal(opts.seed,12345)
  const meta=new Meta(local())
  assert.ok(meta.challenge(opts).practice)
  assert.equal(meta.data.level,'normal')
  for(const query of ['?seed=-1','?seed=1e2','?seed=4294967296','?seed=','?seed=1&map=foo',example+'&seed=2',
    '?seed=1&level=toString','?seed=0&theme=classic&start=10','?seed=0&risk=yes','?seed=2&mode=daily','?seed=0&rule=bad'])
    assert.equal(parseChallenge(query),null,query)
  for(const options of [opts,{seed:0,theme:'nature',startArea:8,rule:'slide'},
    {mode:'tour',theme:'indoor',startArea:4},{mode:'daily',seed:4294967295}]) {
    const original=new Run(undefined,options)
    const query=new URL(challengeLink(original.p,'https://runner.test/path/?bad=1')).search
    const decoded=parseChallenge(query)
    assert.ok(decoded,query)
    const replay=new Run(undefined,decoded)
    assert.deepEqual(replay.items,original.items)
    assert.deepEqual(replay.p.route,original.p.route)
    assert.equal(replay.p.rule,original.p.rule)
  }
})

test('周一词缀稳定可开关，三项分别影响滑铲、跳跃、套餐和碎片',()=>{
  assert.equal(new Set(Array.from({length:32},(_,i)=>weekRule(20000+7*i))).size,3)
  for(let i=20000;i<21000;i+=7) assert.notEqual(weekRule(i),weekRule(i+7))
  const meta=new Meta(local())
  assert.ok(!meta.begin().rule)
  meta.data.weeklyRule=true
  assert.equal(meta.begin().rule,weekRule(meta.data.week.id))
  const slide=empty({rule:'slide'})
  slide.input('slide');slide.step()
  assert.equal(slide.p.speed,paceAt(0)+3)
  const light=empty({rule:'lift'})
  light.input('jump');light.step()
  assert.ok(light.p.vy>10.8-27*STEP)
  const feast=empty({rule:'feast'})
  feast.collect({kind:'bowl'});feast.collect({kind:'sesame'})
  assert.equal(feast.p.double,10)
  const ruins=empty({map:'ruins',rule:'feast'})
  ruins.collect({kind:'fragment',biome:0})
  assert.equal(ruins.p.coins,30)
})

test('集齐最后一枚碎片后，旧路线复仇与链接共享练习资格，复现原奖励且不入账',()=>{
  const meta=new Meta(local({map:'ruins',relics:[1,2,3,4,5,6,7]}))
  const run=new Run(undefined,meta.begin(new Date(),32))
  run.collect(run.items.find(item=>item.kind==='fragment'))
  meta.settle(run.p)
  assert.equal(meta.data.relics.length,8)
  const wallet=meta.data.wallet
  const url=new URL(challengeLink(run.p,'https://runner.test/'))
  for(const options of [meta.replay(run.p),meta.challenge(parseChallenge(url.search))]) {
    const replay=new Run(undefined,options)
    assert.ok(replay.p.practice)
    assert.ok(replay.items.some(item=>item.kind==='fragment'))
    assert.doesNotMatch(goal(meta.data,replay.p),/还差/)
    replay.collect({kind:'coin'})
    assert.equal(meta.settle(replay.p).income,0)
    assert.equal(meta.data.wallet,wallet)
  }
  const fresh=new Run(undefined,meta.begin(new Date(),32))
  assert.ok(fresh.items.some(item=>item.kind==='stardust'))
})

test('栈道上坡、跃起、落地、下坡与奇境相互独立',()=>{
  const run=empty()
  while(run.p.distance<210) run.step()
  assert.ok(run.p.floor>0)
  run.input('jump')
  const landing=projectedLanding(run.p,[])
  while(run.p.jumps) run.step()
  assert.ok(Math.abs(landing.z-run.p.distance)<.01)
  assert.equal(run.p.floor,1.65)
  while(run.p.distance<310) run.step()
  assert.equal(run.p.floor,0)
  assert.equal(floorAt(250),1.65)
  const ruins=empty({map:'ruins'})
  ruins.p.distance=250;ruins.step()
  assert.equal(ruins.p.floor,0)
})

test('离线海报包含地图、成绩、收集和种子',()=>{
  const labels=[]
  const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}}),fillText:value=>labels.push(value)},
    {get:(o,k)=>o[k]??(()=>{})})
  globalThis.document={createElement:()=>({getContext:()=>ctx})}
  try {
    for(const map of ['ruins','wuhan']) {
      const p=empty({map,seed:3312}).p
      const result=poster(p)
      assert.deepEqual([result.width,result.height],[1080,1440])
    }
    assert.match(labels.join(' '),/碎片.*挑战种子.*3312.*食单/)
  } finally {delete globalThis.document}
})

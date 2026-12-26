import test from 'node:test'
import assert from 'node:assert/strict'
import { Meta, ghostHint, revivePrice } from '../src/game/meta.js'
import { Run } from '../src/game/run.js'
import { loadout } from '../src/game/shop.js'
import { rankPanel } from '../src/game/panels.js'

const date=(day=1,hour=9)=>new Date(2026,5,day,hour)
function local() {
  const values=new Map()
  return {getItem:key=>values.get(key),setItem:(key,value)=>values.set(key,value)}
}

test('旧版记录迁移、离线奖励、签到跨周与断签',()=>{
  const storage=local()
  storage.setItem('wuhan-parkour-v1',JSON.stringify({score:789,distance:123,mode:2,muted:true}))
  const first=new Meta(storage,date())
  assert.equal(first.data.score,789)
  assert.equal(first.data.wallet,30)
  const meta=new Meta(storage,date(1,12))
  assert.equal(meta.data.wallet,39)
  meta.refresh(date(1,12),true)
  assert.equal(meta.data.wallet,39)
  for(let day=2;day<=7;day++) meta.refresh(date(day))
  assert.equal(meta.data.badges,1)
  assert.equal(meta.data.streak,7)
  meta.refresh(date(9));assert.equal(meta.data.streak,1)
})

test('购买、升级、装备、主动清障与装扮持久化',()=>{
  const storage=local(), meta=new Meta(storage,date())
  assert.equal(meta.shop('buy','guard'),false)
  assert.equal(meta.shop('equip','bomb'),false)
  meta.data.wallet=1500;meta.data.badges=5
  for(const id of ['guard','wave','shield','magnet','bomb','neon']) assert.ok(meta.shop('buy',id))
  assert.equal(meta.shop('buy','shield'),false)
  const gear=loadout(new Meta(storage,date()).data)
  assert.equal(gear.skin,'neon')
  assert.equal(gear.magnet,10)
  assert.ok(gear.pace>1&&gear.slide>0.85)
  const run=new Run(undefined,{gear})
  assert.equal(run.p.shield,3)
  run.items=[{target:24,length:1},{target:46,length:1},{pickup:true,target:15}]
  run.input('active')
  assert.deepEqual(run.items.map(item=>!!item.gone),[true,false,false])
  assert.equal(meta.data.badges,0)
})

test('复活仅一次，优先扣余额再扣本局，次日重置涨价',()=>{
  const meta=new Meta(local(),date()), run=new Run()
  meta.data.wallet=5;run.p.dead=true
  assert.equal(meta.revive(run,date()),false)
  run.p.coins=20
  assert.ok(meta.revive(run,date()))
  assert.equal(run.p.shield,1)
  assert.equal(revivePrice(meta.data),30)
  run.p.dead=true;run.p.coins=55
  assert.equal(meta.revive(run,date()),false)
  meta.settle(run.p,date())
  assert.equal(meta.data.wallet,90)
  meta.refresh(date(2));assert.equal(revivePrice(meta.data),20)
})

test('任务、成就、巡礼首通与每日首局只结算一次，排行榜按周重置',()=>{
  const storage=local(), meta=new Meta(storage,date())
  meta.data.game='tour'
  for(let index=1;index<=12;index++) {
    const run=new Run(undefined,meta.begin(date()))
    Object.assign(run.p,{distance:960,score:index*100,picked:85,finished:true,peak:5,trace:[0,14,28]})
    const result=meta.settle(run.p,date())
    assert.equal(meta.settle(run.p,date()),result)
    if(index===1) assert.equal(result.income,440)
    if(index===2) assert.equal(result.income,0)
  }
  const saved=new Meta(storage,date())
  assert.equal(saved.data.top.length,10)
  assert.equal(saved.data.top[0].score,1200)
  assert.equal(saved.data.weekly.length,10)
  assert.equal(saved.data.all.distance,11520)
  assert.match(ghostHint(saved.data,{mode:'tour',elapsed:1.5,distance:20}),/-1m/)
  saved.refresh(date(2));assert.equal(saved.data.day.picked,undefined)
  assert.equal(saved.data.week.distance,11520)
  saved.refresh(date(8));assert.equal(saved.data.weekly.length,0)
  assert.equal(saved.data.top.length,10)
})

test('限时每日一次，周末双倍，困难币值保留半币累积',()=>{
  const meta=new Meta(local(),date())
  meta.data.game='timed'
  assert.ok(meta.begin(date()));assert.equal(meta.begin(date()),null)
  assert.ok(meta.begin(date(2)))
  const run=new Run(undefined,meta.begin(date(6)))
  run.collect({kind:'coin'});assert.equal(run.p.coins,2)
  run.reset({level:'hard'});run.collect({kind:'coin'});run.collect({kind:'coin'})
  assert.equal(run.p.coins,3)
})

test('总榜与周榜的 NPC 靶子只读显示，周一重置也不写入成绩或玩家存档',()=>{
  const storage=local(), key='wuhan-parkour-v2', meta=new Meta(storage,date())
  function check(board) {
    const before=storage.getItem(key)
    const html=rankPanel(meta.data,board)
    assert.equal(html.match(/NPC 靶子/g).length,5)
    for(const name of ['江城传说','光谷加班王','轮渡老司机','汉口飞毛腿','蛇山夜跑侠']) assert.ok(html.includes(name))
    assert.equal(storage.getItem(key),before)
    assert.equal(JSON.stringify(meta.data),before)
    assert.doesNotMatch(before,/NPC|汉口飞毛腿|光谷加班王|轮渡老司机|蛇山夜跑侠/)
    return html
  }
  for(const board of ['top','weekly']) assert.match(check(board),/尚无个人记录/)
  assert.equal(meta.data.score,0)
  assert.equal(meta.data.distance,0)
  for(let i=0;i<12;i++) {
    const run=new Run(undefined,meta.begin(date()))
    Object.assign(run.p,{score:20+i,distance:1000+i})
    const result=meta.settle(run.p,date())
    assert.equal(result.best,true)
  }
  for(const board of ['top','weekly']) {
    assert.equal(meta.data[board].length,10)
    assert.match(check(board),/差 489 m/)
  }
  meta.refresh(date(8))
  assert.match(check('weekly'),/尚无个人记录/)
  assert.match(check('top'),/已追上/)
  const saved=new Meta(storage,date(8)).data
  assert.equal(saved.score,31)
  assert.equal(saved.distance,1011)
  assert.equal(saved.weekly.length,0)
  assert.equal(saved.top.length,10)
})

test('首局引导只在实际开跑时启用，成功动作、重载和旧版 v2 进度正确隔离',()=>{
  const storage=local(),meta=new Meta(storage,date())
  const run=new Run(kind=>meta.learn(kind),meta.begin(date()))
  assert.equal(run.p.tutorial,true)
  run.input('jump');run.input('slide');run.input('left')
  const next=new Meta(storage,date())
  assert.deepEqual(next.data.tutorial,{turn:true,jump:true,slide:true,started:true})
  assert.equal(next.begin(date()).tutorial,false)
  storage.setItem('wuhan-parkour-v2',JSON.stringify({score:125,top:[],tutorial:{turn:true}}))
  const prior=new Meta(storage,date())
  assert.equal(prior.begin(date()).tutorial,false)
  assert.equal(prior.data.score,125)
  assert.equal(prior.data.tutorial.turn,true)
})

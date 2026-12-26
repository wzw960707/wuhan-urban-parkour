import test from 'node:test'
import assert from 'node:assert/strict'
import { Run, projectedLanding, STEP } from '../src/game/run.js'
import { ruinObstacle } from '../src/game/ruins.js'
import { Meta } from '../src/game/meta.js'
import { partnerFor } from '../src/game/market.js'
import { liveBuffs, diagnosis, highlights } from '../src/game/readouts.js'

test('实时时钟与游戏时间分别驱动沙漏和套餐，倒计时按实际奖励归一',()=>{
  const run=new Run(), p=run.p
  run.items=[]
  run.next=Infinity
  run.input('active')
  run.collect({kind:'bowl'})
  for(let i=0;i<120;i++) run.step()
  assert.equal(liveBuffs(p)[0].seconds,2)
  assert.ok(Math.abs(partnerFor(p).remaining-5.5)<1e-6)
  assert.equal(partnerFor(p).partner,'欢喜坨')
  run.collect({kind:'sesame'})
  assert.equal(partnerFor(p),null)
  assert.ok(p.paired.until>p.time)
  assert.equal(liveBuffs(p).find(b=>b.key==='double').ratio,1)
  p.section=3
  run.collect({kind:'bowl'})
  assert.equal(partnerFor(p).partner,'排骨藕汤')
  p.time+=6.01
  assert.equal(partnerFor(p),null)
})

test('落点预判沿目标车道，涵盖二段跳、速降和滑翔尾段，跳过已清除的缺口',()=>{
  for(const action of ['jump','double','drop','feather']) {
    const run=new Run(undefined,{map:'ruins'}), p=run.p
    run.items=[]
    run.next=Infinity
    assert.equal(projectedLanding(p,[]),null)
    p.boost=.23
    if(action==='feather') run.collect({kind:'feather'})
    else run.input('jump')
    for(let i=0;i<30;i++) run.step()
    if(action==='double') run.input('jump')
    if(action==='drop') run.input('slide')
    const point=projectedLanding(p,[])
    const pit=ruinObstacle('chasm',1,point.z,0)
    assert.ok(!projectedLanding(p,[pit]).danger)
    run.input('right')
    assert.ok(projectedLanding(p,[pit]).danger)
    pit.gone=true
    assert.ok(!projectedLanding(p,[pit]).danger)
    for(let i=0;i<4/STEP&&p.y;i++) run.step()
    assert.ok(Math.abs(p.distance-point.z)<.001,action)
  }
})

test('死因与路线亮点跟随本局，复活清除旧死因，同种子复现自选起点与难度',()=>{
  const meta=new Meta(), run=new Run(undefined,{map:'ruins',level:'extreme',risk:true,ruinsStart:4,seed:0})
  const p=run.p
  p.shield=0
  run.collision(ruinObstacle('lintel',0,0,0),0,0)
  assert.equal(diagnosis(p),'撞上低悬石门 · 下滑滑铲')
  assert.match(highlights(p),/浮空云岛/)
  assert.ok(run.revive())
  assert.equal(diagnosis(p),'')
  p.grace=p.shield=0
  p.justLanded=true
  run.collision(ruinObstacle('chasm',0,0,0),0,0)
  assert.equal(diagnosis(p),'落入断桥裂隙 · 提前起跳')
  const replay=new Run(undefined,meta.replay(p))
  assert.deepEqual(replay.items,run.items)
  assert.deepEqual(replay.p.route,p.route)
  assert.equal(replay.p.fatal,null)
})

test('限时复仇只进入练习，保持挑战资格、余额、任务与榜单',()=>{
  const meta=new Meta()
  meta.data.game='timed'
  const initial=new Run(undefined,meta.begin())
  const practice=new Run(undefined,meta.replay(initial.p))
  const wallet=meta.data.wallet
  assert.equal(initial.p.seed,practice.p.seed)
  Object.assign(practice.p,{score:500,coins:120,distance:1500,dead:true})
  assert.ok(!meta.revive(practice))
  assert.equal(meta.settle(practice.p).income,0)
  assert.equal(meta.data.wallet,wallet)
  assert.equal(meta.data.all.distance,0)
  assert.equal(meta.data.top.length,0)
  assert.equal(meta.begin(),null)
})

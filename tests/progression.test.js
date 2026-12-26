import { rotation } from '../src/game/missions.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { Meta, dailyClearReward, ghostHint, revivePrice } from '../src/game/meta.js'
import { Run } from '../src/game/run.js'
import { catalog, priceFor } from '../src/game/shop.js'

const day=new Date(2026,10,3,10),next=new Date(2026,10,4,10)
function local(initial) {
  let save=initial
  return {getItem:()=>save,setItem:(_,value)=>{save=value}}
}

test('奇境每日首通仅当天一次，重载与跨日旧局都不能重复领取',()=>{
  const storage=local()
  let meta=new Meta(storage,day)
  Object.assign(meta.data,{map:'ruins',game:'daily'})
  const launch=date=>new Run(undefined,meta.begin(date))
  for(const win of [false,true,true]){
    const run=launch(day)
    const eligible=win&&!meta.data.day.dailyClear
    Object.assign(run.p,{finished:win,score:112,picked:95})
    const result=meta.settle(run.p,day)
    assert.equal(result.feedback.includes('今日奇境首通 +'+dailyClearReward+' 金徽'),eligible)
    assert.doesNotMatch(result.feedback.join(''),/通币/)
    meta=new Meta(storage,day)
  }
  const old=launch(day)
  old.p.finished=true
  meta.settle(old.p,next)
  assert.ok(!meta.data.day.dailyClear)
  const fresh=launch(next)
  fresh.p.finished=true
  meta.settle(fresh.p,next)
  assert.ok(meta.data.day.dailyClear)
})

test('读取失败不会覆盖旧档，缺少当天复活次数和异常进度不产生 NaN',()=>{
  let writes=0
  const meta=new Meta({getItem(){throw Error('denied')},setItem(){writes++}},day)
  assert.ok(meta.sessionOnly)
  meta.begin(day)
  assert.equal(writes,0)
  const data=meta.data
  delete data.day.revives
  data.all.distance=-1500
  const loaded=new Meta(local(JSON.stringify(data)),day)
  assert.equal(revivePrice(loaded.data),20)
  assert.equal(loaded.data.all.distance,0)
  const run=new Run()
  run.p.dead=true
  assert.ok(loaded.revive(run,day))
  assert.equal(revivePrice(loaded.data),30)
  assert.equal(loaded.data.wallet,10)
})

test('短路线的影子按合集隔离，旧版全城键可读，满级前的升级费用递增',()=>{
  const meta=new Meta(local(),day)
  const full=new Run(undefined,{mode:'tour'})
  full.p.distance=1024
  meta.settle(full.p,day)
  assert.ok(meta.data.ghosts.tour)
  const short=new Run(undefined,{mode:'tour',theme:'classic'})
  assert.equal(ghostHint(meta.data,short.p),'')
  short.p.distance=800
  meta.settle(short.p,day)
  const rotated=new Run(undefined,{mode:'tour',theme:'classic',startArea:2})
  assert.match(ghostHint(meta.data,rotated.p),/800m/)
  for(const [id,item] of Object.entries(catalog)){
    let previous=0
    for(let rank=1;rank<item.max;rank++){
      const price=priceFor({ranks:{[id]:rank}},id)
      assert.ok(price>previous)
      previous=price
    }
  }
})

test('结算给出明确目标、分差与可行动的收藏线索，奇境限定文案使用金徽',async()=>{
  const { nextRunPanel, collectionHint, funds, modePanel, shopPanel, taskPanel }=await import('../src/game/panels.js')
  const meta=new Meta(local(),day),profile=meta.data
  const run=new Run()
  profile.score=1050
  run.p.score=999.9
  assert.match(nextRunPanel(profile,run.p),/再跑 1500m 解锁困难.*1,051 分.*多 52 分/)
  profile.all.distance=5000
  assert.match(nextRunPanel(profile,run.p),/热干面.*第 1 站/)
  meta.selectRoute('map','ruins')
  profile.relics=[0]
  run.reset({map:'ruins'})
  assert.match(collectionHint(profile),/火山之心.*熔岩黑曜峡谷/)
  assert.match(nextRunPanel(profile,run.p),/火山之心/)
  profile.game='tour'
  run.reset({map:'ruins',mode:'tour'})
  run.p.distance=1244.7
  assert.match(nextRunPanel(profile,run.p),/356 m.*200 金徽/)
  for(const text of [funds(profile),modePanel(profile),taskPanel(profile,'day'),shopPanel(profile,'hero')]){
    assert.match(text,/金徽/)
    assert.doesNotMatch(text,/通币/)
  }
  profile.game='daily'
  run.reset({mode:'daily'})
  assert.match(modePanel(profile),/今日首通/)
  assert.match(nextRunPanel(profile,run.p),/首通.*金徽/)
  profile.day.dailyClear=true
  profile.day.ruinsBest=452
  assert.match(nextRunPanel(profile,run.p),/今日目标 453/)
})

test('单局目标不会继承之前的最佳进度，累计型任务保留进度',async()=>{
  const {goal}=await import('../src/game/missions.js')
  const profile=new Meta(local(),day).data
  const p=new Run().p
  // Select a real rotation containing the two tasks under test.
  const ids=Array.from({length:366},(_,i)=>profile.day.id+i)
  profile.day.id=ids.find(id=>{
    const [first,second]=rotation('day',id)
    return first.key==='picked'&&second.key==='magnetCoins'
  })
  assert.ok(profile.day.id)
  profile.day.picked=79
  p.picked=4
  assert.match(goal(profile,p),/还差 76/)
  profile.day.picked=80
  profile.day.magnetCoins=40
  p.magnetCoins=2
  assert.match(goal(profile,p),/还差 8/)
})

import { rotation } from '../src/game/missions.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { Meta, ghostHint } from '../src/game/meta.js'
import { Run, approaching, evadeDirection } from '../src/game/run.js'
import { ruinObstacle } from '../src/game/ruins.js'
import { ruinsPrompt } from '../src/game/readouts.js'
import { collectionHint, rankPanel, shopPanel, taskPanel } from '../src/game/panels.js'
import { sceneBloom, sceneExposure, watchPage } from '../src/game/display.js'
import { nativeActivation } from '../src/game/controls.js'

const date=(day=2,hour=12)=>new Date(2026,5,day,hour)
const storage=(data={})=>{
  let raw=JSON.stringify(data)
  return {
    getItem:()=>raw,
    setItem:(key,value)=>{
      assert.equal(key,'wuhan-parkour-v2')
      raw=value
    }
  }
}

test('两窗口顺序开跑共用一次限时资格，旧页面离开不回滚钱包、购买和成绩',()=>{
  const db=storage({wallet:300})
  const a=new Meta(db,date()), b=new Meta(db,date())
  a.data.game=b.data.game='timed'
  b.data.map='ruins'
  const first=new Run(undefined,a.begin(date()))
  assert.equal(b.begin(date()),null)
  assert.equal(b.data.map,'ruins')
  first.p.distance=90
  first.p.score=310
  first.p.coins=5
  a.settle(first.p,date())
  assert.ok(b.shop('buy','guard'))
  a.leave(date())
  const saved=new Meta(db,date()).data
  assert.equal(saved.wallet,300+30+50+5-180)
  assert.equal(saved.ranks.guard,1)
  assert.equal(saved.top[0].score,310)
  assert.ok(saved.day.timed)
})

test('回拨日期和重复唤醒不会刷签到、周任务、限时资格或离线奖励',()=>{
  const db=storage(),meta=new Meta(db,date())
  meta.data.game='timed'
  assert.ok(meta.begin(date()))
  meta.data.week.distance=1000
  meta.save()
  for(let i=0;i<10;i++) {
    assert.equal(meta.begin(date(0)),null)
    assert.ok(meta.clockBehind)
    meta.refresh(date())
  }
  assert.equal(meta.data.week.distance,1000)
  assert.equal(meta.data.wallet,30)
  meta.leave(date(2,9))
  meta.refresh(date(),true)
  assert.equal(meta.data.wallet,30)
  meta.leave(date())
  for(let i=0;i<3;i++) meta.refresh(date(2,15),true)
  assert.equal(meta.data.wallet,39)
  assert.ok(meta.begin(date(3)))
  assert.equal(meta.data.wallet,74)
})

test('局部损坏的枚举和排行种子可恢复，坏 JSON 不覆盖原档',()=>{
  const entry={mode:'tour',level:'normal',score:120,distance:200,seed:{toString:0}}
  const db=storage({wallet:125,game:['tour'],level:['hard'],all:{distance:2000},
    top:[entry,{...entry,mode:'daily'},{...entry,score:-2},{...entry,level:['hard']}],
    ghosts:{normal:{trace:[0,20,9],distance:10}}})
  const meta=new Meta(db,date()),p=meta.data
  assert.equal(p.wallet,155)
  assert.equal(p.game,'endless')
  assert.equal(p.level,'normal')
  assert.equal(p.top.length,1)
  assert.match(rankPanel(p,'top'),/种子 0/)
  assert.equal(ghostHint(p,new Run().p),'')
  db.setItem('wuhan-parkour-v2','{')
  const guest=new Meta(db,date())
  assert.ok(guest.sessionOnly)
  guest.begin(date())
  assert.equal(db.getItem(),'{')
})

test('零米切起点不能领取八境旅人或首局奖励，每区跑满 40 m 才算探索',()=>{
  const meta=new Meta(storage({map:'ruins'}),date())
  for(let id=0;id<8;id++){
    meta.selectRoute('ruinsStart',id)
    const run=new Run(undefined,meta.begin(date()))
    assert.equal(meta.settle(run.p,date()).income,0)
  }
  assert.equal(meta.data.wallet,30)
  assert.equal(meta.data.ruinsTop.length,0)
  assert.deepEqual(meta.data.biomes,[])
  const run=new Run(undefined,meta.begin(date()))
  run.items=[]
  run.next=Infinity
  for(const d of [39.7,239.7]){
    run.p.distance=d
    run.step()
    assert.ok(!run.p.biomes.includes(run.p.area))
    for(let i=0;i<3;i++) run.step()
    assert.ok(run.p.biomes.includes(run.p.area))
  }
  meta.settle(run.p,date())
  assert.deepEqual(meta.data.biomes,[7,0])
  assert.ok(meta.data.day.first)
})

test('与影子处在同一整米时不会提前宣告超越',()=>{
  const profile=new Meta(storage({ghosts:{normal:{distance:15,trace:[0,15]}}}),date()).data
  const p=new Run().p
  Object.assign(p,{elapsed:1.1,distance:15.99})
  assert.match(ghostHint(profile,p),/追平/)
  p.distance=16
  assert.match(ghostHint(profile,p),/超越/)
})

test('滑翔在断桥上着陆要提前提示变道，按提示可避险，越过远端则不误报',()=>{
  for(const move of [false,true]) {
    const run=new Run(undefined,{map:'ruins'})
    const p=run.p, pit=ruinObstacle('chasm',0,4,0)
    run.items=[pit,ruinObstacle('guardian',1,4,0)]
    run.next=Infinity
    Object.assign(p,{shield:0,flight:.6,airTime:1.48,liftOff:0})
    assert.equal(approaching(p,run.items),null)
    p.flight=.2
    assert.equal(approaching(p,run.items),pit)
    assert.match(ruinsPrompt(p,pit,run.items).text,/左移/)
    if(move) run.input('left')
    for(let i=0;i<60;i++) run.step()
    assert.equal(p.dead,!move)
  }
})

test('外道和中道同时封锁时标记连续变道，清障后恢复单箭头',()=>{
  for(const lane of [-1,1]) {
    const hazard=ruinObstacle('guardian',lane,16,0)
    const middle=ruinObstacle('boulder',0,16,0)
    const items=[hazard,middle]
    const dir=lane===1?'left':'right'
    assert.equal(evadeDirection(hazard,items),dir+'2')
    assert.match(ruinsPrompt(new Run().p,hazard,items).text,/两道/)
    middle.gone=true
    assert.equal(evadeDirection(hazard,items),dir)
  }
})

test('脉冲空放保留主动槽，清障成功后仅消耗一次',()=>{
  const run=new Run()
  run.p.gear.active='bomb'
  run.p.gear.radius=40
  run.items=[{pickup:true,z:10},{z:8,gone:true},{z:41,length:1}]
  run.input('active')
  assert.ok(run.p.activeReady)
  run.p.distance=1
  run.input('active')
  assert.ok(!run.p.activeReady&&run.items[2].gone)
  run.items.push({z:6,length:1})
  run.input('active')
  assert.ok(!run.items[3].gone)
})

test('奇境道具和吸附任务使用金徽，双图收集线索有可选起点',()=>{
  const p=new Meta(storage({map:'ruins'}),date()).data
  assert.doesNotMatch(shopPanel(p,'power'),/三鲜豆皮|通币/)
  assert.match(shopPanel(p,'power'),/开局护盾 1 层/)
  // Select a real rotation containing the two tasks under test.
  const ids=Array.from({length:366},(_,i)=>p.day.id+i)
  p.day.id=ids.find(id=>{
    const [first,second]=rotation('day',id)
    return first.key==='picked'&&second.key==='magnetCoins'
  })
  assert.ok(p.day.id)
  assert.match(taskPanel(p,'day'),/吸附金徽/)
  assert.match(collectionHint(p),/奇境无尽/)
  p.map='wuhan'
  assert.match(shopPanel(p,'power'),/三鲜豆皮/)
  assert.match(taskPanel(p,'day'),/吸附通币/)
})

test('图鉴原生键盘操作优先于重开，HUD 聚焦时空格仍跳跃',()=>{
  const summary={closest:s=>s==='summary'}, button={closest:s=>s==='button:focus-visible'}
  for(const key of ['Enter','Space']) {
    assert.ok(nativeActivation(summary,key,'over'))
    assert.ok(nativeActivation(summary,key,'tasks'))
    assert.ok(nativeActivation(button,key,'paused'))
  }
  assert.ok(!nativeActivation(button,'Space','playing'))
  assert.ok(!nativeActivation(summary,'Escape','over'))
})

test('失焦、隐藏、冻结、页面缓存返回按次处理，可见后只恢复前台状态',()=>{
  const win=new EventTarget(),doc=win.document=new EventTarget(),log=[]
  watchPage(win,()=>log.push('pause'),()=>log.push('leave'),()=>log.push('show'))
  win.dispatchEvent(new Event('blur'))
  assert.deepEqual(log,['pause'])
  doc.hidden=true
  doc.dispatchEvent(new Event('visibilitychange'))
  doc.dispatchEvent(new Event('freeze'))
  win.dispatchEvent(new Event('pagehide'))
  doc.dispatchEvent(new Event('resume'))
  assert.deepEqual(log,['pause','pause','leave'])
  doc.hidden=false
  doc.dispatchEvent(new Event('visibilitychange'))
  win.dispatchEvent(new Event('pageshow'))
  assert.deepEqual(log,['pause','pause','leave','show'])
  doc.dispatchEvent(new Event('freeze'))
  doc.dispatchEvent(new Event('resume'))
  assert.deepEqual(log.slice(-3),['pause','leave','show'])
})

test('HDR 辉光在冰川、云岛抬高阈值，过渡连续，流畅档保持关闭',()=>{
  const base=sceneBloom(1.1,.58)
  for(const area of [2,4]){
    const bright=sceneBloom(sceneExposure('ruins',area,0,0),.58)
    assert.ok(bright.threshold>1.8&&bright.strength<.4)
    assert.ok(base.threshold>1&&base.strength>bright.strength)
    assert.deepEqual(sceneBloom(sceneExposure('ruins',0,area,1),.58),bright)
    assert.equal(sceneBloom(.59,0).strength,0)
  }
})

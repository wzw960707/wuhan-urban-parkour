import test from 'node:test'
import assert from 'node:assert/strict'
import { Run, approaching, evadeDirection, STEP, tourLength } from '../src/game/run.js'
import { WheelGesture, swipeDirection } from '../src/game/controls.js'

function practice() {
  const run=new Run(undefined,{seed:3})
  run.items=[]
  run.next=Infinity
  return run
}

test('变道只缓存冷却末段的新输入，重开清空缓存',()=>{
  const run=practice()
  run.input('left')
  for(let i=0;i<18;i++) run.step()
  run.input('right')
  run.input('right')
  assert.equal(run.p.queuedTurn,null)
  for(let i=0;i<10;i++) run.step()
  run.input('right','touch')
  assert.equal(run.p.lane,0)
  for(let i=0;i<7;i++) run.step()
  assert.equal(run.p.lane,1)
  assert.equal(run.p.steer,17)
  for(let i=0;i<8;i++) run.step()
  run.input('left')
  assert.equal(run.p.queuedTurn,'left')
  run.reset()
  assert.equal(run.p.queuedTurn,null)
})

test('大屏滑动阈值封顶，触控板缓滑累积、惯性去重、反向立即响应',()=>{
  assert.equal(swipeDirection(48,4,1920,1080),'right')
  assert.equal(swipeDirection(5,-50,1024,1366),'jump')
  const trackpad=new WheelGesture()
  assert.equal(trackpad.move(0,4,0),null)
  assert.equal(trackpad.move(0,4,18),'slide')
  assert.equal(trackpad.move(0,25,40),null)
  assert.equal(trackpad.move(0,-14,68),'jump')
  assert.equal(trackpad.move(11,1,240),'right')
})

test('预警按车头抵达时间排序，避开同排封道，起跳和变道后撤销',()=>{
  const {p}=practice()
  const bus={kind:'bus',target:14,z:17,length:3.55,speed:0.18,lane:0}
  const wall={kind:'barrier',target:14,z:14,length:0.45,lane:1}
  const bike={kind:'bikes',z:6,length:0.66,lane:0}
  assert.equal(approaching(p,[bus,wall]),bus)
  assert.equal(evadeDirection(bus,[bus,wall]),'left')
  assert.equal(evadeDirection(bus,[bus]),'either')
  assert.equal(approaching(p,[bus,bike]),bike)
  assert.equal(evadeDirection(bike,[bike]),'jump')
  p.y=1.6;p.vy=7
  assert.equal(approaching(p,[bike]),null)
  p.lane=-1
  assert.equal(approaching(p,[bus,wall]),null)
  const gate={kind:'low',z:4,length:0.18,lane:-1}
  p.y=0
  assert.equal(evadeDirection(gate,[gate]),'slide')
  assert.equal(approaching(p,[gate]),gate)
  p.slide=0.7
  assert.equal(approaching(p,[gate]),null)
  p.slide=0;p.grace=1
  assert.equal(approaching(p,[gate]),null)
  p.grace=0;p.dash=1
  assert.equal(approaching(p,[gate]),null)
})

test('撞盾后短暂减速，原地复活清除撞击车辆，结算后输入与计时冻结',()=>{
  const run=practice(), p=run.p
  const obstacle=()=>({kind:'bus',z:p.distance,lane:0,length:3.55,closest:Infinity})
  run.items.push(obstacle())
  run.step();run.step()
  assert.ok(p.speed<12&&p.grace>0&&p.drag>0)
  for(let i=0;i<2/STEP;i++) run.step()
  assert.equal(p.drag,0)
  assert.ok(p.speed>12)
  const bus=obstacle()
  run.items.push(bus)
  run.step()
  assert.equal(p.dead,true)
  assert.equal(run.revive(),true)
  assert.ok(bus.gone)
  assert.equal(run.revive(),false)
  p.settled={}
  const distance=p.distance
  run.input('jump');run.step()
  assert.equal(p.distance,distance)
  assert.equal(p.jumps,0)
})

test('巡礼终点不生成下一圈车辆，不播报回到江汉路',()=>{
  const events=[]
  const run=new Run((kind,text)=>events.push([kind,text]),{mode:'tour'})
  run.p.distance=tourLength-43
  run.generate()
  assert.ok(run.items.every(item=>item.z<tourLength))
  run.p.grace=10
  while(!run.p.finished) run.step()
  assert.ok(events.some(([kind,text])=>kind==='soon'&&text.includes('终点')))
  assert.ok(!events.some(([kind])=>kind==='enter'))
  assert.equal(events.at(-1)[0],'finish')
})

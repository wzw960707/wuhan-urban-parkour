import test from 'node:test'
import assert from 'node:assert/strict'
import { Run, row, STEP, multi, dashDuration, paceAt, tourLength } from '../src/game/run.js'
import { LANE, SECTION, sectionAt, areas } from '../src/game/route.js'
import { swipeDirection } from '../src/game/controls.js'
import { eventFor, generateSection, levels, restStart, eventStart, eventEnd } from '../src/game/events.js'

function seeded(seed) {
  return ()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
}
function isolated() {
  const events=[]
  const run=new Run((name)=>events.push(name),seeded(93))
  run.items=[]
  run.next=Infinity
  return {run,p:run.p,events}
}
function advance(run,seconds) {
  for(let i=0;i<Math.ceil(seconds/STEP);i++) run.step()
}

test('三道边界，空中快速转向与二段跳上限',()=>{
  const {run,p,events}=isolated()
  run.input('left');run.input('left');run.input('jump')
  advance(run,0.3)
  assert.equal(p.lane,-1)
  assert.ok(p.x < -LANE*0.95&&p.y>1.5)
  run.input('right');run.input('right');run.input('jump');run.input('jump')
  assert.equal(p.lane,0)
  advance(run,0.15);run.input('right');advance(run,0.25)
  assert.ok(p.x>LANE*0.95&&p.y>3)
  assert.equal(p.jumps,2)
  advance(run,1.1)
  assert.equal(p.y,0)
  assert.equal(p.jumps,0)
  assert.equal(events.filter(e=>e==='doubleJump').length,1)
  assert.ok(events.includes('land'))
})

test('下滑可从空中速降，限高横梁必须滑铲通过',()=>{
  const {run,p,events}=isolated()
  run.input('jump');advance(run,0.24);run.input('slide');advance(run,0.13)
  assert.equal(p.y,0)
  run.items=[{kind:'low',lane:0,z:p.distance+1,length:0.18,closest:Infinity}]
  advance(run,0.25)
  assert.equal(p.shield,1)
  assert.equal(p.dodges,1)
  assert.ok(events.includes('dodge'))
  advance(run,0.67)
  run.input('jump');advance(run,0.24)
  run.items=[{kind:'low',lane:0,z:p.distance,length:0.18,closest:Infinity}]
  run.step()
  assert.equal(p.shield,0)
})

test('跳跃可越过围挡、单车和出租车，公交必须变道或冲刺',()=>{
  for(const kind of ['barrier','bikes','taxi','bus']) {
    const {run,p}=isolated()
    run.input('jump');advance(run,0.34)
    run.collision({kind,length:1,closest:Infinity},0,0)
    assert.equal(p.shield,kind==='bus'?0:1,kind)
  }
})

test('护盾、碰撞保护、失败与重开',()=>{
  const {run,p,events}=isolated()
  const hit=()=>run.collision({kind:'bus',length:3.55,closest:Infinity},0,0)
  hit();hit()
  assert.equal(p.shield,0)
  assert.equal(p.dead,false)
  advance(run,1.8);hit()
  assert.ok(p.dead)
  assert.ok(events.includes('crash'))
  const before=p.distance
  advance(run,0.5)
  assert.equal(p.distance,before)
  run.reset()
  assert.equal(run.p.distance,0)
  assert.equal(run.p.shield,1)
  assert.ok(run.items.length>5)
})

test('能量上限、热干面充能、豆皮补盾、冲刺破障及持续时间',()=>{
  const {run,p,events}=isolated()
  p.energy=59;p.shield=0
  run.collect({kind:'bowl'})
  assert.equal(p.energy,99)
  assert.equal(p.shield,0)
  run.collect({kind:'doupi'})
  assert.equal(p.energy,99)
  assert.equal(p.shield,1)
  run.input('dash');assert.equal(p.dash,0)
  run.collect({kind:'coin'})
  assert.equal(p.energy,100)
  run.input('dash')
  assert.equal(p.energy,0)
  assert.equal(p.dash,dashDuration)
  run.items=[{kind:'bus',lane:0,z:10,length:3.55,closest:Infinity}]
  advance(run,0.6)
  assert.ok(events.includes('smash'))
  assert.equal(p.shield,1)
  assert.ok(p.speed>20)
  advance(run,3.6)
  assert.equal(p.dash,0)
  assert.ok(Math.abs(p.speed-paceAt(p.distance-p.speed*STEP))<1e-8)
})

test('磁铁跨道吸币、连击倍数、双倍牌和超时重置',()=>{
  const {run,p}=isolated()
  run.collect({kind:'magnet'})
  for(let i=0;i<5;i++) run.items.push({kind:'coin',pickup:true,lane:1,z:6+i*1.2,y:1})
  advance(run,0.85)
  assert.equal(p.coins,5)
  assert.equal(multi(p),2)
  run.collect({kind:'double'})
  assert.equal(multi(p),4)
  advance(run,2.6);assert.equal(multi(p),2)
  advance(run,8);assert.equal(multi(p),1)
  assert.equal(p.magnet,0)
})

test('一万组障碍保留相邻可达空道，通币与道具始终指向该车道',()=>{
  const rand=seeded(55)
  let previous=0
  for(let i=0;i<10000;i++) {
    const {safe,objects}=row(i,43+i*32,previous,rand)
    assert.ok(Math.abs(safe-previous)<=1)
    assert.ok(objects.every(o=>o.pickup?o.lane===safe:o.lane!==safe))
    const lanes=objects.filter(o=>!o.pickup).map(o=>o.lane)
    assert.ok(lanes.length>=1&&lanes.length<=2)
    assert.equal(new Set(lanes).size,lanes.length)
    previous=safe
  }
})

test('无盾仅变道实跑 5 圈，验证移动载具、提速和地标循环',()=>{
  const events=[]
  const run=new Run(kind=>events.push(kind),seeded(2026))
  const p=run.p
  let target=0
  while(p.distance<SECTION*areas.length*5&&!p.dead) {
    p.shield=0
    // Read the end of each coin trail before the magnet starts pulling it.
    const obstacle=run.items.find(o=>!o.pickup&&o.target>target)
    if(obstacle && obstacle.target-p.distance<17) {
      target=obstacle.target
      const marker=run.items.find(o=>o.pickup&&o.z===target)
      if(marker.lane>p.lane) run.input('right')
      if(marker.lane<p.lane) run.input('left')
    }
    run.step()
  }
  assert.equal(p.dead,false,'collision at '+p.distance)
  assert.ok(p.speed>27.7)
  assert.equal(events.filter(e=>e==='enter').length,areas.length*5)
  assert.equal(events.filter(e=>e==='soon').length,areas.length*5)
  assert.equal(sectionAt(p.distance),0)
})

test('触屏分轴阈值、斜滑拒绝与键盘 / 触屏冷却独立',()=>{
  assert.equal(swipeDirection(31,0,400,800),null)
  assert.equal(swipeDirection(-32,2,400,800),'left')
  assert.equal(swipeDirection(0,-47,400,800),null)
  assert.equal(swipeDirection(4,-48,400,800),'jump')
  assert.equal(swipeDirection(60,60,400,800),null)
  for(const source of ['touch','keyboard']) {
    const {run,p}=isolated()
    run.input('left',source);advance(run,0.125);run.input('right',source)
    assert.equal(p.lane,source==='touch'?0:-1)
  }
})

test('落地前 100ms 内缓存跳跃，窗口外不排队',()=>{
  for(const height of [0.8,1.5]) {
    const {run,p,events}=isolated()
    Object.assign(p,{jumps:2,y:height,vy:-10})
    run.input('jump');advance(run,0.2)
    assert.equal(p.jumps,height===0.8?1:0)
    assert.equal(events.includes('jump'),height===0.8)
  }
})

test('冲刺币翻倍，高连击加分，撞障减速，取消保留剩余能量',()=>{
  const {run,p,events}=isolated()
  p.energy=100;run.bonus(0,12)
  run.input('dash');advance(run,1)
  assert.equal(multi(p),4.5)
  run.collect({kind:'coin'})
  assert.equal(p.coins,2)
  const speed=p.speed
  run.collision({kind:'bus',length:3.55,closest:Infinity},0,0);run.step()
  assert.ok(p.speed<speed&&events.includes('smash'))
  run.input('dash')
  assert.equal(p.dash,0)
  assert.equal(p.energy,77)
})

test('首闪 0.24 秒慢动作在第 29 个固定步结束，倍率阶段只触发一次',()=>{
  const {run,p,events}=isolated()
  run.collision({kind:'low',length:0.18,closest:0.19},-1,0)
  assert.equal(p.focus,0.24)
  advance(run,29*STEP)
  assert.ok(Math.abs(p.time-29*STEP*.35)<1e-8)
  assert.equal(p.focus,0)
  for(let index=0;index<25;index++) run.collect({kind:'coin'})
  assert.equal(events.filter(event=>event==='tier').length,3)
  assert.equal(p.peak,5)
  advance(run,3.3);assert.equal(multi(p),1)
})

test('同种子复现、每四站 1~2 次事件、过渡无障碍、高难度增密',()=>{
  assert.deepEqual(new Run(undefined,{seed:22}).items,new Run(undefined,{seed:22}).items)
  assert.notDeepEqual(new Run(undefined,{seed:22}).items,new Run(undefined,{seed:23}).items)
  const counts=[],types=new Set()
  for(const level of Object.keys(levels)) {
    let rows=0
    for(let section=0;section<40;section++) {
      if(section%4===0) {
        const specials=[0,1,2,3].map(offset=>eventFor(123,section+offset)).filter(Boolean)
        assert.ok(specials.length>=1&&specials.length<=2)
        specials.forEach(event=>types.add(event))
      }
      const start=SECTION*section
      const {objects}=generateSection(start,0,123,level,false)
      const rest=objects.filter(item=>item.z>=start+restStart)
      assert.equal(rest.length,60)
      assert.ok(rest.every(item=>item.kind==='coin'))
      rows+=new Set(objects.filter(item=>!item.pickup).map(item=>item.target)).size
    }
    counts.push(rows)
  }
  assert.equal(types.size,3)
  assert.ok(counts[2]>counts[1]&&counts[1]>counts[0])
})

test('事件无伤给徽章，碰撞只给分，无伤补充主动沙漏',()=>{
  for(const hit of [false,true]) {
    const {run,p}=isolated()
    run.input('active');advance(run,1);run.input('active')
    assert.equal(p.activeReady,false)
    assert.ok(Math.abs(p.slow-2)<1e-8)
    assert.ok(Math.abs(p.time-0.5)<1e-8)
    p.distance=eventStart-0.01;run.step()
    if(hit) p.hits++
    p.distance=eventEnd-0.01;run.step()
    assert.equal(p.events,1)
    assert.equal(p.badges,hit?0:1)
    assert.equal(p.activeReady,!hit)
    assert.ok(p.score>=250)
  }
})

test('限时按真实步数结束，巡礼固定种子和终点，结束后冻结',()=>{
  const timed=new Run(undefined,{mode:'timed'})
  timed.items=[];timed.next=Infinity;timed.input('active')
  advance(timed,60)
  assert.ok(timed.p.finished&&timed.p.time<60)
  const tour=new Run(undefined,{mode:'tour',seed:2})
  assert.deepEqual(tour.items,new Run(undefined,{mode:'tour',seed:999}).items)
  tour.p.distance=tourLength-0.02;tour.step();tour.step()
  assert.equal(tour.p.distance,tourLength)
  assert.equal(tour.p.finished,true)
})

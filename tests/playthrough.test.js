import test from 'node:test'
import assert from 'node:assert/strict'
import { Run, STEP, projectedLanding, tutorialCue } from '../src/game/run.js'
import { pieces, pattern } from '../src/game/patterns.js'
import { generateSection } from '../src/game/events.js'
import { ruinSection, ruinObstacle } from '../src/game/ruins.js'
import { liveBuffs, highlights } from '../src/game/readouts.js'
import { floorAt, LANE, SECTION } from '../src/game/route.js'
import { defaultGear, loadout } from '../src/game/shop.js'

function steer(run,lane) {
  if(!run.p.turn&&lane!==run.p.lane) run.input(lane>run.p.lane?'right':'left')
}

function advance(run,end,play=()=>{}) {
  const p=run.p
  for(let i=0;i<3600&&p.distance<end&&!p.dead;i++) {
    play(p)
    run.step()
  }
  assert.ok(p.distance>=end,JSON.stringify({map:p.map,seed:p.seed,at:p.distance,lane:p.lane,fatal:p.fatal}))
  assert.equal(p.hits,0)
}

test('九套组合段按拍实跑，跳滑变道穿过主线和奖励道，移动阵确实错位',()=>{
  for(const map of Object.keys(pieces)) for(const [piece,...beats] of pieces[map]) {
    const myth=map==='ruins', start=4*SECTION
    const generate=myth?ruinSection:generateSection
    for(const level of ['normal','extreme']) {
      let seed=0
      while(seed<65536) {
        if(pattern(map,4,seed).name!==piece) { seed+=512;continue }
        const result=generate(start,0,seed,level,true,4)
        if(result.piece===piece&&(!myth||result.objects.some(o=>o.kind==='chest'&&o.prize===0))) break
        seed++
      }
      assert.ok(seed<65536,piece)
      const run=new Run(undefined,{map,seed,level,risk:true})
      const p=run.p
      Object.assign(p,{distance:start-.01,shield:0})
      run.items=[]
      run.previous=0
      run.next=start
      run.step()
      const rows=run.items.filter(o=>o.marker).slice(0,3+Number(myth))
      const traps=rows.map(row=>run.items.find(o=>!o.pickup&&o.target===row.z))
      assert.deepEqual(traps.slice(Number(myth)).map(o=>o.kind),beats)
      if(piece==='交错车阵') assert.deepEqual(traps.map(o=>Math.abs(o.lane)),[0,1,0])
      if(myth) for(let i=1;i<rows.length;i++) assert.equal(traps[i].lane,rows[i-1].lane)
      let next=0, acted=false
      advance(run,rows.at(-1).z+5,()=>{
        if(next>=rows.length) return
        const row=rows[next], trap=traps[next], dz=row.z-p.distance
        if(dz< -4) { next++;acted=false;return }
        if(dz>21) return
        const bypass=myth&&!next||['bus','hammer','guardian','boulder'].includes(trap.kind)
        steer(run,bypass?row.lane:trap.lane)
        if(!bypass&&!acted&&dz<=p.speed*.4) {
          run.input(['low','lintel'].includes(trap.kind)?'slide':'jump')
          acted=true
        }
      })
      assert.ok(!p.dash&&!p.giant&&!p.shield&&!p.flight)
      if(myth) assert.deepEqual(p.relics,[4])
    }
  }
})

test('通币雨追完三盏灯笼，套餐和无伤事件分别补满用掉的主动槽',()=>{
  const messages=[]
  const run=new Run(kind=>messages.push(kind),{seed:0}),p=run.p
  const lane=run.items.find(o=>o.marker).lane
  run.input('active')
  advance(run,70,()=>steer(run,lane))
  assert.equal(p.meals,1)
  assert.ok(p.activeReady)
  run.input('active')
  assert.ok(!p.activeReady)
  let jumped=false
  advance(run,154,()=>{
    if(p.distance>92) steer(run,p.distance<109?-1:p.distance<130?0:1)
    if(!jumped&&p.distance>=118) { run.input('jump');jumped=true }
  })
  assert.equal(messages.filter(kind=>kind==='lantern').length,3)
  assert.equal(p.badges,1)
  assert.ok(p.activeReady)
})

test('奇境第二排真实起跳拾取碎片、星尘和宝箱，站在地面不能拿空中奖励',()=>{
  for(const [seed,kind,amount] of [[0,'fragment',15],[32,'stardust',45],[64,'chest',36]]) {
    const messages=[]
    const run=new Run(name=>messages.push(name),{map:'ruins',seed,complete:seed>0})
    const p=run.p, prize=run.items.find(o=>o.kind===kind&&o.y>2)
    p.shield=0
    const pit=run.items.find(o=>o.kind==='chasm'&&o.lane===prize.lane)
    advance(run,pit.z-6,()=>steer(run,prize.lane))
    const before=p.coins
    assert.ok(!prize.gone)
    run.input('jump')
    advance(run,pit.z+4)
    assert.ok(prize.gone&&messages.includes(kind))
    assert.equal(p.coins-before,amount)
    assert.equal(p.relics.length,Number(kind==='fragment'))
  }
})

test('落点逐帧对齐半速、极限闪避结束、飞行计时以及栈道上下坡',()=>{
  for(const [map,start] of [['ruins',513],['wuhan',204],['wuhan',284]]) {
    for(const flight of [false,true]) {
      const run=new Run(undefined,{map,rule:'lift',seed:234})
      const p=run.p
      run.next=Infinity
      run.items=[]
      Object.assign(p,{distance:start,floor:p.ruins?0:floorAt(start),focus:.153,slow:.537,drag:.22,boost:.375})
      if(flight) run.collect({kind:p.ruins?'feather':'kite'})
      else { run.input('jump');run.step();run.input('jump') }
      const point=projectedLanding(p,[])
      if(p.ruins) {
        const lip=ruinObstacle('chasm',p.lane,point.z+2.649,0)
        assert.equal(projectedLanding(p,[lip]).danger,true)
        lip.z+=.002
        assert.equal(projectedLanding(p,[lip]).danger,false)
      }
      for(let i=0;i<900&&(p.flight||p.jumps);i++) run.step()
      assert.ok(Math.abs(point.z-p.distance)<1e-6)
    }
  }
})

test('冲刺撞车后不能利用信使续航全额撤回，复活后再受击两条倒计时从满环开始',()=>{
  const gear=loadout(defaultGear())
  gear.hero='courier'
  const run=new Run(undefined,{gear}), p=run.p
  const bus=()=>({kind:'bus',length:3.55,closest:Infinity})
  p.energy=100
  run.input('dash')
  run.step()
  run.collision(bus(),0,0)
  assert.equal(p.dash,gear.duration)
  run.input('dash')
  assert.ok(p.energy<100)
  p.shield=0
  run.collision(bus(),0,0)
  assert.ok(run.revive())
  p.grace=0
  run.collision(bus(),0,0)
  for(const key of ['grace','drag']) assert.equal(liveBuffs(p).find(b=>b.key===key).ratio,1)
})

test('尖刺在通过前收起仍能完成首次教学，个人纪录与同米靶子只播放一次突破',()=>{
  const events=[]
  const run=new Run(name=>events.push(name),{map:'ruins',ghost:{distance:420,trace:[0,15]}})
  const p=run.p, spike=ruinObstacle('spikes',0,8,0)
  assert.ok(tutorialCue(p,spike,[spike],{}))
  spike.taught=true
  spike.armed=-1.9
  run.items=[spike]
  run.next=Infinity
  p.x=LANE
  p.lane=1
  advance(run,422)
  assert.equal(events.filter(e=>e==='learn-spikes').length,1)
  assert.equal(events.filter(e=>e==='breakthrough').length,1)
  assert.match(p.marks[0].name,/个人最佳/)
  assert.match(highlights(p),/突破 ×1/)
})

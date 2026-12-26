import test from 'node:test'
import assert from 'node:assert/strict'
import { generateSection } from '../src/game/events.js'
import { ruinSection, ruinObstacle } from '../src/game/ruins.js'
import { pieces, waveAt, gateChoices } from '../src/game/patterns.js'
import { Run, tutorialCue } from '../src/game/run.js'
import { Meta } from '../src/game/meta.js'
import { AudioFX } from '../src/game/audio.js'

test('九套短句在实图中出现，所有主拍可绕行，双图高压波有双倍币和恢复段',()=>{
  for(const map of ['wuhan','ruins']) {
    const ruins=map==='ruins', generate=ruins?ruinSection:generateSection
    const found=new Set()
    for(let n=1;n<=32;n++) {
      let prev=0
      const start=n*200
      const {objects,piece}=generate(start,prev,2512,'normal',true,n%8)
      const rows=[...new Set(objects.filter(o=>!o.pickup).map(o=>o.target))]
      for(const [i,z] of rows.entries()) {
        const row=objects.filter(o=>!o.pickup&&o.target===z)
        const marker=objects.find(o=>o.marker&&o.z===z)
        assert.ok(marker&&row.every(o=>o.lane!==marker.lane))
        assert.equal(Math.abs(prev-marker.lane),1)
        if(i) assert.ok(z-rows[i-1]>=(ruins?28:27)-1e-8)
        prev=marker.lane
      }
      if(piece) {
        found.add(piece)
        const beats=pieces[map].find(([name])=>name===piece).slice(1)
        for(const [i,kind] of beats.entries()) assert.ok(objects.some(o=>o.target===rows[i+Number(ruins)]&&o.kind===kind))
      }
      if(waveAt(n).pressure) assert.ok(objects.some(o=>o.kind==='coin'&&o.value===2))
    }
    assert.equal(found.size,pieces[map].length)
  }
  assert.deepEqual([6,7,8,9,10,11,12,13,14,15,16,17].map(n=>waveAt(n).pressure),[0,1,0,0,0,1,2,0,0,1,2,3])
})

test('高空币需跳跃，奖励包、追踪灯笼和集齐碎片后的挑战有真实收益',()=>{
  const run=new Run(undefined,{seed:14}), p=run.p
  const city=Array.from({length:64},(_,i)=>generateSection(i%8*200,0,Math.floor(i/8),'hard',true).objects).flat()
  assert.ok(city.some(o=>o.kind==='packet'))
  const lanterns=city.filter(o=>o.kind==='lantern')
  assert.ok(lanterns.length>=3&&new Set(lanterns.map(o=>o.lane)).size===3)
  assert.ok(lanterns.some(o=>o.y>2.5))
  const arc=city.find(o=>o.prize)
  run.next=Infinity
  run.items=[{...arc,lane:0,z:.2}]
  p.magnet=10
  run.step()
  assert.ok(!p.picked&&!run.items[0].pulled)
  p.y=1.7
  run.interact(1/120)
  assert.equal(p.coins,2)
  run.collect(lanterns[0])
  run.collect(city.find(o=>o.kind==='packet'))
  assert.equal(p.coins,32)
  const ruins=new Run(undefined,{map:'ruins',seed:32,complete:true})
  const dust=ruins.items.find(o=>o.kind==='stardust')
  assert.ok(dust.sky&&dust.y>2.5)
  ruins.collect(dust)
  assert.equal(ruins.p.coins,45)
  const chest=ruinSection(200,0,32,'normal',false,1,true).objects.find(o=>o.kind==='chest'&&o.sky)
  assert.equal(chest.prize,0)
})

test('补给门按穿过的目标道只结算一次，强磁力不提前移走路标，重开清空',()=>{
  let seed=0
  while(gateChoices(seed,1).map(c=>c.id).join()!=='dodgeBoost,shield,magnetBoost') seed++
  for(const map of ['ruins','wuhan']) for(const lane of [-1,0,1]) {
    const run=new Run(undefined,{map,seed}), p=run.p
    Object.assign(p,{lane,distance:387.95})
    run.next=Infinity
    run.items=[]
    run.step()
    run.step()
    assert.equal(p.gates,1)
    assert.equal(p.shield,lane===0?2:1)
    assert.equal(p.dodgeBoost,lane===-1)
    assert.equal(p.magnetBoost,lane===1)
    const coin={kind:'coin',pickup:true,lane:0,z:p.distance+14,y:1}
    p.magnet=5
    run.items=[coin,{...coin,marker:true}]
    run.step()
    assert.equal(!!coin.pulled,lane===1)
    assert.ok(!run.items[1].pulled)
    run.collision({kind:'low',length:.18,closest:.13},-1,0)
    assert.equal(p.energy,lane===-1?16:8)
    run.reset()
    assert.ok(!run.p.gates&&!run.p.magnetBoost&&!run.p.dodgeBoost)
  }
})

test('连闪减短顿帧，提升奖励与音高，超过窗口重置',()=>{
  const run=new Run(), p=run.p
  const sound=new AudioFX()
  const notes=[]
  sound.ctx={currentTime:0}
  sound.voice=(a,b,d,v,type)=>{if(type==='sine') notes.push(a)}
  for(let i=1;i<=6;i++) {
    const score=p.score
    run.collision({kind:'low',length:.18,closest:.13},-1,0)
    sound.play('dodge',p.dodgeChain)
    assert.equal(p.dodgeChain,Math.min(5,i))
    assert.ok(Math.abs(p.focus-Math.max(.08,.24-(i-1)*.04))<1e-6)
    assert.ok(p.score-score>=80*Math.min(i,5))
  }
  assert.ok(notes[4]>notes[1]&&notes[1]>notes[0])
  p.time+=3
  run.collision({kind:'low',length:.18,closest:.13},-1,0)
  assert.equal(p.dodgeChain,1)
})

test('奇境首次浮标在成功通过后才记忆，独立于武汉动作引导',()=>{
  const storage=new Map()
  const local={getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}
  const meta=new Meta(local)
  const run=new Run(kind=>{if(kind.startsWith('learn-')) meta.learn(kind.slice(6))},{map:'ruins'})
  for(const kind of ['chasm','hammer','spikes']) {
    const trap=ruinObstacle(kind,0,8,0)
    if(kind==='chasm') assert.equal(tutorialCue(run.p,trap,[trap],meta.data.ruinsTutorial).ready,false)
    trap.z=7
    const cue=tutorialCue(run.p,trap,[trap],meta.data.ruinsTutorial)
    assert.ok(cue.ruins&&cue.ready)
    trap.taught=true
    if(kind==='spikes') { trap.armed=0;run.p.time=1.4 }
    run.collision(trap,-6,2.65)
    assert.equal(tutorialCue(run.p,trap,[trap],new Meta(local).data.ruinsTutorial),null)
    assert.ok(!meta.data.tutorial.started)
  }
})

test('三份食物容许漏吃任意一份，套餐、碎片和无伤补充 F 库存，上限一次',()=>{
  for(let missed=0;missed<3;missed++) {
    const run=new Run(undefined,{seed:123}), p=run.p
    p.activeReady=false
    const food=run.items.filter(o=>['bowl','sesame'].includes(o.kind))
    run.next=Infinity
    run.items=food.filter((_,i)=>i!==missed)
    for(const o of run.items.slice()) {
      p.distance=o.z
      p.x=o.lane*2.65
      run.interact(1/120)
    }
    assert.equal(p.meals,1)
    assert.ok(p.activeReady)
  }
  const run=new Run(undefined,{map:'ruins'})
  run.p.activeReady=false
  run.collect({kind:'fragment',biome:1})
  run.collect({kind:'fragment',biome:2})
  assert.ok(run.p.activeReady)
  run.input('active')
  assert.ok(!run.p.activeReady)
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { Run, STEP, approaching, dashCoinLimit } from '../src/game/run.js'
import { ruinObstacle } from '../src/game/ruins.js'

const practice=(map='wuhan')=>{
  const run=new Run(undefined,{map,seed:12})
  run.items=[]
  run.next=Infinity
  return run
}
const advance=(run,seconds)=>{
  for(let i=0;i<Math.round(seconds/STEP);i++) run.step()
}

test('冲刺回能有上限，取消不能靠密集拾取免费续冲，套餐仍能充满',()=>{
  for(const map of ['wuhan','ruins']) {
    const run=practice(map),p=run.p
    p.energy=100
    run.input('dash')
    advance(run,.4)
    for(let i=0;i<80;i++) run.collect({kind:'coin'})
    assert.equal(p.coins,160)
    assert.equal(p.energy,dashCoinLimit)
    run.input('dash')
    assert.equal(p.energy,95)
    run.input('dash')
    assert.equal(p.dash,0)
    run.charge(100)
    run.input('dash')
    for(let i=0;i<80;i++) run.collect({kind:'coin'})
    advance(run,4)
    assert.equal(p.energy,dashCoinLimit)
    assert.equal(p.dash,0)
  }
  const run=practice()
  run.charge(100)
  run.input('dash')
  for(const kind of ['coin','plum','duck']) run.collect({kind})
  advance(run,6)
  assert.equal(run.p.dash,0)
  assert.equal(run.p.energy,100)
})

test('半速期间不浪费主动沙漏，巨灵和保护跨过的障碍不给闪避',()=>{
  for(const kind of ['plum','hourglass']){
    const run=practice(kind==='plum'?'wuhan':'ruins')
    run.collect({kind})
    run.input('active')
    assert.ok(run.p.activeReady)
    advance(run,4)
    run.input('active')
    assert.ok(!run.p.activeReady&&run.p.slow)
  }
  for(const buff of ['grace','giant','dash','flight']){
    const run=practice('ruins'),item=ruinObstacle('drum',0,0,1)
    run.p[buff]=.01
    run.collision(item,0,1.4)
    run.p[buff]=0
    run.collision(item,-2,1.4)
    assert.equal(run.p.dodges,0)
  }
})

test('滑翔在裂隙内结束仍要落地判定，复活重置姿态和连击，终局不能再拾取',()=>{
  const run=practice('ruins'),p=run.p
  Object.assign(p,{shield:0,flight:2*STEP,liftOff:0,streak:9,comboTime:1})
  run.items=[ruinObstacle('chasm',0,1,0)]
  run.step()
  assert.ok(!p.dead&&p.overGap)
  run.step()
  assert.ok(p.dead&&!p.streak&&!p.comboTime)
  run.collect({kind:'coin'})
  assert.equal(p.coins,0)
  assert.ok(run.revive()&&!p.overGap&&!p.gapTime&&!p.jumps&&!p.y)
  p.finished=true
  run.collect({kind:'coin'})
  assert.equal(p.coins,0)
})

test('保护将结束会预警，滑铲必须覆盖低梁后沿才撤销提示',()=>{
  const run=practice('ruins'),gate=ruinObstacle('lintel',0,10,1)
  const p=run.p
  p.giant=1
  assert.equal(approaching(p,[gate]),null)
  p.giant=.1
  p.slide=.65
  assert.equal(approaching(p,[gate]),gate)
  p.slide=.8
  assert.equal(approaching(p,[gate]),null)
})

test('奇境第二排断桥可沿上排路线起跳，所有机关完全离开奖励区，首区先教后送',async()=>{
  const { ruinSection, ruinsRest, artifacts }=await import('../src/game/ruins.js')
  for(const level of ['normal','hard','extreme']) for(let seed=0;seed<40;seed++) {
    let previous=0
    for(let i=0;i<8;i++){
      const start=i*200
      const {objects,safe}=ruinSection(start,previous,seed,level,!!(seed%2),i)
      const traps=objects.filter(x=>!x.pickup)
      const first=objects.find(x=>x.pickup&&x.z===traps[0].target)
      const shard=objects.find(x=>x.kind==='fragment')
      assert.equal(first.lane,shard.lane)
      assert.ok(traps.every(x=>x.z+x.length+(x.kind==='chasm'?0:.27)<start+ruinsRest))
      if(!i&&level==='normal'&&seed%2===0){
        assert.equal(traps[0].kind,'drum')
        assert.ok(objects.find(x=>artifacts[x.kind]).z>shard.z)
      }
      previous=safe
    }
  }
})

test('武汉常规路段接近隧道仍有变道选择，保留反应距离和三道补给',async()=>{
  const { generateSection,eventFor }=await import('../src/game/events.js')
  for(const level of ['normal','hard','extreme']) for(let seed=0;seed<24;seed++){
    for(let i=1;i<12;i++){
      if(eventFor(seed,i)) continue
      const start=i*200
      const traps=generateSection(start,0,seed,level,false).objects.filter(o=>!o.pickup)
      const z=[...new Set(traps.map(o=>o.z))]
      assert.ok(z.at(-1)-start>=123)
      assert.ok(z.every((v,j)=>!j||v-z[j-1]>=27-1e-9))
      assert.ok(traps.every(o=>o.z+o.length+.27<start+160))
    }
  }
})

test('极限风险达到排距下限后仍要求连续换道，保留相邻出口',async()=>{
  const { generateSection }=await import('../src/game/events.js')
  const { ruinSection }=await import('../src/game/ruins.js')
  for(const generate of [generateSection,ruinSection]){
    let prev=0
    for(let n=1;n<60;n++){
      const {objects,safe}=generate(200*n,prev,n,'extreme',true,n%8)
      const rows=new Set(objects.filter(o=>!o.pickup).map(o=>o.target))
      for(const z of rows){
        const marker=objects.find(o=>o.z===z&&o.pickup)
        assert.equal(Math.abs(prev-marker.lane),1)
        prev=marker.lane
      }
      assert.equal(prev,safe)
    }
  }
})

test('每局每区首枚碎片给予固定金徽，困难半币不丢失',()=>{
  const run=practice('ruins')
  run.p.level='hard'
  run.collect({kind:'coin'})
  for(const biome of [3,3,5]) run.collect({kind:'fragment',biome})
  run.collect({kind:'coin'})
  assert.equal(run.p.coins,33)
})

test('冲刺跨过一个物理步再取消也至少消耗一格能量',()=>{
  const run=practice()
  run.charge(100)
  run.input('dash')
  run.step()
  run.input('dash')
  assert.equal(run.p.energy,99)
  run.input('dash')
  assert.equal(run.p.dash,0)
})

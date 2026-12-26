import test from 'node:test'
import assert from 'node:assert/strict'
import { Run, STEP, multi, approaching, evadeDirection } from '../src/game/run.js'
import { LANE, SECTION } from '../src/game/route.js'
import { Meta, ghostHint } from '../src/game/meta.js'
import { biomes, artifacts, hazards, ruinSection, ruinObstacle, COYOTE, hammerX,
  spikeHeight, dailySeed, dailyStart } from '../src/game/ruins.js'

const ruin={map:'ruins',seed:62}
const isolated=()=>{
  const run=new Run(undefined,ruin)
  run.items=[]
  run.next=Infinity
  run.p.shield=0
  return run
}
function ticks(run,n) {
  for(let i=0;i<n;i++) run.step()
}

test('奇境独立轮转、八起点、单圈结算与跨站的相邻安全道',()=>{
  const seen=new Set()
  for(let i=0;i<8;i++) {
    const run=new Run(undefined,{...ruin,mode:'tour',ruinsStart:i})
    assert.equal(run.p.route[0],i)
    assert.equal(new Set(run.p.route).size,8)
    assert.equal(run.p.finish,1600)
    run.p.distance=1599.99
    run.step()
    assert.ok(run.p.finished)
    assert.equal(run.p.area,(i+7)%8)
  }
  for(const level of ['normal','hard','extreme']) for(let seed=0;seed<32;seed++) {
    let prev=0, last=0
    for(let n=0;n<16;n++) {
      const {objects,safe}=ruinSection(n*SECTION,prev,seed,level,seed%2,n%8)
      assert.equal(objects.filter(o=>o.kind==='fragment').length,1)
      const traps=objects.filter(o=>!o.pickup)
      for(const z of new Set(traps.map(o=>o.target))) {
        const row=traps.filter(o=>o.target===z)
        const lane=objects.find(o=>o.kind==='coin'&&o.z===z).lane
        assert.ok(Math.abs(prev-lane)<=1&&row.length<=2&&z-last>=28-1e-9)
        assert.ok(row.every(o=>o.lane!==lane))
        for(const o of row) {
          seen.add(o.kind)
          if(o.kind==='hammer') for(let t=0;t<2;t+=.02) assert.ok(Math.abs(hammerX(o,t)-lane*LANE)>.94)
        }
        prev=lane
        last=z
      }
      assert.equal(safe,prev)
    }
  }
  assert.deepEqual(seen,new Set(Object.keys(hazards)))
})

test('极限风险奇境实跑，350ms 延迟、无盾无道具，仅相邻变道，八起点各三圈',()=>{
  for(let start=0;start<8;start++) {
    const source=start%2?'touch':'keyboard'
    const run=new Run(undefined,{...ruin,seed:7109+start,ruinsStart:start,level:'extreme',risk:true})
    const p=run.p
    p.gear.pace=1.09
    p.shield=0
    run.collect=item=>{ item.gone=true }
    let last=0, delay=0, count=0
    while(!p.dead&&p.distance<3*p.finish) {
      p.boost=1
      const hazard=run.items.find(o=>!o.pickup&&o.target>last)
      if(hazard&&hazard.target-p.distance<=23) {
        delay+=STEP
        if(delay>=.35) {
          last=hazard.target
          const lane=run.items.find(o=>o.pickup&&o.z===last).lane
          if(lane!==p.lane) run.input(lane>p.lane?'right':'left',source)
          count++
          delay=0
        }
      }
      run.step()
    }
    assert.equal(p.hits,0,source+' at '+p.distance)
    assert.ok(count>115&&p.speed>34&&!p.grace&&!p.flight&&!p.giant&&!p.dash)
    assert.equal(p.biomes.length,8)
  }
})

test('断桥边缘保留 90ms 首跳，越过与摔落有区别，落入洞中不能重置起跳',()=>{
  for(const jump of [false,true]) {
    const run=isolated()
    run.items=[ruinObstacle('chasm',0,2.66,1)]
    ticks(run,Math.floor(COYOTE/STEP))
    assert.ok(run.p.overGap&&!run.p.dead)
    if(jump) {
      run.input('jump')
      assert.equal(run.p.jumps,1)
      ticks(run,170)
      assert.ok(!run.p.dead&&!run.p.y&&!run.p.gapTime)
    } else {
      run.step()
      assert.ok(run.p.dead)
    }
  }
  const fall=isolated()
  Object.assign(fall.p,{jumps:1,y:.03,vy:-10})
  fall.items=[ruinObstacle('chasm',0,1,1)]
  fall.step()
  assert.ok(fall.p.dead)
})

test('巨锤摆幅有通行时隙，尖刺完整预热一秒后伸缩，滚石按相对距离逼近',()=>{
  for(const phase of [0,Math.PI/2]) {
    const run=isolated()
    run.items=[ruinObstacle('hammer',0,0,2,phase)]
    ticks(run,12)
    assert.equal(run.p.dead,phase===0)
  }
  const run=isolated(), spikes=ruinObstacle('spikes',0,18,2)
  run.items=[spikes]
  ticks(run,120)
  assert.equal(spikeHeight(spikes,run.p.time),0)
  assert.ok(spikeHeight(spikes,spikes.armed+1.2)>1)
  assert.equal(spikeHeight(spikes,spikes.armed+2),0)
  ticks(run,30)
  assert.ok(run.p.dead)
  const roll=isolated(), rock=ruinObstacle('boulder',0,15,4)
  roll.items=[rock]
  roll.step()
  assert.ok(rock.z>rock.target)
  assert.equal(approaching(roll.p,roll.items),rock)
  assert.equal(evadeDirection(rock,[rock]),'either')
  ticks(roll,120)
  assert.ok(roll.p.dead)
})

test('遗迹低梁必须滑铲，图腾可跳，巨灵破障、圣羽飞行、符文弹射、沙漏和宝箱可用',()=>{
  for(const [kind,action] of [['lintel','slide'],['drum','jump']]) {
    for(const avoid of [true,false]) {
      const run=isolated()
      run.items=[ruinObstacle(kind,0,6,3)]
      if(avoid) run.input(action)
      ticks(run,80)
      assert.equal(run.p.dead,!avoid)
    }
  }
  const run=isolated(), p=run.p
  run.collect({kind:'chest',prize:0})
  assert.equal(p.coins,36)
  run.collect({kind:'titan'})
  assert.ok(multi(p)>=3)
  run.items=[ruinObstacle('guardian',0,5,3)]
  ticks(run,40)
  assert.ok(!p.dead&&p.giant&&run.items.length===0)
  run.collect({kind:'hourglass'})
  run.step()
  assert.equal(p.scale,.5)
  for(const kind of ['feather','rune']) {
    run.collect({kind})
    ticks(run,120)
    assert.ok(p.y>=3.6)
    run.input('slide')
    ticks(run,75)
    assert.equal(p.y,0)
  }
  assert.deepEqual(new Set(p.artifacts),new Set(Object.keys(artifacts)))
})

test('双地图破盾追逐、心跳、冲刺加快脱离，不重复扣盾',()=>{
  for(const map of ['wuhan','ruins']) {
    const cues=[], run=new Run(kind=>cues.push(kind),{map})
    run.items=[ruinObstacle('guardian',0,1,4)]
    run.next=Infinity
    run.step()
    assert.ok(run.p.chase)
    run.p.energy=100
    run.input('dash')
    ticks(run,220)
    assert.ok(run.p.distance<60&&!run.p.chase)
    assert.ok(cues.includes('heartbeat')&&cues.includes('escape'))
    assert.equal(run.p.hits,1)
  }
})

test('旧档兼容、双榜隔离、图鉴去重、跨日同种子重刷与跨零点结算',()=>{
  let raw=JSON.stringify({score:950,distance:77,biomes:[-1,7,7,8],relics:null,ruinsStart:9,artifacts:['fake']})
  const storage={getItem:()=>raw,setItem:(_,s)=>{raw=s}}
  const today=new Date(2026,4,1), tomorrow=new Date(2026,4,2)
  const meta=new Meta(storage,today), profile=meta.data
  assert.deepEqual(profile.biomes,[7])
  assert.equal(profile.map,'wuhan')
  assert.equal(profile.ruinsStart,0)
  const city=new Run(undefined,meta.begin(today))
  city.collect({kind:'bowl'})
  meta.settle(city.p,today)
  meta.selectRoute('map','ruins')
  meta.selectRoute('ruinsStart','4')
  profile.game='daily'
  const first=new Run(undefined,meta.begin(today,3))
  const next=new Run(undefined,meta.begin(today,400))
  assert.deepEqual(first.items,next.items)
  assert.equal(first.p.area,dailyStart(dailySeed(profile.day.id)))
  first.collect({kind:'fragment',biome:3})
  first.collect({kind:'fragment',biome:3})
  first.collect({kind:'feather'})
  Object.assign(first.p,{score:312,distance:150})
  meta.settle(first.p,today)
  assert.equal(profile.day.ruinsBest,312)
  assert.ok(ghostHint(profile,next.p))
  const saved=new Meta(storage,today).data
  assert.equal(saved.ruinsStart,4)
  assert.equal(saved.ruinsBest,312)
  assert.equal(saved.ruinsDistance,150)
  assert.equal(saved.score,950)
  assert.equal(saved.top.length,1)
  assert.equal(saved.ruinsTop[0].map,'ruins')
  assert.equal(saved.ruinsWeekly.length,1)
  assert.deepEqual(saved.relics,[3])
  assert.deepEqual(saved.artifacts,['feather'])
  assert.deepEqual(saved.discovered,['bowl'])
  assert.ok(biomes[saved.biomes[0]])
  const later=new Run(undefined,meta.begin(tomorrow))
  assert.notEqual(later.p.seed,first.p.seed)
  assert.equal(ghostHint(profile,later.p),'')
  next.p.score=444
  meta.settle(next.p,tomorrow)
  assert.equal(profile.day.ruinsBest,undefined)
})

test('八区 Web Audio 独立节奏，追逐与机关音效使用有效音高',async()=>{
  const {AudioFX}=await import('../src/game/audio.js')
  const arrangements=new Set()
  for(let id=0;id<8;id++) {
    const audio=new AudioFX(), notes=[]
    audio.ctx={state:'running',currentTime:0}
    audio.voice=(a,b,d,v,type,delay=0)=>{
      assert.ok([a,b,d,v].every(n=>Number.isFinite(n)&&n>0)&&delay>=0)
      notes.push([a,b,d,type])
    }
    for(let i=0;i<64;i++) {
      audio.ctx.currentTime=audio.nextBeat
      audio.rhythm(27.8,5,id,true)
    }
    arrangements.add(JSON.stringify(notes))
    for(const key of ['arm','rumble','heartbeat','escape',...Object.keys(artifacts),'rune','fragment']) {
      const count=notes.length
      audio.play(key)
      assert.ok(notes.length>count)
    }
  }
  assert.equal(arrangements.size,8)
})

test('选赛道、任务及本地榜单可切换地图并展示探索进度',async()=>{
  const {modePanel,taskPanel,rankPanel}=await import('../src/game/panels.js')
  const meta=new Meta({getItem:()=>null,setItem(){}})
  meta.selectRoute('map','ruins')
  const p=meta.data
  assert.equal(modePanel(p).match(/data-do="ruinsStart"/g).length,8)
  assert.match(modePanel(p),/今日随机奇境挑战/)
  p.game='daily'
  assert.match(modePanel(p),/不限重试/)
  assert.match(taskPanel(p,'atlas'),/江城美食/)
  assert.match(rankPanel(p,'weekly'),/奇境探索度 0\/8/)
  meta.selectRoute('map','wuhan')
  assert.equal(p.game,'endless')
  assert.equal(modePanel(p).match(/data-do="startArea"/g).length,12)
})

test('断桥实际裁切跨块车道，奇境与武汉模型复用且不占新标牌',async()=>{
  const grad=()=>({addColorStop(){}})
  const ctx=new Proxy({createRadialGradient:grad,createLinearGradient:grad,getImageData:()=>({data:[]})},
    {get:(obj,key)=>obj[key]??(()=>{})})
  globalThis.document={createElement:()=>({getContext:()=>ctx})}
  try {
    const {Scene}=await import('three')
    const {Causeway,makePaving}=await import('../src/game/ruinsPaving.js')
    const {Props}=await import('../src/game/models.js')
    const {signStats}=await import('../src/game/textures.js')
    const {panorama,spectacle}=await import('../src/game/ruinsBiomes.js')
    const scene=new Scene(), props=new Props(scene), before=signStats()
    const gap=ruinObstacle('chasm',0,39,0)
    const tile=new Causeway(makePaving(0,{value:0}))
    assert.equal(tile.material.vertexColors,false)
    assert.ok(tile.receiveShadow)
    for(const start of [0,40]) {
      tile.setTile(start,[gap])
      const geo=tile.geometry, pos=geo.attributes.position
      for(let v=0;v<geo.drawRange.count;v++) assert.equal(geo.attributes.normal.getY(v),1)
      for(let i=0;i<geo.drawRange.count;i+=3) {
        const x=(pos.getX(i)+pos.getX(i+1)+pos.getX(i+2))/3
        if(Math.abs(x)>LANE/2) continue
        const zs=[0,1,2].map(j=>start-pos.getZ(i+j))
        assert.ok(Math.max(...zs)<=gap.z-gap.length+.0001||Math.min(...zs)>=gap.z+gap.length-.0001)
      }
      tile.setTile(start,[])
      assert.equal(geo.drawRange.count,3*8*6)
    }
    for(let id=0;id<8;id++) {
      const view=panorama(id), show=spectacle(id)
      assert.ok(view.children.length<=5)
      for(const move of show.moves) move(1,20)
      const items=Object.keys(hazards).map((kind,i)=>ruinObstacle(kind,0,6+i*6,id))
      for(const kind of [...Object.keys(artifacts),'rune','fragment','coin']) items.push({kind,biome:id,lane:0,y:1,z:5,pickup:true})
      props.update(items,0,1,0,null,false,true)
      const first=props.used.get(items[0])
      props.update([],0,1)
      props.update(items,0,2,0,null,false,true)
      assert.equal(props.used.get(items[0]),first)
    }
    for(let district=0;district<12;district++) {
      props.update(['low','taxi','barrier','bikes'].map((kind,i)=>({kind,district,lane:0,z:i*5,y:0,length:1})),0,0)
    }
    assert.deepEqual(signStats(),before)
    assert.equal(props.gold[0].visible,false)
    assert.ok(props.templates.sweeper&&props.templates.bamboo&&props.templates.bench)
  } finally {delete globalThis.document}
})

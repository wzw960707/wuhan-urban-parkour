import test from 'node:test'
import assert from 'node:assert/strict'
import { Scene, Vector3 } from 'three'
import { routeFor, areas, SECTION, TILE, themes, sectionAt, indoors } from '../src/game/route.js'
import { Run, STEP, paceAt, speedRatio } from '../src/game/run.js'
import { generateSection, restStart } from '../src/game/events.js'
import { updateEnvironment, expressZ } from '../src/game/environment.js'
import { modePanel } from '../src/game/panels.js'
import { Meta } from '../src/game/meta.js'
import { AudioFX } from '../src/game/audio.js'

test('十二站任意起点，五个合集轮转，终点保留最后一站',()=>{
  assert.equal(areas.length,12)
  assert.equal(SECTION,200)
  for(const [theme,{stops}] of Object.entries(themes)) for(const startArea of stops) {
    const route=routeFor(theme,startArea)
    assert.deepEqual(new Set(route),new Set(stops))
    assert.equal(route[0],startArea)
    const run=new Run(undefined,{theme,startArea,mode:'tour'}), p=run.p
    assert.deepEqual(p.route,route)
    assert.equal(p.finish,SECTION*route.length)
    assert.equal(sectionAt(p.finish,route),startArea)
    for(let i=0;i<route.length;i++) {
      assert.equal(sectionAt(SECTION*i-.01,route),route.at(i-1))
      p.distance=SECTION*i+.5
      run.step()
      assert.equal(p.area,route[i])
    }
    p.distance=p.finish-.01
    run.step()
    assert.ok(p.finished&&p.area===route.at(-1))
  }
})

test('v2 旧档迁移、越界回退及跨主题选站，三个模式共用选项',()=>{
  const raw={'wuhan-parkour-v2':JSON.stringify({score:312,level:'normal'})}
  const storage={getItem:k=>raw[k],setItem:(k,v)=>{raw[k]=v}}
  const meta=new Meta(storage)
  assert.equal(meta.data.theme,'all')
  assert.equal(meta.data.startArea,0)
  meta.selectRoute('theme','indoor')
  assert.equal(meta.data.startArea,4)
  meta.selectRoute('startArea','6')
  const saved=new Meta(storage)
  assert.equal(saved.data.score,312)
  for(const mode of ['endless','tour','timed']) {
    saved.data.game=mode
    const html=modePanel(saved.data)
    assert.equal(html.match(/data-do="startArea"/g).length,12)
    assert.equal(html.match(/data-do="theme"/g).length,5)
    assert.deepEqual(new Run(undefined,saved.begin()).p.route,[6,4,5])
  }
  saved.selectRoute('startArea','11')
  assert.equal(saved.data.theme,'all')
  assert.equal(saved.data.startArea,11)
  raw['wuhan-parkour-v2']=JSON.stringify({theme:'__proto__',startArea:23})
  assert.equal(new Meta(storage).data.startArea,0)
})

test('十二站各有独立编曲，无非法音高，列车与过山车信号只触发一次',()=>{
  const scores=new Set()
  for(let id=0;id<12;id++) {
    const audio=new AudioFX(), notes=[]
    audio.ctx={state:'running',currentTime:0}
    audio.voice=(a,b,duration,gain,type,delay=0)=>{
      assert.ok([a,b,duration,gain].every(n=>Number.isFinite(n)&&n>0)&&delay>=0)
      notes.push([a,b,duration,type])
    }
    for(let i=0;i<64;i++) {
      audio.ctx.currentTime=audio.nextBeat
      audio.rhythm(27.8,1,id)
    }
    scores.add(JSON.stringify(notes))
    if(![4,5,11].includes(id)) continue
    notes.length=0
    const p=new Run(undefined,{startArea:id}).p, signals=[]
    for(let m=0;m<SECTION;m++) {
      p.distance=m
      updateEnvironment(p,name=>{signals.push(name);audio.play(name)})
      if(id!==11&&p.signal) assert.ok(expressZ(id,m)>=-40&&expressZ(id,m)<7)
    }
    assert.deepEqual(signals,[id===4?'metro':id===5?'express':'coaster'])
    assert.ok(notes.length>0)
  }
  assert.equal(scores.size,12)
})

test('速度曲线与最坏相邻公交反应窗口，结束区保留三道补给',()=>{
  assert.equal(paceAt(0),15)
  assert.equal(paceAt(1e6),27.8)
  assert.equal(speedRatio(40),1)
  for(let d=1;d<=6000;d+=25) assert.ok(paceAt(d)>paceAt(d-1))
  for(let seed=0;seed<24;seed++) for(let n=1;n<25;n++) {
    const {objects}=generateSection(n*SECTION,0,seed,'extreme',true)
    const rows=[...new Set(objects.filter(o=>!o.pickup).map(o=>o.target))]
    for(let j=1;j<rows.length;j++) {
      const clear=rows[j]-rows[j-1]-2*(3.55+.27)/1.18
      assert.ok(clear/(27.8*1.09+4)>.59)
    }
    assert.ok(rows.at(-1)+3.82<n*SECTION+restStart)
  }
})

test('满速极限合约只变道，无盾、无飞行、无清障，保留 350ms 延迟',()=>{
  for(const source of ['keyboard','touch']) {
    const run=new Run(undefined,{seed:source==='keyboard'?77:937,level:'extreme',risk:true,startArea:9})
    const p=run.p
    p.gear.pace=1.09
    // Keep the actual pickup markers but suppress every protective effect.
    run.collect=item=>{ item.gone=true }
    p.shield=0
    let last=0, delay=0, count=0
    while(!p.dead&&p.distance<p.finish*2) {
      p.boost=1
      const hazard=run.items.find(o=>!o.pickup&&o.target>last)
      if(hazard&&hazard.target-p.distance<23) {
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
    assert.ok(count>80&&p.speed>34)
  }
})

test('完整模型共用图集，十二站和过渡块切换复用，室内追尾视线留空',async()=>{
  const gradient=()=>({addColorStop(){}})
  const ctx=new Proxy({createRadialGradient:gradient,createLinearGradient:gradient,getImageData:()=>({data:[]})},
    {get:(obj,key)=>obj[key]??(()=>{})})
  globalThis.document={createElement:()=>({getContext:()=>ctx})}
  try {
    const {Scenery}=await import('../src/game/scenes.js')
    const {Props,supplyGates,boardwalk}=await import('../src/game/models.js')
    const {RaceView}=await import('../src/game/raceView.js')
    const {roads,label,signStats}=await import('../src/game/textures.js')
    const {customsHouse,gate,yellowCrane,galaxy,train}=await import('../src/game/landmarks.js')
    const {bridgehead}=await import('../src/game/bridge.js')
    const {eventLights,finishLine}=await import('../src/game/zones.js')
    const scene=new Scene(), scenery=new Scenery(scene)
    new Props(scene)
    for(const make of [customsHouse,gate,yellowCrane,galaxy,train,bridgehead,finishLine,supplyGates,boardwalk]) make()
    const race=new RaceView(scene)
    const p=new Run(undefined,{ghost:{distance:60,trace:[[0,0],[16,1]]}}).p
    p.elapsed=.5
    race.update(p,false)
    assert.ok(race.ghost.visible&&race.ink.transparent&&race.arches[1].visible)
    assert.ok(race.ghost.position.x>0)
    p.distance=900
    race.update(p,false)
    assert.ok(race.arches[0].visible&&!race.arches[1].visible)
    race.update(p,true)
    assert.ok(!race.ghost.visible&&!race.arches.some(a=>a.visible))
    for(const id of ['rain','narrow','carnival']) eventLights(id)
    const {capacity,used}=signStats()
    assert.ok(used>48&&capacity-used>=12)
    const sample=label('武汉地铁','#093257','#befdff',true)
    assert.equal(sample,label('武汉地铁','#093257','#befdff',true))
    assert.equal(signStats().used,used)
    assert.ok(sample.x+sample.w<=1&&sample.y+sample.h<=1)
    assert.equal(new Set(roads.map(r=>r.map)).size,12)
    const route=routeFor('all',4)
    for(let i=0;i<=12;i++) {
      const d=i*SECTION,id=sectionAt(d,route),index=d/TILE
      scenery.update(d,false,route,21)
      assert.deepEqual(scenery.accents.filter(a=>a.group.visible).map(a=>a.id),[2,7,11].filter(a=>a===id))
      const first=scenery.blocks.get(index)
      assert.equal(first.userData.type,id)
      assert.equal(scenery.blocks.size,5)
      assert.equal(scenery.shows.filter(s=>s.group.visible).length,Number(id>=4))
      assert.ok(first.children.length<=(id<4?10:7),areas[id]+" draws "+first.children.length)
      if(indoors(id)) {
        const v=new Vector3()
        let roof=false
        for(const mesh of first.children) {
          if(mesh.material.transparent) continue // light shafts and halos
          const position=mesh.geometry.attributes.position
          for(let j=0;j<position.count;j++) {
            v.fromBufferAttribute(position,j)
            if(Math.abs(v.x)<3.2&&v.y>0.2) {
              assert.ok(v.y>6.65,'ceiling at '+v.y)
              roof=true
            }
          }
        }
        assert.ok(roof)
      }
      scenery.update(d+restStart,false,route,23)
      assert.equal(scenery.signs.findIndex(sign=>sign.visible),sectionAt(d+SECTION,route))
      assert.equal(scenery.blocks.get(index+4).userData.type,indoors(id)?13:12)
      assert.equal(scenery.blocks.get(index+5).userData.type,sectionAt(d+SECTION,route))
    }
    scenery.update(0,false,routeFor('nature',9),0)
    assert.equal(scenery.blocks.get(0).userData.type,9)
    assert.equal(signStats().used,used)
  } finally { delete globalThis.document }
})

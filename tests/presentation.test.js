import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { Run, STEP } from '../src/game/run.js'
import { Meta } from '../src/game/meta.js'
import { Coach, nextLesson, lessons } from '../src/game/coaching.js'
import { briefNotice } from '../src/game/readouts.js'
import { VFX3D, PoseTrail } from '../src/game/vfx3d.js'
import { rushStrength } from '../src/game/display.js'
import { AudioFX, impulse } from '../src/game/audio.js'
import { HeroAssets, runnerParts, slots } from '../src/game/heroAssets.js'
import { ChaseLens } from '../src/game/camera.js'
import { Highlights, poster } from '../src/game/poster.js'

function storage(value={}) {
  const data=new Map([['wuhan-parkour-v2',JSON.stringify(value)]])
  return {getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)}
}

test('150 米前只教基础动作，首次四字提示独立存档，练习不修改旧档',()=>{
  const db=storage({wallet:550,score:212,ruinsTutorial:{hammer:true},lessons:{rail:'invalid'}})
  const meta=new Meta(db), coach=new Coach(), {p}=new Run()
  assert.equal(meta.data.score,212)
  assert.deepEqual(meta.data.lessons,{hammer:true})
  for(const text of Object.values(lessons)) assert.equal([...text].length,4)
  Object.assign(p,{distance:149.999,energy:100,gate:180,gong:true})
  coach.prompt(p,null,meta)
  assert.equal(coach.text,'')
  p.distance=150
  coach.prompt(p,null,meta)
  assert.equal(coach.text,'下滑鸣锣')
  const rates=Array.from({length:60},()=>coach.tick(.01))
  assert.ok(Math.min(...rates)>.3&&Math.min(...rates)<.5)
  assert.equal(rates[43],1)
  assert.equal(coach.text,'')
  const restored=new Meta(db)
  assert.equal(restored.data.lessons.gong,true)
  assert.equal(restored.showLesson('gong'),false)
  assert.equal(restored.showLesson('constructor'),false)
  Object.assign(p,{practice:true,lessons:{...restored.data.lessons}})
  coach.reset()
  coach.prompt(p,null,restored)
  assert.equal(coach.text,'三选流派')
  assert.equal(p.lessons.gate,true)
  assert.equal(new Meta(db).data.lessons.gate,undefined)
})

test('机关根据当前危险和可操作窗口触发，跨图互不误报',()=>{
  const {p}=new Run()
  p.distance=154
  for(const [kind,fields] of Object.entries({
    meal:{lastDish:'bowl',lastBite:0},rail:{area:1},perfect:{distance:163,jumps:1},
    gate:{gate:188},gong:{gong:true},dash:{energy:100},finisher:{dash:.5}
  })) {
    const active={...p,...fields}
    assert.equal(nextLesson(active,null,{}),kind)
    assert.equal(nextLesson(active,null,{[kind]:true}),undefined)
    assert.equal(nextLesson(active,{kind:'bus'},{}),undefined)
  }
  for(const kind of ['chasm','spikes','hammer']) {
    assert.equal(nextLesson(p,{kind},{}),undefined)
    assert.equal(nextLesson({...p,ruins:true},{kind},{}),kind)
    assert.equal(nextLesson({...p,ruins:true},{kind},{[kind]:true}),undefined)
  }
  assert.equal(briefNotice('tier','复杂连击文字'),'')
  assert.equal(briefNotice('gate','血怒连击 · 倍率翻倍'),'血怒连击')
  const run=new Run()
  for(let i=0;i<120;i++) run.step()
  assert.ok(Math.abs(run.p.elapsed-120*STEP)<1e-8)
})

test('3D 实例使用固定容量，材质与几何复用，碎片、水花、叶片和震波可回收',()=>{
  const fx=new VFX3D(), {p}=new Run()
  const pool=fx.pool.length
  for(const event of ['hit','surf','leafCatch','wave','smash']) fx.burst(event,p)
  fx.update(p,.016)
  const resources=fx.meshes.map(m=>[m.geometry,m.material])
  for(const mesh of fx.meshes) {
    assert.ok(mesh.isInstancedMesh&&mesh.material.depthTest&&mesh.material.isMeshStandardMaterial)
    assert.ok(mesh.count>0&&mesh.count<=mesh.instanceMatrix.count)
    assert.ok(mesh.instanceMatrix.array.every(Number.isFinite))
  }
  for(let i=0;i<70;i++) fx.burst('smash',p)
  assert.equal(fx.particles.length,pool)
  assert.equal(fx.rings.length,10)
  fx.update(p,1)
  assert.equal(fx.pool.length,pool)
  assert.equal(fx.spares.length,10)
  fx.meshes.forEach((mesh,i)=>{
    assert.ok(!mesh.visible&&mesh.count===0)
    assert.equal(mesh.geometry,resources[i][0])
    assert.equal(mesh.material,resources[i][1])
  })
})

test('闪避缓存三帧真实姿态，隐藏部件不复制，渐隐后清空显示',()=>{
  const root=new T.Group()
  root.add(new T.Mesh(new T.BoxGeometry()),new T.Mesh(new T.SphereGeometry()))
  root.children[1].visible=false
  const trail=new PoseTrail(root),{p}=new Run()
  for(let i=0;i<3;i++) {
    p.x=root.position.x=i*.52
    root.children[0].rotation.x=.32*i
    root.updateMatrixWorld()
    p.time=i*.04
    p.distance=12+i*.62
    p.dodges=Number(i===2)
    trail.update(p,.04)
  }
  const mesh=trail.parts[0].mesh
  assert.ok(trail.group.visible)
  assert.equal(mesh.count,3)
  assert.equal(trail.parts[1].mesh.count,0)
  const m=new T.Matrix4()
  mesh.getMatrixAt(0,m)
  assert.ok(Math.abs(m.elements[12]-p.x)<1e-6&&m.elements[14]>0)
  mesh.getMatrixAt(2,m)
  assert.equal(m.elements[12],0)
  const opacity=trail.material.opacity
  trail.update(p,.15)
  assert.ok(trail.material.opacity<opacity)
  trail.update(p,.2)
  assert.ok(!trail.group.visible)
})

test('边缘后期只在加速或震波时渐强，流畅和菜单立即关闭',()=>{
  const {p}=new Run()
  assert.equal(rushStrength(0,p,.1,'high'),0)
  for(const key of ['dash','boost','wave','giant']) {
    const strength=rushStrength(0,{...p,[key]:1},.04,'cinema')
    assert.ok(strength>0&&strength<1)
    assert.ok(rushStrength(strength,p,.04,'high')<strength)
    assert.equal(rushStrength(strength,{...p,[key]:1},.04,'smooth'),0)
    assert.equal(rushStrength(strength,null,.04,'high'),0)
  }
})

test('双声道脉冲响应有预延迟与衰减，地铁、车站、露天切换不依赖配乐音量',()=>{
  let seed=17
  const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const ctx={sampleRate:24000,currentTime:0,createBuffer(ch,size){
    const data=Array.from({length:ch},()=>new Float32Array(size))
    return {length:size,getChannelData:i=>data[i]}
  }}
  const hall=impulse(ctx,true,rng),street=impulse(ctx,false,rng)
  assert.ok(hall.length>street.length*3)
  for(const buffer of [hall,street]) {
    const a=buffer.getChannelData(0), b=buffer.getChannelData(1)
    assert.equal(a[0],0)
    assert.ok(a.some((v,i)=>v!==b[i]))
    const energy=x=>x.reduce((sum,v)=>sum+v*v,0)
    assert.ok(energy(a.slice(0,a.length/2))>energy(a.slice(a.length/2))*8)
  }
  const fx=new AudioFX(), levels=[[],[]]
  fx.ctx=ctx
  fx.bgm=0
  fx.returns=levels.map(list=>({gain:{setTargetAtTime:v=>list.push(v)}}))
  for(const area of [4,6,5,7]) fx.rhythm(15,1,area,false)
  assert.deepEqual(levels[1],[.27,.37,0])
  assert.equal(levels[0].at(-1),.085)
})

test('鸣锣、破障、冲刺终结、撞击均有低频下潜，密集触发衰减且可静音',()=>{
  const fx=new AudioFX(), notes=[]
  fx.ctx={currentTime:1}
  fx.voice=(from,to,d,gain,type)=>{if(type==='sub') notes.push({from,to,d,gain})}
  for(const name of ['wave','smash','finisher','crash']) fx.play(name)
  assert.equal(notes.length,4)
  assert.ok(notes.every(n=>n.from>100&&n.to<40&&n.d>.3))
  assert.ok(notes[0].gain>notes[1].gain)
  fx.muted=true
  fx.play('wave')
  assert.equal(notes.length,4)
})

test('可选模型按槽位验证、复用几何、独立变换，损坏模型回退',async t=>{
  const registry=new HeroAssets()
  const root=new T.Group().add(new T.Mesh(new T.BoxGeometry()))
  assert.throws(()=>registry.register('dummy',root))
  assert.throws(()=>registry.register('bus',new T.Group()))
  assert.throws(()=>registry.register('runner',root))
  t.mock.method(console,'warn',()=>{})
  await registry.load({taxi:'car',bus:'bad'},async name=>{
    if(name==='bad') throw Error('读取失败')
    return root
  })
  const a=registry.model('taxi'), b=registry.model('taxi')
  assert.notEqual(a.children[0],b.children[0])
  assert.equal(a.children[0].children[0].geometry,b.children[0].children[0].geometry)
  assert.equal(registry.model('bus',()=>root),root)
  assert.equal(slots.length,7)
  const outfit=new T.Group()
  for(const name of runnerParts) {
    const mesh=root.children[0].clone()
    mesh.name=name
    outfit.add(mesh)
  }
  registry.register('runner',outfit)
  const joint=()=>root.clone()
  const runner={head:joint(),outfits:{runner:{group:joint(),arms:[1,2].map(()=>({upper:joint(),lower:joint()}))}},
    legs:[1,2].map(()=>({hip:joint(),knee:joint(),ankle:joint()}))}
  const use=registry.bindRunner(runner)
  use(true)
  assert.equal(runner.head.children[0].visible,false)
  assert.equal(runner.legs[1].ankle.children[1].name,'FootR')
  use(false)
  assert.equal(runner.head.children[0].visible,true)
  assert.equal(runner.head.children[1].visible,false)
})

test('桥面、东湖、穿门、栈道、滑轨和冲刺带来有限且可逆的镜头变化',()=>{
  const base={...new Run().p,distance:73}
  for(const fields of [{area:1},{area:7},{distance:188,gate:188},{distance:200},{floor:2.7},{grinding:true},{dash:3}]) {
    const lens=new ChaseLens()
    lens.update({...base,...fields},.016)
    const first=lens.pull
    lens.update({...base,...fields},.4)
    assert.ok(first>0&&first<lens.pull&&lens.pull<=1.38)
    assert.ok(lens.fov>0&&lens.fov<5&&Math.abs(lens.pitch)<.05)
    lens.update(base,3)
    assert.ok(lens.pull<.001)
    lens.update({...base,...fields},.1,true)
    assert.equal(lens.pull,0)
  }
  const lens=new ChaseLens()
  lens.update({...base,area:1,ruins:true},.5)
  assert.equal(lens.pull,0)
})

test('帧末只抓优先级最高的事件，缩放裁切、异常与黑帧回退均保留可导出的海报',t=>{
  const shots=new Highlights(), {p}=new Run()
  const source={width:2160,height:1440}, copies=[], labels=[]
  let broken=false,blank=false
  const c=new Proxy({
    drawImage(...args){if(broken) throw Error('context lost');copies.push(args)},
    getImageData:()=>({data:Uint8Array.of(blank?0:84,0,0,255)}),
    createLinearGradient:()=>({addColorStop(){}}),fillText:text=>labels.push(text)
  },{get:(o,k)=>o[k]??(()=>{})})
  globalThis.document={createElement:()=>({getContext:()=>c})}
  t.after(()=>{delete globalThis.document})
  p.distance=123.6
  assert.ok(shots.check(p))
  shots.offer('gate')
  shots.offer('meal')
  shots.capture(p,source)
  assert.equal(p.highlight.label,'流派契约')
  assert.equal(p.highlight.image.width,1080)
  assert.equal(p.highlight.distance,123)
  assert.equal(copies.filter(a=>a[0]===source).length,1)
  assert.ok(!shots.check(p))
  const shot=p.highlight
  broken=true
  shots.offer('dodge')
  shots.capture(p,source)
  assert.equal(p.highlight,shot)
  assert.equal(poster(p).height,1440)
  assert.ok(!labels.includes(shot.label))
  broken=false
  poster(p)
  assert.ok(labels.includes(shot.label))
  assert.equal(copies.at(-1)[0],shot.image)
  shots.reset(25)
  const other=new Run().p
  other.score=26
  assert.ok(shots.check(other))
  blank=true
  shots.capture(other,source)
  assert.equal(other.highlight,undefined)
  assert.equal(poster(other).width,1080)
})

test('GLTFLoader 从同源内存响应解析完整 GLB，默认空清单和外域地址不发请求',async t=>{
  // A real triangle encoded in memory exercises the loader without shipping an asset.
  const mesh={asset:{version:'2.0'},scene:0,scenes:[{nodes:[0]}],nodes:[{mesh:0}],
    meshes:[{primitives:[{attributes:{POSITION:0}}]}],buffers:[{byteLength:36}],
    bufferViews:[{buffer:0,byteLength:36}],accessors:[{bufferView:0,componentType:5126,
      count:3,type:'VEC3',min:[0,0,0],max:[1,1,0]}]}
  const json=JSON.stringify(mesh)
  const data=Buffer.from(json.padEnd(Math.ceil(json.length/4)*4))
  const bytes=Buffer.alloc(28+data.length+36)
  ;[0x46546c67,2,bytes.length,data.length,0x4e4f534a].forEach((n,i)=>bytes.writeUInt32LE(n,i*4))
  data.copy(bytes,20)
  bytes.writeUInt32LE(36,20+data.length)
  bytes.writeUInt32LE(0x004e4942,24+data.length)
  bytes.writeFloatLE(1,28+data.length+12)
  bytes.writeFloatLE(1,28+data.length+28)
  globalThis.document={baseURI:'https://park.test/sub/'}
  globalThis.location={origin:'https://park.test'}
  t.after(()=>{delete globalThis.document;delete globalThis.location})
  const fetch=t.mock.method(globalThis,'fetch',async()=>new Response(bytes))
  t.mock.method(console,'warn',()=>{})
  const registry=new HeroAssets()
  await registry.load({})
  await registry.load({taxi:'https://other.test/model.glb'})
  assert.equal(fetch.mock.callCount(),0)
  await registry.load({bus:'bus.glb'})
  assert.equal(fetch.mock.calls[0].arguments[0].href,'https://park.test/sub/bus.glb')
  assert.equal(registry.model('bus').children[0].children[0].geometry.attributes.position.count,3)
})

test('四处地标与两款车辆包含真实法线、有限顶点和合批预算，接触遮蔽写入顶点色',async t=>{
  const ctx=new Proxy({createRadialGradient:()=>({addColorStop(){}}),createLinearGradient:()=>({addColorStop(){}}),
    getImageData:()=>({data:[]})},{get:(o,k)=>o[k]??(()=>{})})
  globalThis.document={createElement:()=>({getContext:()=>ctx})}
  t.after(()=>{delete globalThis.document})
  const {customsHouse,yellowCrane,galaxy}=await import('../src/game/landmarks.js')
  const {bridgehead}=await import('../src/game/bridge.js')
  const {Props}=await import('../src/game/models.js')
  const {streetModel}=await import('../src/game/cityProps.js')
  const {Kit,contactShade}=await import('../src/game/geometry.js')
  const props=new Props(new T.Scene())
  const models=[customsHouse(),bridgehead(),yellowCrane(),galaxy(),streetModel('tourBus'),props.templates.taxi]
  const stats=[]
  for(const [i,model] of models.entries()) {
    let triangles=0,batches=0
    model.traverse(node=>{
      if(!node.isMesh) return
      batches++
      triangles+=node.geometry.index.count/3
      for(const attr of ['position','normal','color']) assert.ok(node.geometry.attributes[attr].array.every(Number.isFinite))
    })
    stats.push([batches,triangles])
    assert.ok(batches<=(i===4?3:7)&&triangles>1000&&triangles<60000,JSON.stringify(stats))
  }
  const cube=new Kit().box(0,0,0,2,2,2,0xffffff).bake()
  contactShade(cube,[[1,1,1,1,1,1,.7]])
  const colors=cube.children[0].geometry.attributes.color
  assert.ok(colors.array.some(value=>value<.35)&&colors.array.some(value=>value===1))
  t.diagnostic(JSON.stringify(stats))
})

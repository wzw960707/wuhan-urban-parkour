import test from 'node:test'
import assert from 'node:assert/strict'
import { Scene } from 'three'
import { AudioFX } from '../src/game/audio.js'
import { trailColor } from '../src/game/effects.js'
import { Run } from '../src/game/run.js'
import { LANE } from '../src/game/route.js'

test('四站在基础倍率已有独特乐器，音乐与音效分别静音',()=>{
  const fx=new AudioFX(), voices=[]
  fx.ctx={currentTime:1,state:'running'}
  fx.music={}
  fx.voice=(a,b,duration,volume,type,delay,bus)=>voices.push({a,b,duration,type,delay,bus})
  for(let area=0;area<4;area++) {
    voices.length=0
    for(let i=0;i<16;i++) {
      fx.ctx.currentTime=fx.nextBeat
      fx.rhythm(14,1,area)
    }
    assert.equal(fx.beat,16)
    assert.ok(voices.every(v=>v.bus===fx.music&&v.delay>=0&&v.duration>0))
    if(area===0) assert.ok(voices.some(v=>v.type==='square'&&v.delay>0))
    if(area===1) assert.ok(voices.some(v=>v.type==='sine'&&v.b<80&&v.duration>1))
    if(area===2) assert.ok(voices.some(v=>v.type==='triangle'&&v.b===293.66))
    if(area===3) assert.ok(voices.some(v=>v.type==='sawtooth'))
  }
  fx.bgm=0;voices.length=0
  fx.ctx.currentTime+=1;fx.rhythm(20,4,0)
  assert.equal(voices.length,0)
  for(const name of ['ferry','windSoon','wind','train','doupi','plum','sesame','egg','duck','soup','meal',
    'streetSoon','steam','leaves','wet','neon','bassHit','boost','mini','gong','wave','kite']) {
    voices.length=0;fx.play(name)
    assert.ok(voices.length>0&&voices.every(v=>v.bus!==fx.music))
  }
  fx.sfx=0;voices.length=0;fx.play('train')
  assert.equal(voices.length,0)
})

test('脚步与尾迹按速度、冲刺起中末段切换颜色',()=>{
  const {p}=new Run()
  const colors=new Set()
  for(const speed of [12,18,22]) {
    p.speed=speed;colors.add(trailColor(p))
  }
  for(const dash of [p.gear.duration,2,0.42]) {
    p.dash=dash;colors.add(trailColor(p))
  }
  assert.equal(colors.size,6)
})

test('过早模型各不超过三个绘制批次，3D 浮标跟随车头，模型回池复用',async()=>{
  // Exercise real Three.js geometry without a browser canvas or GPU.
  const gradient=()=>({addColorStop(){}})
  const ctx=new Proxy({createRadialGradient:gradient,createLinearGradient:gradient,getImageData:()=>({data:[]})},
    {get:(obj,key)=>obj[key]??(()=>{})})
  globalThis.document={createElement:()=>({getContext:()=>ctx})}
  globalThis.innerHeight=720
  try {
    const {Props}=await import('../src/game/models.js')
    const props=new Props(new Scene())
    for(const kind of ['bowl','doupi','plum','egg','sesame','soup','duck','boost','mini','gong','kite']) {
      const meshes=[]
      props.templates[kind].traverse(node=>{if(node.isMesh) meshes.push(node)})
      assert.ok(meshes.length>0&&meshes.length<=3)
      assert.ok(meshes.every(mesh=>mesh.geometry.index.count>0))
    }
    assert.ok(props.templates.plum.children.some(m=>m.material.transparent&&m.material.opacity<0.5))
    const item={kind:'bus',lane:-1,z:18,y:0,length:3.55}
    const cake={kind:'doupi',lane:0,z:6,y:1.18,pickup:true}
    const cue={item,direction:'right',ready:false}
    props.update([item,cake],0,0,0,cue)
    const model=props.used.get(cake),sprite=props.cue
    assert.ok(sprite.visible&&sprite.isSprite&&sprite.material.opacity<1)
    assert.equal(sprite.position.x,-LANE)
    assert.ok(sprite.position.y>3.44&&sprite.position.z>item.length-item.z)
    const z=sprite.position.z,opacity=sprite.material.opacity
    item.z-=1;cue.ready=true
    props.update([item],1,1,0,cue)
    assert.equal(sprite.position.z,z+2)
    assert.ok(sprite.material.opacity>opacity)
    const other={...cake}
    props.update([other],2,2)
    assert.equal(props.cue.visible,false)
    assert.equal(props.used.get(other),model)
    assert.equal(props.coins.length,3)
  } finally {
    delete globalThis.document
    delete globalThis.innerHeight
  }
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { displaySettings, watchContext, sceneExposure, FrameMeter } from '../src/game/display.js'

test('帧间隔统计保留长帧、排除暂停，按最近 600 帧计算分位数',()=>{
  const meter=new FrameMeter('smooth')
  meter.frame(0)
  assert.equal(meter.summary(),null)
  for(let i=1;i<=99;i++) meter.frame(10*i)
  meter.frame(1200)
  assert.deepEqual(meter.summary(),{quality:'smooth',samples:100,fps:83.3,p50:10,p95:10,p99:10})
  meter.pause()
  meter.frame(10000)
  assert.equal(meter.summary().samples,100)
  for(let i=1;i<=600;i++) meter.frame(10000+i*20)
  assert.deepEqual(meter.summary(),{quality:'smooth',samples:600,fps:50,p50:20,p95:20,p99:20})
})

test('切档与横竖屏共用分辨率预算，流畅关闭辉光，电影档受像素总量约束',()=>{
  for(const [level,ratio] of [['smooth',1.08],['high',1.5],['cinema',1.85]]){
    const a=displaySettings(level,390,844,3)
    assert.equal(a.ratio,ratio)
    assert.equal(a.bloom===0,level==='smooth')
    assert.deepEqual(a,displaySettings(level,844,390,3))
    assert.ok(displaySettings(level,2560,1440,2).ratio**2*2560*1440<=2800001)
  }
  assert.equal(displaySettings('missing',360,640,1).quality,'high')
})

test('WebGL 中断阻止默认清除，暂停一次，恢复失败保持提示，重建成功后解除阻塞',()=>{
  const canvas=new EventTarget(),log=[]
  let fail=true
  const lost=watchContext(canvas,()=>log.push('pause'),()=>{
    if(fail) throw Error('no device')
    log.push('restore')
  },message=>log.push(message))
  const dispatch=type=>canvas.dispatchEvent(new Event('webglcontext'+type,{cancelable:true}))
  assert.equal(dispatch('lost'),false)
  dispatch('lost')
  assert.ok(lost())
  assert.equal(log.length,2)
  assert.match(log[1],/正在恢复/)
  dispatch('restored')
  assert.ok(lost())
  assert.match(log.at(-1),/刷新/)
  fail=false
  dispatch('restored')
  assert.equal(lost(),false)
  assert.deepEqual(log.slice(-2),['restore',''])
})

test('十二站和八区曝光连续，冰川与云岛减少高光过曝',()=>{
  for(const [map,count] of [['wuhan',12],['ruins',8]]){
    for(let i=0;i<count;i++){
      const next=(i+1)%count
      const a=sceneExposure(map,i,next,0),b=sceneExposure(map,i,next,1)
      assert.ok(a>.5&&a<1.2)
      assert.ok(Math.abs(b-sceneExposure(map,next,i,0))<1e-10)
      assert.ok(Math.abs((a+b)/2-sceneExposure(map,i,next,.5))<1e-10)
    }
  }
  assert.ok(sceneExposure('ruins',2,4,.5)<.7)
})

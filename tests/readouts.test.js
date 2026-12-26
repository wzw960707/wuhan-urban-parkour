import test from 'node:test'
import assert from 'node:assert/strict'
import { Run, STEP, approaching } from '../src/game/run.js'
import { ruinObstacle } from '../src/game/ruins.js'
import { compactCount, statusLine, ruinsPrompt, liveBuffs } from '../src/game/readouts.js'

test('小屏仪表保留保护与关键状态，暂停可查全部计时',()=>{
  const {p}=new Run()
  Object.assign(p,{egg:5.3,magnet:9,double:7,boost:.3,grace:.1,streak:20})
  assert.deepEqual(liveBuffs(p).map(b=>b.name),['保护','提速','暖胃','磁铁','双倍'])
  assert.deepEqual(liveBuffs(p).filter(b=>b.urgent).map(b=>b.key),['grace','boost'])
  assert.match(statusLine(p),/磁铁9s · 双倍7s · 20 连击/)
  assert.equal(compactCount(9999.9),'9999')
  assert.equal(compactCount(120500),'120500')
  assert.equal(compactCount(12345678),'1234.5万')
  assert.equal(compactCount(109999999),'1亿')
})

test('奇境提示先准备后行动，按首个行动时刻起跳或下滑可安全通过',()=>{
  for(const kind of ['chasm','drum','spikes','lintel']){
    const run=new Run(undefined,{map:'ruins'})
    const item=ruinObstacle(kind,0,35,1)
    run.items=[item]
    run.next=Infinity
    run.p.shield=0
    let prepared=false,acted=false
    for(let i=0;i<4/STEP&&!run.p.dead;i++){
      if(approaching(run.p,run.items)&&!acted){
        const hint=ruinsPrompt(run.p,item,run.items)
        if(!hint.ready) prepared=true
        else {
          run.input(kind==='lintel'?'slide':'jump')
          acted=true
        }
      }
      run.step()
    }
    assert.ok(prepared&&acted&&!run.p.dead,kind)
  }
  const {p}=new Run()
  const rock=ruinObstacle('boulder',0,12,1)
  assert.match(ruinsPrompt(p,rock,[rock,ruinObstacle('guardian',1,12,1)]).text,/左移/)
})

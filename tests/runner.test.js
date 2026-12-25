import test from 'node:test'
import assert from 'node:assert/strict'
import { Scene, Vector3 } from 'three'
import { Run } from '../src/game/run.js'

// Only the two shared glow maps need a canvas to build the real 3D rig.
test('工坊角色保留专属轮廓，两块板在腾空、翻转和滑铲时双脚贴板',async()=>{
  const ctx={createRadialGradient:()=>({addColorStop(){}}),fillRect(){}}
  globalThis.document={createElement:()=>({getContext:()=>ctx})}
  try {
    const {Runner}=await import('../src/game/runner.js')
    const scene=new Scene(), runner=new Runner(scene)
    const {p}=new Run()
    for(const hero of ['runner','guard','courier']) for(const board of ['shoes','wave','crane']) {
      Object.assign(p.gear,{hero,board,skin:'neon'})
      for(const phase of [
        {y:0,land:0,flip:0,slide:0,grace:0},
        {y:2,vy:4},{y:3,flip:0.27},{y:0,flip:0,land:1},{land:0,slide:0.7,grace:1.5}
      ]) {
        Object.assign(p,phase)
        runner.update(p,0.2)
        scene.updateMatrixWorld(true)
        assert.equal(runner.group.visible,true)
        assert.equal(runner.guard.visible,p.grace>0)
        assert.equal(runner.helmet.visible,hero==='guard')
        assert.equal(runner.satchel.visible,hero==='courier')
        assert.ok(runner.outfits.neon.group.visible)
        assert.equal(runner.boards.wave.visible,board==='wave')
        assert.equal(runner.boards.crane.visible,board==='crane')
        if(board==='shoes') continue
        for(const leg of runner.legs) {
          const sole=leg.ankle.localToWorld(new Vector3(0,-0.12,0))
          runner.boards[board].worldToLocal(sole)
          assert.ok(Math.abs(sole.y-0.19)<0.003,`sole height ${sole.y}`)
          assert.ok(Math.abs(sole.x)<0.2&&Math.abs(sole.z)<0.6)
        }
      }
    }
  } finally {
    delete globalThis.document
  }
})

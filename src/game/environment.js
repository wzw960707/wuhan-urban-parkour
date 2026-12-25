import { SECTION, mod, sectionAt } from './route.js'

// Non-blocking street scenes. Keep the warning channel clear of train
// approaches and bridge traffic, with at least 39 m before each effect.
export const streets=[
  {id:'steam',start:150,end:193,name:'过早蒸笼',hint:'雾里认橙灯'},
  {id:'wet',start:166,end:198,name:'洒水车过境',hint:'滑铲溅水回能'},
  {id:'leaves',start:86,end:148,name:'蛇山落叶',hint:'腾空摘叶加连击'},
  {id:'neon',start:172,end:200,name:'光谷音浪',hint:'亮拍吃币加分'}
]

export function updateStreet(run) {
  const p=run.p, offset=mod(p.distance,SECTION)
  const scene=streets[sectionAt(p.distance)]
  const active=offset>=scene.start&&offset<scene.end
  const preview=offset>=scene.start-39&&offset<scene.start
  if(preview&&!p.preview) run.emit('streetSoon')
  p.preview=preview?scene:null
  const id=active?scene.id:null
  if(id!==p.street) {
    p.street=id
    p.streetWon=false
    p.beat=-1
    if(id) run.emit(id)
  }
  p.onBeat=false
  if(!active) return
  if(id==='neon') {
    const phase=(offset-scene.start)/10
    if(Math.floor(phase)!==p.beat) {
      p.beat=Math.floor(phase)
      run.emit('bassHit')
    }
    p.onBeat=phase-p.beat<0.52
  }
  if(p.streetWon) return
  if(id==='wet'&&p.slide&&p.y<0.11) {
    p.streetWon=true
    const gain=run.charge(15)
    run.emit('surf',gain?`破浪滑铲 · 能量 +${gain}%`:'破浪滑铲 · 能量已满')
  }
  if(id==='leaves'&&p.y>1.5) {
    p.streetWon=true
    run.bonus(50,6)
    run.emit('leafCatch','接住金叶 · 连击 +6')
  }
}

// Share the exact train path with the renderer. Each train approaches
// from negative Z, passes on the left and then wraps out of view.
export const trainZ=plaza=>mod(plaza*1.74+39,153)-129
export const trainVisible=(plaza,z)=>plaza-z>6&&plaza-z<177

export function updateEnvironment(player,emit) {
  const area=sectionAt(player.distance), offset=mod(player.distance,SECTION)
  let signal=null
  if(area===1) {
    if(offset>=6&&offset<34) signal='ferry'
    // At least 42 m of warning, even with the fastest board and a dash.
    if(offset>=38&&offset<80) signal='windSoon'
    if(offset>=80&&offset<126) signal='wind'
  } else if(area===3) {
    const z=trainZ(offset)
    if(trainVisible(offset,z)&&z>=-74&&z<-12) signal='train'
  }
  if(signal===player.signal) return
  player.signal=signal
  const lap=Math.floor(player.distance/(4*SECTION))
  player.windDirection=signal==='wind'||signal==='windSoon'?((player.seed+lap)%2?1:-1):0
  if(signal) emit(signal)
}

// Change only the approach to the selected lane. No drift or new input
// cooldowns. Even upwind, keyboard steering clears a bus in under 70 ms.
export function steeringRate(player,delta) {
  if(player.egg) return player.steer
  if(player.street==='wet') return player.steer*0.88
  if(player.signal!=='wind') return player.steer
  return player.steer*(1+0.22*player.windDirection*Math.sign(delta))
}

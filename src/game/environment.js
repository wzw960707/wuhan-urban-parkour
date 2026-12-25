import { SECTION, mod, sectionAt } from './route.js'

const hints={steam:'雾里认橙灯',wet:'滑铲溅水回能',leaves:'腾空摘叶加连击',neon:'亮拍吃币加分'}
const street=(id,name,start,end)=>({id,name,start,end,hint:hints[id]})
export const streets=[
  street('steam','过早蒸笼',114,154),
  street('wet','洒水车过境',126,158),
  street('leaves','蛇山落叶',81,143),
  street('neon','光谷音浪',130,158),
  street('neon','站台节拍',130,158),
  street('steam','候车厅过早',114,154),
  street('leaves','鹤楼金叶',81,143),
  street('wet','东湖水花',100,132),
  street('leaves','竹林飞叶',81,143),
  street('leaves','草原金叶',97,159),
  street('wet','飞瀑水花',100,132),
  street('neon','庆典音浪',130,158)
]

export function updateStreet(run) {
  const p=run.p, offset=mod(p.distance,SECTION)
  const scene=streets[p.area]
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

// Renderer and sound cues use the same nose position. The plaza gets two
// shorter local trains, the platforms one long through train.
export const trainZ=plaza=>mod(plaza*1.98+34,138)-103
export const trainVisible=(plaza,z)=>plaza-z>6&&plaza-z<160
export const expressZ=(area,offset)=>area===4?offset*1.88-106:offset*2.32-132

export function updateEnvironment(player,emit) {
  const area=sectionAt(player.distance,player.route), offset=mod(player.distance,SECTION)
  let signal=null
  if(area===1||area===9) {
    if(area===1&&offset>=6&&offset<34) signal='ferry'
    if(offset>=38&&offset<80) signal='windSoon'
    if(offset>=80&&offset<115) signal='wind'
  } else if(area===3) {
    const z=trainZ(offset)
    if(trainVisible(offset,z)&&z>=-74&&z<-12) signal='train'
  } else if(area===4||area===5) {
    const z=expressZ(area,offset)
    if(z>=-40&&z<7) signal=area===4?'metro':'express'
  } else if(area===11&&offset>=38&&offset<66) signal='coaster'
  if(signal===player.signal) return
  player.signal=signal
  const lap=Math.floor(player.distance/(player.route.length*SECTION))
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

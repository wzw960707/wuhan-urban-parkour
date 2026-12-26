import { LANE, SECTION, mod } from './route.js'

export const railHeight=1.36
export const railOffset=.74
export const railEnd=196
export const railStart=p=>p.ruins?173:p.area===1||p.area===4?160:Infinity
export const rhythmPoint=p=>p.ruins?178:168
export const finishing=p=>p.dash>0&&p.dash<=.6+1e-9

export function finishDash(run) {
  const p=run.p, radius=p.finisher?36:18
  const count=run.clearAhead(radius)
  for(const item of run.items) {
    const dz=item.z-p.distance
    if(!item.gone&&item.kind==='coin'&&dz>=-1&&dz<=radius) {
      item.pulled=true
      run.collect(item)
    }
  }
  p.dash=0
  p.wave=.5
  run.bonus(70*count,count)
  run.emit('finisher','终结震波 · 清障 '+count+' 个')
}

export function railContact(p,z,y,previousY) {
  const offset=mod(z,SECTION)
  return offset>=railStart(p)&&offset<railEnd&&!p.plunge&&!p.slide&&
    previousY>railHeight&&y<=railHeight
}
export function updateGrind(run,dt,z) {
  const p=run.p
  if(mod(z,SECTION)>=railEnd) {
    p.grinding=false
    p.jumps=1
    p.vy=0
    run.emit('railExit','滑轨收尾 +80 分')
    p.score+=80
    return
  }
  p.score+=dt*90
  p.spark-=dt
  if(p.spark<=0) {
    p.spark=.09
    run.emit('spark')
  }
}
export function perfectLanding(run,z) {
  const p=run.p
  if(!p.plunge) return
  p.plunge=false
  if(Math.abs(mod(z,SECTION)-rhythmPoint(p))>1.65) return
  p.perfects++
  p.vy=12.5
  p.jumps=1
  p.slide=p.buffer=0
  p.buffLengths.boost=p.boost=Math.max(1.25,p.boost)
  if(p.echo) run.charge(30)
  run.emit('perfect','精准落地 · 弹射 +'+run.bonus(110,3))
}

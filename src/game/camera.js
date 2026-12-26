import { SECTION, mod } from './route.js'

const clamp=x=>Math.min(1,Math.max(0,x))
function ease(x) {
  const f=clamp(x)
  return f*f*(3-2*f)
}

// Distances are in metres. Use a spatial envelope for scenic reveals, so
// slowing the simulation or choosing a different start never skips a cut.
export class ChaseLens {
  constructor() { this.reset() }
  reset() { this.pull=this.rise=this.pitch=this.fov=0 }
  update(p,dt,reduced=false) {
    const z=mod(p.distance,SECTION)
    const open=ease(z/42)*ease((164-z)/46)
    const bridge=!p.ruins&&p.area===1?open:0
    const lake=!p.ruins&&p.area===7?open*(.8-.2*Math.cos(z*.075)):0
    const high=clamp(p.floor/2.2), rail=p.grinding?1:0
    const sprint=p.dash||p.giant?1:p.boost?.45:0
    const portal=p.gate?ease(1-Math.abs(p.distance-p.gate)/20):0
    const crossing=p.distance>SECTION-20?ease(1-Math.min(z,SECTION-z)/19):0
    const gate=Math.max(portal,crossing)
    const factor=reduced?0:1-Math.exp(-dt*(gate>.08?8:4.2))
    if(reduced) { this.reset();return }
    const follow=(current,target)=>current+(target-current)*factor
    this.pull=follow(this.pull,Math.min(1.38,bridge*.86+lake*.61+high*.29+rail*.35+sprint*.39+gate*.63))
    this.rise=follow(this.rise,bridge*.41+lake*.23+high*.14+rail*.17+gate*.09)
    this.pitch=follow(this.pitch,bridge*.022+lake*.014-high*.026-rail*.018+gate*.024-sprint*.009)
    this.fov=follow(this.fov,Math.min(4.8,bridge*2.6+lake*1.95+high*.77+gate*3.4+rail*1.28+sprint*.9))
  }
}

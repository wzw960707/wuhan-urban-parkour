export const keyMap={
  ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',
  ArrowUp:'jump',KeyW:'jump',Space:'jump',ArrowDown:'slide',KeyS:'slide',
  ShiftLeft:'slide',ShiftRight:'slide',KeyE:'dash',KeyF:'active'
}

export const controls={
  keyboard:{turn:0.14,steer:14,slide:0.25},
  touch:{turn:0.12,steer:17,slide:0.32,horizontal:0.08,vertical:0.06}
}

// Let the browser toggle native disclosures. Space still jumps while
// running, even if the previous pointer action focused a HUD button.
export function nativeActivation(target,key,state) {
  if(key!=='Enter'&&key!=='Space') return false
  return !!target.closest?.('summary')||
    (key==='Enter'||state!=='playing')&&!!target.closest?.('button:focus-visible')
}

export function swipeDirection(dx,dy,width,height,config=controls.touch) {
  const horizontal=Math.abs(dx), vertical=Math.abs(dy)
  if(horizontal>vertical*1.15&&horizontal>=Math.min(48,width*config.horizontal)) return dx<0?'left':'right'
  if(vertical>horizontal*1.15&&vertical>=Math.min(50,height*config.vertical)) return dy<0?'jump':'slide'
  return null
}

const wheelThreshold={horizontal:8,vertical:8}

// Events from a trackpad arrive in short bursts, often in lines rather than
// pixels. A direction reversal is a new gesture even inside the quiet window.
export class WheelGesture {
  reset() {
    this.until=0
    this.x=this.y=0
    this.direction=null
  }
  constructor() { this.reset() }
  move(x,y,now) {
    const dominant=Math.abs(x)>Math.abs(y)?(x<0?'left':'right'):(y<0?'jump':'slide')
    if(now>this.until||(this.direction&&dominant!==this.direction&&Math.max(Math.abs(x),Math.abs(y))>=8)) this.reset()
    this.until=now+110
    if(this.direction) return null
    this.x+=x
    this.y+=y
    this.direction=swipeDirection(this.x,this.y,1,1,wheelThreshold)
    return this.direction
  }
}

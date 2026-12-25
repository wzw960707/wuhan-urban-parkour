export const controls={
  keyboard:{turn:0.14,steer:14,slide:0.25},
  touch:{turn:0.12,steer:17,slide:0.32,horizontal:0.08,vertical:0.06}
}

export function swipeDirection(dx,dy,width,height,config=controls.touch) {
  const horizontal=Math.abs(dx), vertical=Math.abs(dy)
  if(horizontal>vertical*1.15&&horizontal>=width*config.horizontal) return dx<0?'left':'right'
  if(vertical>horizontal*1.15&&vertical>=height*config.vertical) return dy<0?'jump':'slide'
  return null
}

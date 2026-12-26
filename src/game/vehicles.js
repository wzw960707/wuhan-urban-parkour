import * as T from 'three'
import { PI, light, paintedMetal } from './geometry.js'

// A side elevation swept across the chassis. Bevels catch moving highlights
// at the belt line and windscreen without separate trim draw calls.
export function body(k,outline,width,radius,color,material=paintedMetal) {
  const shape=new T.Shape(outline.map(([z,y])=>new T.Vector2(-z,y)))
  const shell=new T.ExtrudeGeometry(shape,{depth:width-2*radius,bevelSize:radius,
    bevelThickness:radius,bevelSegments:2,curveSegments:4})
  k.shape(shell,-width/2+radius,0,0,1,1,1,color,material,0,PI/2)
}

export function wheel(k,x,z,r) {
  const side=Math.sign(x), chrome=0xc8d4dc
  k.tube(x,r,z,r,r,.143,0x101726,undefined,18,0,0,PI/2)
  k.tube(x+side*.078,r,z,r*.654,r*.654,.035,chrome,undefined,16,0,0,PI/2)
  k.tube(x+side*.101,r,z,r*.53,r*.53,.022,0x283347,undefined,12,0,0,PI/2)
  for(let i=0;i<6;i++) {
    const a=i*PI/3
    k.box(x+side*.116,r+r*.32*Math.cos(a),z+r*.32*Math.sin(a),.016,r*.49,.048,chrome,undefined,a)
  }
  k.tube(x+side*.125,r,z,.085,.085,.025,0xe9af60,undefined,8,0,0,PI/2)
}

export function fascia(k,z,y,width) {
  k.box(0,y,z,1.04,.287,.06,0x132137)
  for(let i=-1;i<=1;i++) k.box(0,y+.084*i,z+.032,.965,.023,.025,0x9daab5)
  k.box(0,y-.212,z+.021,.429,.13,.038,0xffae21)
  for(const s of [-1,1]) {
    k.box(s*width,y,z,.448,.226,.071,0x1b2b41)
    k.box(s*width,y+.073,z+.041,.433,.032,.027,0xd5f8ff,light)
    for(let i=0;i<2;i++) k.tube(s*(width-.093+i*.163),y-.022,z+.052,.064,.073,.035,0xffefaf,light,10,PI/2)
    k.box(s*(width+.19),y-.03,z+.04,.036,.132,.026,0xff7927,light)
  }
}

import { Kit, PI, light, random, shade } from './geometry.js'
import { label } from './textures.js'
import { fence } from './parks.js'

const black=0x1d2033, ivory=0xfff8e9, green=0x286942, wood=0x88513b
const sides=[-1,1]

function pandaFace(k,x,y,z,r) {
  k.ball(x,y,z,1.09*r,.94*r,.86*r,ivory,undefined,2)
  for(const s of sides) {
    k.ball(x+s*.77*r,y+r*.81,z,.38*r,.38*r,.26*r,black,undefined,1)
    k.ball(x+s*.44*r,y,z+.73*r,.26*r,.37*r,.16*r,black,undefined,1,0,s*.43,-s*.58)
    k.ball(x+s*.39*r,y+.074*r,z+.9*r,.068*r,.076*r,.059*r,ivory,light,1)
    k.ball(x+s*.68*r,y-.21*r,z+.61*r,.14*r,.061*r,.071*r,0xffa4a1,light,1)
  }
  k.ball(x,y-.27*r,z+.8*r,.41*r,.31*r,.21*r,ivory,undefined,1)
  k.ball(x,y-.21*r,z+1.024*r,.15*r,.094*r,.058*r,black,undefined,1)
}

function panda() {
  const k=new Kit()
  k.ball(0,1.35,0,1.35,1.42,1.1,black,undefined,2)
  k.ball(0,1.11,.33,1.23,1.21,1.03,ivory,undefined,2)
  pandaFace(k,0,2.82,.13,1.3)
  for(const s of sides) k.ball(s*.94,.65,.94,.57,.72,.64,black,undefined,1)
  k.ball(-1.12,1.65,.62,.42,.84,.46,black,undefined,1,0,0,.46)
  k.beam([-1.51,1,.95],[-2.24,3.48,.77],.13,.15,0x83c134)
  k.ball(-2.06,3.4,.8,.49,.13,.13,green,undefined,1,0,0,.41)
  const body=k.bake()
  k.ball(.35,.53,0,.42,.98,.46,black,undefined,1,0,0,-.44)
  k.ball(.62,1.09,.39,.19,.21,.075,0xf69a99,light,1)
  const hand=k.bake()
  hand.position.set(1.14,1.73,.36)
  body.add(hand)
  return {body,hand}
}

function giraffe(k,x,z) {
  const honey=0xffbf3c, spots=0x91472d
  k.ball(x,3.33,z,1.48,1.22,2.01,honey,undefined,1)
  for(const s of sides) for(const f of sides) {
    k.tube(x+s*.67,1.68,z+f*1.12,.31,.18,3.36,honey,undefined,7)
    k.tube(x+s*.67,.24,z+f*1.12,.22,.26,.48,spots,undefined,7)
  }
  k.beam([x,3.4,z+.75],[x-1.61,7.42,z+1.22],.91,.97,honey,undefined,true)
  for(let i=0;i<6;i++) {
    k.ball(x-.32-i*.23,3.71+i*.64,z+1.27+i*.069,.31,.27,.19,spots)
    k.ball(x-1.15,3.52-i%2*.57,z-1.1+i*.43,.41,.26,.24,spots)
  }
  x-=1.62;z+=1.31
  k.ball(x,7.42,z,.96,1,1.1,honey,undefined,2)
  k.ball(x,7.09,z+.84,.91,.56,.64,0xffdd9e,undefined,1)
  for(const s of sides) {
    k.tube(x+s*.35,8.53,z,.12,.17,.83,spots)
    k.ball(x+s*.35,8.95,z,.22,.21,.22,spots,undefined,1)
    k.ball(x+s*.94,7.99,z,.53,.22,.27,honey,undefined,1,0,0,s*.51)
    k.ball(x+s*.58,7.61,z+.72,.16,.21,.16,black,undefined,1)
    k.ball(x+s*.28,7.23,z+1.4,.092,.072,.062,spots)
  }
}

function flamingo(k,x,z) {
  const pink=0xff648a
  k.ball(x,1.52,z,.86,.49,.42,pink,undefined,1)
  k.ball(x-.15,1.62,z+.18,.66,.31,.29,0xffb1a7,undefined,1)
  k.tube(x,.71,z,.041,.03,1.5,pink)
  k.beam([x+.5,1.61,z],[x+.28,2.32,z],.16,.18,pink)
  k.beam([x+.28,2.32,z],[x+.77,2.7,z],.18,.19,pink)
  k.ball(x+.84,2.68,z,.29,.28,.27,pink,undefined,1)
  k.ball(x+.91,2.77,z+.22,.048,.055,.054,black)
  k.ball(x+1.16,2.55,z,.28,.14,.11,black,undefined,1,0,0,-.74)
}

export function zoo(k,variant) {
  const rand=random(1201+variant)
  k.box(0,-.25,-20,86,.45,40,0x6fb553)
  for(const s of sides) {
    fence(k,s*5.09,.86)
    for(let j=0;j<38;j++) {
      const x=s*(12+rand()*5), h=5.3+rand()*9, z=-rand()*40
      k.tube(x,h/2,z,.086,.17,h,j%2?0x74a734:green,undefined,6)
      for(let i=1;i<5;i++) k.tube(x,h*i/5,z,.18,.19,.091,0xb6d667,undefined,5)
      for(let i=0;i<5;i++) k.ball(x+rand()*2-1,h+rand()-.5,z+rand()*2-1,1.67,.44,.77,
        i%2?0x49954d:green,undefined,0,0,rand()*PI,rand()-.5)
    }
    for(let j=0;j<5;j++) {
      const z=-4-8*j
      k.ball(s*23,2,z,8,7+rand()*5,9,green,undefined,1)
      k.panel(s*5,.014,z,3,7,shade,0x282c27,0,-PI/2)
      for(let i=0;i<9;i++) k.ball(s*6.62,.43,z,1.66,.29,.43,i%2?green:0x9abc37,undefined,0,0,i*.74,i*.28)
    }
    k.box(s*5.8,2,-2,.24,4,.24,wood)
    k.panel(s*5.8,3.8,-1.82,3.58,.9,s===1?label('长颈鹿 →','#84402c','#ffeeae'):label('← 熊猫馆','#215934','#e7ffc7'))
  }
  if(variant) {
    k.ball(-9,.016,-19,3.7,.082,9,0x3ecac8,light,1)
    for(let j=0;j<6;j++) flamingo(k,-7.82-j%2*1.79,-12-j*2.3)
  } else giraffe(k,8.86,-19)
}

export function zooShow(group,animate) {
  const k=new Kit()
  for(const z of [-27,-107]) {
    for(const s of sides) {
      k.tube(6.1*s,2.2,z,.49,.57,4.4,wood)
      k.ring(0,4.4,z,6.1,.49,green,undefined,0,0,0,PI,26)
      k.ring(0,4.4,z+.49,6.1,.08,0xbce457,light,0,0,0,PI,26)
    }
    pandaFace(k,-3.26,10.28,z+.14,1.2)
    k.panel(0,9.78,z+.69,4.39,1.22,label('武汉动物园','#275e42','#ffe492'))
  }
  group.add(k.bake())
  for(const z of [-17,-67,-98,-139]) {
    const {body,hand}=panda()
    const s=z===-67||z===-139?1:-1
    body.rotation.y=-s*.73
    body.position.set(s*7.55,0,z)
    group.add(body)
    animate.push(t=>{hand.rotation.z=.57*Math.sin(t*4.2+z)})
  }
}

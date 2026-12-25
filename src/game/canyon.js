import { Kit, light, PI, random, glow } from './geometry.js'
import { lakeWater, label } from './textures.js'
import { mod } from './route.js'

const rope=0x4a3642, gold=0xffc348, red=0xc93d23, sides=[-1,1]
const cascade=0x72e8fc

export function canyon(k,variant) {
  const rand=random(334+variant)
  k.panel(0,-13,-20,140,40,lakeWater,0xffffff,0,-PI/2)
  for(const s of sides) {
    const x=s*5.2
    for(let i=0;i<10;i++) {
      const z=-4*i, y=h=>3.1+.018*(h+20)**2
      k.beam([x,y(z),z],[x,y(z-4),z-4],.16,.18,rope)
      k.beam([x,.1,z],[x,y(z),z],.073,.074,rope)
      k.box(x,.78,z,.15,1.56,.17,red)
      k.box(x,1.56,z,.21,.12,.22,gold,light)
    }
    for(const h of [-.17,1.4,.51]) k.box(x,h,-20,.22,.17,40,h===1.4?red:rope)
    k.box(x,5.6,0,.78,11.2,.8,red)
    k.box(x,11,0,2.52,.53,1.8,rope)
    k.tube(x,11.65,0,.21,1.82,1.16,0x31425a,undefined,4,0,PI/4)
    k.ball(s*4.6,6.92,0,.52,.64,.52,0xff5326,light,1)
    k.tube(s*4.6,6.11,0,.06,.13,.55,gold,light)
    k.panel(s*4.6,6.92,.56,3.6,3.6,glow,0xff7829)
    for(let j=0;j<7;j++) {
      const h=(s>0?18:9)+rand()*19,z=-j*6
      const x=s*((s>0?27:34)+rand()*7)
      k.ball(x,-5,z,12,h,11,j%2?0x526572:0x748688,undefined,1)
      k.ball(x,h-6,z,6,4,6,0x35705a,undefined,1)
      for(let i=0;i<4;i++) {
        const dx=rand()*9
        k.tube(x-s*dx,h-4,z,.06,1.94,4+rand()*6,i%2?0x285752:0x55883b,undefined,6)
      }
    }
  }
  k.box(0,9.11,0,12,.52,.68,red)
  k.box(0,9.42,0,12.43,.14,.84,gold,light)
  k.panel(0,9.12,.47,4.37,1.23,label('木兰盛天','#23404c','#ffde91'))
  for(const s of sides) k.beam([5.2*s,7,0],[3*s,9.16,0],.34,.4,red)
  const x=variant?-17:13
  for(let i=0;i<24;i++) {
    const z=-15-i*.46,h=20+rand()*3
    k.box(x+rand()*.81,h/2-6,z,.73,h+12,.55,[0x53bad9,0xa3ecfa,0x81dcea][i%3],light)
    k.panel(x,-1,z,5.9,17,glow,0x348496)
  }
  k.ball(x*1.39,2,-20,5,16,11,0x516c75,undefined,1)
  k.ball(x*1.39,16.24,-20,6.42,2.53,10,0x2e8766)
}

// A sagging cable between two granite outcrops. The car's suspension
// length is constant along the catenary approximation.
const height=x=>12+.012*x*x
export function gondola(group,animate) {
  const k=new Kit(), spray=new Kit(), drops=new Kit(), rand=random(714)
  for(let x=-24;x<24;x+=2) k.beam([x,height(x),-90],[x+2,height(x+2),-90],.13,.16,rope)
  for(let i=0;i<4;i++) {
    const x=i%2?-17:13
    for(let j=0;j<82;j++) {
      const z=-i*40-15-rand()*11
      drops.box(x-Math.sign(x)*.57,rand()*27-11,z,.09,.8+rand()*2,.13,j%2?0xffffff:cascade,light)
      if(j%5===0) spray.panel(x*.76,-2+rand()*5,z,8+rand()*7,6+rand()*5,glow,0x6a9ba5)
    }
  }
  const mist=spray.bake(),falls=drops.bake()
  group.add(k.bake(),mist,falls)
  animate.push(t=>{
    mist.position.y=Math.sin(1.9*t)*.9
    mist.scale.x=1+.04*Math.sin(t*2)
    falls.position.y=-mod(t*9,4)
  })
  for(const s of sides) {
    const cab=new Kit()
    cab.tube(0,-.91,0,.11,.13,1.97,rope)
    cab.box(0,-3,0,3.54,2.63,2.61,s>0?red:gold)
    cab.box(0,-2.59,0,3.61,1.29,2.69,0x1b3657,light)
    for(const x of [-1.24,0,1.24]) cab.box(x,-2.59,1.37,1.04,1.04,.12,0x81d5f7,light)
    cab.box(0,-1.56,0,3.82,.23,2.68,0xfff8cf)
    const car=cab.bake()
    group.add(car)
    animate.push(t=>{
      const x=s*21*Math.sin(t*.21+.53)
      car.position.set(x,height(x),-90+s*1.55)
      car.rotation.z=.061*Math.sin(t*2+s)
    })
  }
}

import { Kit, PI, light, glow, random, shade } from './geometry.js'
import { label, lakeWater } from './textures.js'
import { wheel, pennants } from './rides.js'

const sides=[-1,1], wood=0x844d39, pine=0x13584b, straw=0xffd675
const petals=[0xff8fab,0xffc3cf,0xffe1dc,0xf278ac]
const colors=[0xed4153,0xffac37,0x1ac7d5,0x8b74e2]

export function fence(k,x,height=1.14) {
  for(const y of [.46,height]) k.box(x,y,-20,.16,.14,40,wood)
  for(let i=0;i<10;i++) {
    k.box(x,height*.52,-4*i,.26,height*1.16,.26,wood)
    k.box(x,height*1.13,-4*i,.31,.13,.31,straw)
  }
}

function blossom(k,x,z,rand) {
  k.tube(x,2.1,z,.21,.4,4.2,wood,undefined,7,0,0,.13)
  for(let i=0;i<8;i++) {
    const a=i*2.4, bx=x+2.2*Math.cos(a), bz=z+Math.sin(a)*2, h=4.36+rand()*2.7
    k.beam([x-.42,2.74,z],[bx,h,bz],.23,.22,wood)
    for(let j=0;j<3;j++) k.ball(bx+rand()-.5,h+rand()*1.3,bz+rand()-.5,
      1.32+rand(),1.11,1.74,petals[(i+j)%4])
  }
}

function willow(k,x,z,rand) {
  k.tube(x,2.21,z,.18,.38,4.48,0x604e39,undefined,8)
  for(let i=0;i<11;i++) {
    const a=i*2.4, bx=x+Math.cos(a)*2, bz=z+Math.sin(a)*2, h=5.4+rand()*1.48
    k.beam([x,3.3,z],[bx,h,bz],.17,.16,wood)
    k.ball(bx,h,bz,1.2,.82,1.43,i%2?0x8ec457:0x51a95c)
    for(let j=0;j<3;j++) {
      const len=1.45+rand()*3.36
      k.tube(bx+rand()-.5,h-len/2,bz+rand()-.5,.18,.014,len,j%2?0x6cca68:0x78a941,undefined,4,0,0,.12)
    }
  }
}

export function lake(k,variant) {
  const rand=random(91+variant)
  k.panel(0,-.81,-20,190,40,lakeWater,0xffffff,0,-PI/2)
  for(const s of sides) {
    fence(k,s*5.14,.88)
    for(let j=0;j<5;j++) {
      const z=-4-8*j
      k.tube(5*s,-1,z,.18,.23,2,wood,undefined,6)
      k.panel(4.53*s,.018,z,3.6,6,shade,0x372135,0,-PI/2)
      if(s>0&&j!==3) continue
      k.ball(s*7,-.59,z,2.47,1.11,4.72,0x77a65a)
      if(j===3||(j===0&&!variant)) blossom(k,s*7,z,rand)
      else if(j===1||j===4) willow(k,s*7,z,rand)
      else {
        k.tube(s*7,4.2,z,.16,.27,8.4,wood,undefined,7)
        for(let i=0;i<4;i++) k.tube(s*7,5.8+i*1.49,z,.03,2.51-.4*i,4.8,i%2?0x238165:pine,undefined,9)
      }
    }
    for(let z=-8;z>-40;z-=16) {
      k.tube(s*5.21,1.84,z,.069,.11,3.64,wood,undefined,6)
      k.ball(s*5.21,3.61,z,.31,.41,.31,0xfff6be,light,1)
      k.panel(s*5.21,3.61,z+.31,2,2,glow,0xffc469)
    }
  }
  k.panel(-5.54,2.21,-8,3.19,.84,label('东湖绿道','#124d53','#cdffa2'))
}

export function lakeside(group,animate) {
  wheel(group,animate,25,14,-121,11.8,false)
  const k=new Kit(), rand=random(7514)
  for(let i=0;i<3;i++) {
    const x=i%2?24:12,z=-34-i*45
    k.ball(x,-.47,z,3.73,.73,1.23,0xf3eece,undefined,1)
    k.box(x,.19,z,5.1,.28,1.93,0xe77335)
    k.box(x,1.51,z,5.91,.16,2.33,0x285798)
    for(const d of [-2,0,2]) k.box(x+d,.94,z+.86,.092,1.2,.11,wood)
    k.tube(x+2.29,2.41,z,.038,.052,1.91,wood)
    k.box(x+1.64,2.98,z,1.4,.65,.1,0xe64138,light)
    k.panel(x,-.72,z,10,1.9,glow,0x6bffff,0,-PI/2)
  }
  const boats=k.bake()
  group.add(boats)
  animate.push(t=>{boats.position.set(3*Math.sin(.27*t),.13*Math.sin(2*t),.68*Math.sin(t))})
  for(let batch=0;batch<2;batch++) {
    const petalsKit=new Kit()
    for(let j=0;j<290;j++) {
      const x=(rand()-.5)*13
      petalsKit.ball(x,rand()*8,-rand()*160,.108,.021,.067,petals[j%4],light,0,rand()*PI,rand(),rand()*PI)
    }
    const drift=petalsKit.bake()
    group.add(drift)
    animate.push(t=>{
      drift.position.set(Math.sin(t*1.5+batch*3)*1.1,1.47*Math.sin(t*.87+batch*3.14),Math.cos(t)*.8)
      drift.rotation.z=.105*Math.sin(t*2+batch)
    })
  }
}

function yurt(k,x,z,r) {
  k.tube(x,1.36,z,r,r,2.72,0xfffceb,undefined,16)
  k.tube(x,3.6,z,r*.28,r*1.07,1.86,0xfffaf1,undefined,16)
  for(const y of [.42,2.49]) k.tube(x,y,z,r+.037,r+.037,.24,0x2b68ad,undefined,16)
  k.tube(x,4.57,z,.83,r*.31,.27,0x294776)
  k.tube(x,5,z,.051,.95,.7,0xf8a136)
  k.box(x,1.27,z+r,1.47,2.54,.18,wood)
  k.box(x,1.22,z+r+.11,1.19,2.42,.16,0x255284)
  for(let i=0;i<8;i++) {
    const a=i*PI/4
    k.beam([x+r*1.07*Math.sin(a),2.71,z+r*1.07*Math.cos(a)],[x,5.27,z],.086,.18,0x449fc2)
  }
}

export function meadow(k,variant) {
  const rand=random(891+variant)
  k.box(0,-.28,-20,165,.53,40,0x8fc249)
  for(const s of sides) {
    fence(k,s*5.18)
    for(let j=0;j<6;j++) {
      const z=-rand()*40
      k.ball(s*(32+rand()*29),-3.2,z,13+rand()*12,7+rand()*8,16,j%2?0x57a463:0x78b452,undefined,1)
    }
    yurt(k,s*(variant&&s>0?16:10),-14+4*s,3.96)
    yurt(k,s*21,-26,4.91)
    for(let i=0;i<125;i++) {
      const x=s*(5.41+rand()*11),z=-rand()*40
      k.tube(x,.27,z,.02,.31,.35+rand()*.68,i%2?0x67a432:0xbad942,undefined,4,0,0,rand()-.5)
      if(i%3===0) k.ball(x,.59,z,.153,.17,.16,i%2?0xfff8db:0xffbc32,light)
    }
    k.tube(s*6.3,5,-1,.084,.19,10,wood)
  }
  pennants(k,-1,8.27,6.3)
  if(!variant) k.panel(5.96,3.28,-.8,3.81,1,label('木兰草原','#165151','#fff1ab'))
}

export function pasture(group,animate) {
  const k=new Kit()
  for(let j=0;j<6;j++) {
    const x=(j%2?1:-1)*(11+j%3*11),z=-37-j*19,r=2.89+(j%3)*1.42
    const col=colors[j%4],balloon=new Kit()
    balloon.ball(0,0,0,r,r*1.21,r,col,undefined,2)
    for(let i=0;i<5;i++) {
      const a=i*PI/5
      balloon.ball(0,.1,0,r*1.034,r*1.23,r*.25,i%2?0xffefb1:col,undefined,2,0,a)
    }
    balloon.tube(0,-1.01*r,0,.65*r,.23*r,.81*r,col)
    balloon.tube(0,-1.88*r,0,r*.24,r*.18,r*.44,wood,undefined,6)
    for(const s of sides) balloon.beam([s*r*.24,-r*1.26,0],[s*r*.17,-r*1.79,0],.065,.065,wood)
    const balloonGroup=balloon.bake()
    group.add(balloonGroup)
    animate.push(t=>{
      balloonGroup.position.set(x+1.72*Math.sin(t*.42+j),13+r+4*(j%2)+1.51*Math.sin(t*.7+j),z)
      balloonGroup.rotation.z=.064*Math.cos(t*.42+j)
    })
  }
  for(let i=0;i<6;i++) {
    const x=7.4*(i%2?1:-1),z=-22-i*24
    k.tube(x,2.76,z,.091,.19,5.52,wood)
    const rotor=new Kit()
    for(let j=0;j<4;j++) {
      const a=j*PI/2
      rotor.box(Math.sin(a),Math.cos(a),0,.72,1.91,.15,colors[j],light,0,.21,-a-.19)
    }
    rotor.ball(0,0,.13,.33,.33,.22,straw,light,1)
    const blades=rotor.bake()
    blades.position.set(x,5.5,z+.23)
    group.add(blades)
    animate.push(t=>{blades.rotation.z=t*(1.42+i*.21)})
  }
  group.add(k.bake())
}

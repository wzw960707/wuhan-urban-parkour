import { Kit, PI, light, glow, mapped, canvas } from './geometry.js'
import { label } from './textures.js'
import { expressZ } from './environment.js'

const cyan=0x59f6ff, white=0xf2ffff, ink=0x18263e, gold=0xffcc64
const sides=[-1,1]
const glass=mapped(canvas(64,64,(c,w,h)=>{
  const g=c.createLinearGradient(0,0,w,0)
  g.addColorStop(0,'#4995ac19');g.addColorStop(.6,'#77d8ff26')
  g.addColorStop(.61,'#bafaff50');g.addColorStop(1,'#aefcff15')
  c.fillStyle=g;c.fillRect(0,0,w,h)
}),{transparent:true,depthWrite:false})

// Barrel vault extruded along the platform. The ribs and two service
// conduits sit below the skin, with > 9 m clear over all three lanes.
export function metro(k) {
  const curve=(i,r=1)=>[10.4*Math.cos(i*PI/16)*r,4.3+6.55*Math.sin(i*PI/16)*r]
  for(let i=0;i<16;i++) {
    const [x,y]=curve(i),[a,b]=curve(i+1)
    k.beam([x,y,-20],[a,b,-20],.22,40,i%2?0x41516a:0x54657c)
    for(let z=0;z>-40;z-=5) {
      k.beam([x,y,z],[a,b,z],.49,.29,0x889ab5)
      if(i%4!==0) k.beam([x*.976,y-.22,z],[a*.976,b-.22,z],.085,.31,i%2?cyan:white,light)
    }
  }
  for(const s of sides) {
    const x=s*5.75
    k.box(s*10.4,2,-20,.4,5,40,ink)
    k.box(s*8,-.62,-20,6,1,40,0x1d2538)
    k.box(s*5.48,-.11,-20,.58,.22,40,0x647890)
    k.box(s*3.3,9.97,-20,.27,.12,40,white,light)
    k.box(x,3.68,-20,.5,.58,40,ink)
    k.box(x,3.89,-20,.58,.08,40,0xff5a9e,light)
    k.box(x,.34,-20,.2,.68,40,0x7f8b9d)
    for(const h of [1.28,1.38,3.04]) k.box(x,h,-20,.2,.06,40,h===1.28?0xffd245:cyan,light)
    for(let i=0;i<10;i++) {
      const z=-4*i
      k.box(x,1.91,z,.32,3.78,.18,0xb5cbdf)
      k.box(x,1.91,z-2,.14,3.78,.08,ink)
      k.panel(x,1.97,z-2,3.91,2.64,glass,white,-s*PI/2)
      k.box(s*10.07,2.2,z,.16,4.4,.42,0x536882)
      k.box(s*10.02,3.48,z-2,.2,.2,2.73,0x6aaafa,light)
    }
    for(const z of [-6,-26]) {
      k.box(x,4.76,z,.85,9.52,1.6,0xb7c9d6)
      k.box(x,4.42,z+.82,.66,8.8,.06,0x09496b)
      k.box(s*5.38,4.42,z+.87,.09,8.8,.07,cyan,light)
      k.panel(x,3.79,z+.88,.63,2.7,label('武汉地铁','#093257','#befdff',true))
      k.box(s*5.62,4.95,z-5,.19,1.47,9.78,0xe7f5ff,light)
      k.box(s*5.48,4.9,z-5,.11,.093,9.72,0xf12669,light)
      for(let j=1;j<=6;j++) {
        k.ball(s*5.4,4.9,z-j*1.39,.07,.18,.18,j===3?0xffb93e:ink,light,1)
        k.box(s*5.4,5.25,z-j*1.39,.08,.14,.69,ink,light)
      }
      k.panel(s*5.43,6.35,z-5,7.3,1.34,label('江汉路  →  洪山广场','#172641','#fffadc'),white,-s*PI/2)
      k.panel(s*3.3,9.64,z,5,4,glow,0x43c9fa)
    }
  }
}

export function terminal(k) {
  const roof=x=>13.9+2.35*Math.cos(x*PI/10)
  for(let x=-20;x<20;x+=2.5) {
    const y=roof(x), a=x+2.5, b=roof(a)
    k.beam([x,y,-20],[a,b,-20],.18,40,Math.abs(x+.5)%10<4?0xb2e3fc:0x7896b2,light)
    k.box(x,y-.14,-20,.15,.42,40,0xf2faff)
    for(let z=0;z>-40;z-=10) {
      k.beam([x,y,z],[a,b,z],.36,.4,0xb0c4d8)
      k.beam([x,y-1.18,z],[a,b-1.18,z],.16,.28,white,light)
      k.beam([x,y-1.18,z],[(x+a)/2,(y+b)/2,z],.13,.18,0x556f8f)
      k.beam([(x+a)/2,(y+b)/2,z],[a,b-1.18,z],.13,.18,0x556f8f)
    }
  }
  for(const s of sides) {
    k.box(12*s,-.56,-20,14,.86,40,0x445677)
    k.box(6.56*s,-.13,-20,2.77,.25,40,0xacb7c2)
    k.box(7.6*s,.03,-20,.2,.045,40,0xffd448,light)
    k.box(19.8*s,7.6,-20,.25,15.2,40,0x699dc4)
    for(let i=0;i<10;i++) {
      const z=-i*4
      k.box(19.6*s,7,z,.35,14,.3,white)
      for(const h of [3.5,7.5,11.5]) k.box(19.53*s,h,z-2,.21,.16,4,0xdaebf3)
      for(const x of [5.63,6.94]) {
        k.box(x*s,.6,z-1,.37,1.2,1.68,0x71899d)
        k.box(x*s,1.23,z-1,.37,.12,1.72,ink)
        k.box(x*s,1.31,z-.59,.29,.05,.46,0x31ffb0,light)
        k.box(x*s,.93,z-.14,.23,.12,.07,cyan,light)
      }
    }
    for(const z of [-8,-28]) {
      k.tube(s*7,4.24,z,.44,.63,8.5,0xc2d7e6)
      for(const dx of [-3,3]) for(const dz of [-2,2]) {
        k.beam([s*7,6,z],[s*7+dx,roof(s*7+dx)-.15,z+dz],.35,.37,0xcfe8ff)
      }
      k.panel(s*6.95,3.5,z+.6,2.5,.72,label('检票  A6','#193d84','#ecfbff'))
      k.box(s*3.1,11.26,z,.1,5.9,.1,ink)
      k.panel(s*5.9,9.8,z,6.8,5,glow,0x5298ff)
    }
  }
  k.box(0,9.59,-8,10.3,2.44,.44,ink)
  k.box(0,10.86,-8,10.3,.12,.46,cyan,light)
  k.panel(-2.7,9.57,-7.76,4.27,1.15,label('武汉站','#0e2863','#ffffff'))
  k.panel(2.23,10.08,-7.76,5,.83,label('G 1028　上海虹桥','#0a172d','#feda47'))
  k.panel(2.23,9.1,-7.76,5,.83,label('G 502　北京西','#0a172d','#59ffac'))
}

export function platformTrain(group,animate,area) {
  const fast=area===5, s=fast?1:-1, accent=fast?0x287cff:0xe62169
  const k=new Kit(), nose=fast?3.9:0
  for(let i=0;i<5;i++) {
    const z=-i*12-6-nose
    k.box(0,1.52,z,3.19,3.06,11.86,0xd9e7f3)
    k.box(0,1.88,z,3.23,1.05,11.96,ink,light)
    k.box(0,1.15,z,3.26,.19,11.96,accent,light)
    k.box(0,.32,z,3.18,.4,11.93,0x233149)
    for(let j=-4;j<=4;j++) {
      k.box(-s*1.62,1.91,z+j*1.23,.05,.76,.98,j%3?0xffe2a6:0xafeaff,light)
      if(j%3===0) k.box(-s*1.61,.77,z+j*1.23,.04,1.37,.94,0x8da6bb)
    }
  }
  if(fast) {
    k.ball(0,1.27,-3.93,1.68,1.63,4.23,0xf3faff,undefined,3,.08)
    k.ball(0,2.36,-3.16,1.49,.6,2.42,ink,light,2,.32)
  } else {
    k.box(0,1.92,0,3,1.81,.26,ink,light)
    k.panel(0,2.45,.16,2.08,.47,label('2号线 · 光谷','#10273a','#ffcc61'))
  }
  for(const dir of sides) {
    k.ball(dir*.97,.97,-nose*.22,.41,.18,.19,white,light,1)
    k.panel(dir*.97,.97,.13,5.3,3.21,glow,cyan)
  }
  const train=k.bake()
  group.add(train)
  animate.push((t,d)=>{
    train.position.set(fast?10.12:-8.1,0,expressZ(area,d)-d)
  })
}

const vermilion=0xb0281c, lacquer=0x662137, teal=0x127477
const sunbeam=mapped(canvas(128,256,(c,w,h)=>{
  const g=c.createLinearGradient(0,0,0,h)
  g.addColorStop(0,'#fff5ab64');g.addColorStop(.7,'#ffbd6a21');g.addColorStop(1,'#ffbd6a00')
  c.fillStyle=g;c.fillRect(0,0,w,h)
  c.globalCompositeOperation='destination-in'
  const band=c.createLinearGradient(0,0,w,0)
  for(const [t,a] of [[0,0],[.16,.8],[.42,.6],[.46,.13],[.58,.9],[1,0]]) band.addColorStop(t,'rgba(255,255,255,'+a+')')
  c.fillStyle=band;c.fillRect(0,0,w,h)
}),{transparent:true,depthWrite:false})

function caisson(k,z) {
  for(let i=0;i<5;i++) {
    const r=5.11-.88*i, y=9.36+.34*i
    // Open centre exposes all five tiers from the floor.
    const band=[lacquer,teal,vermilion,teal,0xff9b29][i]
    for(let j=0;j<8;j++) {
      const a=j*PI/4, b=a+PI/4
      k.beam([r*Math.cos(a),y-.25,r*Math.sin(a)+z],[r*Math.cos(b),y-.25,r*Math.sin(b)+z],.1,.14,gold,light)
      const mid=(a+b)*.5, d=r*.924-.39
      k.box(d*Math.cos(mid),y,z+d*Math.sin(mid),.87,.42,r*.77,band,undefined,0,-mid)
      const x=Math.cos(a), dz=Math.sin(a)
      k.beam([r*x,y-.25,r*dz+z],[(r-.88)*x,y+.03,(r-.88)*dz+z],.19,.24,0xff8732,light)
    }
  }
  k.ring(0,9,z,1.33,.09,gold,light,PI/2)
  k.ball(0,8.91,z,.87,.28,.87,0xffeda1,light,1)
  k.panel(0,8.79,z,5,5,glow,0xff9523,0,PI/2)
}

export function palace(k) {
  k.box(0,11.71,-20,16,.62,40,0x551925)
  for(const z of [-5,-15,-25,-35]) caisson(k,z)
  for(let z=0;z>-40;z-=10) {
    k.box(0,8.93,z,15,.67,.62,vermilion)
    k.box(0,8.96,z+.33,14.6,.32,.14,teal,light)
    for(const y of [8.63,9.27]) k.box(0,y,z+.34,15,.078,.13,gold,light)
    for(let i=-8;i<=8;i++) k.box(i*.79,8.96,z+.42,.23,.23,.045,gold,light,0,0,PI/4)
  }
  for(const s of sides) {
    k.box(6.57*s,0,-20,3,.17,40,lacquer)
    k.box(6.4*s,9.3,-20,2.48,.74,40,vermilion)
    k.box(7.53*s,5.8,-20,.22,11.6,40,0xffac6e,light)
    for(const y of [.31,1.14,1.25]) k.box(s*5.14,y,-20,.17,.11,40,y===1.25?gold:vermilion,light)
    for(let z=0;z>-40;z-=1.25) {
      k.box(s*5.14,.73,z,.17,1.42,.18,vermilion)
      k.ball(s*5.14,1.49,z,.13,.17,.13,gold,light)
      k.ring(s*5.14,.74,z-.63,.33,.054,gold,light,0,PI/2,0,2*PI,8)
      k.box(s*7.29,4.65,z,.29,9.3,.098,lacquer)
      for(const y of [2,6.7]) k.box(s*7.29,y,z-.62,.21,.92,.92,vermilion,undefined,PI/4)
    }
    for(const y of [1.31,2.64,3.33,6.06,7.47,8.61]) k.box(7.28*s,y,-20,.33,.14,40,lacquer)
    for(let z=0;z>-40;z-=5) {
      k.tube(s*5.65,4.53,z,.51,.61,9.1,vermilion)
      for(const y of [.58,.89,6.98,7.38]) k.tube(s*5.65,y,z,.63,.63,.095,gold,light)
      k.tube(s*5.65,.24,z,.73,.86,.49,0x827275,undefined,8)
      for(let i=0;i<3;i++) {
        k.box(s*5.65,7.62+i*.39,z,1.82+i*1.21,.35,.77,i%2?teal:vermilion)
        k.box(s*5.65,7.62+i*.39,z,.73,.38,1.9+i*.77,i%2?vermilion:teal)
        k.box(s*5.65,7.43+i*.39,z,1.86+i*1.21,.078,.78,gold,light)
      }
      k.panel(s*4,3.84,z-2.51,2.99,10.71,sunbeam,0xffffff,0,0,-s*.78)
      k.panel(s*1.72,.052,z-2.53,6.5,2.02,glow,0x9d541d,0,-PI/2)
    }
  }
  k.panel(0,8.84,-19.55,4.39,1.14,label('白云千载','#482029','#ffe181'))
}

export function lanterns(group,animate) {
  // Long rows swing together around their local hanging points.
  const k=new Kit()
  for(const s of sides) for(let z=-5;z>-160;z-=10) {
    const x=s*4.25
    k.tube(x,-.63,z,.034,.034,1.28,gold)
    k.tube(x,-1.71,z,.43,.43,1.06,0xffd065,light,6)
    for(let i=0;i<6;i++) {
      const a=i*PI/3
      k.box(x+Math.sin(a)*.43,-1.71,z+Math.cos(a)*.43,.058,1.1,.058,lacquer)
    }
    for(const y of [-1.14,-2.28]) k.tube(x,y,z,.49,.55,.17,0xd13b1a,light,6)
    k.tube(x,-2.64,z,.046,.11,.63,gold,light,6)
    k.panel(x,-1.74,z+.55,3.8,4,glow,0xff811d)
  }
  const lights=k.bake()
  lights.position.y=7.88
  group.add(lights)
  animate.push(t=>{lights.rotation.z=Math.sin(1.84*t)*.043})
}

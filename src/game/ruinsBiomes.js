import * as T from 'three'
import { Kit, PI, light, glow, random, mapped, canvas } from './geometry.js'

// Shared stone, carved relief, emissive inlay and secondary accent.
export const palette=[
  [0x42594a,0xb8a068,0xafff86,0x77ab34],
  [0x2b2339,0x644153,0xff7821,0xe43112],
  [0x487eaf,0x9dedf9,0xb9ffff,0x74bcff],
  [0x995236,0xfcb950,0xffef9a,0x22c0be],
  [0xadb9d3,0xffe1a0,0xfff7bd,0x65cfff],
  [0x275883,0x5cd1c6,0x68fbff,0xfa726e],
  [0x293850,0x3ebda9,0x73ffe1,0xb351ff],
  [0x3b2c53,0xc88446,0xffdc73,0xb183ff]
]
const sides=[-1,1],gold=0xf8b739
const transparent=mapped(canvas(64,256,(c,w,h)=>{
  const g=c.createLinearGradient(0,0,0,h)
  g.addColorStop(0,'#ffffffd8');g.addColorStop(.54,'#ffffff69');g.addColorStop(1,'#ffffff00')
  c.fillStyle=g;c.fillRect(0,0,w,h)
  c.globalCompositeOperation='destination-in'
  const r=c.createLinearGradient(0,0,w,0)
  r.addColorStop(0,'#fff0');r.addColorStop(.36,'#fff');r.addColorStop(1,'#fff0')
  c.fillStyle=r;c.fillRect(0,0,w,h)
}),{transparent:true,opacity:.48,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide})
const dome=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,opacity:.09,depthWrite:false})
function shaft(k,x,y,z,w,h,color,rz) {
  k.panel(x,y,z,w,h,transparent,color,0,0,rz)
}
function pillar(k,x,z,r,h,[stone,trim,fire]) {
  k.tube(x,h/2,z,r*.74,r,h,stone,undefined,8)
  for(const a of [.4,h-.36]) {
    k.box(x,a,z,r*2.47,.68,r*2.47,trim)
    k.box(x,a,z,r*2.52,.082,r*2.52,fire,light)
  }
  for(const s of sides) k.box(x+s*r*.45,h/2,z+r*.75,.095,h*.83,.15,trim)
  k.box(x,h*.62,z+r,.53,.53,.12,fire,light,0,0,PI/4)
}
function arch(k,z,id) {
  const [rock,trim,fire,accent]=palette[id]
  for(const s of sides) {
    pillar(k,s*5.56,z,.91,8,palette[id])
    for(let i=0;i<4;i++) {
      k.box(s*(4.85-i*.6),6.92+i*.41,z,.91,1.1,1.5,i%2?trim:rock)
      k.box(s*(4.85-i*.6),6.47+i*.41,z+.79,.9,.08,.12,fire,light)
    }
    for(let i=0;i<7;i++) {
      const dx=1+i*.63
      k.box(s*dx,8.3+i*.14,z+.86,.46,1.46-i*.09,.21,i%3?trim:accent,undefined,0,0,-s*.62)
    }
  }
  k.box(0,8.05,z,11.9,.8,1.57,rock)
  k.box(0,8.48,z,12.5,.21,1.7,trim)
  k.tube(0,8.27,z+.98,1.29,1.29,.37,trim,undefined,12,PI/2)
  k.ring(0,8.27,z+1.21,.96,.08,fire,light)
  k.box(0,8.27,z+1.25,.94,.94,.17,accent,undefined,0,0,PI/4)
  k.panel(0,8.26,z+1.39,5,5,glow,fire)
}
function forest(k,rand) {
  for(const s of sides) {
    for(let i=0;i<5;i++) {
      const z=-i*8-4,x=s*(6.3+rand()*4)
      const green=i%2?0x327344:0x508722
      k.tube(x,6,z,.8,1.7,16,0x493c2d,undefined,8,0,0,.18*s)
      for(const dir of sides) {
        k.beam([x,9,z],[x+dir*5,13,z+2],.61,.62,0x674f32)
        k.ball(x+dir*2.6,12+rand()*2,z,5,3.67,5,green)
        k.ball(x+dir*4,14,z,4.5,3.5,4.6,0x94b634)
        k.beam([x,3,z],[x-s*1.73,0,z+dir*2.5],.83,.72,0x493c2d)
      }
      for(let j=0;j<5;j++) k.ball(x-s*1.3,.7+rand(),z+rand()*5,1.75,.98,1.6,j%2?green:0x81a533)
      if(i%2===0) {
        const u=s*5.5
        pillar(k,u,z,.76,6.5,palette[0])
        // A spiral of vine follows the column with drooping leaf pairs.
        const pt=a=>[u+Math.sin(a)*.86,a*.38,z+Math.cos(a)*.86]
        for(let j=0;j<24;j++) {
          const a=j*.67
          k.beam(pt(a),pt(a+.68),.19,.2,0x5d8121)
          if(j%3===0) k.ball(...pt(a),.37,.22,.2,0x86b935)
        }
      } else {
        k.tube(s*5.6,1.04,z,.82,.82,4.7,0x62745d,undefined,8,1.24)
        k.tube(s*4.53,1.31,z+2,.51,.22,.73,0x54312d)
        k.tube(s*4.53,2.16,z+2,0,.38,1.4,0xffac1b,light,6,.15)
        k.tube(s*4.41,1.95,z+2.14,0,.25,.84,0xfff59b,light)
        k.panel(s*4.53,2,z+2.43,6,6,glow,0xff8c1a)
      }
    }
    shaft(k,s*3,6,-10-9*s,5,21,0xffd565,.56)
    shaft(k,s*2,6,-12-9*s,.61,19,0xffe691,.56)
  }
  arch(k,-32,0)
}
function volcanic(k,rand) {
  for(const s of sides) {
    for(let i=0;i<25;i++) {
      const z=-rand()*40,x=s*(9+rand()*16), h=6+rand()*21, r=1.2+rand()*3.6
      k.tube(x,h/2-5,z,r*.66,r,h,i%2?0x271f32:0x482940,undefined,5,0,0,-s*.19)
      if(i%3===0) {
        k.box(x,h*.5,z+r*.76,.26,h,.5,0xfa4215,light,0,0,-s*.12)
        k.panel(x,h*.62,z+r*.88,4,h,glow,0xff3a0e)
      }
    }
    for(let j=0;j<10;j++) {
      const x=s*(4.82+rand()*2.5),z=-4*j-2,h=1.1+rand()*4
      k.tube(x,h/2-1,z,.71,1.27,h,0x38263c,undefined,6,0,0,-s*.2)
      k.tube(x+s*.35,h-1,z,.58,.71,.13,0xff600c,light,6)
      k.panel(x,.24,z+1,5.4,3.4,glow,0xff3610)
    }
    k.beam([s*9,-1,-23],[s*3.6,12,-24],1.64,1.9,0x24172c)
    k.beam([s*8,-1,-22],[s*3.06,11.5,-23],.15,.36,0xff6109,light)
    k.tube(s*3.62,13,-24,0,1.31,3.65,0x402635,undefined,5,0,0,-s*.09)
  }
}
function crystals(k,x,y,z,h,id,flip=false) {
  const [,base,shine,accent]=palette[id]
  for(let i=-1;i<=1;i++) {
    const r=i?h*.124:h*.18, height=i?h*.62:h, s=flip?-1:1, a=i*.42
    const dx=Math.sin(a)*height, dy=s*Math.cos(a)*height
    k.beam([x,y,z],[x+dx*.77,y+dy*.77,z],1.65*r,1.65*r,i===1?accent:base,undefined,true)
    k.tube(x+dx*.86,y+dy*.86,z,0,r,height*.29,i===1?accent:shine,light,6,flip?PI:0,0,-a*s)
    k.beam([x,y,z+r*.8],[x+.74*dx,y+.74*dy,z+r*.8],.067,.045,shine,light)
  }
  k.panel(x,y+(flip?-1:1)*h*.6,z+h*.25,h*1.32,h*1.72,glow,id===6?accent:shine)
}
function frost(k,rand) {
  for(let j=0;j<2;j++) {
    const z=-11-j*20
    k.ring(0,3,z,6.9,.42,0x7ec2ed,undefined,0,0,0,PI)
    k.ring(0,3,z+.42,6.86,.08,0xb3ffff,light,0,0,0,PI)
    for(let i=-5;i<=5;i++) {
      const y=3+Math.sqrt(47-i*i), h=.68+rand()*1.51
      k.tube(i,y-h*.5,z,.37,.04,h,0xacf6ff,undefined,5)
    }
  }
  for(const s of sides) {
    for(let j=0;j<8;j++) {
      const z=-5*j-2.5
      k.tube(s*(13+rand()*11),1,z,.03,5.6,18+rand()*24,0x71aadd,undefined,5,0,0,s*.15)
      if(j%2===0) crystals(k,s*6.6,-1,z,4+rand()*5,2)
      else k.ball(s*6.4,.1,z,2.6,1.3,3,0xe7faff)
    }
  }
}
function obelisk(k,x,z,h,id) {
  const [rock,trim,fire]=palette[id]
  k.tube(x,h/2,z,.96,1.86,h,rock,undefined,4,0,PI/4)
  k.tube(x,h+.94,z,0,.996,1.94,trim,undefined,4,0,PI/4)
  for(let j=0;j<7;j++) {
    const y=h*(.28+.09*j), dz=1.35-y/h*.62
    k.box(x,y,z+dz,.51,.51,.18,fire,light,0,0,j%2?0:PI/4)
    k.box(x,y,z+dz+.09,.29,.28,.11,rock)
  }
  k.box(x,h*.13,z,2.62,.46,2.62,trim)
  k.panel(x,h+2,z+1,4,4,glow,fire)
}
function desert(k,rand) {
  for(const s of sides) {
    k.tube(s*(33+rand()*17),4,-12,0,29,31,0xbf733e,undefined,4,0,.5)
    for(let i=0;i<7;i++) {
      const x=s*(7+rand()*19)
      k.ball(x,-1.1,-6*i,12,2.6+rand()*3.76,11,0xe9af66,undefined,1)
    }
    obelisk(k,s*6.95,-9,13+rand()*6,3)
    obelisk(k,s*10.6,-23,14,3)
    for(let i=0;i<20;i++) {
      const z=-2*i-1
      k.box(s*4.74,.12,z,1.33,.95,1.96,i%2?0xbc7552:0xcf8d51)
      k.box(s*4.27,.59,z,.37,.08,1.25,gold)
    }
  }
  arch(k,-29,3)
}
function islands(k,rand) {
  for(const s of sides) {
    for(let i=0;i<5;i++) {
      const x=s*(10+rand()*19),y=rand()*14-3,z=-8*i
      k.tube(x,y-2,z,4.3,.32,6.8,0x807491,undefined,7)
      k.ball(x,y+1.19,z,5.2,1.27,4,0x78bb92)
      k.tube(x,y+3.5,z,.25,.55,4.54,0xffedda,undefined,6)
      for(let j=0;j<3;j++) shaft(k,x-s*3.7+j*.31,y-5.2,z,1.43,16,0x85eaff,.016)
    }
    pillar(k,s*5.7,-9,1.2,11,[0xf6f4e9,gold,0xfffbaf])
    for(let j=0;j<6;j++) k.ball(s*(7+rand()*4),-2,-j*7,6.1,2.94,4.8,0xfff7f8,undefined,1)
  }
  arch(k,-30,4)
  const rainbow=[0xff9284,0xffcf86,0xffef8f,0x90ffa0,0x93fff9,0x939afb,0xe590f5]
  for(let i=0;i<7;i++) k.ring(12,-6,-38,21+i*.24,.124,rainbow[i],light,0,.36,0,PI,38)
}
function coral(k,rand) {
  for(let i=0;i<5;i++) {
    const z=-8*i
    k.ring(0,1,z,8.3,.19,0x78d0da,undefined,0,0,0,PI)
    k.ring(0,1,z,8.12,.04,0x5fffff,light,0,0,0,PI)
  }
  for(let i=0;i<14;i++) {
    const a=(i+.5)*PI/14
    k.box(Math.cos(a)*8.26,1+Math.sin(a)*8.26,-20,1.87,.04,40,0x9de9ff,dome,0,0,a+PI/2)
  }
  for(const s of sides) {
    for(let j=0;j<8;j++) {
      const x=s*(5.8+rand()*1.8),z=-j*5-1,h=1.5+rand()*4.1
      const color=[0xff765e,0xff8bba,0x9c71f6,0x5bedd8][j%4]
      k.ball(x,-.52,z,2.6,1.89,3.1,0x276890)
      k.beam([x,0,z],[x,h,z],.37,.41,color,undefined,true)
      for(const sign of sides) for(let i=0;i<3;i++) {
        const y=h*(.26+.22*i),v=x+sign*(1.3-i*.28)
        k.beam([x,y,z],[v,y+.63,z],.24,.24,color)
        k.beam([v,y+.63,z],[v,y+1.32,z],.2,.2,color)
        k.ball(v,y+1.32,z,.17,.25,.18,0xfed9af,light)
      }
    }
    pillar(k,s*10,-16,1,12,palette[5])
    shaft(k,s*4,5,-10-9*s,6,21,0x63fbff,-.31)
  }
}
function geode(k,rand) {
  for(const s of sides) {
    for(let i=0;i<7;i++) {
      const z=-6*i-2
      k.ball(s*12,5,z,6.21,11,5,i%2?0x232039:0x253656)
      k.ball(s*5,15,z,9,4+rand()*3,5,0x282447)
      if(i%2) crystals(k,s*6.2,.1,z,3+rand()*4,6)
      else crystals(k,s*5.8,12,z,3+rand()*3,6,true)
      for(let j=0;j<3;j++) {
        const h=1+rand()*3
        k.tube(s*(j+1.82),11-h/2,z,.62,.04,h,0x506777,undefined,5)
      }
    }
  }
}
function cosmic(k,rand) {
  for(const s of sides) {
    obelisk(k,s*5.7,-5,11,7)
    for(let j=0;j<9;j++) {
      const h=7+rand()*18,x=s*(11+rand()*12)
      k.tube(x,h/2-7,-4*j,1.57,2.54,h,0x362452,undefined,6)
      k.tube(x,h-7,-4*j,.85,1.59,1.65,0xbd7147,undefined,6)
      k.box(x,h-6,-4*j,.29,3.1,.29,0xf5bc8b,light)
    }
    for(let i=0;i<17;i++) k.box(s*4.38,.24,-i*2.36,.42,.74,1.44,0x815965)
  }
  k.ring(0,3,-24,7.53,.23,0xc36f37,undefined,0,0,0,PI)
  k.ring(0,3,-24,7.24,.04,0xffcc72,light,0,0,0,PI)
}

const layouts=[forest,volcanic,frost,desert,islands,coral,geode,cosmic]
export function panorama(id) {
  const k=new Kit()
  const [stone,trim,fire]=palette[id]
  layouts[id](k,random(id*1234+27))
  for(const s of sides) {
    k.box(s*4.26,-.32,-20,.6,.75,40,stone)
    k.box(s*4.04,.08,-20,.11,.15,40,trim)
    for(let i=0;i<8;i++) k.box(s*4.16,.1,-i*5-2,.095,.08,2.64,fire,light)
  }
  return k.bake()
}

function cog(k,r,teeth) {
  k.ring(0,0,0,r,.38,0xc58952,undefined,0,0,0,PI*2,40)
  k.ring(0,0,.34,r,.055,0xffc46a,light)
  k.ring(0,0,0,r*.26,.28,0xedb354)
  for(let i=0;i<teeth;i++) {
    const a=2*PI*i/teeth
    k.box((r+.34)*Math.cos(a),(r+.34)*Math.sin(a),0,1.04,.65,.76,0xc8814b,undefined,0,0,a)
    if(i%3===0) k.box(.6*r*Math.cos(a),.6*r*Math.sin(a),0,r*.68,.44,.48,0xe5af66,undefined,0,0,a)
  }
}

// A moving landmark is anchored to its station, independent of the
// 40-metre blocks. No animation callbacks run for distant stations.
export function spectacle(id) {
  const group=new T.Group(), moves=[],rand=random(750+id)
  const add=(k,x,y,z,move)=>{
    const obj=k.bake()
    obj.position.set(x,y,z)
    group.add(obj)
    if(move) moves.push((t,d)=>move(obj,t,d))
  }
  const [rock,trim,fire,accent]=palette[id]
  if(id===0) {
    const k=new Kit()
    for(const s of sides) {
      for(let i=0;i<9;i++) k.box(s*13,1+i*1.78,0,15-i,1.8,22-i,rock)
      k.box(s*2.09,11,7,3.12,.57,1.3,0xfcd542,light,0,0,s*.27)
      k.panel(s*2,11,7.8,7,5,glow,0xffa238)
      k.box(s*4.65,9,4,1.68,5,4,trim)
      k.box(s*6.2,11.7,3,3,3,3,accent,undefined,0,0,PI/4)
    }
    k.box(0,12.8,2,10,10.6,8,rock)
    k.box(0,9.57,6,1.39,3,2.84,trim)
    for(let i=0;i<4;i++) k.box(0,14+i,1,15-2*i,1.2,13-i,i%2?trim:rock)
    k.box(0,14,7.62,2.1,2.1,.5,fire,light,0,0,PI/4)
    add(k,0,0,-97)
    const flame=new Kit()
    for(const s of sides) for(let i=0;i<5;i++) for(const z of [-10,-26]) {
      flame.panel(s*4.53,2.42,z-i*40+.42,2.7,4.5,glow,0xffb218)
    }
    add(flame,0,0,0,(o,t)=>o.scale.y=.94+.08*Math.sin(t*10)+.05*Math.sin(t*17))
  } else if(id===1) {
    const k=new Kit()
    k.tube(0,0,0,5.1,25,24,0x4b2230,undefined,9)
    k.ring(0,12,0,5.1,.74,0xff7722,light,PI/2)
    for(let j=0;j<18;j++) {
      const a=j*PI/9
      k.beam([5.1*Math.cos(a),12,5.1*Math.sin(a)],[22*Math.cos(a),-7,22*Math.sin(a)],.6,.6,0xff5412,light)
    }
    k.panel(0,12,4,42,29,glow,0xff5b0b)
    add(k,-27,3,-92)
    const ejecta=new Kit()
    for(let i=0;i<56;i++) ejecta.ball((rand()-.5)*12,rand()*10,(rand()-.5)*8,.34,.54,.35,i%2?fire:accent,light)
    add(ejecta,-27,16,-92,(o,t)=>{o.rotation.y=t*.33;o.scale.y=.97+.26*Math.sin(t*2.3)})
  } else if(id===2||id===3||id===6) {
    const k=new Kit()
    for(let i=0;i<12;i++) {
      const a=i*PI/6
      if(id===2) {
        k.beam([0,0,0],[Math.cos(a)*4,Math.sin(a)*4,0],.16,.18,fire,light)
        k.box(3*Math.cos(a),3*Math.sin(a),0,1.24,1.24,.48,trim,undefined,0,0,a+PI/4)
      } else k.box(3.89*Math.cos(a),3.89*Math.sin(a),0,1.35,.46,.54,trim,undefined,0,0,a)
    }
    k.ring(0,0,0,3.21,.16,fire,light)
    k.ring(0,0,0,2.81,.13,trim)
    if(id===3) k.tube(0,0,0,2.52,2.52,.48,0xffb434,light,36,PI/2)
    else k.ball(0,0,0,1.25,2.19,1.25,accent)
    k.panel(0,0,1,14,14,glow,fire)
    add(k,0,id===6?11:13,-111,(o,t)=>{o.rotation.z=t*.26;o.rotation.y=Math.sin(t*.7)*.45})
    for(const s of sides) {
      const cliff=new Kit()
      if(id===3) obelisk(cliff,0,0,22,3)
      else crystals(cliff,0,0,0,id===2?21:12,id)
      add(cliff,s*11,0,-110)
    }
  } else if(id===4||id===5) {
    for(let j=0;j<4;j++) {
      const k=new Kit()
      for(let i=0;i<18;i++) {
        const x=rand()*14,y=rand()*3,z=rand()*5
        if(id===4) {
          for(const s of sides) k.beam([x,y,z],[x+s*.52,y+.27,z+.22],.094,.15,0x2d466b)
        } else {
          k.ball(x,y,z,.75,.27,.24,i%3?0x053560:0xf4b857)
          k.tube(x-.68,y,z,.05,.33,.56,0x084869,undefined,4,0,0,-PI/2)
          k.ball(x+.41,y+.12,z+.17,.066,.066,.066,fire,light)
        }
      }
      add(k,0,8,-30-j*46,(o,t)=>{
        o.position.x=16*Math.sin(t*.39+j*5)-6
        o.position.y=7.65+Math.cos(t*.7+j)
        o.scale.x=Math.cos(t*.39+j*5)>0?1:-1
        o.scale.y=1+.08*Math.sin(t*4)
      })
    }
    const k=new Kit()
    if(id===5) {
      // A manta above the crystal tunnel.
      k.ball(0,0,0,2.7,.86,6.1,0x0b355c,undefined,1)
      for(const s of sides) k.ball(s*4.7,.31,1,5.3,.42,3.25,0x175476,undefined,1,0,s*.41,s*.13)
      k.beam([0,0,5],[0,1,14],.23,.23,0x154161)
      add(k,0,11,-84,(o,t)=>{o.position.x=Math.sin(t*.34)*8;o.rotation.z=.18*Math.sin(t*1.55)})
    } else {
      k.tube(0,0,0,8,.54,12,0x786b88)
      k.ball(0,6,0,9.4,1.9,8.3,0x80c585)
      arch(k,0,4)
      add(k,-18,4,-81,(o,t)=>o.position.y=5+Math.cos(t*.56))
    }
  } else {
    for(let i=0;i<8;i++) {
      const k=new Kit()
      cog(k,4+i%2,21)
      add(k,i%2?11:-11,4+(i%3)*2,-17-i*22,(o,t)=>o.rotation.z=t*(i%2?.43:-.37))
    }
    for(let j=0;j<3;j++) {
      const k=new Kit()
      k.ring(0,0,0,6+j,.18,j===2?fire:trim,j===2?light:undefined,0,0,0,PI*2,50)
      for(let i=0;i<24;i++) {
        const a=i*PI/12
        k.box((6+j)*Math.cos(a),(6+j)*Math.sin(a),0,.58,.17,.21,fire,light,0,0,a)
      }
      if(!j) {
        k.ball(0,0,0,2.5,2.5,2.5,0xffcb61,light,1)
        k.panel(0,0,3,18,18,glow,0xff7a22)
      }
      add(k,0,16,-89,(o,t)=>o.rotation.set(.69*j,t*.41+j,t*.29))
    }
  }
  return {group,moves}
}

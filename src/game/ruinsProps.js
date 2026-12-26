import { Kit, light, glow, shade, PI } from './geometry.js'
import { palette } from './ruinsBiomes.js'
import { LANE } from './route.js'
import { ARM, hammerAngle, spikeCycle, spikeHeight, hazards } from './ruins.js'

const red=0xff391d, amber=0xffb532, white=0xfff9c1, dark=0x261533, aqua=0x3afff1
const sides=[-1,1]
export function medallion() {
  const k=new Kit()
  k.tube(0,0,0,.279,.279,.091,0xffae16,light,8,PI/2)
  k.tube(0,0,.052,.212,.212,.02,0x9d4619,light,8,PI/2)
  k.box(0,0,.081,.24,.24,.07,0xfff065,light,0,0,PI/4)
  k.box(0,0,.13,.14,.14,.04,aqua,light,0,0,PI/4)
  k.panel(0,0,.05,1.16,1.16,glow,amber)
  return k.bake()
}
function arrows(k,y,z,down=false) {
  for(const s of sides) for(let i=0;i<2;i++) {
    const h=y+i*.31
    k.beam([0,h,z],[s*.39,h+(down?.24:-.24),z],.105,.06,white,light)
  }
}
function gem(k,x,y,z,r,color) {
  for(const s of sides) k.tube(x,y+s*r*.8,z,0,r,r*1.6,color,light,5,s<0?PI:0)
}
function relic(kind,id) {
  const k=new Kit()
  const tint={core:0x63ffed,stardust:0x96a2ff,feather:0x6bfff6,chest:amber,hourglass:0xff7cc1,titan:0x9f97ff,fragment:palette[id][2]}[kind]
  if(kind==='rune') {
    k.tube(0,0,0,1.05,1.05,.09,0x14496e,undefined,8)
    for(const r of [.76,.98]) k.ring(0,.065,0,r,.041,aqua,light,PI/2)
    for(const s of sides) for(let j=0;j<3;j++) k.beam([0,.08,j*.36-.51],[s*.42,.08,j*.36-.27],.1,.08,white,light)
    k.panel(0,.1,0,4,4,glow,aqua,0,-PI/2)
    return k.bake()
  }
  if(kind==='core') {
    gem(k,0,0,0,.39,aqua)
    k.ring(0,0,0,.57,.055,amber,light)
    k.ring(0,0,0,.48,.035,white,light,0,.8)
  } else if(kind==='stardust') {
    for(let i=0;i<5;i++) {
      const a=i*PI*2/5
      gem(k,.44*Math.sin(a),.44*Math.cos(a),0,.155,i%2?aqua:white)
    }
    gem(k,0,0,0,.28,tint)
  } else if(kind==='chest') {
    k.box(0,-.12,0,1.08,.56,.65,0x842c30)
    k.tube(0,.15,0,.33,.33,1.08,0xcd5631,undefined,10,0,0,PI/2)
    for(const s of sides) k.box(s*.4,0,0,.1,.82,.7,amber,light)
    k.box(0,.09,.335,1.12,.09,.08,amber,light)
    k.box(0,.05,.39,.26,.25,.08,white,light,0,0,PI/4)
    k.box(0,.05,.45,.09,.09,.06,dark)
  } else if(kind==='feather') {
    for(let i=-3;i<=3;i++) {
      const x=i*.075,y=i*.14
      for(const s of sides) k.beam([x,y,0],[x+s*(.36-.039*Math.abs(i)),y+.28,0],.12,.11,i%2?white:aqua,light)
    }
    k.beam([-.32,-.63,.09],[.28,.69,.09],.067,.05,amber,light)
  } else if(kind==='hourglass') {
    for(const s of sides) {
      k.tube(0,s*.51,0,.42,.42,.11,amber,light)
      k.tube(0,s*.23,0,.315,.027,.46,tint,light,8,s<0?PI:0)
      k.box(s*.36,0,0,.07,1,.07,white,light)
    }
  } else if(kind==='titan') {
    k.box(0,.05,0,.71,.91,.67,0x6246bd)
    for(const s of sides) {
      k.box(s*.22,.11,.36,.32,.1,.08,white,light,0,0,s*.2)
      k.beam([s*.27,.16,0],[s*.58,.66,0],.2,.22,amber,light)
    }
    k.box(0,-.22,.39,.17,.46,.14,tint,light)
  } else {
    k.ring(0,0,0,.62,.04,white,light)
    gem(k,0,0,0,.33,tint)
    for(const s of sides) k.box(s*.6,0,.1,.21,.21,.12,amber,light,0,0,PI/4)
  }
  k.panel(0,0,.12,2.55,2.55,glow,tint)
  return k.bake()
}

export function ruinModel(kind,id) {
  if(!hazards[kind]) return relic(kind,id)
  const k=new Kit(), motion=new Kit()
  const [rock,trim,fire,accent]=palette[id]
  const length=hazards[kind].length
  if(kind!=='chasm') k.panel(0,.026,0,3.1,2.8,shade,dark,0,-PI/2)
  if(kind==='hammer') {
    k.box(0,5.08,0,2.9,.34,.38,trim)
    k.tube(0,5.08,0,.34,.34,.63,rock,undefined,10,PI/2)
    for(const s of sides) k.beam([s*1.11,5.05,0],[s*1.86,6.94,0],.13,.16,trim)
    const arc=a=>[Math.sin(a)*2.32,.072,2.3*Math.cos(a)-1.56]
    for(let i=-10;i<10;i++) k.beam(arc(i*.09),arc((i+1)*.09),.092,.14,red,light)
    for(const s of sides) k.box(s*1.8,.08,0,.25,.05,.25,white,light,0,PI/4)
    k.panel(0,.063,0,5.1,2.24,glow,red,0,-PI/2)
    motion.box(0,-ARM/2,0,.15,ARM,.21,trim)
    for(let j=1;j<9;j++) motion.box(0,-j*.4,0,.24,.11,.24,j%2?rock:fire)
    motion.tube(0,-ARM,0,.62,.62,1.19,rock,undefined,8,0,0,PI/2)
    for(const s of sides) motion.tube(s*.49,-ARM,0,.69,.69,.14,red,light,8,0,0,PI/2)
    motion.box(0,-ARM,.613,.51,.51,.09,fire,light,0,0,PI/4)
  } else if(kind==='boulder') {
    motion.ball(0,0,0,1.08,1.08,1.08,rock,undefined,1)
    for(let i=0;i<13;i++) {
      const a=i*PI*2/13,y=Math.cos(a)*.99,z=Math.sin(a)*.99
      motion.ball(.47*Math.sin(a*3),y,z,.39,.17,.32,i%3?trim:accent,undefined,0,a)
    }
    motion.ring(0,0,0,1.044,.046,fire,light,0,PI/2)
    for(let i=0;i<3;i++) for(const s of sides) k.beam([0,.06,1.64+i*.56],[s*.9,.06,1.3+i*.56],.1,.1,i===2?red:amber,light)
    // Triangular warning sign is a mesh, independent of the sign atlas.
    k.tube(0,2.77,0,.55,.55,.11,red,light,3,PI/2,0,PI)
    k.box(0,2.86,.08,.078,.31,.08,white,light)
    k.box(0,2.61,.08,.096,.096,.08,white,light)
  } else if(kind==='spikes') {
    k.box(0,.022,0,2.27,.06,1.76,rock)
    for(let i=-2;i<=2;i++) for(let j=-1;j<=1;j++) {
      const x=i*.43,z=j*.54
      k.tube(x,.06,z,.214,.214,.036,red,light,6)
      motion.tube(x,.64,z,.012,.187,1.28,id===1?fire:trim,id===1?light:undefined,6)
      motion.tube(x,1.2,z,0,.064,.24,white,light,6)
    }
    k.box(0,.074,.88,2.23,.074,.08,amber,light)
  } else if(kind==='chasm') {
    for(const s of sides) {
      k.box(0,-1.83,s*length,LANE,3.65,.084,rock)
      k.box(s*LANE/2,-1.83,0,.088,3.65,2*length,rock)
      k.box(s*1.27,.06,0,.084,.11,2*length,red,light)
      k.box(0,.055,s*length,LANE,.098,.14,amber,light)
      for(let j=0;j<3;j++) {
        const z=length+.42+.45*j
        k.beam([0,.053,z],[s*.78,.053,z+.32],.114,.102,j===1?red:white,light)
      }
    }
    k.box(0,-3.66,0,LANE,.15,length*2,id===1?0xff4511:0x0a0616,light)
    k.panel(0,.07,length,3.3,2.3,glow,red,0,-PI/2)
  } else if(kind==='lintel') {
    for(const s of sides) {
      k.box(s*1.11,1.61,0,.23,3.22,.61,rock)
      for(let i=0;i<4;i++) k.box(s*1.11,.16+i*.77,0,.32,.21,.7,trim)
    }
    k.box(0,2.42,0,2.36,1.53,.68,rock)
    k.box(0,3.11,0,2.55,.21,.83,trim)
    for(let i=-4;i<=4;i++) k.tube(i*.262,1.55,0,.16,.025,.49,id===2?fire:accent,undefined,6)
    k.box(0,1.76,.38,2.27,.132,.1,red,light)
    arrows(k,2.03,.39,true)
  } else if(kind==='guardian') {
    k.box(0,1.32,0,1.49,2.64,1.31,rock)
    k.box(0,.29,0,2.26,.56,1.66,trim)
    k.box(0,2.83,0,1.89,.39,1.49,trim)
    for(const s of sides) {
      k.box(s*.42,2.19,.702,.57,.14,.19,red,light,0,0,s*.19)
      k.box(s*.9,1.21,0,.35,1.15,1.48,accent)
      k.box(s*.58,2.97,0,.29,.58,.47,fire,light,0,0,s*.4)
    }
    k.box(0,1.86,.73,.3,.65,.23,trim)
    k.box(0,1,.7,.57,.57,.15,fire,light,0,0,PI/4)
  } else {
    k.tube(0,.55,0,.54,.54,2.11,rock,undefined,10,0,0,PI/2)
    for(const s of sides) k.tube(.84*s,.55,0,.55,.55,.15,trim,undefined,10,0,0,PI/2)
    arrows(k,.53,.57)
  }
  const group=k.bake()
  if(motion.batches.size) {
    const part=motion.bake()
    group.add(part)
    if(kind==='hammer') part.position.y=5.08
    if(kind==='boulder') part.position.y=1.1
  }
  if(kind==='spikes'||kind==='boulder') {
    const fx=new Kit()
    if(kind==='spikes') {
      fx.panel(0,.105,0,3.73,3.6,glow,red,0,-PI/2)
      fx.ring(0,.11,0,.84,.043,amber,light,PI/2)
    } else for(let j=0;j<14;j++) {
      const x=(j%2?1:-1)*(.63+(j%4)*.2)
      fx.ball(x,.11+(j%5)*.11,-j*.24,.106,.14,.104,id===1?amber:trim,light)
    }
    group.add(fx.bake())
  }
  return group
}

export function animateTrap(model,item,t) {
  const last=model.children.at(-1)
  if(item.kind==='hammer') last.rotation.z=hammerAngle(item,t)
  if(item.kind==='boulder') {
    model.children.at(-2).rotation.x=(item.target-item.z)/1.09
    last.scale.set(1+.16*Math.cos(t*15),1+.53*Math.sin(t*18),1+.24*Math.sin(t*9))
  }
  if(item.kind==='spikes') {
    const cycle=spikeCycle(item,t)
    const teeth=model.children.at(-2)
    teeth.scale.y=spikeHeight(item,t)/1.32
    teeth.visible=teeth.scale.y>0
    last.visible=cycle>=0&&cycle<1.92
    last.scale.setScalar(.87+.22*Math.cos(cycle*PI*8))
  }
}

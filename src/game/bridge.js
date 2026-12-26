import * as T from 'three'
import { Kit, PI, glow, light, mapped, canvas, contactShade, paintedMetal, profile } from './geometry.js'
import { rivets, label, water } from './textures.js'

const steel=0x435064, edge=0x8d8f93, cream=0xefd9b5, warm=0xffc171

export function lamp(k, x, z, high=false) {
  const side = Math.sign(x), height = high ? 6.75 : 4.15
  const head = x-(high ? 1.28 : 0)*side
  k.tube(x,0.43,z,0.14,0.2,0.86,steel)
  k.tube(x,height/2,z,0.055,0.09,height,steel)
  k.tube(x,0.82,z,0.17,0.17,0.12,cream)
  if (high) {
    k.beam([x,height-0.02,z],[head,height+0.27,z],0.093,0.1,edge)
    k.beam([x,height-0.65,z],[head,height+0.22,z],0.05,0.05,edge)
    k.box(head,height+0.24,z,0.89,0.16,0.33,steel)
    k.box(head,height+0.14,z,0.85,0.11,0.32,0xfff8c3,light)
    k.panel(head,height+0.08,z+0.18,4.9,3.9,glow,0xff9f41)
    k.panel(head,height+0.14,z+0.19,2.6,0.43,glow,0xffedb2)
  } else {
    k.tube(x,height-0.42,z,0.19,0.09,0.21,steel)
    k.tube(x,height,z,0.26,0.17,0.65,0xffeeb4,light,6)
    k.tube(x,height+0.43,z,0.06,0.38,0.24,steel,undefined,6)
    k.ball(x,height+0.61,z,0.08,0.11,0.08,warm)
    k.panel(x,height,z+0.28,3.95,3.95,glow,0xff9b37)
  }
  k.panel(head,0.029,z,3.7,7.8,glow,0x754623,0,-PI/2)
}

function truss(k, side, y, height, depth) {
  const x=side*depth
  for(const level of [y,y+height]) {
    k.box(x,level,-20,0.42,0.29,40,steel)
    k.box(x,level+0.16,-20,0.51,0.058,40,edge)
    k.box(x-side*0.226,level-0.09,-20,0.025,0.065,40,warm,light)
  }
  for(let i=0;i<4;i++) {
    const z=-10*i
    k.box(x,y+height/2,z,0.34,height,0.3,steel)
    k.panel(x,y+height/2,z+0.16,0.33,height,rivets,0xffffff,0,0,0,1,5)
    const low=y+(i%2)*height, high=y+height-(i%2)*height
    k.beam([x,low,z],[x,high,z-10],0.32,0.33,steel)
    for(const f of [-1,1]) {
      k.beam([x+f*0.17,low,z],[x+f*0.17,high,z-10],0.054,0.44,edge)
    }
    for(const level of [y,y+height]) {
      k.box(x,level,z,0.54,0.68,0.84,steel)
      if(y>0) {
        // Paired gussets and projecting round rivet heads on the visible deck.
        k.box(x-side*.287,level,z,.072,.803,.938,0x526982,paintedMetal)
        k.box(x-side*.328,level,z,.028,.644,.78,0x344157,paintedMetal)
        k.beam([x,level,z+.12],[x,level+(level===y?.79:-.79),z-.74],.421,.114,edge,paintedMetal)
      }
      for(const dz of [-0.26,0,0.26]) for(const dy of [-0.21,0.21]) {
        if(y>0) k.ball(x-side*.354,level+dy,z+dz,.037,.053,.053,0xc8c0af,paintedMetal)
        else k.box(x-side*.28,level+dy,z+dz,.032,.06,.06,edge)
      }
    }
  }
}

export function bridgeTile(k) {
  k.box(0,-0.57,-20,14.6,1.1,40,steel)
  k.box(0,-7.87,-20,13,0.68,40,steel)
  for(const s of [-1,1]) {
    truss(k,s,-7.6,6.9,6.33)
    truss(k,s,0.32,3.85,7.38)
    k.box(s*6.35,0.052,-20,2.4,0.17,40,0x999496)
    k.box(s*5.24,0.16,-20,0.24,0.32,40,0xb7b2aa)
    for(let i=0;i<40;i++) {
      k.box(s*5.245,0.183,-i-0.5,0.265,0.235,0.975,i%2?0x343441:0xe9b94d)
      k.box(s*5.49,0.61,-i,0.058,0.94,0.068,edge)
      if(i%4===0) {
        k.box(s*5.48,0.61,-i,0.14,1.08,0.15,steel)
        k.box(s*5.48,1.18,-i,0.17,0.08,0.18,0xffd588,light)
        k.panel(s*5.48,1.18,-i+0.11,0.87,0.87,glow,0xff962c)
      }
    }
    for(const y of [0.38,0.74,1.11]) k.box(s*5.48,y,-20,0.11,0.082,40,y>1?cream:steel)
    for(const z of [-3,-23]) lamp(k,s*5.84,z,true)
    for(const z of [-10,-30]) {
      k.box(s*3.85,0.009,z,0.12,0.01,0.29,0xf9db99,light)
      k.panel(s*3.85,0.03,z+0.22,0.4,2.2,glow,0xe0842a,0,-PI/2)
    }
  }
}

// Bridgehead with stepped stone piers, lit vertical windows and the
// traditional projecting pavilion roof on top of each observation tower.
export function bridgehead() {
  const k = new Kit()
  for(const s of [-1,1]) {
    const x=8.88*s
    k.box(x,7.87,0,6.25,18,6.25,0xcbb69a)
    k.box(x,1.1,0,6.78,2.2,6.78,0xb09884)
    for(const y of [2.3,3.2,13.9,14.35,15.97,17.15]) {
      k.box(x,y,0,6.86,0.34,6.86,cream)
      k.box(x,y-0.21,0,6.57,0.12,6.58,warm,light)
    }
    for(const dir of [-1,1]) {
      for(let n=-2;n<=2;n++) {
        const p=n*0.95
        k.box(x+p,8.55,dir*3.14,0.6,9.82,0.12,0x634943)
        k.box(x+dir*3.14,8.55,p,0.12,9.82,0.6,0x634943)
        for(let i=0;i<9;i++) {
          k.box(x+p,4.38+i*1.04,dir*3.23,0.39,0.91,0.06,warm,light)
          k.box(x+dir*3.23,4.38+i*1.04,p,0.06,0.91,0.39,warm,light)
        }
        k.box(x+p,15.23,dir*3.15,0.62,1.32,0.12,0x433c4a)
      }
      for(const j of [-1,1]) {
        k.box(x+j*2.81,8.33,dir*2.81,0.93,12.65,0.93,cream)
        k.box(x+j*2.81,8.33,dir*3.29,0.08,11.25,0.08,0xffd394,light)
        k.box(x+j*2.05,17.73,dir*2.05,0.32,1.6,0.32,0xa94228)
      }
    }
    // Stepped relief at eye level, lotus medallion and cut stone joints.
    for(const dir of [-1,1]) {
      k.box(x,2.753,dir*3.256,5.97,.658,.158,0x887363)
      for(let i=-5;i<=5;i++) {
        const u=x+.496*i
        k.box(u,2.747,dir*3.38,.406,.406,.109,cream,undefined,0,0,PI/4)
        k.box(u,2.747,dir*3.458,.174,.181,.069,0xa48d78,undefined,0,0,PI/4)
      }
      for(let i=-3;i<=3;i++) k.box(x+.93*i,1.078,dir*3.389,.025,2.07,.016,0x7e6651)
      k.box(x,1.079,dir*3.397,6.66,.024,.016,0x7e6651)
      k.ring(x,14.223,dir*3.481,.72,.084,warm,paintedMetal)
      for(let i=0;i<10;i++) {
        const a=i*PI/5
        k.ball(x+.392*Math.sin(a),14.223+.392*Math.cos(a),dir*3.512,.136,.339,.12,
          i%2?0xffdc9e:cream,undefined,0,0,0,-a)
      }
    }
    k.box(x,17.65,0,4,1.68,4,0xffad4c,light)
    k.box(x,18.42,0,7.26,0.32,7.26,0xffbb54,light)
    k.tube(x,19.27,0,1.75,5.42,1.67,0x4c555f,undefined,4,0,PI/4)
    k.shape(profile([[.52,0],[.57,.14],[.286,.238],[.14,.647],[.215,.802],[.063,1.286]]),
      x,19.975,0,1,1,1,cream,paintedMetal)
    k.ball(x,21.28,0,0.16,0.17,0.16,0xff563b,light)
    k.panel(x,21.28,0.19,1.45,1.45,glow,0xff3131)
  }
  k.box(0,7.75,0,11.9,1.38,2.27,0xb39b7c)
  k.box(0,8.51,0,11.9,0.13,2.52,cream)
  k.box(0,7.08,0,11.9,0.11,2.51,0xffdb8e,light)
  k.panel(0,7.8,1.18,8.4,1.55,label('武汉长江大桥','#5c2923','#ffdb86'))
  return contactShade(k.bake(),[-8.88,8.88].flatMap(x=>[2.3,3.2,13.9,14.35,15.97,17.15,18.42]
    .map(y=>[x,y-.23,0,7.4,.648,7.4,.65])))
}

export function river() {
  const surface = new T.Mesh(new T.PlaneGeometry(420,320).rotateX(-PI/2),water)
  surface.position.set(0,-6.34,-35)
  const k = new Kit()
  k.box(0,0,0,22,1.35,5,0x22253b)
  k.box(0,0.75,0,21.3,0.27,5,0xb6412a)
  // Two passenger decks with lit windows, lifebuoys and a small funnel.
  for(let i=0;i<2;i++) {
    const y=1.62+i*1.52
    k.box(-1.74,y,0,15.11-i*2,1.45,4,cream)
    k.box(-1.74,y+0.74,0,15.61-i*2,0.17,4.36,0x226393)
    for(let j=i;j<12-i;j++) {
      k.box(-8.45+j*1.22,y+0.15,2.025,0.89,0.62,0.09,j%3?warm:0x6ad5eb,light)
    }
  }
  for(const x of [-7,3]) k.ring(x,2.36,2.23,0.4,0.11,0xff572a,light)
  k.tube(-3,4.53,0,0.68,0.81,1.36,0xc33b26)
  k.tube(-3,5.16,0,0.7,0.7,0.22,steel)
  k.box(7.69,2,0,3.43,3.19,4.3,cream)
  k.box(8.6,4,0,1.14,1.69,1.1,steel)
  for(let i=0;i<5;i++) k.box(6.49+i*0.57,2.96,2.16,0.42,0.55,0.09,warm,light)
  k.panel(7.6,3,2.3,6,3,glow,0xff8e25)
  for(const side of [-1,1]) {
    k.tube(7.44,5.26,side,0.047,0.08,3.32,steel)
    k.ball(7.44,6.96,side,0.11,0.11,0.11,0xff5140,light)
    k.panel(7.44,7,side+0.2,1.7,1.7,glow,0xff4333)
    k.panel(-9,0.024,side*2.7,14,0.36,glow,0xffba6f)
  }
  const boat=k.bake()
  return {surface, boat}
}

export const hazard = mapped(canvas(512,128,(c,w,h)=>{
  c.fillStyle='#ffbc07'
  c.fillRect(0,0,w,h)
  c.fillStyle='#181b27'
  for(let i=-128;i<640;i+=128) {
    c.beginPath()
    c.moveTo(i,0)
    c.lineTo(i+64,0)
    c.lineTo(i-8,128)
    c.lineTo(i-72,128)
    c.fill()
  }
  c.fillStyle='#fff6c2'
  c.fillRect(0,0,w,6)
  c.fillRect(0,h-6,w,6)
}))

import * as T from 'three'
import { Kit, PI, glow, light } from './geometry.js'
import { label } from './textures.js'
import { mod } from './route.js'

const candy=[0xff3a70,0xffc235,0x4ef8ff,0xa182ff,0x7cf695]
const cream=0xffefb6, red=0xe83342, gold=0xffbe37, blue=0x203379

// A single wheel mesh plus one instanced batch for all the cabins.
// Counter-rotate each cabin by moving its pivot, keeping its floor level.
export function wheel(group,animate,x,y,z,r,bright) {
  const frame=new Kit(), rim=new Kit(), gondola=new Kit()
  const color=bright?0xff82ce:0xfff4da, n=bright?20:14
  const mount=new T.Group()
  mount.position.set(x,y,z)
  mount.rotation.y=-Math.sign(x)*.38
  group.add(mount)
  for(const s of [-1,1]) {
    for(const f of [-1,1]) frame.beam([s*r*.64,-y,f*1.85],[0,0,f*1.26],.72,.64,0xb4d4f2)
    rim.ring(0,0,s*.93,r,.19,color,light,0,0,0,2*PI,64)
    rim.ring(0,0,s*.93,r*.88,.11,bright?0x89ffff:0xe8e3e6,light,0,0,0,2*PI,64)
  }
  for(let i=0;i<n;i++) {
    const a=i*2*PI/n, dx=r*Math.cos(a), dy=r*Math.sin(a)
    const tint=bright?candy[i%5]:0xf6fdff
    rim.beam([dx,dy,-1],[dx,dy,1],.14,.18,tint,light)
    for(const s of [-1,1]) {
      rim.beam([0,0,0],[dx,dy,s*.89],.089,.094,tint,light)
      rim.beam([dx,dy,s*.89],[r*.88*Math.cos(a+PI*2/n),r*.88*Math.sin(a+PI*2/n),s*.89],.14,.14,tint,light)
    }
    rim.ball(dx,dy,1.1,.35,.35,.35,cream,light)
    if(bright) rim.panel(dx,dy,1.41,3.7,3.7,glow,tint)
  }
  rim.tube(0,0,0,r*.14,r*.14,2.87,gold,light,12,PI/2)
  rim.ring(0,0,1.57,r*.13,.19,cream,light)
  const moving=rim.bake()
  gondola.tube(0,-.44,0,.097,.085,.92,0x2a366b,light,6)
  gondola.tube(0,-1.14,0,.65,.71,.96,0xb5eaf8,light,8)
  gondola.tube(0,-.66,0,.37,.94,.41,0xffffff,light,8)
  gondola.tube(0,-1.68,0,.87,.49,.51,0xffffff,light,8)
  const [car]=gondola.bake().children
  const cabins=new T.InstancedMesh(car.geometry,car.material,n), matrix=new T.Matrix4()
  cabins.frustumCulled=false
  for(let i=0;i<n;i++) cabins.setColorAt(i,new T.Color(candy[i%5]))
  mount.add(frame.bake(),moving,cabins)
  animate.push(t=>{
    const a=t*(bright?.32:.14)
    moving.rotation.z=a
    for(let i=0;i<n;i++) {
      const b=a+i*2*PI/n
      cabins.setMatrixAt(i,matrix.makeTranslation(r*Math.cos(b),r*Math.sin(b),0))
    }
    cabins.instanceMatrix.needsUpdate=true
  })
}

export function pennants(k,z,h,span) {
  for(let j=-8;j<8;j++) {
    const x=j*span/8, x1=(j+1)*span/8
    const y=h+j*j*.026, y1=h+(j+1)**2*.026
    k.beam([x,y,z],[x1,y1,z],.054,.054,blue)
    k.tube((x+x1)/2,(y+y1)/2-.48,z,.54,.012,1,candy[mod(j,5)],light,3,0,PI/2)
    k.ball(x,y,z,.135,.135,.135,cream,light)
  }
}

export function fairground(k) {
  k.box(0,-.45,-20,82,.86,40,0x292664)
  for(const s of [-1,1]) {
    k.box(s*5.08,.34,-20,.27,.68,40,blue)
    for(const y of [.19,.74]) k.box(s*5.08,y,-20,.32,.076,40,y>.5?0xff5bbb:0x6bdeff,light)
    for(let i=0;i<8;i++) {
      const x=5.2*s,z=-5*i, col=candy[(i+2)%5]
      k.tube(x,1.08,z,.083,.17,2.16,0x5657ae)
      k.ball(x,2.21,z,.39,.39,.39,col,light,1)
      k.panel(x,2.2,z+.43,2.8,3,glow,col)
      if(!i) k.tube(x,5.78,z,.1,.23,11.56,0x4c409b)
      for(let j=0;j<5;j++) k.box(x,.56,z-j,.37,.24,.38,candy[j],light)
      k.tube(s*24,2.28,z,3.11,2.92,4.56,0x7c4778,undefined,8)
      k.tube(s*24,6,z,.04,3.56,3.74,col,light,8)
    }
  }
  pennants(k,0,9.51,5.2)
  k.panel(0,8.95,-.12,5.82,1.35,label('欢乐谷','#5c1868','#fff3a6'))
}

function carousel(group,animate) {
  const k=new Kit(), horses=new Kit()
  k.tube(0,.58,0,6.8,7,1.12,red,undefined,32)
  k.tube(0,3.9,0,1.42,1.55,7,gold,light)
  k.tube(0,8.8,0,.34,7.3,3.81,0xffb635,light,24)
  k.ball(0,11,0,.48,.48,.48,cream,light,1)
  for(const y of [.85,6.38,6.91]) k.ring(0,y,0,7.04,.17,cream,light,PI/2,0,0,PI*2,48)
  for(let i=0;i<24;i++) {
    const a=i*PI/12,c=Math.cos(a),s=Math.sin(a)
    k.beam([0,10.65,0],[c*7.24,6.97,s*7.24],.13,.25,i%2?cream:red,light)
    k.ball(c*7,6.6,s*7,.73,.74,.73,i%2?red:cream,light)
    if(i%2) continue
    const x=c*5.1,z=s*5.1,y=i%4?3.52:2.73
    horses.tube(x,3.85,z,.081,.081,6.12,gold,light,6)
    horses.ball(x,y,z,1.14,.51,.36,0xfff2d4,undefined,1,0,-a-PI/2)
    horses.ball(x-s*.88,y+.72,z+c*.88,.45,.66,.49,cream,light,1)
    horses.ball(x,y+.36,z,.61,.23,.43,candy[i%5],light)
    for(const f of [-1,1]) horses.beam([x-s*f*.52,y,z+c*f*.52],[x-s*f*1.01,y-.99,z+c*f*1.01],.23,.23,cream,light)
  }
  const base=k.bake(), ride=horses.bake()
  base.position.set(-13.4,0,-51)
  base.add(ride);group.add(base)
  animate.push(t=>{ride.rotation.y=t*.84;ride.position.y=Math.sin(t*3)*.33})
}

function ship(group,animate) {
  const stand=new Kit(), ship=new Kit()
  for(const s of [-1,1]) {
    for(const f of [-1,1]) stand.beam([s*6,0,f*3],[0,13,f*1.9],.58,.52,0x81d6fb)
    ship.beam([0,0,s*1.81],[0,-10,s*1.81],.22,.21,gold,light)
    ship.beam([s*4,-10,0],[s*6,-7,0],1.8,3.73,red)
    ship.beam([s*4,-9,0],[s*6,-6,0],.19,3.88,cream,light)
    ship.box(0,-9.6,s*1.93,9,.19,.15,gold,light)
    for(let j=-4;j<=4;j++) ship.ball(j,-10.38,s*1.94,.21,.21,.13,0xffd565,light)
  }
  ship.box(0,-10,0,9,2.03,3.8,0x91264a)
  ship.tube(0,-11.22,0,4.8,3.81,.6,0x503065,undefined,8)
  ship.box(0,-4,0,.19,8,.25,cream)
  ship.box(1.74,-3,0,3.5,2.06,.15,blue)
  for(const s of [-1,1]) ship.box(1.74,-3,.09,2.94,.25,.15,cream,light,0,0,s*.46)
  const base=stand.bake(), boat=ship.bake()
  base.position.set(-20,0,-101);base.rotation.y=.34
  boat.position.y=13
  base.add(boat);group.add(base)
  animate.push(t=>{boat.rotation.z=1.06*Math.sin(t*1.36)})
}

// Both rails, sleepers and cars use the same arc-length parametrization.
function coaster(group,animate) {
  const curve=new T.CatmullRomCurve3([
    [-29,6,-13],[-10,17,-29],[12,10,-47],[23,19,-68],[5,26,-92],
    [-21,14,-127],[-32,9,-87],[-27,25,-48]
  ].map(v=>new T.Vector3(...v)),true)
  curve.arcLengthDivisions=600
  const point=new T.Vector3(), tangent=new T.Vector3(), side=new T.Vector3(), up=new T.Vector3(0,1,0)
  function sample(u) {
    curve.getPointAt(u,point)
    curve.getTangentAt(u,tangent)
    side.crossVectors(tangent,up).normalize()
  }
  const k=new Kit()
  let last
  for(let i=0;i<=160;i++) {
    sample(i/160)
    const ends=[-1,1].map(s=>point.clone().addScaledVector(side,s*1.15).toArray())
    k.beam(ends[0],ends[1],.16,.17,cream,light)
    if(last) for(const j of [0,1]) k.beam(last[j],ends[j],.41,.37,j?0xff3760:0xffb721,light)
    last=ends
    if(i%8===0&&Math.abs(point.x)>8) {
      k.beam([point.x,0,point.z],point.toArray(),.48,.48,0x4956af)
      for(const s of [-1,1]) k.beam([point.x,point.y-4,point.z],[point.x+s*2,point.y,point.z],.23,.23,0x4da2eb)
    }
  }
  group.add(k.bake())
  const car=new Kit()
  car.box(0,.61,0,2.46,1.17,2.86,0xff3d38,light)
  car.box(0,1.22,0,2.53,.16,2.9,cream,light)
  car.box(0,.28,0,2.53,.14,2.96,0x31f5ff,light)
  for(const s of [-1,1]) {
    car.box(.57*s,1.74,1,.85,.94,.28,blue,light)
    car.ball(.57*s,1.71,.17,.29,.35,.28,gold,light,1)
  }
  const [model]=car.bake().children
  const cars=new T.InstancedMesh(model.geometry,model.material,5)
  cars.frustumCulled=false
  group.add(cars)
  const matrix=new T.Matrix4(), normal=new T.Vector3(), length=curve.getLength()
  animate.push((t,d)=>{
    for(let i=0;i<5;i++) {
      sample(mod((d*1.46-12-i*3.27)/length,1))
      normal.crossVectors(side,tangent)
      matrix.makeBasis(side,normal,tangent.negate()).setPosition(point)
      cars.setMatrixAt(i,matrix)
    }
    cars.instanceMatrix.needsUpdate=true
  })
}

export function carnival(group,animate) {
  wheel(group,animate,24,21,-118,17.6,true)
  carousel(group,animate)
  ship(group,animate)
  coaster(group,animate)
}

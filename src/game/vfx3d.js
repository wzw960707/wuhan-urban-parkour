import * as T from 'three'
import { colors as cityColors } from './market.js'
import { trails } from './shop.js'
import { speedRatio } from './run.js'

const colors={...cityColors,spark:'#ffb037',grind:'#ffd649',railTurn:'#ffaf22',counter:'#71fffa',perfect:'#f9ffb1',finisher:'#ffb08b',ramp:'#5cffff',breakthrough:'#ffe664',stamp:'#7bffe4',gate:'#a4ffec',lantern:'#ff604d',packet:'#ffe662',stardust:'#a6a1ff',feather:'#96ffff',titan:'#b89cff',rune:'#4bffe9',fragment:'#fffab8',chest:'#ffba35',hourglass:'#fa8aff',escape:'#8dffee'}
export function trailColor(p) {
  if(trails[p.gear.trail]) return trails[p.gear.trail].color
  if(p.giant) return '#b3adff'
  if(p.dash) return p.dash>p.gear.duration-0.45?'#fff8c1':p.dash>0.8?'#ffc332':'#ff6738'
  if(p.flight||p.boost||p.duck||p.mini) return colors[p.flight?'kite':p.boost?'boost':p.duck?'duck':'mini']
  if(p.focus||p.plum) return '#b1fff9'
  if(p.speed>=22) return '#ff96dc'
  if(p.speed>=17||p.gear.board==='wave') return '#4af6ff'
  return p.gear.board==='crane'?'#ffcd47':'#f5dfbe'
}

const impacts=new Set(['hit','crash','smash'])
const ripples=new Set(['wave','perfect','finisher','counter','doubleJump','slide','drop','bomb','revive','boost','surf','meal','mini','fragment','dodge','smash'])
const shock=new Set(['wave','finisher','bomb','counter'])
const bursts=new Set(['bowl','doupi','plum','dash','magnet','double','land','tier','doubleJump','dodge'])
const confetti=['#ffcf3b','#76ffda','#ff74b1','#fdf5ce']
const capacity=240
const turn=Math.PI*2

function batch(geometry,material,size=capacity) {
  const mesh=new T.InstancedMesh(geometry,material,size)
  mesh.frustumCulled=false
  mesh.count=0
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.setColorAt(0,new T.Color())
  mesh.instanceColor.setUsage(T.DynamicDrawUsage)
  mesh.receiveShadow=!!material.isMeshStandardMaterial
  return mesh
}

function upload(mesh) {
  mesh.visible=mesh.count>0
  if(!mesh.visible) return
  mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true
}

function surfaceAt(p) {
  if(p.street==='wet'||!p.ruins&&(p.zone==='rain'||p.area===1||p.area===7)) return 'water'
  if(p.street==='leaves'||p.ruins&&(p.area===0||p.area===6)) return 'leaf'
  if(p.ruins&&(p.area===2||p.area===5)) return 'crystal'
  return 'spark'
}

// z is local to the moving track. Recycle simulation slots independently
// of the packed GPU indices so changing surface never leaves stale instances.
export class VFX3D {
  constructor() {
    const lit=(metalness,roughness)=>new T.MeshStandardMaterial({metalness,roughness,flatShading:true})
    this.batches={
      spark:batch(new T.OctahedronGeometry(1),lit(.28,.32)),
      crystal:batch(new T.TetrahedronGeometry(1),lit(.54,.19)),
      leaf:batch(new T.IcosahedronGeometry(1),lit(.04,.76)),
      water:batch(new T.IcosahedronGeometry(1,1),lit(.18,.11)),
      ring:batch(new T.TorusGeometry(1,.029,6,56).rotateX(Math.PI/2),
        new T.MeshStandardMaterial({roughness:.26,metalness:.15,transparent:true,depthWrite:false,blending:T.AdditiveBlending}),10)
    }
    this.group=new T.Group()
    this.meshes=Object.values(this.batches)
    this.group.add(...this.meshes)
    this.pool=Array.from({length:capacity},()=>({}))
    this.spares=Array.from({length:10},()=>({}))
    this.particles=[]
    this.rings=[]
    this.transform=new T.Object3D()
    this.color=new T.Color()
    this.foot=new T.Vector3()
    this.clear()
  }
  clear() {
    this.flash=0
    this.footfall=-1
    this.pool.push(...this.particles)
    this.spares.push(...this.rings)
    this.particles.length=this.rings.length=0
    for(const mesh of this.meshes) {
      mesh.count=0
      mesh.visible=false
    }
  }
  emit(p,surface,x,y,z,tint,size,force,life) {
    const o=this.pool.pop()
    if(!o) return
    const a=Math.random()*turn, speed=force*(.22+.78*Math.random())
    o.surface=surface
    o.x=x
    o.y=y
    o.z=z
    o.distance=p.distance
    o.vx=Math.cos(a)*speed
    o.vz=Math.sin(a)*speed
    o.vy=.45+Math.random()*force*.97
    o.spin=a
    o.size=size
    o.life=o.left=life
    o.tint=tint
    this.particles.push(o)
  }
  burst(kind,p) {
    if(ripples.has(kind)&&this.spares.length) {
      const ring=this.spares.pop()
      ring.x=p.x
      ring.y=p.floor+p.y+.135
      ring.z=p.distance
      ring.big=shock.has(kind)
      ring.life=1
      ring.color=colors[kind]??(kind==='smash'?'#ffb55d':'#a7ffff')
      this.rings.push(ring)
    }
    const impact=impacts.has(kind), coin=kind==='coin', tint=colors[kind]
    if(!impact&&!coin&&!tint&&!bursts.has(kind)) return
    if(impact) this.flash=kind==='hit'?.18:kind==='smash'?.09:.28
    const trail=trails[p.gear.trail], party=kind==='breakthrough'
    const surface=kind==='hit'?'crystal':kind==='surf'?'water':kind==='leafCatch'||party?'leaf':kind==='land'?surfaceAt(p):'spark'
    const low=kind==='land'||kind==='spark'||kind==='surf'
    const count=party?54:impact?41:coin?5:kind==='spark'?7:16
    for(let i=0;i<count;i++) {
      const color=party?confetti[i%4]:kind==='hit'&&trail?(i%2?trail.color:trail.accent):
        kind==='hit'||kind==='dodge'?(i%2?'#a7ffff':'#46beff'):
        tint?(i%3?tint:'#fffbd8'):kind==='land'?trailColor(p):kind==='doupi'?'#80ffad':
        kind==='plum'?'#ff6595':i%2?'#ffab19':impact?'#ff5425':'#fff997'
      const y=p.floor+p.y+(low?.1:party?2.2:1.07)
      this.emit(p,surface,party?(i%2?3:-3):p.x,y,party?-2:0,color,
        (.48+Math.random()*.8)*(impact?.11:party?.085:.047),impact||party?6:2.8,
        party?.82:.25+Math.random()*(impact?.36:.15))
    }
  }
  contacts(p,runner) {
    const riding=p.gear.board!=='shoes'
    const step=Math.floor((riding?p.distance*.83:runner.phase)/Math.PI)
    if(step===this.footfall) return
    this.footfall=step
    if(p.y||p.slide||p.flip||p.dead) return
    const surface=surfaceAt(p)
    const color=surface==='water'?'#7ddaff':surface==='leaf'?(p.ruins?'#a9e954':'#ffad37'):
      surface==='crystal'?'#97fcff':p.ruins&&p.area===1?'#ff6327':trailColor(p)
    for(let i=0;i<2;i++) {
      if(!riding&&step%2!==i) continue
      const foot=this.foot
      if(riding) foot.set(p.x+(2*i-1)*.19,p.floor+.14,.64)
      else foot.set(0,-.09,.12).applyMatrix4(runner.legs[i].ankle.matrixWorld)
      const count=2+Math.floor(3*speedRatio(p.speed))+(p.dash?3:0)
      for(let j=0;j<count;j++) this.emit(p,surface,foot.x,Math.max(foot.y,p.floor+.07),foot.z,color,
        .023+Math.random()*.022,2,.16+Math.random()*.14)
    }
  }
  update(p,dt,runner) {
    if(runner&&dt) this.contacts(p,runner)
    const transform=this.transform
    for(const mesh of this.meshes) mesh.count=0
    let live=0
    for(const o of this.particles) {
      o.left-=dt
      if(o.left<=0) { this.pool.push(o);continue }
      this.particles[live++]=o
      const mesh=this.batches[o.surface]
      const leaf=o.surface==='leaf', water=o.surface==='water', spark=o.surface==='spark'
      const age=o.life-o.left, fade=o.left/o.life
      o.vy-=dt*(leaf?6:14)
      o.x+=o.vx*dt
      o.y+=o.vy*dt
      o.z+=o.vz*dt
      const size=o.size*Math.min(1,fade*3)
      transform.position.set(o.x,o.y,o.z+(p.distance-o.distance)*(leaf?.34:.48))
      transform.rotation.set(water?-.3:o.spin+age*13,age*9,water?-o.vx*.24:o.spin-age*7)
      transform.scale.set(size,size*(spark?2.1:1.55),size*(leaf?.14:water?.86:.55))
      transform.updateMatrix()
      mesh.setMatrixAt(mesh.count,transform.matrix)
      mesh.setColorAt(mesh.count++,this.color.set(o.tint).multiplyScalar((spark?3:1.8)*(.35+.65*fade)))
    }
    this.particles.length=live
    live=0
    const mesh=this.batches.ring
    for(const ring of this.rings) {
      ring.life-=dt*(ring.big?2:3.25)
      if(ring.life<=0) { this.spares.push(ring);continue }
      this.rings[live++]=ring
      const radius=.38+(1-ring.life**2)*(ring.big?6.3:1.45)
      transform.position.set(ring.x,ring.y,(p.distance-ring.z)*(ring.big?-.45:.28))
      transform.rotation.set(0,0,0)
      transform.scale.set(radius,ring.life*(ring.big?3:1.5),radius)
      transform.updateMatrix()
      mesh.setMatrixAt(mesh.count,transform.matrix)
      mesh.setColorAt(mesh.count++,this.color.set(ring.color).multiplyScalar(3.5*ring.life))
    }
    this.rings.length=live
    for(const batch of this.meshes) upload(batch)
  }
}

// Keep three actual skeletal poses. One instanced draw per visible opaque
// part, no clone, light, shadow pass or geometry allocation on dodge.
export class PoseTrail {
  constructor(root) {
    this.group=new T.Group()
    this.parts=[]
    this.material=new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending})
    this.distance=new Float64Array(3)
    this.color=new T.Color()
    this.matrix=new T.Matrix4()
    root.traverse(node=>{
      if(!node.isMesh||node.material.transparent) return
      const mesh=batch(node.geometry,this.material,3)
      this.group.add(mesh)
      this.parts.push({node,mesh,poses:[new T.Matrix4(),new T.Matrix4(),new T.Matrix4()],shown:[false,false,false]})
    })
    this.reset()
  }
  reset() {
    this.group.visible=false
    this.dodges=this.head=this.count=this.left=0
    this.next=0
  }
  sample(p) {
    const slot=this.head
    this.head=(slot+1)%3
    this.count=Math.min(3,this.count+1)
    this.distance[slot]=p.distance
    this.next=p.time+.034
    for(const part of this.parts) {
      let node=part.node
      while(node&&node.visible) node=node.parent
      part.shown[slot]=!node
      if(!node) part.poses[slot].copy(part.node.matrixWorld)
    }
  }
  update(p,dt) {
    const dodge=this.dodges!==p.dodges
    this.dodges=p.dodges
    if(dodge||(!this.left&&p.time>=this.next)) this.sample(p)
    if(dodge) {
      this.left=.31
      this.color.set(trailColor(p)).multiplyScalar(.54+.38*speedRatio(p.speed))
    } else this.left=Math.max(0,this.left-dt)
    this.group.visible=this.left>0
    if(!this.group.visible) return
    this.material.opacity=.49*(this.left/.31)**1.35
    for(const part of this.parts) {
      const mesh=part.mesh
      mesh.count=0
      for(let i=0;i<this.count;i++) {
        const slot=(this.head+2-i)%3
        if(!part.shown[slot]) continue
        this.matrix.copy(part.poses[slot])
        this.matrix.elements[14]+=.28+.17*i+Math.min(2.55,(p.distance-this.distance[slot])*.48)
        mesh.setMatrixAt(mesh.count,this.matrix)
        mesh.setColorAt(mesh.count++,this.color)
      }
      upload(mesh)
    }
  }
}

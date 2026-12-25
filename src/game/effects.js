import { Vector3 } from 'three'
import { LANE } from './route.js'
import { evadeDirection } from './run.js'

const height={bus:3.56,taxi:2.29,bikes:1.26,barrier:1.58,low:3.34}
const rotation={left:-Math.PI/2,right:Math.PI/2,jump:0,slide:Math.PI}
const lights={rain:'#ffdc63',carnival:'#ff8663',narrow:'#d095ff',rest:'#69ffec'}

function edge(ctx,w,h,color) {
  const gradient=ctx.createRadialGradient(w/2,h/2,0,w/2,h/2,Math.max(w,h)*0.59)
  gradient.addColorStop(0.41,'#00000000')
  gradient.addColorStop(1,color)
  return gradient
}

export class Effects {
  constructor(canvas) {
    this.canvas=canvas
    this.ctx=canvas.getContext('2d')
    this.point=new Vector3()
    this.pool=[]
    this.particles=[]
    this.rings=[]
    this.streaks=Array.from({length:72},()=>({angle:Math.random()*Math.PI*2,phase:Math.random(),size:0.07+Math.random()*0.21}))
    this.rain=Array.from({length:260},()=>({x:Math.random(),y:Math.random(),speed:Math.random()+0.47}))
    this.flash=0
    this.resize()
  }
  resize() {
    this.canvas.width=innerWidth
    this.canvas.height=innerHeight
    this.focusGlow=edge(this.ctx,innerWidth,innerHeight,'#62edffbd')
    this.dashGlow=edge(this.ctx,innerWidth,innerHeight,'#ff8c26a1')
    this.slowGlow=edge(this.ctx,innerWidth,innerHeight,'#6557e583')
  }
  clear() {
    this.flash=0
    this.pool.push(...this.particles)
    this.particles.length=0
    this.rings.length=0
  }
  burst(kind,player,camera) {
    const crash=['hit','crash','smash'].includes(kind)
    const coin=kind==='coin'
    if(['doubleJump','slide','drop','bomb','revive'].includes(kind)) {
      const foot=this.point.set(player.x,player.y+0.12,0).project(camera)
      this.rings.push({left:(foot.x+1)*innerWidth/2,top:(1-foot.y)*innerHeight/2,life:1,bomb:kind==='bomb'})
    }
    if(!crash&&!coin&&!['bowl','dash','magnet','double','land','tier','doubleJump','dodge'].includes(kind)) return
    if(crash) this.flash=kind==='hit'?0.18:0.32
    const v=this.point.set(player.x,player.y+(kind==='land'?0:1.07),0).project(camera)
    for(let i=0;i<(crash?41:coin?5:16);i++) {
      const a=Math.random()*Math.PI*2, f=(crash?550:215)*Math.random()
      const o=this.pool.pop()??{}
      o.x=(v.x+1)*innerWidth/2
      o.y=(1-v.y)*innerHeight/2
      o.vx=Math.cos(a)*f
      o.vy=Math.sin(a)*f-116
      o.t=0.24+Math.random()*(crash?0.51:0.18)
      o.radius=1.4+Math.random()*(crash?6:3)
      o.col=kind==='land'?'#efdabe':kind==='hit'||kind==='dodge'?(i%2?'#a7ffff':'#46beff'):
        i%2?'#ffab19':crash?'#ff5425':'#fff997'
      this.particles.push(o)
    }
  }
  cue(item,items,p,camera) {
    const c=this.ctx, w=innerWidth, h=innerHeight
    const gap=item.z-p.distance-item.length
    const v=this.point.set(item.lane*LANE,height[item.kind],-gap).project(camera)
    const direction=evadeDirection(item,items)
    const radius=Math.max(14,Math.min(23,h*0.031))
    const x=(v.x+1)*w/2, y=Math.max(h*0.235,(1-v.y)*h/2-radius-5)
    c.save()
    c.translate(x,y)
    c.scale(radius,radius)
    c.fillStyle='#0a162fef'
    c.lineWidth=0.11
    c.strokeStyle=gap<p.speed*0.46?'#ff7051':'#ffda68'
    c.beginPath();c.arc(0,0,1,0,Math.PI*2);c.fill();c.stroke()
    if(direction!=='either') c.rotate(rotation[direction])
    c.lineCap='round'
    c.lineJoin='round'
    c.lineWidth=0.17
    c.strokeStyle='#fff'
    c.beginPath()
    if(direction==='either') {
      for(let sign=-1;sign<=1;sign+=2) {
        c.moveTo(sign*0.19,-0.37);c.lineTo(sign*0.58,0);c.lineTo(sign*0.19,0.37)
      }
    } else {
      c.moveTo(0,0.54);c.lineTo(0,-0.54)
      c.moveTo(-0.47,-0.065);c.lineTo(0,-0.54);c.lineTo(0.47,-0.065)
    }
    c.stroke()
    c.restore()
  }
  draw(p,time,dt,mode,menu,camera,danger,items) {
    const w=innerWidth,h=innerHeight,c=this.ctx
    c.clearRect(0,0,w,h)
    if(mode===1) {
      c.strokeStyle='#9ad4ff58';c.lineWidth=1
      c.beginPath()
      for(const drop of this.rain) {
        const x=((drop.x+time*0.063)%1)*w,y=((drop.y+time*drop.speed)%1)*h
        c.moveTo(x,y);c.lineTo(x+1.8,y+drop.speed*22)
      }
      c.stroke()
    }
    if(menu) return
    if(p.zone) {
      c.fillStyle=lights[p.zone]
      for(let i=0;i<48;i++) {
        const point=this.rain[i]
        const x=(i%2?point.x*0.19:1-point.x*0.19)*w
        const y=((point.y+time*point.speed*(p.zone==='rain'?0.47:0.17))%1)*h
        c.globalAlpha=0.42+0.29*Math.sin(point.x*20+time*4)
        c.fillRect(x,y,2,p.zone==='rain'?7:3)
      }
      c.globalAlpha=1
    }
    if(p.focus||p.slow||p.dash) {
      c.fillStyle=p.focus?this.focusGlow:p.slow?this.slowGlow:this.dashGlow
      c.fillRect(0,0,w,h)
    }
    if(!p.flip&&(p.dash||p.focus||p.gear.board!=='shoes')) {
      c.fillStyle=p.focus?'#9bffff':p.gear.board==='wave'?'#4af6ff':'#ffcd47'
      for(let side=-1;side<=1;side+=2) {
        const foot=this.point.set(p.x+side*0.25,p.y+0.13,0.83).project(camera)
        const x=(foot.x+1)*w/2,y=(1-foot.y)*h/2
        const length=h*(p.dash?0.21:p.focus?0.12:0.058)
        c.globalAlpha=p.dash?0.66:0.44
        c.beginPath();c.moveTo(x-3,y);c.lineTo(x+3,y)
        c.lineTo(x+(x-w/2)*length/h+side*length*0.17,y+length);c.fill()
      }
      c.globalAlpha=1
    }
    if(p.glow>0) {
      const center=this.point.set(p.x,p.y+1,0).project(camera)
      const left=(center.x+1)*w/2, top=(1-center.y)*h/2
      const shine=c.createRadialGradient(left,top,1,left,top,h*0.19)
      shine.addColorStop(0,p.streak>=24?'#ff62f2a8':'#fff38087');shine.addColorStop(1,'#ffd54200')
      c.fillStyle=shine;c.fillRect(0,0,w,h)
    }
    let remaining=0
    for(const ring of this.rings) {
      const radius=h*(1-ring.life+0.1)*(ring.bomb?0.8:0.18)
      c.globalAlpha=ring.life;c.beginPath();c.ellipse(ring.left,ring.top,radius,radius*0.24,0,0,Math.PI*2)
      c.strokeStyle='#a7ffff';c.lineWidth=ring.life*5;c.stroke();ring.life-=dt*2.8
      if(ring.life>0) this.rings[remaining++]=ring
    }
    this.rings.length=remaining
    c.globalAlpha=1
    if(p.dash>0||p.slide) {
      for(const s of this.streaks) {
        const x=Math.cos(s.angle)*w,y=Math.sin(s.angle)*h
        const r=0.21+((time*1.55+s.phase)%1)*0.47
        c.beginPath();c.moveTo(w/2+x*r,h*0.43+y*r);c.lineTo(w/2+x*(r+s.size),h*0.43+y*(r+s.size))
        c.lineWidth=s.size*9;c.strokeStyle=s.phase>0.56?'#ffcb619d':'#fff9d17a';c.stroke()
      }
    }
    if(this.flash>0) {
      this.flash=Math.max(0,this.flash-dt*2)
      c.fillStyle='rgba(255,99,31,'+this.flash+')';c.fillRect(0,0,w,h)
    }
    remaining=0
    for(const o of this.particles) {
      o.x+=o.vx*dt;o.y+=o.vy*dt;o.vy+=dt*579;o.t-=dt
      c.fillStyle=o.col;c.globalAlpha=Math.min(1,Math.max(0,o.t*4))
      c.fillRect(o.x,o.y,o.radius,o.radius*1.2)
      if(o.t>0) this.particles[remaining++]=o
      else this.pool.push(o)
    }
    this.particles.length=remaining
    c.globalAlpha=1
    if(danger) this.cue(danger,items,p,camera)
  }
}

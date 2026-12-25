import { Vector3 } from 'three'

export class Effects {
  constructor(canvas) {
    this.canvas=canvas
    this.ctx=canvas.getContext('2d')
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
  }
  clear() {
    this.flash=0
    this.particles.length=0
    this.rings.length=0
  }
  burst(kind,player,camera) {
    const crash=['hit','crash','smash'].includes(kind)
    const coin=kind==='coin'
    if(['doubleJump','slide','drop','bomb','revive'].includes(kind)) {
      const foot=new Vector3(player.x,player.y+0.12,0).project(camera)
      this.rings.push({left:(foot.x+1)*innerWidth/2,top:(1-foot.y)*innerHeight/2,life:1,bomb:kind==='bomb'})
    }
    if(!crash&&!coin&&!['bowl','dash','magnet','double','land','tier','doubleJump','dodge'].includes(kind)) return
    if(crash) this.flash=0.4
    const v=new Vector3(player.x,player.y+(kind==='land'?0:1.07),0).project(camera)
    for(let i=0;i<(crash?41:coin?5:16);i++) {
      const a=Math.random()*Math.PI*2, f=(crash?550:215)*Math.random()
      this.particles.push({x:(v.x+1)*innerWidth/2,y:(1-v.y)*innerHeight/2,vx:Math.cos(a)*f,vy:Math.sin(a)*f-116,
        t:0.24+Math.random()*(crash?0.51:0.18),radius:1.4+Math.random()*(crash?6:3),
        col:kind==='land'?'#efdabe':i%2?'#ffab19':crash?'#ff5425':'#fff997'})
    }
  }
  draw(p,time,dt,mode,menu,camera) {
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
    if(p.focus||p.slow) {
      const edge=c.createRadialGradient(w/2,h/2,0,w/2,h/2,Math.max(w,h)*0.6)
      edge.addColorStop(0.3,'#22e4ff00');edge.addColorStop(1,p.focus?'#81fffed9':'#5350c485')
      c.fillStyle=edge;c.fillRect(0,0,w,h)
    }
    if(p.glow>0) {
      const center=new Vector3(p.x,p.y+1,0).project(camera)
      const left=(center.x+1)*w/2, top=(1-center.y)*h/2
      const shine=c.createRadialGradient(left,top,1,left,top,h*0.19)
      shine.addColorStop(0,p.peak>=5?'#ff62f2bd':'#fff380ae');shine.addColorStop(1,'#ffd54200')
      c.fillStyle=shine;c.fillRect(0,0,w,h)
    }
    for(const ring of this.rings) {
      const radius=h*(1-ring.life+0.1)*(ring.bomb?0.8:0.18)
      c.globalAlpha=ring.life;c.beginPath();c.ellipse(ring.left,ring.top,radius,radius*0.24,0,0,Math.PI*2)
      c.strokeStyle='#a7ffff';c.lineWidth=ring.life*5;c.stroke();ring.life-=dt*2.8
    }
    this.rings=this.rings.filter(ring=>ring.life>0)
    c.globalAlpha=1
    if(p.dash>0||p.slide) {
      const grad=c.createRadialGradient(w/2,h/2,h*0.25,w/2,h/2,Math.max(w,h)*0.66)
      grad.addColorStop(0,'#fe7e1300');grad.addColorStop(1,'#ff8026ca')
      if(p.dash) { c.fillStyle=grad;c.fillRect(0,0,w,h) }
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
    for(const o of this.particles) {
      o.x+=o.vx*dt;o.y+=o.vy*dt;o.vy+=dt*579;o.t-=dt
      c.fillStyle=o.col;c.globalAlpha=Math.min(1,Math.max(0,o.t*4))
      c.fillRect(o.x,o.y,o.radius,o.radius*1.2)
    }
    this.particles=this.particles.filter(o=>o.t>0)
    c.globalAlpha=1
  }
}

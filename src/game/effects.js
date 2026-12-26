import { colors as cityColors } from './market.js'
import { trails } from './shop.js'
import { hazards } from './ruins.js'
import { Vector3 } from 'three'
import { LANE, indoors, floorAt } from './route.js'
import { evadeDirection, speedRatio } from './run.js'

const colors={...cityColors,spark:'#ffb037',grind:'#ffd649',railTurn:'#ffaf22',counter:'#71fffa',perfect:'#f9ffb1',finisher:'#ffb08b',ramp:'#5cffff',breakthrough:'#ffe664',stamp:'#7bffe4',gate:'#a4ffec',lantern:'#ff604d',packet:'#ffe662',stardust:'#a6a1ff',feather:'#96ffff',titan:'#b89cff',rune:'#4bffe9',fragment:'#fffab8',chest:'#ffba35',hourglass:'#fa8aff',escape:'#8dffee'}
const height={...Object.fromEntries(Object.entries(hazards).map(([id,h])=>[id,h.cue])),bus:3.56,taxi:2.29,bikes:1.26,barrier:1.58,low:3.34}
const rotation={left:-Math.PI/2,right:Math.PI/2,left2:-Math.PI/2,right2:Math.PI/2,jump:0,slide:Math.PI}
const lights={rain:'#ffdc63',carnival:'#ff8663',narrow:'#d095ff',rest:'#69ffec'}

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

function groundResponse(p, fallback) {
  if(p.ruins) {
    const palette=[['#a4d46e','dust'],['#ff6a2c','ember'],['#baf7ff','ice'],['#e4ad69','dust'],['#fff1c9','stone'],['#62f7ff','crystal'],['#8dffb1','leaf'],['#d69bff','rune']]
    return palette[p.area%palette.length]
  }
  if(p.zone==='rain'||p.area===1) return ['#8cecff','water']
  if(p.area===2) return ['#ffb04a','dust']
  if(p.zone==='carnival') return ['#ff68cf','neon']
  return [fallback,'spark']
}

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
    this.footfall=-1
    this.pool.push(...this.particles)
    this.particles.length=0
    this.rings.length=0
  }
  burst(kind,player,camera) {
    const crash=['hit','crash','smash'].includes(kind)
    const coin=kind==='coin'
    if(['perfect','finisher','counter','doubleJump','slide','drop','bomb','revive','boost','surf','meal','mini','fragment','dodge','smash'].includes(kind)) {
      const foot=this.point.set(player.x,player.floor+player.y+0.12,0).project(camera)
      this.rings.push({left:(foot.x+1)*innerWidth/2,top:(1-foot.y)*innerHeight/2,life:1,bomb:['bomb','finisher','counter'].includes(kind),color:colors[kind]??(kind==='smash'?'#ffb55d':'#a7ffff')})
    }
    const trail=trails[player.gear.trail]
    const tint=colors[kind]
    if(!crash&&!coin&&!tint&&!['bowl','doupi','plum','dash','magnet','double','land','tier','doubleJump','dodge'].includes(kind)) return
    if(crash) this.flash=kind==='hit'?.18:kind==='smash'?.09:.28
    const v=this.point.set(player.x,player.floor+player.y+(kind==='land'||kind==='spark'?0:1.07),0).project(camera)
    for(let i=0;i<(kind==='spark'?7:kind==='breakthrough'?54:crash?41:coin?5:16);i++) {
      const a=Math.random()*Math.PI*2, f=(crash?550:215)*Math.random()
      const o=this.pool.pop()??{}
      o.surface='spark'
      o.x=(v.x+1)*innerWidth/2
      o.y=(1-v.y)*innerHeight/2
      o.vx=Math.cos(a)*f
      o.vy=Math.sin(a)*f-116
      o.t=0.24+Math.random()*(crash?0.51:0.18)
      o.radius=1.4+Math.random()*(crash?6:3)
      o.col=tint?(i%3?tint:'#fffbd8'):kind==='land'?trailColor(player):kind==='doupi'?(i%2?'#80ffad':'#ffdd67'):
        kind==='plum'?(i%2?'#a7ffff':'#ff6595'):kind==='hit'||kind==='dodge'?(i%2?'#a7ffff':'#46beff'):
        i%2?'#ffab19':crash?'#ff5425':'#fff997'
      if(kind==='breakthrough') {
        o.x=innerWidth*(i%2?.16:.84)
        o.y=innerHeight*.58
        o.vx=(i%2?1:-1)*innerWidth*(.1+.5*Math.random())
        o.vy=-180-300*Math.random()
        o.t=.84
        o.col=['#ffcf3b','#76ffda','#ff74b1','#fdf5ce'][i%4]
        o.radius=5
        o.surface='ribbon'
      }
      if(kind==='hit'&&trail) {
        o.surface='crystal'
        o.col=i%2?trail.color:trail.accent
      }
      this.particles.push(o)
    }
  }
  cue(item,items,p,camera) {
    const c=this.ctx, w=innerWidth, h=innerHeight
    const gap=item.z-p.distance-item.length
    const v=this.point.set(item.lane*LANE,height[item.kind]+(p.ruins?0:floorAt(item.z,p.route,item.lane)),-gap).project(camera)
    const direction=evadeDirection(item,items,p)
    const radius=Math.max(14,Math.min(23,h*0.031))
    const x=Math.max(radius+3,Math.min(w-radius-3,(v.x+1)*w/2))
    const top=w/h<.93?Math.max(196,h*.235):h*.235
    const y=Math.max(top+radius,(1-v.y)*h/2-radius-5)
    c.save()
    c.translate(x,y)
    c.scale(radius,radius)
    c.fillStyle='#0a162fef'
    c.lineWidth=0.11
    const vertical=direction==='jump'||direction==='slide'
    c.strokeStyle=direction==='jump'?'#68ff82':direction==='slide'?'#3decff':gap<p.speed*0.46?'#ff7051':'#ffda68'
    c.lineJoin='round'
    c.beginPath()
    if(vertical) {
      const sign=direction==='jump'?1:-1
      c.moveTo(0,-1.18*sign);c.lineTo(1.14,.85*sign);c.lineTo(-1.14,.85*sign)
      c.closePath()
    } else c.roundRect(-1.12,-.8,2.24,1.6,.48)
    c.fill();c.stroke()
    if(vertical) c.translate(0,direction==='jump'?.16:-.16)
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
    } else if(direction.endsWith('2')) {
      for(const y of [-.55,.04]) {
        c.moveTo(-.4,y+.35);c.lineTo(0,y);c.lineTo(.4,y+.35)
      }
    } else {
      c.moveTo(0,0.54);c.lineTo(0,-0.54)
      c.moveTo(-0.47,-0.065);c.lineTo(0,-0.54);c.lineTo(0.47,-0.065)
    }
    c.stroke()
    c.restore()
  }
  wake(p,runner,camera,pace,color,preview=false) {
    const c=this.ctx, w=innerWidth,h=innerHeight
    const riding=p.gear.board!=='shoes', trail=trails[p.gear.trail]
    const step=Math.floor((riding?p.distance*.83:runner.phase)/Math.PI)
    const contact=!preview&&this.footfall!==step&&!p.y&&!p.slide
    this.footfall=step
    if(p.flip) return
    for(let i=0;i<2;i++) {
      const side=i*2-1
      const foot=this.point
      if(riding) foot.set(p.x+side*0.19,p.floor+p.y+0.14,0.64)
      else foot.set(0,-0.09,0.12).applyMatrix4(runner.legs[i].ankle.matrixWorld)
      foot.project(camera)
      const x=(foot.x+1)*w/2, y=(1-foot.y)*h/2
      if(contact&&(riding||step%2===i)) {
        const [surfaceColor,surface]=groundResponse(p,color)
        for(let j=0;j<2+Math.floor(3*pace)+(p.dash?3:0);j++) {
          const spark=this.pool.pop()??{}
          spark.x=x;spark.y=y
          spark.vx=(Math.random()-0.5)*105+side*29
          spark.vy=Math.random()*58-45+pace*35
          spark.t=0.13+Math.random()*0.12
          spark.radius=1+Math.random()*1.6+pace
          spark.col=surfaceColor
          spark.surface=surface
          this.particles.push(spark)
        }
      }
      if(trail) {
        const t=runner.phase+i*2, length=h*(.08+.07*pace)
        c.save()
        c.translate(x,y)
        c.strokeStyle=trail.color
        c.fillStyle=trail.accent
        c.globalAlpha=.83
        c.lineWidth=2.6
        if(p.gear.trail==='thunder') {
          c.beginPath();c.moveTo(0,0)
          for(let j=1;j<=6;j++) c.lineTo(side*j*3+Math.sin(j*61+t*2)*7,j*length/6)
          c.stroke()
        } else for(let j=0;j<9;j++) {
          const f=(j/9+t*.12)%1
          const dx=side*length*f*.25+Math.sin(j*3+t)*8*f
          c.fillStyle=j%2?trail.accent:trail.color
          c.globalAlpha=1-f
          if(p.gear.trail==='aurora') {
            c.fillRect(dx-3,f*length,7,1.4)
            c.fillRect(dx,f*length-3,1.4,7)
          } else {
            const petal=p.gear.trail==='petals'
            c.beginPath();c.ellipse(dx,f*length,petal?3:2,petal?5:11,petal?t+j:side*-.2,0,Math.PI*2);c.fill()
          }
        }
        c.restore()
      }
      if(!p.dash&&!p.boost&&!p.duck&&!p.flight&&!p.focus&&!riding&&pace<0.31) continue
      const length=h*(p.dash?0.22:p.focus?0.12:0.038+pace*0.085)
      c.fillStyle=color
      c.globalAlpha=p.dash||p.boost||p.duck||p.flight?0.7:riding?0.47:pace*0.44
      c.beginPath();c.moveTo(x-3,y);c.lineTo(x+3,y)
      c.lineTo(x+(x-w/2)*length/h+side*length*0.17,y+length);c.fill()
    }
    c.globalAlpha=1
  }
  crosswind(time,direction) {
    const c=this.ctx, w=innerWidth, h=innerHeight
    c.strokeStyle='#d7ffff'
    for(let i=0;i<45;i++) {
      const s=this.rain[i]
      const phase=(s.x+time*(0.4+s.speed*0.36))%1
      const x=(direction>0?phase:1-phase)*w, y=(0.21+s.y*0.63)*h+7*Math.sin(phase*9+s.x)
      const dx=direction*(16+46*s.speed)
      c.globalAlpha=0.055+2.1*(phase-0.5)**2
      c.lineWidth=0.7+s.speed
      c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+dx/2,y-3,x+dx,y-2);c.stroke()
    }
    c.globalAlpha=1
  }
  // A pair of approaching masks or slipstreams, clipped to the lower
  // corners. Their separation leaves the whole aiming corridor clear.
  chase(p) {
    const c=this.ctx,w=innerWidth,h=innerHeight
    const remaining=p.chase/96
    const size=Math.min(w*.27,h*.32)
    const proximity=Math.min(1,(1-remaining)*7,remaining*2.3)
    for(const s of [-1,1]) {
      c.save()
      c.translate(s===1?w:0,h*.8)
      c.scale(-s*size,size)
      c.beginPath();c.rect(0,-.86,1.03,1.86);c.clip()
      c.translate(-.62+.8*proximity,.21+.05*Math.sin(13*p.time))
      c.scale(.57+.44*proximity,.57+.44*proximity)
      c.globalAlpha=.89*proximity
      const ink=c.createLinearGradient(0,-.72,0,.62)
      ink.addColorStop(0,p.ruins?'#684534':'#292347')
      ink.addColorStop(1,'#06071d00')
      c.fillStyle=ink
      c.strokeStyle=p.ruins?'#fa8948':'#9a7dff'
      c.lineWidth=.018
      c.beginPath()
      c.moveTo(-.6,.34);c.lineTo(-.59,-.71);c.lineTo(.26,-.48)
      c.lineTo(.59,-.74);c.lineTo(.5,-.26);c.lineTo(.82,.62)
      c.closePath();c.fill();c.stroke()
      if(p.ruins) {
        c.fillStyle='#242435'
        c.fillRect(-.4,-.39,.92,.57)
        c.fillStyle='#ae7241'
        c.fillRect(.13,-.27,.11,.38)
        for(let j=0;j<4;j++) c.fillRect(-.18+j*.16,.14,.085,.17)
      }
      c.shadowBlur=12;c.shadowColor=c.fillStyle=p.ruins?'#ff531b':'#bc6aff'
      for(let i=0;i<2;i++) {
        c.save();c.translate(.04+i*.31,-.23);c.rotate(i?-.24:.24)
        c.fillRect(-.125,0,.25,.061);c.restore()
      }
      c.restore()
    }
  }
  draw(p,time,dt,night,menu,camera,danger,items,runner) {
    const w=innerWidth,h=innerHeight,c=this.ctx
    c.clearRect(0,0,w,h)
    const outside=!p.ruins&&!indoors(p.area)&&p.zone!=='rest'
    if(outside&&!menu) {
      if(this.morning>.05) {
        c.save()
        c.globalAlpha=this.morning*.12
        c.rotate(.32)
        const shaft=c.createLinearGradient(0,0,0,h)
        shaft.addColorStop(0,'#ffdf9a');shaft.addColorStop(1,'#fff0')
        c.fillStyle=shaft
        for(let i=0;i<5;i++) c.fillRect((i*.29+.04*Math.sin(time*.6))*w,-w*.4,w*.09,h+w*.4)
        c.restore()
      } else if(night<.5) {
        c.fillStyle='#ffd668a3'
        for(let i=0;i<45;i++) {
          const grain=this.rain[i]
          c.fillRect(w*((grain.x+.035*time)%1),h*((grain.y+time*.052)%1),2,2)
        }
      }
      if(night>.8&&time%17<.16) {
        c.fillStyle='#a5cff61a'
        c.fillRect(0,0,w,h)
        c.strokeStyle='#e2fbff99';c.beginPath()
        c.moveTo(w*.75,0);c.lineTo(w*.68,h*.14);c.lineTo(w*.72,h*.11);c.lineTo(w*.64,h*.27);c.stroke()
      }
    }
    if(!p.ruins&&night>0&&(menu||!indoors(p.area)&&p.zone!=='rest')) {
      c.globalAlpha=night
      c.strokeStyle='#9ad4ff58';c.lineWidth=1
      c.beginPath()
      for(const drop of this.rain) {
        const x=((drop.x+time*0.063)%1)*w,y=((drop.y+time*drop.speed)%1)*h
        c.moveTo(x,y);c.lineTo(x+1.8,y+drop.speed*22)
      }
      c.stroke()
      c.globalAlpha=1
    }
    if(menu) {
      if(trails[p.gear.trail]) this.wake(p,runner,camera,.4,trailColor(p),true)
      return
    }
    if(p.washUntil>p.time) {
      c.globalAlpha=(p.washUntil-p.time)*.83
      c.fillStyle=p.ruins?'#62ffde':p.area===6?'#ff8859':'#fff0b2'
      c.fillRect(0,0,w,h)
      c.globalAlpha=1
    }
    if(p.chase) this.chase(p)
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
    if(p.signal==='wind') this.crosswind(time,p.windDirection)
    if(p.focus||p.plum||p.slow||p.dash) {
      c.fillStyle=p.focus||p.plum?this.focusGlow:p.slow?this.slowGlow:this.dashGlow
      c.fillRect(0,0,w,h)
    }
    const pace=speedRatio(p.speed), color=trailColor(p)
    this.wake(p,runner,camera,pace,color)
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
      c.strokeStyle=ring.color;c.lineWidth=ring.life*5;c.stroke();ring.life-=dt*2.8
      if(ring.life>0) this.rings[remaining++]=ring
    }
    this.rings.length=remaining
    c.globalAlpha=1
    const feast=p.feastFX
    const pair=feast&&{sesame:['#fff76b','#ff922a'],duck:['#51eaff','#ff432d'],egg:['#ffb630','#ffecca'],soup:['#ff8bad','#9dffcc']}[feast.variant]
    if(pair) {
      const wash=c.createLinearGradient(0,0,w,0)
      wash.addColorStop(0,pair[0]);wash.addColorStop(.49,'#fff0');wash.addColorStop(.51,'#fff0');wash.addColorStop(1,pair[1])
      c.fillStyle=wash
      c.globalAlpha=(.15+.21*Math.max(0,Math.cos((feast.until-p.time)*20.106)))*Math.min(1,(feast.until-p.time)*3)
      c.fillRect(0,0,w,h)
      c.globalAlpha=1
    }
    const pressure=feast||p.dash||p.giant?1:p.boost||p.flight?0.86:p.slide?0.77:0.13+pace*0.54
    if(pressure>0) {
      c.globalAlpha=pressure*0.6
      for(let i=0;i<this.streaks.length*pressure;i++) {
        const s=this.streaks[i]
        const x=Math.cos(s.angle)*w,y=Math.sin(s.angle)*h
        const r=0.34+((time*(0.68+pressure)+s.phase)%1)*0.35, end=r+s.size*pressure
        c.beginPath();c.moveTo(w/2+x*r,h*0.43+y*r);c.lineTo(w/2+x*end,h*0.43+y*end)
        c.lineWidth=s.size*9;c.strokeStyle=pair?pair[Number(x>0)]:s.phase>0.56?color:'#fff9d1';c.stroke()
      }
      c.globalAlpha=1
    }
    if(this.flash>0) {
      this.flash=Math.max(0,this.flash-dt*2)
      c.fillStyle='rgba(255,99,31,'+this.flash+')';c.fillRect(0,0,w,h)
    }
    remaining=0
    for(const o of this.particles) {
      o.x+=o.vx*dt;o.y+=o.vy*dt;o.vy+=dt*579;o.t-=dt
      c.fillStyle=o.col;c.globalAlpha=Math.min(1,Math.max(0,o.t*4))
      if(o.surface==='ribbon') {
        c.save();c.translate(o.x,o.y);c.rotate(o.t*13);c.fillRect(-2,-6,4,12);c.restore()
      } else if(o.surface==='water') {
        c.beginPath();c.ellipse(o.x,o.y,o.radius*1.8,o.radius*.55,0,0,Math.PI*2);c.strokeStyle=o.col;c.lineWidth=1;c.stroke()
      } else if(o.surface==='ice'||o.surface==='crystal') {
        c.save();c.translate(o.x,o.y);c.rotate(o.t*8);c.beginPath();c.moveTo(0,-o.radius*1.3);c.lineTo(o.radius,0);c.lineTo(0,o.radius*1.3);c.lineTo(-o.radius,0);c.closePath();c.fill();c.restore()
      } else {
        c.fillRect(o.x,o.y,o.radius,o.radius*1.2)
      }
      if(o.t>0) this.particles[remaining++]=o
      else this.pool.push(o)
    }
    this.particles.length=remaining
    c.globalAlpha=1
    if(p.giant) {
      c.save()
      c.strokeStyle='#ccdcff';c.lineWidth=2;c.shadowColor='#956dff';c.shadowBlur=8
      const v=this.point.set(p.x,p.y+1,0).project(camera)
      for(const side of [-1,1]) {
        c.beginPath()
        for(let j=0;j<9;j++) c.lineTo((v.x+1)*w/2+side*h*(.12+.04*Math.sin(j*5+p.time*46)),(1-v.y)*h/2+(j-5)*h*.046)
        c.stroke()
      }
      c.restore()
    }
    if(danger) this.cue(danger,items,p,camera)
  }
}

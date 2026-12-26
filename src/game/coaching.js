import { SECTION } from './route.js'
import { railStart, rhythmPoint } from './moves.js'
import { mealWindow } from './market.js'

export const lessons={
  meal:'凑齐套餐',gate:'三选流派',rail:'跳上滑轨',gong:'下滑鸣锣',
  perfect:'精准速降',chasm:'跃过断桥',hammer:'避开摆锤',spikes:'跳过尖刺',
  dash:'满能冲刺',finisher:'再按终结'
}
const duration=.42

// Keep the coach outside Run.step. Only consume a lesson when the player
// can act on it, never for a pickup on another lane or an obscured prompt.
export function nextLesson(p,danger,seen) {
  if(p.distance<150||p.dead||p.finished||p.settled) return
  if(danger) {
    const key=danger.kind
    if(p.ruins&&!seen[key]&&['chasm','hammer','spikes'].includes(key)) return key
    return
  }
  const offset=p.distance%SECTION
  const rail=railStart(p)-offset, drop=rhythmPoint(p)-offset
  if(!seen.finisher&&p.dash>0&&p.dash<=.6) return 'finisher'
  if(!seen.gong&&p.gong) return 'gong'
  if(!seen.gate&&p.gate>p.distance&&p.gate-p.distance<=52) return 'gate'
  if(!seen.perfect&&p.jumps&&!p.plunge&&!p.flight&&drop>0&&drop<=p.speed*.48) return 'perfect'
  if(!seen.rail&&!p.flight&&!p.grinding&&!p.jumps&&rail<=p.speed*.95&&rail>=-4) return 'rail'
  if(!seen.meal&&p.lastDish&&p.time-p.lastBite<mealWindow-.45) return 'meal'
  if(!seen.dash&&!p.dash&&p.energy>=100) return 'dash'
}

export class Coach {
  constructor() { this.reset() }
  reset() {
    this.left=this.cooldown=0
    this.text=''
  }
  tick(dt) {
    const remaining=this.left
    this.left=Math.max(0,remaining-dt)
    this.cooldown=Math.max(0,this.cooldown-dt)
    if(!this.left) this.text=''
    // Symmetric ease at both ends, with no accumulated catch-up debt.
    return 1-.64*Math.sin(Math.PI*remaining/duration)**2
  }
  prompt(p,danger,meta) {
    if(this.left||p.dead||this.cooldown&&!danger) return
    const key=nextLesson(p,danger,p.practice?p.lessons:meta.data.lessons)
    if(!key) return
    if(p.practice) p.lessons[key]=true
    else if(!meta.showLesson(key)) return
    this.left=duration
    this.cooldown=1.12
    this.text=p.flight&&key==='chasm'?'变道避险':lessons[key]
  }
}

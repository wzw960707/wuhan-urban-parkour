import { hazards } from './ruins.js'
import { evadeDirection } from './run.js'

const buffs=[
  ['giant','巨灵'],['flight','滑翔'],['mini','缩小'],['boost','提速'],
  ['plum','酸梅汤'],['slow','沙漏'],['duck','麻辣'],['egg','暖胃'],
  ['soup','藕丝'],['magnet','磁铁'],['double','双倍']
]

// Compact only the live instruments. Pause, results and rankings retain
// exact counts and every running timer.
export function compactCount(n) {
  if(n>=1e8) return Math.floor(n/1e7)/10+'亿'
  if(n>=1e6) return Math.floor(n/1e3)/10+'万'
  return String(Math.floor(n))
}

export function statusLine(p,compact=false) {
  const protection=p.grace?'保护 '+Math.ceil(p.grace)+'s':p.shield?'护盾 ×'+p.shield:'无盾'
  const parts=[]
  if(p.drag) parts.push('减速')
  if(p.gong) parts.push('↓ 鸣锣')
  if(p.sesame) parts.push(`爆币 ×${p.bounces}`)
  for(const [key,name] of buffs) if(p[key]) parts.push(name+Math.ceil(p[key])+'s')
  if(p.dash) parts.push('拾取 ×2')
  if(p.streak>=3) parts.push(compact?compactCount(p.streak)+' 连击':p.streak+' 连击')
  if(compact&&parts.length>2) parts.splice(2,parts.length-2,'+'+(parts.length-2))
  return [protection,...parts].join(' · ')
}

export function ruinsPrompt(p,item,items) {
  const dir=evadeDirection(item,items,p)
  const action={left:'← 左移',right:'→ 右移',left2:'←← 左移两道',right2:'→→ 右移两道',
    either:'左右避让',jump:'↑ 跳跃',slide:'↓ 滑铲'}[dir]
  const exit=(item.z-p.distance+item.length+.27)/p.speed
  const ready=dir==='slide'?exit<=p.gear.slide-.05:dir==='jump'?exit<=.71:true
  return {ready,text:hazards[item.kind].name+' · '+(ready?'':'准备 ')+action}
}

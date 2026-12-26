import { hazards, biomes } from './ruins.js'
import { areas, SECTION } from './route.js'
import { evadeDirection } from './run.js'

const buffs=[
  ['giant','巨灵'],['flight','滑翔'],['mini','缩小'],['boost','提速'],
  ['plum','酸梅汤'],['slow','沙漏'],['duck','麻辣'],['egg','暖胃'],
  ['soup','藕丝'],['magnet','磁铁'],['double','双倍']
]

const timers=[['grace','保护'],['drag','减速'],['sesame','爆币'],...buffs]
export function liveBuffs(p) {
  const lengths={grace:p.revived?2.5:p.gear.protection,drag:.32,sesame:7,giant:3.8,flight:p.airTime??2.6,
    mini:5,boost:p.ruins?3:2.5,plum:3,slow:p.gear.slow,duck:6,egg:9,soup:7,magnet:p.gear.magnet,double:p.gear.double}
  const list=[]
  for(const [key,name] of timers) {
    if(!p[key]) continue
    const seconds=Math.ceil(p[key]-1e-9)
    list.push({key,name,seconds,urgent:seconds<=2,ratio:Math.min(1,p[key]/(p.buffLengths?.[key]??lengths[key]))})
  }
  return list
}

const obstacles={barrier:'围挡',bikes:'单车',bus:'大型车辆',taxi:'迎面车辆',low:'限高架'}
export function diagnosis(p) {
  if(!p.fatal) return ''
  const {kind,direction}=p.fatal
  const action={jump:'提前起跳',slide:'下滑滑铲',left:'向左变道',right:'向右变道',
    left2:'向左连换两道',right2:'向右连换两道',either:'左右变道'}[direction]
  const target=hazards[kind]?.name??obstacles[kind]
  return (kind==='chasm'?'落入':'撞上')+target+' · '+action
}

export function highlights(p) {
  const stops=p.ruins?biomes:areas
  const name=id=>stops[id].split(' · ')[0]
  const count=Math.floor(p.distance/SECTION)
  const route=name(p.route[0])+(count?' → '+name(p.area):'')
  const best=p.ruins?'碎片 ×'+p.relics.length:'套餐 ×'+p.meals
  const record=p.breaks?' · 突破 ×'+p.breaks:''
  return `${route} · 完成 ${count} ${p.ruins?'区':'站'} · ${best} · ${p.events} 次事件${record}`
}

export function compactCount(n) {
  if(n>=1e8) return Math.floor(n/1e7)/10+'亿'
  if(n>=1e6) return Math.floor(n/1e3)/10+'万'
  return String(Math.floor(n))
}

export function statusLine(p) {
  const protection=p.grace?'保护 '+Math.ceil(p.grace)+'s':p.shield?'护盾 ×'+p.shield:'无盾'
  const parts=[]
  if(p.drag) parts.push('减速')
  if(p.styles?.length) parts.push(p.styles.map(c=>c.title).join(' / '))
  if(p.gong) parts.push('↓ 鸣锣')
  if(p.sesame) parts.push(`爆币 ×${p.bounces}`)
  for(const [key,name] of buffs) if(p[key]) parts.push(name+Math.ceil(p[key])+'s')
  if(p.dash) parts.push('拾取 ×2')
  if(p.streak>=3) parts.push(p.streak+' 连击')
  return [protection,...parts].join(' · ')
}

export function ruinsPrompt(p,item,items) {
  const dir=evadeDirection(item,items,p)
  const action={left:'← 左移',right:'→ 右移',left2:'←← 左移两道',right2:'→→ 右移两道',
    either:'左右避让',jump:'↑ 跳跃',slide:'↓ 滑铲'}[dir]
  const exit=(item.z-p.distance+item.length+.27)/p.speed
  const ready=dir==='slide'?exit<=p.gear.slide-.05:dir==='jump'?exit<=.71:true
  return {ready,text:(item.sweep?'守卫横扫':hazards[item.kind].name)+' · '+(ready?'':'准备 ')+action}
}

import { themes } from './route.js'
import { levels, modes, tourSeed, seeded } from './events.js'
import { dailyStart } from './ruins.js'

export const rules={
  slide:{name:'滑铲加速',tip:'贴地滑铲时提速 3 m/s'},
  lift:{name:'轻盈飞跃',tip:'起跳后重力降低 10%，速降不变'},
  feast:{name:'双倍盛宴',tip:'江城套餐奖励翻倍，奇境首次碎片金徽翻倍'}
}
export function weekRule(monday=0) {
  // A three-week deck guarantees one of each rule. Shuffle the other two
  // around a fixed opener so even adjoining decks never repeat a week.
  const week=Math.floor(monday/7)
  const order=Object.keys(rules)
  const random=seeded(Math.imul(Math.floor(week/3),0x9e3779b9))
  if(random()<.5) [order[1],order[2]]=[order[2],order[1]]
  return order[week%3]
}
const binary=value=>value==='0'||value==='1'
const unsigned=value=>/^(0|[1-9][0-9]{0,9})$/.test(value)&&Number(value)<=0xffffffff

export function parseChallenge(search) {
  const q=new URLSearchParams(search)
  const keys=['map','seed','mode','level','risk','theme','start','rule','complete']
  for(const key of q.keys()) if(!keys.includes(key)||q.getAll(key).length!==1) return null
  const map=q.get('map')??'wuhan', mode=q.get('mode')??'endless'
  const level=q.get('level')??(mode==='daily'?'hard':'normal')
  const risk=q.get('risk')??'0', theme=q.get('theme')??'all'
  const seed=q.get('seed'), rule=q.get('rule'), complete=q.get('complete')??'0'
  if(!['wuhan','ruins'].includes(map)||!unsigned(seed)||!binary(risk)||!binary(complete)||
    !Object.hasOwn(levels,level)||!Object.hasOwn(themes,theme)||rule!==null&&!Object.hasOwn(rules,rule)) return null
  if(mode==='daily'?map!=='ruins':!Object.hasOwn(modes,mode)) return null
  if(mode!=='endless'&&(risk!=='0'||level!==(mode==='daily'?'hard':'normal'))) return null
  if(mode==='tour'&&Number(seed)!==tourSeed||map==='ruins'&&theme!=='all'||map==='wuhan'&&complete==='1') return null
  const start=q.get('start')??String(mode==='daily'?dailyStart(Number(seed)):themes[theme].stops[0])
  if(!unsigned(start)||(map==='ruins'?Number(start)>=8:!themes[theme].stops.includes(Number(start)))) return null
  if(mode==='daily'&&Number(start)!==dailyStart(Number(seed))) return null
  return {map,mode,level,risk:risk==='1',seed:Number(seed),theme,rule,complete:complete==='1',
    startArea:map==='wuhan'?Number(start):0,ruinsStart:map==='ruins'?Number(start):0}
}

export function challengeLink(p,href=location.href) {
  const url=new URL(href)
  url.search=new URLSearchParams({map:p.map,seed:p.seed,mode:p.mode,level:p.level,risk:Number(p.risk),
    start:p.route[0],theme:p.ruins?'all':p.theme})
  if(p.rule) url.searchParams.set('rule',p.rule)
  if(p.ruins&&p.complete) url.searchParams.set('complete','1')
  url.hash=''
  return url.href
}

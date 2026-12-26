import { SECTION } from './route.js'

// The first rail of a pattern is optional. The ground-level trail is
// reserved before laying out either obstacle, even at maximum density.
export const pieces={
  wuhan:[
    ['三连拍','barrier','low','bus'],
    ['弯腰节拍','low','bikes','low'],
    ['交错车阵','taxi','bus','taxi'],
    ['街头跨栏','bikes','barrier','low'],
    ['追车接力','low','taxi','barrier']
  ],
  ruins:[
    ['飞越石门','chasm','lintel','guardian'],
    ['断桥钟摆','chasm','hammer','drum'],
    ['尖刺连跳','chasm','spikes','lintel'],
    ['滚石追击','chasm','drum','boulder']
  ]
}

export function pattern(map,section,seed) {
  if(section===0) return null
  const deck=pieces[map]
  const [name,...kinds]=deck[(section-1+(seed>>>9))%deck.length]
  return {name,kinds,stagger:map==='wuhan'&&kinds[1]==='bus'}
}

// Four-station waves grow from one high-pressure station to three.
// Each cycle opens with a recovery station. Never reduce the minimum gap.
export function waveAt(section) {
  if(section<6) return {number:0,pressure:0}
  const number=1+Math.floor((section-6)/4)
  const phase=(section-6)%4
  return {number,pressure:phase<=Math.min(number,3)&&phase>0?phase:0}
}

export const maxShield=3
export function grantShield(p) {
  if(p.shield<maxShield) {
    p.shield++
    return '护盾 +1'
  }
  p.score+=150
  return '满盾转化 +150 分'
}

export const gateOffset=188
export const gateSection=section=>section%3===1
// One icon and one short, explicit trade-off per lane. The offer is seeded
// independently of obstacles so preview, replay and the physical signs agree.
export const gates=[
  ['dodgeBoost','闪避回能','闪','闪避回能 ×2',0xffb74f],
  ['shield','护盾补给','盾','护盾 +1，满盾 +150 分',0x47fff4],
  ['magnetBoost','磁场扩张','磁','吸附距离 ×1.5',0xf08cff],
  ['greed','疾风贪婪','风','币值 +50%，跑速 +2',0xff784a],
  ['breaker','破障滑铲','破','滑铲破障，每次耗能 8%',0xffca62],
  ['storm','孤勇磁暴','雷','常驻磁铁，失去一层盾',0x8bf3ff],
  ['rage','血怒连击','怒','拾币连击 ×2，断连更快',0xff6474],
  ['lift','凌空飞燕','燕','跳速 +10%，滑铲缩短 0.2s',0x8cfcb9],
  ['vault','蓄能金库','蓄','拾币回能 +1%，基础分 −2',0xafbaff],
  ['finisher','余震','震','终结范围翻倍，冲刺缩短 0.4s',0xff9bcd],
  ['echo','踏浪回声','浪','精准落地额外回能 30%',0x7bdaff],
  ['pulse','闪击','击','极限闪避得分 ×2，失去一层盾',0xfdeb71]
].map(([id,title,icon,tip,color])=>({id,title,icon,tip,color}))

export function gateChoices(seed,section) {
  const pool=gates.slice()
  let state=(seed^Math.imul(section,0x9e3779b9))>>>0
  return Array.from({length:3},()=>{
    state=(Math.imul(state,1664525)+1013904223)>>>0
    return pool.splice(Math.floor(state*pool.length/4294967296),1)[0]
  })
}

export function takeGate(p,card) {
  const {id,title,tip}=card
  if(id==='shield') return grantShield(p)
  if(p.styles.includes(card)) {
    p.score+=160
    return title+' · 已激活 +160 分'
  }
  p.styles.push(card)
  if(id!=='lift') p[id]=true
  if(id==='storm'||id==='pulse') p.shield=Math.max(0,p.shield-1)
  if(id==='lift') {
    p.gear.jump*=1.1
    p.gear.slide-=.2
  }
  if(id==='finisher') p.gear.duration-=.4
  return title+' · '+tip
}

export function updateGate(p,last,emit) {
  const section=Math.floor(last/SECTION)
  const z=section*SECTION+gateOffset
  p.gate=gateSection(section)&&z-p.distance<84&&z-p.distance>-3?z:null
  if(!p.gate) return
  if(p.offerZ!==z) {
    p.offerZ=z
    p.offer=gateChoices(p.seed,section)
  }
  if(last<z-52&&p.distance>=z-52) emit('preview','流派门 · 变道查看契约')
  if(last>=z||p.distance<z) return
  p.gates++
  emit('gate',takeGate(p,p.offer[p.lane+1]))
}

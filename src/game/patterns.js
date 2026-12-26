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

export const gateOffset=188
export const gateSection=section=>section%3===1
export const gates=[
  {title:'闪避回能 ×2',color:0xffb74f},
  {title:'护盾 +1',color:0x47fff4},
  {title:'磁力 ×1.5',color:0xf08cff}
]
export function updateGate(p,last,emit) {
  const section=Math.floor(last/SECTION)
  const z=section*SECTION+gateOffset
  p.gate=gateSection(section)&&z-p.distance<84&&z-p.distance>-3?z:null
  if(!p.gate) return
  if(last<z-46&&p.distance>=z-46) emit('preview','补给光门 · 选一道穿过')
  if(last>=z||p.distance<z) return
  const lane=p.lane
  const repeat=lane===-1&&p.dodgeBoost||lane===1&&p.magnetBoost
  if(lane===-1) p.dodgeBoost=true
  else if(lane===1) p.magnetBoost=true
  else p.shield++
  p.gates++
  // Already-owned styles convert to a small, immediate reward.
  if(repeat) p.score+=160
  emit('gate',gates[lane+1].title+(repeat?' · 已激活 +160 分':lane?' · 本局有效':''))
}

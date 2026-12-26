export const groups={hero:'角色',board:'滑板',power:'道具',active:'主动槽',skin:'限定',trail:'尾焰'}
export const trails={
  noodles:{name:'热干面金焰',color:'#ffb323',accent:'#fff09d',price:3200},
  petals:{name:'东湖樱雨',color:'#ff89bb',accent:'#ffe1f0',price:4100},
  aurora:{name:'极光星河',color:'#4ffce8',accent:'#c398ff',price:5200},
  thunder:{name:'雷电残影',color:'#969aff',accent:'#f5ffff',price:6500}
}
export const boxPrice={wallet:4400,badges:15}
export function openBox(profile,account,random=Math.random) {
  const remaining=Object.keys(trails).filter(id=>!profile.ranks[id])
  if(!remaining.length||!Object.hasOwn(boxPrice,account)||profile[account]<boxPrice[account]) return null
  const id=remaining[Math.floor(random()*remaining.length)]
  profile[account]-=boxPrice[account]
  profile.ranks[id]=1
  profile.equipped.trail=id
  return id
}
export const catalog={
  plain:{group:'trail',name:'原色拖尾',price:0,max:1,info:()=>'跟随速度与增益变色'},
  ...Object.fromEntries(Object.entries(trails).map(([id,{name,price}])=>
    [id,{group:'trail',name,price,max:1,info:()=>'专属拖尾、板底辉光与破盾碎片'}])),
  runner:{group:'hero',name:'江城少年',price:0,max:3,info:rank=>`开局能量 +${(rank-1)*15}%`},
  guard:{group:'hero',name:'桥头守卫',price:180,max:3,info:rank=>`开局额外护盾 1 层 · 受击保护 +${(rank-1)*0.4}s`},
  courier:{group:'hero',name:'追风信使',price:240,max:3,info:rank=>`冲刺能耗 −${rank*10}% · 每次破障续航 0.25s`},
  walker:{group:'hero',name:'楚风面具行者',badges:true,price:30,max:1,info:()=>'徽章限定 · 开局能量 +15% · 跳速 +4%'},
  shoes:{group:'board',name:'轻装跑鞋',price:0,max:1,info:()=>'原速奔跑 · 标准起跳'},
  wave:{group:'board',name:'踏浪板',price:120,max:3,info:rank=>`速度 +${rank*3}% · 滑铲 +${(rank*0.1).toFixed(1)}s`},
  crane:{group:'board',name:'飞鹤板',price:160,max:3,info:rank=>`起跳速度 +${rank*3}% · 滑铲 +${(rank*0.05).toFixed(2)}s · 二段跳延长滞空，高空拾取范围 +35%`},
  magnet:{group:'power',name:'磁铁',price:0,max:4,info:(rank,ruins)=>`跨道吸附${ruins?'金徽':'通币'} ${8+rank}s`},
  shield:{group:'power',name:'护盾',price:0,max:2,info:(rank,ruins)=>ruins?`开局护盾 ${rank} 层`:`开局与三鲜豆皮补给 ${rank} 层盾`},
  double:{group:'power',name:'积分牌',price:0,max:3,info:rank=>`双倍积分 ${8+rank*2}s`},
  slow:{group:'active',name:'时光沙漏',price:0,max:3,info:rank=>`减速 50% · ${rank+2}s / 次`},
  bomb:{group:'active',name:'清障脉冲',price:100,max:3,info:rank=>`清除前方 ${30+rank*10}m 障碍 · 可充能`},
  classic:{group:'skin',name:'原色',price:0,max:1,info:()=>'随角色切换配色'},
  neon:{group:'skin',name:'江汉霓虹',price:5,max:1,info:(_,ruins)=>'限定紫金外套 · '+(ruins?'无伤过区':'无伤完成事件')+'收集徽章'}
}

export function defaultGear() {
  const ranks={}, equipped={}
  for(const [id,item] of Object.entries(catalog)) {
    ranks[id]=item.price===0?1:0
    if(item.price===0&&item.group!=='power') equipped[item.group]=id
  }
  return {ranks,equipped}
}

export function priceFor(profile,id) {
  const rank=profile.ranks[id]
  if(rank>=catalog[id].max) return 0
  if(!rank) return catalog[id].price
  // Keep the first upgrade accessible. Later ranks are longer-term goals.
  return id==='shield'?260:[0,90,360,720][rank]
}

export function shopAction(profile,action,id) {
  if(!Object.hasOwn(catalog,id)) return false
  const {group,max}=catalog[id], rank=profile.ranks[id]
  if(action==='buy') {
    const cost=priceFor(profile,id), currency=group==='skin'||catalog[id].badges?'badges':'wallet'
    if(rank>=max||profile[currency]<cost) return false
    profile[currency]-=cost
    profile.ranks[id]++
    if(!rank) profile.equipped[group]=id
  } else if(action==='equip'&&rank&&group!=='power') profile.equipped[group]=id
  else return false
  return true
}

export function loadout({ranks,equipped}) {
  const {hero,board,active,skin}=equipped
  const heroRank=ranks[hero], boardRank=ranks[board]
  return {
    hero,board,active,skin,trail:equipped.trail??'plain',
    shield:ranks.shield, extra:hero==='guard'?1:0,
    protection:1.65+(hero==='guard'?(heroRank-1)*0.4:0),
    energy:hero==='walker'?15:hero==='runner'?(heroRank-1)*15:0,
    duration:4/(hero==='courier'?1-heroRank*0.1:1),
    pace:board==='wave'?1+boardRank*0.03:1,
    jump:(board==='crane'?1+boardRank*0.03:1)*(hero==='walker'?1.04:1),
    slide:0.85+(board==='wave'?boardRank*0.1:board==='crane'?boardRank*0.05:0),
    magnet:8+ranks.magnet,double:8+ranks.double*2,
    slow:ranks.slow+2, radius:30+ranks.bomb*10
  }
}

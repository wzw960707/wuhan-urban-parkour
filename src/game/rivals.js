export const targets={
  wuhan:[['蛇山夜跑侠',960],['汉口飞毛腿',1500],['轮渡老司机',2200],['光谷加班王',3200],['江城传说',5000]],
  ruins:[['藤蔓斥候',420],['熔岩行者',800],['云岛飞羽',1280],['星盘守护者',1600],['雷霆领主',3200]]
}
const metres=sample=>Array.isArray(sample)?sample[0]:sample
const lane=sample=>Array.isArray(sample)?sample[1]:0
export function validTrace(trace) {
  return Array.isArray(trace)&&trace.length>0&&trace.length<=3601&&trace.every((sample,i)=>{
    const d=metres(sample)
    return Number.isSafeInteger(d)&&d>=0&&(!i||d>=metres(trace[i-1]))&&
      (!Array.isArray(sample)||sample.length===2&&[-1,0,1].includes(lane(sample)))
  })
}

export function ghostAt(ghost,t) {
  const i=Math.floor(t), a=ghost?.trace[i], b=ghost?.trace[i+1]
  if(a==null||b==null) return null
  const f=t-i
  return {z:metres(a)+(metres(b)-metres(a))*f,lane:lane(a)+(lane(b)-lane(a))*f}
}

export function milestones(map,ghost) {
  const list=targets[map].map(([name,z])=>({name,z}))
  if(ghost?.distance) {
    const same=list.find(mark=>mark.z===ghost.distance)
    if(same) {
      same.personal=true
      same.name+=' · 个人最佳'
    } else list.push({name:'个人最佳',z:ghost.distance,personal:true})
  }
  return list.sort((a,b)=>a.z-b.z)
}

// An offline pacer follows its own clock when no prior split exists.
export function pacer(p) {
  const best=ghostAt(p.ghost,p.elapsed)
  if(best) return best
  if(p.ghost) return null
  const t=p.elapsed
  const z=7+15.7*t+12.1*(t-42*(1-Math.exp(-t/42)))
  if(z>targets[p.map].at(-1)[1]) return null
  return {z,lane:Math.sin(t*1.2),npc:true}
}

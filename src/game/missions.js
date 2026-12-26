import { levels, seeded } from './events.js'
import { SECTION, areas, sectionAt } from './route.js'

export const currency=p=>p.map==='ruins'?'金徽':'通币'
export const taskTitle=(task,p)=>task.key==='picked'?'单局拾取'+currency(p):
  task.key==='magnetCoins'?'吸附'+currency(p):task.title

// One mission per tier, per period. A task key has a single meaning within
// a period, so counters from an earlier v2 save remain valid.
export const pool=[
  ['picked','单局拾取',80,350,true],
  ['distance','累计里程',600,6000],
  ['jumpsMade','腾空跳跃',6,60],
  ['slidesMade','滑铲或速降',4,40],
  ['turnsMade','变换车道',12,140],
  ['stops','跑完站区',3,30],
  ['magnetCoins','吸附',50,400],
  ['events','完成事件',2,10],
  ['gates','穿越补给光门',2,10],
  ['meals','江城拼套餐',2,12,false,'wuhan'],
  ['shards','奇境断桥拾宝',2,10,false,'ruins'],
  ['dashes','启动冲刺',3,24],
  ['dodges','极限闪避',3,20],
  ['clean','开局无伤距离',600,1000,true],
  ['chainBest','单局连续闪避',2,3,true],
  ['cleanStops','无伤完成站区',4,24],
  ['highScore','单局得分',10000,40000,true],
  ['peak','单局连击倍率',5,5,true]
]
const rotations=new Map()
export function rotation(period,id) {
  const week=period==='week', key=period+id
  if(rotations.has(key)) return rotations.get(key)
  const random=seeded(Math.imul(id,week?0x85ebca6b:0x9e3779b9))
  const tasks=[0,1,2].map(i=>{
    const [key,title,dayTarget,weekTarget,best,map]=pool[i*6+Math.floor(random()*6)]
    return {period,key,title,map,best,target:week?weekTarget:dayTarget,reward:(week?[120,150,180]:[30,35,40])[i]}
  })
  if(rotations.size>=12) rotations.clear()
  rotations.set(key,tasks)
  return tasks
}

const achievements=[
  {period:'all',key:'peak',title:'火力全开 · 连击倍率',target:5,reward:60,best:true},
  {period:'all',key:'distance',title:'长跑健将 · 累计里程',target:10000,reward:300},
  {period:'all',key:'biomes',title:'八境旅人 · 探索奇境',target:8,reward:180,collection:true},
  {period:'all',key:'relics',title:'失落的星盘 · 找齐碎片',target:8,reward:320,collection:true},
  {period:'all',key:'artifacts',title:'奇物猎手 · 使用遗物',target:4,reward:120,collection:true},
  {period:'all',key:'discovered',title:'江城美食家 · 寻遍七味',target:7,reward:150,collection:true},
  {period:'all',key:'landmarks',title:'四站打卡 · 单局区域',target:4,reward:100,best:true}
]

export function missionsFor(profile) {
  return [...rotation('day',profile.day.id),...rotation('week',profile.week.id),...achievements]
}

function runAmount(task,player) {
  if(task.map&&task.map!==player.map) return 0
  if(task.key==='highScore') return Math.floor(player.score)
  if(task.key==='shards') return player.shards??player.relics.length
  if(task.key==='stops') return Math.floor(player.distance/SECTION)
  if(task.key==='landmarks') return Math.min(4,player.route?.length??4,1+Math.floor(player.distance/SECTION))
  return Math.floor(player[task.key]??0)
}

export function progress(profile,task,player) {
  const current=profile[task.period][task.key]??0
  if(!player) return current
  if(task.collection) return profile[task.key].length
  const amount=runAmount(task,player)
  return task.best?Math.max(current,amount):current+amount
}

export function awardMissions(profile,player,feedback) {
  const before=profile.all.distance
  for(const task of missionsFor(profile)) {
    const old=progress(profile,task), next=progress(profile,task,player)
    profile[task.period][task.key]=next
    if(old<task.target&&next>=task.target) {
      profile.wallet+=task.reward
      feedback.push(`${taskTitle(task,player)} +${task.reward}`)
    }
  }
  if(!rotation('week',profile.week.id).some(task=>task.key==='distance'))
    profile.week.distance=(profile.week.distance??0)+Math.floor(player.distance)
  for(const level of Object.values(levels)) {
    if(before<level.unlock&&profile.all.distance>=level.unlock) feedback.push(`解锁${level.name}难度`)
  }
}

export function goal(profile,player) {
  if(player.mode==='timed') return `限时冲线 · 剩余 ${Math.ceil(60-player.elapsed)}s`
  if(player.practice) return player.lap?`距终点 ${Math.ceil(player.finish-player.distance)}m`:'不入榜 · 不结算奖励'
  if(player.mode==='daily') return `今日奇境 · 最高 ${profile.day.ruinsBest??0} · 余 ${Math.ceil(player.finish-player.distance)}m`
  if(player.mode==='tour') return `地标巡礼 · 距终点 ${Math.ceil(player.finish-player.distance)}m`
  let completed
  for(const task of missionsFor(profile)) {
    if(task.collection||task.map&&task.map!==player.map) continue
    if(progress(profile,task)>=task.target) continue
    // A previous personal best does not count toward this run's quota.
    const current=task.best?runAmount(task,player):progress(profile,task,player)
    const remaining=task.target-current
    if(remaining<=0) {
      completed??=`达成 · ${taskTitle(task,player)} +${task.reward}`
      continue
    }
    if(task.key==='clean'&&player.hits) continue
    return `${taskTitle(task,player)} · 还差 ${remaining}${['distance','clean'].includes(task.key)?'m':''} / +${task.reward}`
  }
  if(completed) return completed
  if(player.ruins) return `奇境探索 ${new Set([...profile.biomes,...player.biomes]).size}/8 · 本局碎片 ${player.relics.length}/8`
  return `再跑 ${Math.ceil(SECTION-player.distance%SECTION)}m · ${areas[sectionAt(player.distance+SECTION,player.route)]}`
}

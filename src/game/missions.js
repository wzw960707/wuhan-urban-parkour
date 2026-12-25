import { levels } from './events.js'
import { SECTION, areas, sectionAt } from './route.js'

export const missions=[
  {period:'day',key:'picked',title:'单局拾取通币',target:80,reward:30,best:true},
  {period:'day',key:'magnetCoins',title:'磁铁吸币',target:50,reward:35},
  {period:'day',key:'dodges',title:'极限闪避',target:3,reward:40},
  {period:'week',key:'clean',title:'开局无伤距离',target:1000,reward:120,best:true},
  {period:'week',key:'events',title:'完成事件',target:10,reward:150},
  {period:'week',key:'distance',title:'累计里程',target:6000,reward:180},
  {period:'all',key:'peak',title:'火力全开 · 连击倍率',target:5,reward:60,best:true},
  {period:'all',key:'distance',title:'江城常客 · 累计里程',target:10000,reward:300},
  {period:'all',key:'biomes',title:'八境旅人 · 探索奇境',target:8,reward:180,collection:true},
  {period:'all',key:'relics',title:'失落的星盘 · 找齐碎片',target:8,reward:320,collection:true},
  {period:'all',key:'artifacts',title:'奇物猎手 · 使用遗物',target:4,reward:120,collection:true},
  {period:'all',key:'discovered',title:'江城美食家 · 寻遍七味',target:7,reward:150,collection:true},
  {period:'all',key:'landmarks',title:'四站打卡 · 单局地标',target:4,reward:100,best:true}
]

export function progress(profile,task,player) {
  const current=profile[task.period][task.key]??0
  if(!player) return current
  if(task.collection) return profile[task.key].length
  const amount=task.key==='landmarks'?Math.min(4,player.route?.length??4,1+Math.floor(player.distance/SECTION)):Math.floor(player[task.key])
  return task.best?Math.max(current,amount):current+amount
}

export function awardMissions(profile,player,feedback) {
  const before=profile.all.distance
  for(const task of missions) {
    const old=progress(profile,task), next=progress(profile,task,player)
    profile[task.period][task.key]=next
    if(old<task.target&&next>=task.target) {
      profile.wallet+=task.reward
      feedback.push(`${task.title} +${task.reward}`)
    }
  }
  for(const level of Object.values(levels)) {
    if(before<level.unlock&&profile.all.distance>=level.unlock) feedback.push(`解锁${level.name}难度`)
  }
}

export function goal(profile,player) {
  if(player.mode==='timed') return `限时冲线 · 剩余 ${Math.ceil(60-player.elapsed)}s`
  if(player.mode==='daily') return `今日奇境 · 最高 ${profile.day.ruinsBest??0} · 余 ${Math.ceil(player.finish-player.distance)}m`
  if(player.mode==='tour') return `地标巡礼 · 距终点 ${Math.ceil(player.finish-player.distance)}m`
  if(player.ruins) return `奇境探索 ${new Set([...profile.biomes,...player.biomes]).size}/8 · 本局碎片 ${player.relics.length}/8`
  for(const task of missions) {
    if(task.collection) continue
    if(progress(profile,task)>=task.target) continue
    const remaining=task.target-progress(profile,task,player)
    if(remaining<=0) return `达成 · ${task.title} +${task.reward}`
    if(task.key==='clean'&&player.hits) continue
    return `${task.title} · 还差 ${remaining}${['distance','clean'].includes(task.key)?'m':''} / +${task.reward}`
  }
  return `再跑 ${Math.ceil(SECTION-player.distance%SECTION)}m · ${areas[sectionAt(player.distance+SECTION,player.route)]}`
}

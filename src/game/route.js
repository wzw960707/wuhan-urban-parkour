export const TILE = 40
export const SECTION = 5 * TILE
export const LANE = 2.65

export const areas = [
  '江汉路 · 江汉关','武汉长江大桥','黄鹤楼 · 蛇山古道','光谷广场',
  '武汉地铁','武汉火车站','黄鹤楼室内','东湖绿道',
  '武汉动物园','木兰草原','木兰盛天','欢乐谷 · 游乐场'
]
export const themes = {
  all:{name:'全城 12 站',stops:areas.map((_,i)=>i)},
  classic:{name:'经典地标',stops:[0,1,2,3]},
  nature:{name:'自然山水',stops:[7,8,9,10]},
  indoor:{name:'室内枢纽',stops:[4,5,6]},
  fun:{name:'游乐奇观',stops:[11,3,7,8]}
}
export const mod = (n, base) => ((n % base) + base) % base
export const indoors = area => area>=4 && area<=6
// Relative to each station. The opening tutorial and palace stay level.
export const deck=[2,19,28,43,72,87,106]
export const deckHeight=1.65
export function deckType(section,area) {
  if(section<=0) return null
  if(area===4) return 'metro'
  if(area===5) return 'glass'
  return [1,7,10].includes(area)?'open':null
}
export const deckNames={open:'高架栈道',metro:'车厢顶',glass:'玻璃连廊'}
export function deckAt(type,z,lane=0) {
  if(!type) return 0
  const [a,b,c,d,e,f,g]=deck
  const ramp=Math.max(0,Math.min(1,(z-a)/(b-a),(g-z)/(g-f)))
  const fork=Math.max(0,Math.min(1,(z-c)/(d-c),(f-z)/(f-e)))
  if(type!=='open') return Math.max(0,lane)*fork*(type==='metro'?1.15:1.38)
  return deckHeight*ramp+fork*lane*(lane<0?deckHeight:1.05)
}
export function floorAt(z,route=themes.all.stops,lane=0) {
  const section=Math.floor(z/SECTION)
  return deckAt(deckType(section,route[mod(section,route.length)]),z-section*SECTION,lane)
}

export const passage = area => indoors(area)?'车站通道':'桥下补给'

// Route order is fixed at launch. Distance, seeded rows and event timing
// stay relative to the start, even when the first landmark changes.
export function routeFor(theme,startArea) {
  const stops=themes[Object.hasOwn(themes,theme)?theme:'all'].stops
  const index=Math.max(0,stops.indexOf(startArea))
  return stops.slice(index).concat(stops.slice(0,index))
}
export const sectionAt = (distance,route=themes.all.stops) => route[mod(Math.floor(distance / SECTION),route.length)]

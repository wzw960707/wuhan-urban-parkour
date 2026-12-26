export const TILE = 40
export const SECTION = 5 * TILE
export const LANE = 2.65

// The second station has one raised, three-lane boardwalk. Player height
// stays relative to the running surface, airborne velocity is world-space.
export const deck=[202,219,287,306]
export const deckHeight=1.65
export function floorAt(z) {
  const [a,b,c,d]=deck
  return deckHeight*Math.max(0,Math.min(1,(z-a)/(b-a),(d-z)/(d-c)))
}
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
export const passage = area => indoors(area)?'车站通道':'桥下补给'

// Route order is fixed at launch. Distance, seeded rows and event timing
// stay relative to the start, even when the first landmark changes.
export function routeFor(theme,startArea) {
  const stops=themes[Object.hasOwn(themes,theme)?theme:'all'].stops
  const index=Math.max(0,stops.indexOf(startArea))
  return stops.slice(index).concat(stops.slice(0,index))
}
export const sectionAt = (distance,route=themes.all.stops) => route[mod(Math.floor(distance / SECTION),route.length)]

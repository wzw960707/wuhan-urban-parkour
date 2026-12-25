export const TILE = 40
export const SECTION = 6 * TILE
export const LANE = 2.65
export const areas = ['江汉路 · 江汉关', '武汉长江大桥', '黄鹤楼 · 蛇山古道', '光谷广场']
export const mod = (n, base) => ((n % base) + base) % base
export const sectionAt = distance => mod(Math.floor(distance / SECTION), areas.length)

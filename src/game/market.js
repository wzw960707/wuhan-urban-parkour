// Order on the route doubles as a recipe card. Only food breaks a pair.
export const dishes={
  bowl:'热干面',doupi:'三鲜豆皮',plum:'冰镇酸梅汤',sesame:'欢喜坨',
  egg:'蛋酒',duck:'香辣鸭脖',soup:'排骨藕汤'
}
export const meals=[
  ['bowl','sesame','过早双响','双倍积分 5s'],
  ['doupi','egg','桥头暖胃','磁铁 6s'],
  ['plum','duck','冰火两重天','能量全满'],
  ['bowl','soup','藕断丝连','连击 +12']
]
export const mealWindow=6
export function partnerFor(p) {
  const remaining=mealWindow-(p.time-p.lastBite)
  if(!p.lastDish||remaining<0) return null
  const pairs=meals.filter(([a,b])=>a===p.lastDish||b===p.lastDish)
  // Noodles have two partners. Lead with the one available in this section.
  const [a,b]=pairs.find(pair=>pair===meals[p.section%4])??pairs[0]
  return {dish:dishes[p.lastDish],partner:dishes[p.lastDish===a?b:a],remaining}
}
export const toys=['boost','mini','gong','kite']
export const colors={
  sesame:'#ffdc55',egg:'#fff6a7',duck:'#ff5335',soup:'#fda9b5',
  boost:'#51ffff',mini:'#cba0ff',gong:'#ffac35',kite:'#6cf8ba',meal:'#ffe579',
  wave:'#ffaf40',jackpot:'#ffda56',leafCatch:'#ffb429',surf:'#64dfff'
}

export function refill(p) {
  if(p.activeReady) return ''
  p.activeReady=true
  return ' · 主动槽已充能'
}

export function eat(run,kind) {
  const p=run.p
  p.breakfast[kind]=(p.breakfast[kind]??0)+1
  let effect
  switch(kind) {
    case 'bowl': {
      const gained=run.charge(40)
      effect=gained?`能量 +${gained}%`:'能量已满'
      break
    }
    case 'doupi': {
      const restored=Math.max(0,p.gear.shield-p.shield)
      p.shield+=restored
      effect=restored?`护盾 +${restored}`:'护盾已满'
      break
    }
    case 'plum': p.plum=3;effect='子弹时间 3s';break
    case 'sesame': p.sesame=7;p.bounces=2;coinBurst(run);effect='落地爆币 ×2';break
    case 'egg': p.egg=9;p.drag=0;effect='稳步抗风 9s';break
    case 'duck': p.duck=6;effect='每币 3 连击 · 6s';break
    case 'soup': p.soup=7;effect='锁连击 · 远吸 7s';break
  }
  run.emit(kind,dishes[kind]+' · '+effect)
  const match=p.time-p.lastBite<=mealWindow&&meals.find(([a,b])=>
    (a===p.lastDish&&b===kind)||(b===p.lastDish&&a===kind))
  p.lastBite=p.time
  p.lastDish=match?null:kind
  if(!match) return
  p.meals++
  p.mealSection=p.section
  p.feastFX={variant:match[1],until:p.time+5,beat:0}
  p.paired={name:match[2],until:p.time+1.25}
  const feast=p.rule==='feast', factor=feast?2:1
  switch(match[1]) {
    case 'sesame': p.double=Math.max(p.double,5*factor);break
    case 'egg': p.magnet=Math.max(p.magnet,6*factor);break
    case 'duck': run.charge(100);if(feast) p.score+=100;break
    case 'soup': run.bonus(0,12*factor);break
  }
  const text=feast?(match[1]==='duck'?'满能量 +100 分':match[3].replace(/\d+/,n=>n*2)):match[3]
  run.emit('meal',`套餐 · ${match[2]} · ${text}`+refill(p))
}

// These are real, collectible coins. They converge from above the runner,
// so a bonus never paints a misleading trail into a neighbouring obstacle.
export function coinBurst(run) {
  const p=run.p
  for(let i=-2;i<=2;i++) run.items.push({
    kind:'coin',pickup:true,burst:true,lane:p.lane+i*0.23,
    z:p.distance+8-Math.abs(i),y:p.y+3.6-Math.abs(i)*0.43
  })
}

export function useToy(run,kind) {
  const p=run.p
  switch(kind) {
    case 'boost':
      p.boost=2.5
      run.emit(kind,'江风彩带 · 提速 · 里程分 ×3')
      break
    case 'mini':
      p.mini=5
      run.emit(kind,'黄鹤铃 · 缩小穿限高架 5s')
      break
    case 'gong':
      p.gong=true
      run.emit(kind,'汉锣就绪 · 下滑震开前路')
      break
    case 'kite':
      p.grinding=p.plunge=false
      p.flight=2.6
      p.slide=p.vy=p.flip=p.jumps=p.buffer=0
      p.liftOff=p.y+p.floor
      p.cruise=3.6+p.floor
      for(let i=0;i<10;i++) run.items.push({
        kind:'coin',pickup:true,sky:true,lane:p.lane,
        z:p.distance+p.speed*(0.5+i*0.16),y:4.35+0.37*Math.sin(i*Math.PI/9)
      })
      run.emit(kind,'沙燕风筝 · 飞越车流 · 下滑落地')
      break
  }
}

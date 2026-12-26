import { challengeLink, rules } from './challenge.js'
import { areas } from './route.js'
import { biomes } from './ruins.js'
import { modes, levels } from './events.js'
import { dishes } from './market.js'

const font='"PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif'
const photoWidth=1080,photoHeight=814
const moments={
  start:[1,'起跑瞬间'],dash:[2,'全速冲刺'],meal:[3,'江城套餐'],gate:[4,'流派契约'],
  smash:[5,'强力破障'],perfect:[6,'精准落地'],wave:[7,'鸣锣开道'],breakthrough:[8,'突破里程'],
  record:[9,'刷新纪录'],finisher:[10,'终结震波'],dodge:[11,'极限闪避']
}

// Prefer the strongest moment, with at most one read per rendered frame.
// Player owns the winning image only for this run. No pixels enter storage.
export class Highlights {
  constructor() { this.reset() }
  reset(best=0) {
    this.best=best
    this.pending=null
    this.rank=0
    this.recorded=false
    this.started=false
  }
  offer(kind) {
    if(!Object.hasOwn(moments,kind)) return
    const candidate=moments[kind]
    if(candidate[0]>(this.pending?.[0]??this.rank)) this.pending=candidate
  }
  check(p) {
    if(!this.started&&p.distance>=18) {
      this.started=true
      this.offer('start')
    }
    if(!this.recorded&&!p.practice&&this.best>0&&Math.floor(p.score)>this.best) {
      this.recorded=true
      this.offer('record')
    }
    return !!this.pending
  }
  capture(p,source,x=.5,y=.62) {
    const moment=this.pending
    this.pending=null
    if(!moment||!source.width||!source.height||p.dead) return
    try {
      const image=document.createElement('canvas')
      const ratio=photoWidth/photoHeight
      const w=Math.min(source.width,source.height*ratio), h=w/ratio
      image.width=Math.min(photoWidth,Math.round(w))
      image.height=Math.min(photoHeight,Math.round(h))
      const left=Math.max(0,Math.min(source.width-w,source.width*x-w*.5))
      const top=Math.max(0,Math.min(source.height-h,source.height*y-h*.63))
      const ctx=image.getContext('2d',{alpha:false})
      ctx.drawImage(source,left,top,w,h,0,0,image.width,image.height)
      // Only on a winning event. A tiny thumbnail detects a cleared buffer
      // and rejects unreadable sources before they can taint the poster.
      const probe=document.createElement('canvas')
      probe.width=probe.height=4
      const sample=probe.getContext('2d')
      sample.drawImage(image,0,0,4,4)
      if(!sample.getImageData(0,0,4,4).data.some((n,i)=>i%4!==3&&n>3)) return
      p.highlight={image,label:moment[1],area:p.area,distance:Math.floor(p.distance)}
      this.rank=moment[0]
    } catch {
      // Retain a previous good frame or let poster() paint the skyline.
    }
  }
}

function paintPhoto(c,shot) {
  if(!shot?.image) return false
  try {
    c.drawImage(shot.image,0,0,photoWidth,photoHeight)
    const shade=c.createLinearGradient(0,0,0,photoHeight)
    shade.addColorStop(0,'#08112cef')
    shade.addColorStop(.36,'#0d1b3a10')
    shade.addColorStop(.74,'#09172b00')
    shade.addColorStop(1,'#10172fef')
    c.fillStyle=shade
    c.fillRect(0,0,photoWidth,photoHeight)
    return true
  } catch { return false }
}

export function poster(p) {
  const canvas=document.createElement('canvas')
  canvas.width=1080
  canvas.height=1440
  const c=canvas.getContext('2d'), myth=p.ruins
  const bright=myth?'#75ffdc':'#ffcf78', edge=myth?'#2bd2bb':'#ff622e'
  const sky=c.createLinearGradient(0,0,0,1120)
  ;(myth?['#0c1f37','#24587a','#ff9988','#191832']:['#171b49','#703865','#ff9661','#191832'])
    .forEach((color,i)=>sky.addColorStop(i/3,color))
  c.fillStyle=sky
  c.fillRect(0,0,1080,1440)
  function text(value,x,y,size,color='#fff',max=920) {
    c.font='900 '+size+'px '+font
    c.fillStyle=color
    c.fillText(String(value),x,y,max)
  }
  const photo=paintPhoto(c,p.highlight)
  if(!photo) {
    c.fillStyle=bright
    c.beginPath();c.arc(763,545,175,0,Math.PI*2);c.fill()
    for(let i=0;i<68;i++) {
      c.fillStyle='#ffffff99'
      c.fillRect(i*227%1080,24+i*107%550,i%3+1,i%3+1)
    }
    for(let layer=0;layer<2;layer++) {
      c.fillStyle=layer?'#292346':'#583b63'
      for(let i=0;i<38;i++) {
        const h=64+Math.sin(i*72+layer)*53+(i*17%118)-layer*37
        const x=i*31-10
        if(myth) {
          c.beginPath();c.moveTo(x-110,820);c.lineTo(x,807-h);c.lineTo(x+95,820);c.fill()
        } else c.fillRect(x,820-h,33,300)
      }
    }
    c.fillStyle='#14182f'
    if(myth) {
      for(let i=0;i<7;i++) c.fillRect(167+i*39,812-i*53,780-i*78,60)
      for(let i=0;i<4;i++) c.fillRect(410+i*86,391,36,106)
      c.fillRect(395,373,326,30)
      c.save();c.translate(555,316);c.rotate(Math.PI/4)
      c.fillStyle=bright;c.fillRect(-27,-27,54,54);c.restore()
    } else {
      for(const x of [185,870]) {
        c.fillRect(x,484,50,390)
        c.fillRect(x-11,475,72,17)
        c.fillRect(x+6,441,38,36)
      }
      c.strokeStyle='#14182f';c.lineWidth=16
      c.beginPath();c.moveTo(-50,670);c.lineTo(211,510);c.quadraticCurveTo(540,823,895,510);c.lineTo(1130,670);c.stroke()
      c.fillRect(0,713,1080,50)
      c.lineWidth=6
      for(let i=0;i<18;i++) {
        const f=i/17,x=211+684*f
        c.beginPath();c.moveTo(x,510+626*f*(1-f));c.lineTo(x,713);c.stroke()
      }
      c.fillStyle=bright
      for(let i=0;i<34;i++) c.fillRect(i*32+4,722,18,6)
    }
  }
  c.fillStyle='#10172f'
  c.fillRect(0,814,1080,626)
  text(myth?'奇境遗迹':'江城疾跑',72,140,86)
  text(myth?'M Y T H I C   R U I N S':'W U H A N   /   U R B A N   P A R K O U R',78,200,28,bright)
  const mode=p.mode==='daily'?'今日奇境':modes[p.mode]
  text([mode,levels[p.level].name,p.risk?'风险合约':'',rules[p.rule]?.name,p.practice?'练习':''].filter(Boolean).join('  /  '),78,photo?246:282,34)
  if(photo) {
    const shot=p.highlight
    c.fillStyle=edge
    c.fillRect(75,709,9,59)
    text(shot.label,107,758,50,bright,360)
    text((myth?biomes:areas)[shot.area]+'  /  '+shot.distance+' m',486,755,33,'#fff',525)
  }
  text('得分',76,902,34,bright)
  text('里程',700,902,34,bright)
  text(Math.floor(p.score).toLocaleString('zh-CN'),68,1027,110,'#fff',570)
  text(Math.floor(p.distance)+' m',692,1027,78,'#fff',315)
  const menu=Object.keys(dishes).filter(id=>p.breakfast[id]).length
  const record=myth?'探索 '+p.biomes.length+'/8    碎片 '+p.relics.length+'/8':'食单 '+menu+'/7    套餐 ×'+p.meals
  text(record+'     极限闪避 ×'+p.dodges,77,1120,41)
  text('起点   '+(myth?biomes:areas)[p.route[0]],77,1196,34,'#cedbf5')
  c.fillStyle=edge;c.fillRect(78,1242,924,4)
  text('挑战种子   '+p.seed,77,1349,44,bright,605)
  // The exact 32 bits, high bit first. This is a visual seed mark, not a QR code.
  for(let i=0;i<32;i++) {
    c.fillStyle=(p.seed>>>(31-i))&1?bright:'#46597c'
    c.fillRect(727+i%8*35,1279+Math.floor(i/8)*30,26,21)
  }
  return canvas
}

export async function shareResult(action,p,note,input,preview) {
  const url=challengeLink(p)
  input.hidden=true
  try {
    if(action==='copyLink') {
      await navigator.clipboard.writeText(url)
      note.textContent='挑战链接已复制'
      return
    }
    const canvas=preview??poster(p)
    const blob=new Promise((resolve,reject)=>canvas.toBlob(data=>data?resolve(data):reject(Error('PNG')),'image/png'))
    if(action==='copyPoster') {
      await navigator.clipboard.write([new ClipboardItem({'image/png':blob})])
      note.textContent='成绩海报已复制'
      return
    }
    const a=document.createElement('a')
    a.download=p.map+'-'+p.seed+'.png'
    a.href=URL.createObjectURL(await blob)
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),30000)
    note.textContent='已请求下载 PNG 海报'
  } catch {
    if(action==='copyLink') {
      input.hidden=false
      input.value=url
      input.select()
      note.textContent='剪贴板不可用，请复制下方链接'
    } else note.textContent=action==='copyPoster'?'暂不能复制图片，请选择下载海报':'海报导出失败，请重试'
  }
}

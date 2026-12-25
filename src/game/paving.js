import { canvas, random } from './geometry.js'

// One tile repeats the 20 m pattern twice. At this resolution the lane
// boundaries fall on columns 191 and 321 and the shoulder is 44 px wide.
const finishes=[
  // base, joint, inlay, reflector, gloss
  ['#666273','#443846','#f7dcad','#ffac5d',0.65],
  ['#26254d','#101c38','#5de5ff','#ff57d0',1.15],
  ['#52657a','#243045','#9cefff','#f6c650',1],
  ['#8998aa','#4d596f','#fffbe3','#4675be',0.93],
  ['#964526','#431e25','#ffd081','#ff932d',1.26],
  ['#b17a54','#503d37','#ffedb3','#63f6da',0.45],
  ['#a37f56','#604734','#f3e29d','#bbe756',0.28],
  ['#719641','#507539','#fff4ac','#fbd057',0.13],
  ['#407e8e','#1a3e55','#ddfffe','#70fffa',1.5],
  ['#563376','#301f5b','#fff68b','#f973be',0.96]
]

export function paving(id) {
  const [base,joint,inlay,reflector,gloss]=finishes[id-2]
  const rand=random(931+id)
  const surface=canvas(512,1024,(c,w,h)=>{
    const rect=(x,y,a,b,color)=>{
      c.fillStyle=color
      c.fillRect(x,y,a,b)
    }
    const line=(x,y,a,b,color,width=2)=>{
      c.strokeStyle=color
      c.lineWidth=width
      c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke()
    }
    rect(0,0,w,h,joint)
    const wood=id===6||id===7, glass=id===10, grass=id===9
    const dx=[86,128,64,128,32,256,64,512,128,128][id-2]
    const dy=[43,128,64,128,256,24,32,1024,128,128][id-2]
    for(let y=0;y<h;y+=dy) for(let x=-(y/dy%2)*dx/2;x<w;x+=dx) {
      const gap=glass?4:wood?2:1
      rect(x,y,dx-gap,dy-gap,base)
      rect(x,y,dx-gap,dy-gap,(rand()>.5?'#ffeba0':'#1d2440')+(10+Math.floor(14*rand())).toString(16).padStart(2,'0'))
      rect(x,y,dx-gap,1,'#fffeff48')
      if(glass) {
        const shine=c.createLinearGradient(x,y,x+dx,y+dy)
        for(const [t,a] of [[0,'38'],[.38,'03'],[.4,'52'],[.52,'25'],[.54,'06'],[1,'2d']]) shine.addColorStop(t,'#cdffff'+a)
        rect(x,y,dx-gap,dy-gap,shine)
        for(const i of [6,117]) for(const j of [6,117]) rect(x+i,y+j,3,3,inlay)
        line(x,y+dy,x+dx,y,'#143e523b',6)
      }
    }
    for(let i=0;i< (grass?17000:4600);i++) {
      const x=rand()*w,y=rand()*h
      const len=wood?rand()*90:grass?4+rand()*8:rand()*3
      line(x,y,x+(id===6?0.8:len),y+(id===6?len:grass?-len:1),rand()>.54?'#fff3b920':'#27143428',grass?2:1)
    }
    for(const s of [-1,1]) {
      const x=w/2+65*s, edge=w/2+213*s
      rect(edge-5,0,10,h,joint)
      rect(edge-2,0,4,h,reflector)
      if(id===4) {
        rect(edge+s*12-7,0,14,h,reflector)
        for(let i=0;i<h;i+=7) for(const j of [9,15]) rect(edge+s*j-1,i,3,4,'#704020ad')
      }
      if(id===5||id===6||id===10) {
        for(const j of [-3,3]) rect(x+j,0,1.5,h,inlay)
      }
      for(let y=0;y<h;y+=128) {
        rect(x-2,y+8,4,id===3?76:42,inlay)
        if(id===2||id===6||id===8) {
          c.save();c.translate(x,y+84);c.rotate(Math.PI/4)
          rect(-5,-5,10,10,inlay);rect(-3,-3,6,6,joint)
          c.restore()
        }
        if(id===3||id===11||id===5) {
          for(const j of [0,13,26]) for(const d of [-1,1])
            line(edge-s*21,y+j,edge-s*21+11*d,y+9+j,d===s?reflector:inlay,4)
        } else rect(edge-s*11-2,y,4,21,inlay)
        if(id===11) {
          for(let j=0;j<8;j++) rect(edge+s*12-6,y+j*16,13,15,j%2?'#ff8ebd':'#d6fcff')
          for(let j=0;j<4;j++) rect(x-4,y+58+j*16,8,9,j%2?'#30e5ff':'#ff93cc')
        }
        if(id===8) {
          const toe=edge-s*27
          for(const [a,b,r] of [[0,0,6],[-7,-7,2.6],[0,-10,2.8],[7,-7,2.6]]) {
            c.beginPath();c.arc(toe+a,y+42+b,r,0,7);c.fillStyle=inlay;c.fill()
          }
        }
      }
    }
  })
  return {surface,gloss,reflector}
}

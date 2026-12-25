import { random } from './geometry.js'

// Original brush lettering. A stroke's samples carry their own nib width.
// Fine parallel strokes leave dry, broken edges at the end of each sweep.
export function drawLogo(el) {
  const c=el.getContext('2d'), rnd=random(185)
  c.scale(3.48,3.48)
  c.translate(53,18)
  c.transform(1,-0.047,-0.238,1,0,17)
  function ink(points) {
    const line=[]
    for(let i=0;i<points.length-1;i++) {
      const a=points[i],b=points[i+1]
      const dx=b[0]-a[0],dy=b[1]-a[1]
      const len=Math.hypot(dx,dy)
      for(let s=0;s<len;s+=1.1) line.push([a[0]+dx*s/len,a[1]+dy*s/len,(a[2]+(b[2]-a[2])*s/len)/2,-dy/len,dx/len])
    }
    for(let j=0;j<26;j++) {
      const r=(j/25-0.5)*2.23
      const edge=Math.abs(r)>0.85
      const start=Math.floor(rnd()*(edge?line.length*0.33:4))
      const end=line.length-Math.floor(rnd()*(edge?line.length*0.17:3))
      c.beginPath()
      for(let i=start;i<end;i++) {
        const [x,y,w,n,m]=line[i]
        const d=w*r+(rnd()-0.5)*(edge?1:0.42)
        c.lineTo(x+d*n,y+d*m)
      }
      c.lineWidth=edge?rnd()*0.85:2.32
      c.stroke()
    }
  }
  const draw=(...points)=>ink(points)
  c.strokeStyle=c.fillStyle='#fffdf5'
  draw([3,4,4],[26,13,16],[34,16,8])
  draw([-10,29,1],[17,40,16],[24,43,10])
  draw([-7,78,15],[8,73,21],[33,46,1])
  draw([30,20,3],[61,17,15],[100,13,16],[108,14,3])
  draw([67,20,21],[64,39,20],[60,85,16])
  draw([10,92,1],[38,84,16],[84,80,20],[108,80,9])
  c.translate(106,0)
  draw([-8,37,2],[8,33,14],[37,28,15])
  draw([15,9,16],[16,34,19],[13,75,11])
  draw([-5,76,18],[13,68,15],[35,57,1])
  draw([44,26,16],[45,53,17],[42,72,13],[33,90,8],[24,103,1])
  draw([38,28,5],[53,24,14],[105,17,13],[113,19,2])
  draw([45,48,10],[65,44,14],[63,61,14],[60,76,12],[46,70,2])
  draw([73,-1,15],[74,25,17],[80,58,15],[90,83,17],[103,95,12],[111,70,1])
  draw([95,36,16],[89,54,14],[75,75,13],[53,94,8],[37,99,1])
  draw([86,-1,2],[101,6,12],[105,11,7])
  c.translate(121,0)
  const g=c.createLinearGradient(0,-5,0,108)
  g.addColorStop(0,'#ffb122')
  g.addColorStop(0.46,'#ff7611')
  g.addColorStop(1,'#ff4814')
  c.strokeStyle=c.fillStyle=g
  draw([46,-3,4],[62,5,18],[66,14,9])
  draw([12,24,3],[33,19,16],[100,14,13],[109,15,3])
  draw([23,25,18],[25,51,17],[20,70,16],[10,89,11],[-4,101,1])
  draw([-5,25,4],[9,41,14],[13,47,8])
  draw([-6,61,14],[8,58,12],[24,48,3])
  draw([52,26,16],[45,42,11],[33,55,2])
  draw([47,42,11],[97,33,12])
  draw([32,62,6],[52,58,13],[104,52,13])
  draw([68,39,18],[66,62,17],[58,82,15],[43,94,9],[22,103,1])
  draw([66,63,9],[82,80,19],[107,95,9],[116,97,1])
  c.translate(109,-2)
  draw([4,13,16],[7,44,14])
  draw([2,14,11],[39,9,15],[37,23,16],[34,39,14])
  draw([3,42,12],[40,36,13])
  draw([23,40,14],[23,79,14])
  draw([25,60,11],[42,55,12])
  draw([4,56,10],[5,88,14])
  draw([-3,90,15],[25,80,14],[48,70,2])
  draw([64,0,19],[57,19,14],[42,38,1])
  draw([57,20,11],[103,13,15],[101,32,16],[99,58,13],[94,72,12],[80,64,2])
  draw([50,39,10],[78,35,14],[77,54,14],[54,60,11])
  draw([55,39,13],[54,76,15],[56,90,16],[73,92,17],[100,89,16],[115,83,11],[118,65,1])
  c.translate(-336,2)
  draw([146,122,1],[283,109,5],[448,102,8],[483,101,1])
  draw([317,117,1],[389,111,3],[450,108,1])
  for(let i=0;i<450;i++) {
    const x=rnd()*458-14,y=rnd()*111
    c.fillStyle=x<223?'#fffdf5':'#ff6c15'
    if(rnd()<0.72) {
      c.globalCompositeOperation='destination-out'
      c.fillRect(x,y,0.4+rnd()**4*8,rnd()*0.8)
    } else {
      c.globalCompositeOperation='source-over'
      c.fillRect(x,y,0.4+rnd()**4*4,rnd()*1.1)
    }
  }
}

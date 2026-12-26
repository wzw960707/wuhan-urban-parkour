import * as T from 'three'
import { canvas, mapped, random, PI, matteStone, glassGloss, paintedMetal, curveMaterial } from './geometry.js'
import { LANE, TILE } from './route.js'

// Basalt, blue ice, sandstone, sunlit marble, nacre and interlocking bronze
// have different courses, inlays and wear. One texture spans all three lanes.
const stones=[
  ['#304946','#577069','#a1b578','#ccad65'],
  ['#24192d','#493744','#ff7134','#ffcd69'],
  ['#3376a3','#69bdcf','#dbffff','#a2fbff'],
  ['#754738','#c48655','#ffd686','#ffca61'],
  ['#8897b4','#e1d6c2','#fff7df','#cc9651'],
  ['#154674','#288597','#79ffde','#a2ffea'],
  ['#10303f','#245869','#69f8cb','#ac94ff'],
  ['#1e193e','#464267','#d7a86c','#c6954f']
]
function path(c,points,style,width) {
  c.strokeStyle=style
  c.lineWidth=width
  c.beginPath()
  for(const p of points) c.lineTo(...p)
  c.stroke()
}
function surface(c,w,h,id) {
  const rand=random(1027+id), [joint,base,edge,trim]=stones[id]
  const rows=[7,6,3,8,4,5,5,6][id], stripe=w/3
  c.fillStyle=joint
  c.fillRect(0,0,w,h)
  for(let i=0;i<3;i++) for(let j=0;j<rows;j++) {
    const x=i*stripe,y=j*h/rows,d=h/rows
    const cuts=id===0||id===3?[0,stripe*(.3+rand()*.45),stripe]:[0,stripe]
    for(let l=1;l<cuts.length;l++) {
      const a=x+cuts[l-1], b=x+cuts[l], crack=rand()*12
      c.beginPath()
      for(const [u,v] of [[a+2,y+3],[b-3-crack,y+2],[b-1,y+3+crack],[b-2,y+d-3],
        [a+2+crack,y+d-1],[a+2,y+d-1-crack]]) c.lineTo(u,v)
      c.closePath()
      c.fillStyle=base;c.fill()
      c.fillStyle=rand()>.36?'#fff':'#071421'
      c.globalAlpha=.14*rand();c.fill();c.globalAlpha=1
      path(c,[[a+3,y+4],[b-4-crack,y+3],[b-3,y+crack+4]],edge+'77',2)
      if(id===0) for(let m=0;m<16;m++) {
        c.fillStyle=rand()<.5?'#5a762e88':'#92ae5477'
        c.beginPath();c.arc(a+rand()*(b-a),y+rand()*12,rand()*8,0,PI*2);c.fill()
      }
    }
    if(id===4||id===7) {
      c.strokeStyle=trim+'88'
      c.strokeRect(x+12,y+11,stripe-24,d-22)
      if(id===7) {
        c.beginPath();c.arc(x+stripe/2,y+d/2,d*.29,0,PI*2);c.stroke()
        for(let t=0;t<8;t++) {
          const f=t*PI/4
          c.fillStyle=edge
          c.fillRect(x+stripe/2+Math.cos(f)*d*.29-3,y+d/2+Math.sin(f)*d*.29-3,6,6)
        }
      }
    }
    if(id===5||id===6) for(const s of [-1,1]) {
      const mid=x+stripe/2
      path(c,[[mid,y],[mid+s*stripe*.42,y+d*.48],[mid,y+d]],edge+'55',3)
    }
  }
  if([1,2,6].includes(id)) for(let j=0;j<22;j++) {
    let x=rand()*w,y=rand()*h
    const points=[[x,y]]
    for(let k=0;k<6;k++) points.push([x+=rand()*80-40,y+=rand()*55])
    path(c,points,edge+'30',id===1?11:6)
    path(c,points,edge+(id===1?'dd':'73'),1+rand()*2)
    if(id===1) path(c,points,trim,1)
  }
  if(id===3||id===5) for(let j=0;j<52;j++) {
    const points=[]
    for(let x=0;x<=w;x+=9) points.push([x,j*h/52+Math.sin(x/59+j*.19)*15+Math.cos(x/22+j*.1)*4])
    path(c,points,edge+'32',rand()*3)
  }
  for(let j=0;j<13000;j++) {
    c.fillStyle=rand()<.5?'#12101f24':'#ffffff1e'
    c.fillRect(rand()*w,rand()*h,1+rand()*3,rand()*3)
  }
  for(let i=0;i<=3;i++) {
    const x=i*stripe
    c.fillStyle=joint;c.fillRect(x-6,0,12,h)
    c.fillStyle=trim;c.fillRect(x-1.5,0,3,h)
    for(let j=0;j<8;j++) {
      const y=j*h/8
      path(c,[[x-9,y],[x,y-18],[x+9,y],[x,y+18],[x-9,y]],trim,3)
    }
  }
}

export function makePaving(id,time) {
  const preset=[2,5,6].includes(id)?glassGloss:id===7?paintedMetal:matteStone
  const mat=mapped(canvas(768,768,(...args)=>surface(...args,id)),{repeat:true,lit:true,preset})
  mat.vertexColors=false
  mat.onBeforeCompile=shader=>{
    shader.uniforms.clock=time
    shader.uniforms.stone={value:id}
    shader.vertexShader='varying vec3 way;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      way=(modelMatrix*vec4(position,1.)).xyz-cameraPosition;`)
    shader.fragmentShader='varying vec3 way; uniform float clock,stone;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      float x=way.x, z=way.z, s=x/min(-.1,z);
      float shaft=.5+.5*sin(z*.63+x*1.62+sin(x*3.5+z*.26)+.34*clock);
      float gloss=pow(abs(cos(s*18.+.05*sin(z*14.+clock))),12.);
      if(stone==0.) diffuseColor.rgb*=.71+shaft*.55;
      if(stone==1.) diffuseColor.r*=1.18+.35*sin(3.*clock+z*.7);
      if(stone==2.||stone==6.) diffuseColor.rgb+=vec3(.23,.54,.8)*gloss*(.2+shaft)*smoothstep(3.,25.,-z);
      if(stone==3.) diffuseColor.rgb+=vec3(.13,.065,.012)*pow(shaft,3.);
      if(stone==4.) diffuseColor.rgb*=.74+shaft*.28;
      if(stone==5.) diffuseColor.rgb+=vec3(.05,.47,.54)*pow(shaft,7.)*abs(sin(x+z*.62+clock));
      if(stone==7.) diffuseColor.rgb+=vec3(.18,.05,.36)*pow(shaft,8.);
    `)
  }
  return curveMaterial(mat)
}

// A sliding window of five tiles. Rewrite the vertex range only when a
// gap enters or leaves the tile. There are no triangles across a pit.
export class Causeway extends T.Mesh {
  constructor(material) {
    const geo=new T.BufferGeometry()
    // Eight strips per lane plus room for both lips of every gap.
    geo.setAttribute('position',new T.BufferAttribute(new Float32Array(32*6*3),3))
    geo.setAttribute('uv',new T.BufferAttribute(new Float32Array(32*6*2),2))
    // Dynamic strips are horizontal, including both sides of a cut.
    // Provide the normal explicitly for the PBR and normal map shaders.
    const normals=new T.BufferAttribute(new Float32Array(geo.attributes.position.count*3),3)
    for(let i=0;i<normals.count;i++) normals.setY(i,1)
    geo.setAttribute('normal',normals)
    super(geo,material)
    this.receiveShadow=true
    this.frustumCulled=false
  }
  setTile(start,gaps) {
    if(this.start===start&&this.gaps?.length===gaps.length&&gaps.every((g,i)=>this.gaps[i]===g)) return
    this.start=start
    this.gaps=gaps
    const {uv,position}=this.geometry.attributes
    let index=0
    const vertex=(x,d)=>{
      uv.setXY(index,.5+x/(3*LANE),d/10)
      position.setXYZ(index++,x,0,-d)
    }
    const strip=(lane,a,b)=>{
      if(a>=b) return
      const x=(lane-.5)*LANE
      for(let start=a;start<b;start+=5) {
        const end=Math.min(b,start+5)
        vertex(x,start);vertex(x+LANE,start);vertex(x,end)
        vertex(x,end);vertex(x+LANE,start);vertex(x+LANE,end)
      }
    }
    for(let lane=-1;lane<=1;lane++) {
      let cursor=0
      for(const gap of gaps) if(gap.lane===lane) {
        strip(lane,cursor,gap.z-start-gap.length)
        cursor=gap.z-start+gap.length
      }
      strip(lane,cursor,TILE)
    }
    this.geometry.setDrawRange(0,index)
    position.needsUpdate=uv.needsUpdate=true
  }
}

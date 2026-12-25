import * as T from 'three'
import { paving } from './paving.js'
import { SECTION } from './route.js'
import { eventStart, eventEnd, restStart } from './events.js'
import { canvas, mapped, random, texture } from './geometry.js'

export const uniforms = { uTime:{value:0}, uPace:{value:0}, uMode:{value:0}, uDistance:{value:0}, uAccent:{value:new T.Vector3()} }
// Bake every storefront and vehicle sign into one texture. A gutter on
// each cell prevents colour bleed when the label is sampled obliquely.
const signs = new Map()
const signSheet=canvas(3072,2048,()=>{})
const columns=signSheet.width/512
export const signStats=()=>({used:signs.size,capacity:columns*signSheet.height/128})
const atlas=mapped(signSheet)
export const font = '"PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif'
export function label(text, bg='#aa271c', fg='#ffe9ac', vertical=false) {
  const key = text+bg+fg+vertical
  if(signs.has(key)) return signs.get(key)
  const width = vertical ? 120 : 504, height = vertical ? 504 : 120
  const surface = canvas(width,height,(c,w,h)=>{
    c.fillStyle = bg
    c.fillRect(0,0,w,h)
    c.strokeStyle=fg
    c.lineWidth=3
    c.strokeRect(6,6,w-12,h-12)
    c.lineWidth=1
    c.strokeRect(12,12,w-24,h-24)
    c.fillStyle=fg
    c.textAlign='center'
    c.textBaseline='middle'
    c.shadowColor=fg
    c.shadowBlur=2
    c.font='900 '+Math.min(85,462/text.length)+'px '+font
    if(vertical) {
      const spacing = Math.min(111,460/text.length)
      ;[...text].forEach((s,i)=>c.fillText(s,w/2,h/2-5+(i+0.5-text.length/2)*spacing))
    } else c.fillText(text,w/2,h/2-6,w-38)
  })
  const x=(signs.size%columns)*512, y=Math.floor(signs.size/columns)*128
  if(y>=signSheet.height) throw new RangeError('Sign atlas full')
  const c=signSheet.getContext('2d')
  c.fillStyle=bg
  c.fillRect(x,y,512,128)
  c.save()
  c.translate(x+4,y+4)
  if(vertical) { c.translate(504,0);c.rotate(Math.PI/2) }
  c.drawImage(surface,0,0)
  c.restore()
  atlas.map.needsUpdate=true
  const mat={atlas,vertical,x:(x+4)/signSheet.width,y:1-(y+124)/signSheet.height,
    w:504/signSheet.width,h:120/signSheet.height}
  signs.set(key,mat)
  return mat
}

const rand = random(8413)
function grain(c,w,h,amp) {
  const img=c.getImageData(0,0,w,h)
  const data=img.data
  for(let i=0;i<data.length;i+=4) {
    const n = (rand()+rand()-1)*amp
    for(let k=0;k<3;k++) data[i+k]+=n
  }
  c.putImageData(img,0,0)
}
function stroke(c,x,y,x2,y2,color,width) {
  c.strokeStyle=color
  c.lineWidth=width
  c.beginPath()
  c.moveTo(x,y)
  c.lineTo(x2,y2)
  c.stroke()
}
function pavement(road) {
  return canvas(768,1536,(c,w,h)=>{
    c.fillStyle='#35394a'
    c.fillRect(0,0,w,h)
    if(!road) {
      // Inlaid studs continue the same three lanes across the stone streets.
      for(let i=0;i<h;i+=32) for(let j=-40;j<w;j+=80) {
        const x = j+((i/32)%2)*40
        c.fillStyle='hsl(227 12% '+(32+rand()*15)+'%)'
        c.fillRect(x,i,79,31)
        stroke(c,x,i+1,x+79,i+1,'#9ca3b7',0.7)
        stroke(c,x+1,i,x+1,i+31,'#858492',0.8)
      }
      for(const x of [286,482]) {
        for(let i=0;i<h;i+=128) {
          c.fillStyle='#322e3d'
          c.fillRect(x-4,i,8,72)
          c.fillStyle='#f7d9a4'
          c.fillRect(x-2,i,4,69)
        }
      }
      for(const x of [58,710]) {
        c.fillStyle='#d7c39b'
        c.fillRect(x-8,0,16,h)
        c.fillStyle='#423a40'
        c.fillRect(x-3,0,6,h)
        for(let i=0;i<h;i+=64) {
          c.fillStyle='#ffcd81'
          c.fillRect(x-5,i,10,10)
        }
      }
    } else {
      for(let i=0;i<3500;i++) {
        const x = rand()*w, y=rand()*h
        stroke(c,x,y,x,y+rand()*280,rand()>0.6?'#0c102010':'#a6a9bb0a',rand()*4)
      }
      for(const side of [-1,1]) {
        const edge = 384+side*332
        c.fillStyle='#fbb64a'
        c.fillRect(edge-5,0,10,h)
        c.fillStyle='#e18a36'
        c.fillRect(edge+side*15,0,4,h)
        c.fillStyle='#c9cce0'
        for(let i=0;i<h;i+=384) c.fillRect(379+side*98,i,10,184)
        for(let i=0;i<h;i+=128) {
          const x=edge-side*19
          c.fillStyle='#191523'
          c.fillRect(x-7,i,14,12)
          c.fillStyle='#ffcd63'
          c.fillRect(x-4,i+5,8,3)
        }
      }
      for(let i=0;i<35000;i++) {
        c.fillStyle='#15193242'
        c.fillRect(rand()*w,rand()*h,rand()*1.9,rand()*4)
      }
    }
    for(let i=0;i<26000;i++) {
      const x=rand()*w,y=rand()*h
      stroke(c,x,y,x+rand()*4,y+rand()*1.7,rand()>0.55?'#07071b56':'#ffffff32',1.5)
    }
    grain(c,w,h,road?60:38)
  })
}
const noiseMap = texture(canvas(256,256,(c,w,h)=>{
  c.fillStyle='#999'
  c.fillRect(0,0,w,h)
  grain(c,w,h,164)
}),true)
noiseMap.colorSpace=T.NoColorSpace

// Evaluate the evening sky and lamp reflections in view space so wet
// streaks stay in the right direction when the camera follows lane changes.
function reflection(material, water, id=0, gloss=1, tint='#ffac5d') {
  const surface={uFinish:{value:new T.Vector2(id,gloss)},uTint:{value:new T.Color(tint).convertLinearToSRGB()}}
  material.onBeforeCompile = shader=>{
    Object.assign(shader.uniforms,uniforms,surface,{uNoise:{value:noiseMap}})
    shader.vertexShader='varying vec3 vRoad; varying vec3 vLocal;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      vRoad=(modelMatrix*vec4(position,1.)).xyz-cameraPosition;
      vLocal=position;`)
    shader.fragmentShader = `
      varying vec3 vRoad; varying vec3 vLocal;
      uniform vec2 uFinish; uniform vec3 uTint; uniform float uPace; uniform float uMode; uniform float uTime; uniform float uDistance; uniform vec3 uAccent; uniform sampler2D uNoise;
      float n(vec2 p){return texture2D(uNoise,p).r;}
    `+shader.fragmentShader.replace('#include <fog_fragment>',`
      vec2 p=vLocal.xz;
      float z=max(-vRoad.z,.25);
      float night=1.-step(.5,abs(uMode-1.));
      vec3 gold=mix(vec3(1.,.45,.19),vec3(.92,.23,.76),night);
      vec3 blue=mix(vec3(.36,.48,.8),vec3(.19,.31,.75),night);
      float rain=.38*night;
      float dir=vRoad.x/z;
      ${water ? `
        if(uFinish.x>6.) {
          blue=mix(vec3(.08,.62,.69),vec3(.06,.24,.49),night);
          gold=mix(vec3(.76,.98,.86),vec3(.47,.68,.99),night);
        }
        float ripple=n(p*vec2(.002,.023)+vec2(.01,.033)*uTime)
          +.47*n(p*vec2(.008,.065)-vec2(.02,.044)*uTime);
        float path=exp(-abs(dir+.226)*7.);
        float towers=pow(abs(sin(dir*31.+ripple*.4)),14.);
        float flare=pow(max(ripple-.55,0.),3.)*8.;
        gl_FragColor.rgb = blue*(.24+.42*ripple)+gold*(path*(.28+flare)+flare*.21);
        gl_FragColor.rgb += smoothstep(.81,.95,ripple)*vec3(.29,.2,.15);
        gl_FragColor.rgb += towers*mix(gold,blue,sin(dir*87.)*.5+.5)*ripple*.35;
      ` : `
        float streak=n(p*vec2(.024,.09));
        float wetness = n(p*vec2(.004,.006))*.55 + streak*.35 + n(p*vec2(.08,.24))*.16;
        float gloss = (smoothstep(.50,.84,wetness)*.73+.055)*(1.+rain)*uFinish.y;
        float flash = exp(-abs(dir+.224)*10.);
        float lamps = exp(-abs(abs(p.x)-4.36)*2.2);
        float falloff = smoothstep(.3,7.,z);
        float track = uDistance-vRoad.z-cameraPosition.z;
        float block = mod(track,${SECTION}.);
        float district = uFinish.x;
        float modern = 1.-step(.5,abs(district-3.));
        float bridge = 1.-step(.5,abs(district-1.));
        float tunnel = smoothstep(${restStart-6}.,${restStart+3}.,block)*(1.-smoothstep(${SECTION-5}.,${SECTION}.,block));
        vec3 tv = vec3(.12,.84,1.);
        vec3 tint = mix(uTint,mix(tv,vec3(1.,.15,.62),step(0.,p.x)),modern);
        float openSky = mix(.32,1.,bridge)*(1.-tunnel);
        float edge = smoothstep(2.5,5.1,abs(p.x));
        float special = smoothstep(${eventStart-6}.,${eventStart+3}.,block)*(1.-smoothstep(${eventEnd-6}.,${eventEnd+4}.,block));
        vec3 strip = mix(uAccent*special,tv,tunnel);
        gl_FragColor.rgb *= mix(vec3(.92,.93,1.04),vec3(.49,.50,.74),night);
        gl_FragColor.rgb *= 1.-edge*.22-tunnel*.35;
        gl_FragColor.rgb += (blue*.28+gold*flash*openSky*1.14+tint*lamps*.72) * gloss * falloff;
        gl_FragColor.rgb += (gold*.13*flash*openSky+tint*.08*lamps)*falloff;
        // Sweep only the shoulders, keeping the middle lanes legible.
        float chase = pow(max(0.,cos(p.y*1.57+uTime*4.)),10.);
        gl_FragColor.rgb += tint*lamps*chase*(.09+.24*uPace)*falloff;
        gl_FragColor.rgb += strip*(.042+(.22+gloss*.87)*edge+.14*gloss);
        gl_FragColor.rgb += vec3(.095,.087,.065)*step(1.5,uMode);
      `}
      #include <fog_fragment>`)
  }
  material.customProgramCacheKey=()=>water?'river':'road'
  return material
}
export const roads = [false,true].map((road,id)=>reflection(mapped(pavement(road),{repeat:true,lit:true}),false,id))
for(let id=2;id<12;id++) {
  const {surface,gloss,reflector}=paving(id)
  roads.push(reflection(mapped(surface,{repeat:true,lit:true}),false,id,gloss,reflector))
}
const waterMaterial=({vertexColors=false,fog=true}={})=>new T.MeshPhysicalMaterial({
  vertexColors, color:0x6aa7c4, roughness:.12, metalness:.16, clearcoat:.78, clearcoatRoughness:.08,
  transparent:true, opacity:.86, fog
})
export const lakeWater=reflection(waterMaterial({vertexColors:true}),true,7)
export const water = reflection(waterMaterial(),true)

function masonry(c,w,h,roof) {
  const dw = roof ? 24 : 64, dh = roof ? 48 : 24
  c.fillStyle=roof?'#593414':'#cbac9e'
  c.fillRect(0,0,w,h)
  for(let y=0;y<h;y+=dh) for(let x=-dw;x<w;x+=dw) {
    const i = x+(roof ? 0 : ((y/dh)%2)*dw/2)
    const g=c.createLinearGradient(i,y,i+dw,y+(roof ? 0 : dh))
    g.addColorStop(0,roof?'#a65f16':'#a83a21')
    g.addColorStop(0.45,roof?'#ffe278':'#bc462b')
    g.addColorStop(1,roof?'#d08926':'#912920')
    c.fillStyle=g
    c.fillRect(i,y,dw-1,dh-1)
  }
  grain(c,w,h,24)
}
export const brick = mapped(canvas(512,384,(...a)=>masonry(...a,false)),{repeat:true,lit:true})
export const tile = mapped(canvas(384,384,(...a)=>masonry(...a,true)),{repeat:true,lit:true,side:T.DoubleSide})

export const rivets = mapped(canvas(128,512,(c,w,h)=>{
  const g=c.createLinearGradient(0,0,w,0)
  ;['#434958','#a4a4a0','#676c71','#777977','#989895','#45495a'].forEach((s,i)=>g.addColorStop(i/5,s))
  c.fillStyle=g
  c.fillRect(0,0,w,h)
  for(let y=0;y<h;y+=64) for(const x of [20,108]) {
    c.fillStyle='#313643'
    c.beginPath()
    c.arc(x,y+32,9,0,7)
    c.fill()
    c.fillStyle='#c1b6a1'
    c.beginPath()
    c.arc(x-2,y+30,7,0,7)
    c.fill()
  }
  grain(c,w,h,27)
}),{repeat:true,lit:true})

export function facade(style) {
  const modern=style===2, old=style===0
  return mapped(canvas(512,768,(c,w,h)=>{
    c.fillStyle = modern?'#182539':old?'#bb9175':'#7a5f5c'
    c.fillRect(0,0,w,h)
    const cols = modern?10:4, rows = modern?12:3
    const a=w/cols,b=h/rows
    for(let i=0;i<cols;i++) for(let j=0;j<rows;j++) {
      const x=i*a,y=j*b
      if(!modern) {
        c.fillStyle=old?'#eed4b0':'#c6a487'
        c.fillRect(x+3,y+6,a-6,b-16)
        for(let k=0;k<8;k++) stroke(c,x,y+32*k,x+a,y+32*k,'#67493572',1)
      }
      const m=modern?2:21, t=modern?2:35
      c.save()
      c.beginPath()
      c.roundRect(x+m,y+t,a-2*m,b-2*t,modern?0:[43,43,0,0])
      if(!modern) {
        c.strokeStyle='#fff0cd'
        c.lineWidth=11
        c.stroke()
        c.strokeStyle='#65483c'
        c.lineWidth=4
        c.stroke()
      }
      c.clip()
      const g=c.createLinearGradient(x,y,x,y+b)
      const lit = rand()>(modern?0.79:0.33)
      g.addColorStop(0,lit?'#ffeec5':modern?'#728ebc':'#676080')
      g.addColorStop(0.65,lit?'#ffbe60':modern?'#415c93':'#303347')
      g.addColorStop(1,lit?'#b05128':'#20253d')
      c.fillStyle=g
      c.fillRect(x,y,a,b)
      c.fillStyle=lit?'#753514af':'#1f233499'
      for(let k=0;k<5;k++) c.fillRect(x+rand()*a,y+b-t-rand()*33,rand()*a*0.25,44)
      if(!modern) {
        for(let k=1;k<4;k++) stroke(c,x+m+k*(a-m*2)/4,y,x+m+k*(a-m*2)/4,y+b,'#563d36',4)
        for(let k=1;k<5;k++) stroke(c,x,y+t+36*k,x+a,y+t+36*k,'#563d36',4)
      }
      c.restore()
    }
    grain(c,w,h,modern?9:17)
  }),{repeat:true})
}
export const facades = [0,1,2].map(facade)

const qualitySettings={
  smooth:{pixel:1.08,bloom:0,radius:0,environment:.48},
  high:{pixel:1.5,bloom:.42,radius:.42,environment:.72},
  cinema:{pixel:1.85,bloom:.58,radius:.54,environment:.9}
}

export function displaySettings(level,width,height,dpr) {
  const quality=Object.hasOwn(qualitySettings,level)?level:'high'
  const settings=qualitySettings[quality]
  const ratio=Math.min(dpr,settings.pixel,Math.sqrt(2800000/(width*height)))
  return {...settings,quality,ratio}
}

// A single background interval can deliver visibilitychange, pagehide and
// freeze in succession. Only resume bookkeeping when the page is visible.
export function watchPage(win,suspend,hide,show) {
  const doc=win.document
  let background=false
  function leave() {
    if(background) return
    background=true
    suspend()
    hide()
  }
  function enter() {
    if(!background||doc.hidden) return
    background=false
    show()
  }
  win.addEventListener('blur',suspend)
  win.addEventListener('pagehide',leave)
  win.addEventListener('pageshow',enter)
  doc.addEventListener('freeze',leave)
  doc.addEventListener('resume',enter)
  doc.addEventListener('visibilitychange',()=>doc.hidden?leave():enter())
}

// Three's own handlers run first. Game time stays frozen until the player
// explicitly resumes, even after the GPU is available again.
export function watchContext(canvas,pause,rebuild,report) {
  let lost=false
  canvas.addEventListener('webglcontextlost',event=>{
    event.preventDefault()
    if(lost) return
    lost=true
    pause()
    report('画面连接中断，正在恢复。若长时间无响应，请刷新页面。')
  })
  canvas.addEventListener('webglcontextrestored',()=>{
    if(!lost) return
    try {
      rebuild()
      lost=false
      report('')
    } catch {
      report('画面恢复失败，请刷新页面并尝试流畅画质。')
    }
  })
  return ()=>lost
}

// Bright stone, ice and cloud surfaces cover much of the frame. Ease into
// their exposure in the same transition window as the sky without metering
// transient coins, headlights or flashes.
const exposure={
  wuhan:[1,1.08,1.08,1.08,1.08,.87,1.08,1,1,.94,1.08,1.08],
  ruins:[1.08,1.1,.64,.91,.59,1.08,1.1,1.1]
}
export function sceneExposure(map,area,next,blend) {
  const table=exposure[map]
  return table[area]+(table[next]-table[area])*blend
}

// The bloom pass samples linear HDR before exposure is applied. Keep the
// bright pavements out of the blur while allowing lights above them to glow.
export function sceneBloom(exposure,strength) {
  const bright=Math.max(0,Math.min(1,(1.1-exposure)*2))
  return {threshold:1.24+.76*bright,strength:strength*(1-.36*bright)}
}

export function cycleAt(distance) {
  const d=distance%2400, index=Math.floor(d/800)
  const f=Math.min(1,Math.max(0,(d%800-680)/120))
  return {id:[2,0,1][index],next:[0,1,2][index],blend:f*f*(3-2*f)}
}

// Optional device diagnostics. Use uncapped animation timestamps, never the
// simulation delta (which changes during bullet time and clamps long frames).
export class FrameMeter {
  constructor(quality) {
    this.quality=quality
    this.samples=new Float64Array(600)
    this.count=0
    this.previous=null
  }
  frame(now) {
    if(this.previous!==null&&now>this.previous)
      this.samples[this.count++%this.samples.length]=now-this.previous
    this.previous=now
  }
  pause() { this.previous=null }
  summary() {
    const values=this.samples.slice(0,this.count).sort()
    const n=values.length
    if(!n) return null
    const percentile=f=>Number(values[Math.ceil(n*f)-1].toFixed(1))
    const fps=1000*n/values.reduce((a,b)=>a+b,0)
    return {quality:this.quality,samples:n,fps:Number(fps.toFixed(1)),p50:percentile(.5),p95:percentile(.95),p99:percentile(.99)}
  }
}

// Linear HDR in and out. The inner aiming corridor is sampled exactly once.
export const rushShader={
  uniforms:{tDiffuse:{value:null},strength:{value:0}},
  vertexShader:`
    varying vec2 vUv;
    void main() {
      vUv=uv;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
  fragmentShader:`
    uniform sampler2D tDiffuse;
    uniform float strength;
    varying vec2 vUv;
    void main() {
      vec2 ray=vUv-vec2(.5,.55);
      float weight=smoothstep(.065,.34,dot(ray,ray))*strength;
      vec4 base=texture2D(tDiffuse,vUv);
      if(weight<.001) { gl_FragColor=base;return; }
      vec2 stepUV=ray*weight*.016;
      vec3 blur=base.rgb*.36+texture2D(tDiffuse,vUv-stepUV).rgb*.29
        +texture2D(tDiffuse,vUv-stepUV*2.).rgb*.21+texture2D(tDiffuse,vUv-stepUV*3.).rgb*.14;
      blur.r=mix(blur.r,texture2D(tDiffuse,vUv+stepUV*.38).r,.28*weight);
      blur.b=mix(blur.b,texture2D(tDiffuse,vUv-stepUV*1.9).b,.35*weight);
      gl_FragColor=vec4(blur,base.a);
    }`
}

export function rushStrength(current,p,dt,quality) {
  if(quality==='smooth'||!p) return 0
  const target=Math.max(p.dash||p.giant?.76:p.boost?.47:p.slideBoost&&p.slide?.26:0,Math.min(1,p.wave*3))
  const value=target+(current-target)*Math.exp(-dt*(target>current?16:7))
  return value<.008?0:value
}

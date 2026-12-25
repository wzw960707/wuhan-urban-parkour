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

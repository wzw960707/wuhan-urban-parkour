// All feedback is synthesized locally on the first user gesture.
export class AudioFX {
  constructor() { this.muted=false }
  unlock() {
    if(!window.AudioContext||this.muted) return
    if(!this.ctx) {
      const ctx=this.ctx=new AudioContext()
      this.master=ctx.createGain()
      this.master.gain.value=0.27
      this.master.connect(ctx.destination)
      this.noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate)
      const data=this.noise.getChannelData(0)
      for(let i=0;i<data.length;i++) data[i]=Math.random()*2-1
    }
    if(this.ctx.state==='suspended') this.ctx.resume().catch(()=>{})
  }
  mute(value) {
    this.muted=value
    if(!value) this.unlock()
    if(this.master) this.master.gain.setTargetAtTime(value?0:0.27,this.ctx.currentTime,0.01)
  }
  voice(a,b,duration,volume,type='sine',delay=0) {
    const ctx=this.ctx, t=ctx.currentTime+delay
    const gain=ctx.createGain()
    gain.gain.setValueAtTime(0,t)
    gain.gain.linearRampToValueAtTime(volume,t+0.012)
    gain.gain.exponentialRampToValueAtTime(0.0001,t+duration)
    gain.connect(this.master)
    let node, pitch
    if(type==='noise') {
      node=ctx.createBufferSource()
      node.buffer=this.noise
      const filter=ctx.createBiquadFilter()
      filter.type='bandpass'
      node.connect(filter);filter.connect(gain)
      pitch=filter.frequency
    } else {
      node=ctx.createOscillator()
      node.type=type;node.connect(gain)
      pitch=node.frequency
    }
    pitch.setValueAtTime(a,t)
    pitch.exponentialRampToValueAtTime(b,t+duration)
    node.start(t);node.stop(t+duration+0.02)
  }
  play(name) {
    if(!this.ctx||this.muted) return
    const v=(...args)=>this.voice(...args)
    switch(name) {
      case 'coin': v(1080,1170,0.13,0.26);v(1640,1670,0.19,0.19,'sine',0.042);break
      case 'jump': v(195,620,0.24,0.48,'triangle');v(330,970,0.14,0.17,'noise');break
      case 'doubleJump': v(348,880,0.26,0.45);v(578,1290,0.26,0.2,'sine',0.036);break
      case 'land': v(118,43,0.19,0.66);v(480,146,0.14,0.3,'noise');break
      case 'turn': v(660,300,0.15,0.22,'noise');break
      case 'slide': v(1740,340,0.63,0.69,'noise');break
      case 'hit': case 'crash': case 'smash':
        v(140,24,0.55,0.83,'triangle');v(3400,120,0.47,1,'noise');break
      case 'dash': v(121,681,0.69,0.55,'triangle');v(300,2400,0.94,0.9,'noise');break
      case 'bowl': case 'magnet': case 'double': case 'ready': case 'dodge':
        v(512,1298,0.36,0.43);v(914,1548,0.29,0.21,'sine',0.067);break
      case 'enter': case 'start': v(405,425,0.59,0.56);v(812,846,0.72,0.33,'sine',0.093);break
    }
  }
}

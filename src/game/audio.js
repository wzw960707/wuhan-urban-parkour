const bass=[110,130.81,98,146.83]
const bells=[659.25,783.99,880,987.77,1174.66]
const accents=new Set(['dodge','tier','hit','smash','crash','dash','reward','finish'])

// All feedback is synthesized locally on the first user gesture.
export class AudioFX {
  constructor() {
    this.muted=false
    this.bgm=45
    this.sfx=85
    this.beat=0
    this.nextBeat=0
    this.lastCoin=-1
    this.coinStep=0
    this.tempo=104
    this.running=false
  }
  mix({bgm,sfx,muted}) {
    Object.assign(this,{bgm,sfx,muted})
    if(!this.ctx) return
    const now=this.ctx.currentTime
    this.music.gain.setTargetAtTime(bgm/100,now,0.015)
    this.effects.gain.setTargetAtTime(sfx/100,now,0.015)
    this.master.gain.setTargetAtTime(muted?0:0.27,now,0.01)
  }
  unlock() {
    if(!window.AudioContext||this.muted) return
    if(!this.ctx) {
      const ctx=this.ctx=new AudioContext()
      this.master=ctx.createGain()
      this.master.gain.value=0.27
      const compressor=ctx.createDynamicsCompressor()
      compressor.threshold.value=-9
      compressor.ratio.value=6
      compressor.attack.value=0.005
      compressor.release.value=0.16
      this.master.connect(compressor)
      compressor.connect(ctx.destination)
      this.music=ctx.createGain()
      this.effects=ctx.createGain()
      this.duck=ctx.createGain()
      this.duck.gain.value=this.running?1:0
      this.music.connect(this.duck)
      this.duck.connect(this.master)
      this.effects.connect(this.master)
      this.music.gain.value=this.bgm/100
      this.effects.gain.value=this.sfx/100
      this.noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate)
      const data=this.noise.getChannelData(0)
      for(let i=0;i<data.length;i++) data[i]=Math.random()*2-1
    }
    if(this.ctx.state==='suspended') this.ctx.resume().catch(()=>{})
  }
  transport(running) {
    if(this.running===running) return
    this.running=running
    if(!this.ctx) return
    const now=this.ctx.currentTime
    this.duck.gain.cancelScheduledValues(now)
    this.duck.gain.setTargetAtTime(running?1:0,now,0.025)
    if(running) this.nextBeat=Math.max(this.nextBeat,now)
  }
  rhythm(speed,stage) {
    if(!this.ctx||this.muted||!this.bgm||this.ctx.state!=='running') return
    const now=this.ctx.currentTime
    const bpm=Math.min(154,97+(speed-12)*2.45+stage*4)
    this.nextBeat=Math.max(this.nextBeat,now)
    while(this.nextBeat<now+0.08) {
      this.tempo+=(bpm-this.tempo)*0.17
      const tick=this.beat++%64, delay=this.nextBeat-now
      const note=bass[Math.floor(tick/16)]
      const play=(from,to,duration,gain,type)=>this.voice(from,to,duration,gain,type,delay,this.music)
      if(tick%4===0) {
        play(140,42,0.24,0.76,'sine')
        play(note,note,0.44,0.38,'triangle')
      }
      if(tick%16===0) {
        play(note*2,note*2,1.22,0.145,'sine')
        play(note*3,note*3,1.02,0.09,'sine')
      }
      if(tick%8===4) play(2100,620,0.16,0.27,'noise')
      if(tick%2===0) play(5300,3600,0.068,tick%4?0.13:0.06,'noise')
      if(stage>=2&&tick%8===6) play(note*1.5,note*1.5,0.23,0.23,'triangle')
      if(stage>=3&&(tick%16===3||tick%16===10||tick%16===13)) {
        const pitch=note*(tick%16===3?4:tick%16===10?3:2)
        play(pitch,pitch,0.31,0.16,'sine')
      }
      if(stage>=5&&tick%8===7) play(4100,2150,0.094,0.1,'noise')
      this.nextBeat+=15/this.tempo
    }
  }
  voice(a,b,duration,volume,type='sine',delay=0,bus=this.effects) {
    const ctx=this.ctx, t=ctx.currentTime+delay
    const gain=ctx.createGain()
    gain.gain.setValueAtTime(0,t)
    gain.gain.linearRampToValueAtTime(volume,t+0.012)
    gain.gain.exponentialRampToValueAtTime(0.0001,t+duration)
    gain.connect(bus)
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
    if(!this.ctx||this.muted||!this.sfx) return
    const now=this.ctx.currentTime
    if(name==='coin') {
      if(now-this.lastCoin<0.085) return
      this.coinStep=now-this.lastCoin>0.45?0:(this.coinStep+1)%bells.length
      this.lastCoin=now
    }
    if(name==='start') {
      this.beat=this.nextBeat=0
      this.tempo=104
    }
    if(this.running&&accents.has(name)) {
      const gain=this.duck.gain
      gain.cancelScheduledValues(now)
      gain.setTargetAtTime(0.53,now,0.012)
      gain.setTargetAtTime(1,now+0.09,0.1)
    }
    const v=(...args)=>this.voice(...args)
    switch(name) {
      case 'coin': {
        const note=bells[this.coinStep]
        v(note,note,0.19,0.215)
        v(note*1.5,note*1.5,0.105,0.08,'sine',0.022)
        break
      }
      case 'jump': v(195,620,0.24,0.48,'triangle');v(330,970,0.14,0.17,'noise');break
      case 'doubleJump': v(348,880,0.26,0.45);v(578,1290,0.26,0.2,'sine',0.036);break
      case 'land': v(118,43,0.19,0.66);v(480,146,0.14,0.3,'noise');break
      case 'turn': v(660,300,0.15,0.22,'noise');break
      case 'slide': v(1740,340,0.43,0.69,'noise');break
      case 'drop': v(920,60,0.23,0.57,'triangle');v(2000,115,0.27,0.53,'noise');break
      case 'dodge': v(1600,160,0.32,0.62,'noise');v(660,1320,0.35,0.46,'sine',0.08);break
      case 'tier': case 'reward': case 'finish':
        for(const [index,pitch] of [523,659,784].entries()) v(pitch,pitch,0.24,0.33,'triangle',index*0.07)
        break
      case 'slow': case 'cancel': v(680,124,0.48,0.44);break
      case 'bomb': v(140,36,0.5,0.78);v(2300,91,0.5,0.75,'noise');break
      case 'hit': v(940,335,0.29,0.29);v(1400,620,0.2,0.18,'sine',0.04);v(164,52,0.31,0.57);break
      case 'smash': v(186,42,0.28,0.59,'triangle');v(2070,175,0.25,0.61,'noise');break
      case 'crash':
        v(140,24,0.55,0.83,'triangle');v(3400,120,0.47,1,'noise');break
      case 'dash': v(121,681,0.69,0.55,'triangle');v(300,1780,0.76,0.58,'noise');break
      case 'bowl': case 'magnet': case 'double': case 'ready': case 'revive':
        v(512,1298,0.36,0.43);v(914,1548,0.29,0.21,'sine',0.067);break
      case 'enter': case 'start': v(405,425,0.59,0.56);v(812,846,0.72,0.33,'sine',0.093);break
    }
  }
}

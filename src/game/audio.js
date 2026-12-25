// All feedback is synthesized locally on the first user gesture.
export class AudioFX {
  constructor() {
    this.muted=false
    this.bgm=45
    this.sfx=85
    this.beat=0
    this.nextBeat=0
    this.lastCoin=-1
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
      this.master.connect(ctx.destination)
      this.music=ctx.createGain()
      this.effects=ctx.createGain()
      this.music.connect(this.master)
      this.effects.connect(this.master)
      this.music.gain.value=this.bgm/100
      this.effects.gain.value=this.sfx/100
      this.noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate)
      const data=this.noise.getChannelData(0)
      for(let i=0;i<data.length;i++) data[i]=Math.random()*2-1
    }
    if(this.ctx.state==='suspended') this.ctx.resume().catch(()=>{})
  }
  rhythm(speed,stage) {
    if(!this.ctx||this.muted||!this.bgm||this.ctx.state!=='running') return
    const now=this.ctx.currentTime
    const bpm=Math.min(172,94+(speed-12)*3+stage*5)
    this.nextBeat=Math.max(this.nextBeat,now)
    while(this.nextBeat<now+0.08) {
      const tick=this.beat++%32, delay=this.nextBeat-now
      const note=[110,130.81,98,146.83][Math.floor(tick/8)]
      const play=(from,to,duration,gain,type)=>this.voice(from,to,duration,gain,type,delay,this.music)
      if(tick%4===0) {
        play(140,42,0.24,0.76,'sine')
        play(note,note,0.36,0.43,'triangle')
      }
      if(tick%8===4) play(2200,650,0.15,0.3,'noise')
      if(tick%2===0||speed>=19) play(6800,4200,0.055,0.14,'noise')
      if(stage>=2&&tick%4===2) play(note*2,note*2,0.21,0.26,'triangle')
      if(stage>=3&&tick%(stage>=5?2:4)===1) {
        const pitch=note*[3,4,5,6][Math.floor(tick/2)%4]
        play(pitch,pitch,0.16,0.17,'sine')
      }
      this.nextBeat+=15/bpm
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
    if(name==='coin') {
      if(this.ctx.currentTime-this.lastCoin<0.062) return
      this.lastCoin=this.ctx.currentTime
    }
    const v=(...args)=>this.voice(...args)
    switch(name) {
      case 'coin': v(1080,1170,0.13,0.26);v(1640,1670,0.19,0.19,'sine',0.042);break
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
      case 'hit': case 'crash': case 'smash':
        v(140,24,0.55,0.83,'triangle');v(3400,120,0.47,1,'noise');break
      case 'dash': v(121,681,0.69,0.55,'triangle');v(300,2400,0.94,0.9,'noise');break
      case 'bowl': case 'magnet': case 'double': case 'ready': case 'revive':
        v(512,1298,0.36,0.43);v(914,1548,0.29,0.21,'sine',0.067);break
      case 'enter': case 'start': v(405,425,0.59,0.56);v(812,846,0.72,0.33,'sine',0.093);break
    }
  }
}

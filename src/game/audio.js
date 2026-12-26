import { indoors } from './route.js'
import { scoreRuins, offsets } from './ruinsMusic.js'

const bass=[110,130.81,98,146.83]
const pentatonic=[293.66,329.63,369.99,440,493.88,587.33]
const plucks=[0,2,4,3,1,3,5,2]
const bells=[659.25,783.99,880,987.77,1174.66]
const tempoOffsets=[0,-3,-8,7,3,6,-14,-11,9,-6,-13,12]
const airy=new Set([2,6,7,9,10])
const roots=[
  [55,65.41,49,73.42],[130.81,98,87.31,98],[73.42,110,82.41,98],[98,123.47,110,146.83],
  [130.81,164.81,146.83,196],[110,146.83,164.81,146.83],[73.42,98,110,82.41],[130.81,174.61,196,146.83]
]
const accents=new Set(['wave','finisher','dodge','tier','hit','smash','crash','dash','reward','finish','meal','fragment','escape'])

const drops={wave:[102,32,.59],smash:[124,37,.34],finisher:[138,30,.56],crash:[112,29,.52]}

// Decorrelated stereo reflections with a short pre-delay and damped tail.
// Both buffers are built once on unlock, never on a district boundary.
export function impulse(ctx,hall,random=Math.random) {
  const rate=ctx.sampleRate
  const size=Math.ceil(rate*(hall?1.68:.36))
  const buffer=ctx.createBuffer(2,size,rate)
  for(let ear=0;ear<2;ear++) {
    const data=buffer.getChannelData(ear)
    const start=Math.round(rate*((hall?.024:.009)+ear*.0014))
    let low=0
    for(let i=start;i<size;i++) {
      const t=(i-start)/(size-start)
      low+=(random()*2-1-low)*(.64-.5*t)
      data[i]=low*(1-t)**3*.55
    }
    for(let tap=0;tap<4;tap++) {
      const i=start+Math.floor(rate*(tap+1)*(hall?.024:.012)*(ear?1.08:1))
      data[i]+=(ear===tap%2?.68:-.46)/(tap+1)
    }
  }
  return buffer
}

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
    this.master.gain.setTargetAtTime(muted||this.hidden?0:0.27,now,0.01)
  }
  unlock() {
    if(!window.AudioContext||this.muted) return
    if(!this.ctx) {
      // A denied or exhausted audio device must not swallow the first input.
      try { this.ctx=new window.AudioContext() } catch { return }
      const ctx=this.ctx
      this.master=ctx.createGain()
      this.master.gain.value=0.27
      const compressor=ctx.createDynamicsCompressor()
      compressor.threshold.value=-9
      compressor.ratio.value=6
      compressor.attack.value=0.005
      compressor.release.value=0.16
      this.master.connect(compressor)
      if(ctx.createWaveShaper) {
        // Preserve quiet detail, softly bound coincident transients.
        const limiter=ctx.createWaveShaper()
        limiter.curve=Float32Array.from({length:2049},(_,i)=>{
          const x=i/1024-1
          return Math.abs(x)<.7?x:Math.sign(x)*(.7+.26*Math.tanh((Math.abs(x)-.7)/.26))
        })
        compressor.connect(limiter)
        limiter.connect(ctx.destination)
      } else compressor.connect(ctx.destination)
      this.music=ctx.createGain()
      this.effects=ctx.createGain()
      this.duck=ctx.createGain()
      this.duck.gain.value=this.running?1:0
      this.music.connect(this.duck)
      this.duck.connect(this.master)
      this.effects.connect(this.master)
      if(ctx.createConvolver) {
        try {
          this.returns=[false,true].map(hall=>{
            const reverb=ctx.createConvolver(), wet=ctx.createGain()
            reverb.buffer=impulse(ctx,hall)
            wet.gain.value=0
            this.effects.connect(reverb)
            reverb.connect(wet)
            wet.connect(this.master)
            return wet
          })
          this.space(0,false)
        } catch { this.returns=null } // The dry bus remains playable.
      }
      this.music.gain.value=this.bgm/100
      this.effects.gain.value=this.sfx/100
      this.noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate)
      const data=this.noise.getChannelData(0)
      for(let i=0;i<data.length;i++) data[i]=Math.random()*2-1
    }
    if(this.ctx.state==='suspended') this.ctx.resume().catch(()=>{})
  }
  foreground(visible) {
    this.hidden=!visible
    if(!visible) this.transport(false)
    this.master?.gain.setTargetAtTime(this.muted||!visible?0:.27,this.ctx.currentTime,.016)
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
  space(area,ruins) {
    if(!this.returns) return
    const hall=ruins?[2,5,6,7].includes(area):indoors(area)
    const room=hall?(!ruins&&area===5?'station':'hall'):'street'
    if(this.room===room) return
    this.room=room
    const now=this.ctx.currentTime
    this.returns[0].gain.setTargetAtTime(hall?0:.085,now,.085)
    this.returns[1].gain.setTargetAtTime(hall?(room==='station'?.37:.27):0,now,.085)
  }
  rhythm(speed,stage,area=0,ruins=false) {
    this.space(area,ruins)
    if(!this.ctx||this.muted||this.hidden||!this.bgm||this.ctx.state!=='running') return
    // Change instrumentation on the next subdivision without breaking
    // the tempo ramp, even when the runner crosses a boundary mid-bar.
    if(this.area!==area||this.ruins!==ruins) {
      // Fade only the outgoing instruments, including notes already queued
      // ahead of the boundary. Leave the action and volume buses untouched.
      if(this.music&&this.ctx.createGain) {
        const now=this.ctx.currentTime
        this.section?.gain.setTargetAtTime(0,now,.055)
        this.section=this.ctx.createGain()
        this.section.connect(this.music)
        this.section.gain.value=.28
        this.section.gain.setTargetAtTime(1,now,.08)
      }
      this.ruins=ruins
      this.area=area
      this.beat=0
    }
    const now=this.ctx.currentTime
    const bpm=Math.min(166,108+(ruins?offsets:tempoOffsets)[area]+(speed-15)*2.12+stage*4)
    this.nextBeat=Math.max(this.nextBeat,now)
    while(this.nextBeat<now+0.08) {
      this.tempo+=(bpm-this.tempo)*0.17
      const tick=this.beat++%64, delay=this.nextBeat-now
      const bar=Math.floor(tick/16), step=tick%16
      const play=(from,to,duration,gain,type,offset=0)=>this.voice(from,to,duration,gain,type,delay+offset,this.section??this.music)
      if(ruins) {
        scoreRuins(play,area,bar,step,stage)
        this.nextBeat+=15/this.tempo
        continue
      }
      const note=area>=4?roots[area-4][bar]:area===2?pentatonic[bar]/4:bass[bar]
      if(tick%4===0&&(!airy.has(area)||tick%8===0)) play(140,42,0.24,airy.has(area)?0.36:0.76,'sine')
      if(area===0) {
        // 江汉路 · walking bass and short, slightly late offbeat chords
        if(step%4===0) play(note,note,0.46,0.39,'triangle')
        if(step%4===2) {
          play(note*2,note*2,0.22,0.105,'square',0.021)
          play(note*3,note*3,0.26,0.2,'triangle',0.021)
        }
        if(tick%8===4) play(2100,620,0.16,0.27,'noise')
      } else if(area===1) {
        // 大桥 · long open fifths above a low, octave-doubled pulse
        if(step%8===0) {
          play(note/2,note/2,1.43,0.61,'sine')
          play(note,note,1.15,0.38,'triangle')
          play(note*1.5,note*1.5,1.48,0.21,'sine',0.046)
        }
        if(step===8) play(840,230,0.49,0.26,'noise')
      } else if(area===2) {
        // 蛇山 · pentatonic plucks with a short bright harmonic
        if(step===0) play(note,note,1.6,0.41,'triangle')
        if(step%8===0||step%8===3||step%8===6) {
          const pitch=pentatonic[plucks[(bar*2+Math.floor(step/3))%plucks.length]]
          play(pitch*1.012,pitch,0.72,0.34,'triangle')
          play(pitch*2,pitch*2,0.19,0.14,'sine',0.013)
        }
      } else if(area===3) {
        // 光谷 · syncopated synth pulses and a bright electronic arpeggio
        if(step%4===2) play(note*0.99,note,0.33,0.26,'sawtooth')
        if(step%2===0) {
          const pitch=note*[2,3,4,6][(step/2+bar)%4]
          play(pitch,pitch,0.18,0.125,'square')
        }
        if(step%8===4) play(3300,830,0.21,0.37,'noise')
      } else if(area===4) {
        if(step%4===0||step===11) play(note*1.06,note,.39,.47,'triangle')
        if(step%4===2) play(note*2,note,.16,.14,'sawtooth')
        if(step%8===7) play(1740,170,.26,.24,'noise')
      } else if(area===5) {
        if(step%8===0) for(const n of [1,1.5,2,3]) play(note*n*.99,note*n,1.2,.38/n,'triangle')
        if([3,6,10,14].includes(step)) play(205,58,.24,.43,'sine')
        if(step===12) play(1920,260,.44,.35,'noise')
      } else if(area===6) {
        if(step===0) play(note,note,1.97,.46,'sine')
        if([0,3,7,10,11].includes(step)) {
          const pitch=pentatonic[(step+2*bar)%6]
          play(pitch*1.028,pitch,1.04,.32,'triangle')
          play(pitch*2,pitch*2,.13,.17,'sine')
          play(pitch,pitch,.89,.12,'sine',.237)
        }
      } else if(area===7) {
        if(step%8===0) play(note*1.5,note*1.5,1.9,.38,'triangle')
        if([0,6,9,14].includes(step)) {
          const pitch=note*[3,4,5,6][(step+bar)%4]
          play(pitch*.986,pitch,1.38,.31,'sine')
          play(pitch*2,pitch*2,.5,.075,'sine',.054)
        }
      } else if(area===8) {
        if(step%4===0) play(note*2,note,.27,.46,'triangle')
        if([2,5,7,10,13].includes(step)) {
          const pitch=note*[2,3,4,2.5][step%4]
          play(pitch*.89,pitch,.17,.29,'sine')
          play(pitch*2,pitch*2,.09,.07,'square')
        }
      } else if(area===9) {
        if(step%8===0) play(note,note,1.45,.37,'triangle')
        if(step%4===0||step===11) {
          const pitch=note*[2,3,4,3,5][(bar+step)%5]
          play(pitch,pitch,1.32,.29,'sine')
          play(pitch*1.5,pitch*1.5,.56,.12,'triangle',.042)
        }
      } else if(area===10) {
        if(step===0) play(note,note*1.5,2.36,.27,'sine')
        if(step===1||step===9) {
          const pitch=note*(step===1?6:8)
          for(let i=0;i<3;i++) play(pitch,pitch*.993,1.7,.3/(1+i*2),'sine',.31*i)
          play(2100,530,1.31,.13,'noise')
        }
      } else {
        if(step%4===0) play(note*(step%8?1.5:1),note,.31,.36,'triangle')
        if(step%4===2) for(const n of [2.5,3]) play(note*n,note*n,.16,.09,'square')
        if([0,3,6,8,11,14,15].includes(step)) {
          const pitch=note*[4,3,5,6][(bar+step)%4]
          play(pitch,pitch,.27,.22,'triangle')
        }
      }
      if(!airy.has(area)&&tick%2===0) play(5300,3600,0.068,tick%4?0.13:0.06,'noise')
      if(stage>=2&&tick%8===6) play(note*2,note*2,0.23,0.23,'triangle')
      if(stage>=3&&[3,10,13].includes(step)) play(note*4,note*4,0.31,0.16,'sine')
      if(stage>=5&&tick%8===7) play(4100,2150,0.094,0.1,'noise')
      this.nextBeat+=15/this.tempo
    }
  }
  voice(a,b,duration,volume,type='sine',delay=0,bus=this.effects) {
    const ctx=this.ctx, t=ctx.currentTime+delay
    const gain=ctx.createGain()
    gain.gain.setValueAtTime(0,t)
    gain.gain.linearRampToValueAtTime(volume,t+0.012)
    const sub=type==='sub'
    if(sub) gain.gain.exponentialRampToValueAtTime(volume*.56,t+duration*.54)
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
      node.type=sub?'sine':type;node.connect(gain)
      pitch=node.frequency
    }
    pitch.setValueAtTime(a,t)
    pitch.exponentialRampToValueAtTime(b,t+duration*(sub?.34:1))
    node.start(t);node.stop(t+duration+0.02)
  }
  play(name,chain=1) {
    if(name==='start') {
      this.beat=this.nextBeat=0
      this.tempo=104
      this.area=undefined
      this.lastDrop=-1
      this.lastCoin=-1
    }
    if(!this.ctx||this.muted||this.hidden||!this.sfx) return
    const now=this.ctx.currentTime
    if(name==='coin') {
      if(now-this.lastCoin<0.085) return
      this.coinStep=now-this.lastCoin>0.45?0:(this.coinStep+1)%bells.length
      this.lastCoin=now
    }
    if(this.running&&accents.has(name)) {
      const gain=this.duck.gain
      gain.cancelScheduledValues(now)
      gain.setTargetAtTime(0.53,now,0.012)
      gain.setTargetAtTime(1,now+0.09,0.1)
    }
    const v=(...args)=>this.voice(...args)
    if(Object.hasOwn(drops,name)) {
      const [from,to,duration]=drops[name]
      const gain=now-this.lastDrop<.1?.28:.83
      v(from,to,duration,gain,'sub')
      this.lastDrop=now
    }
    switch(name) {
      case 'perfect':
        v(1640,1980,.1,.44,'sine');v(2610,2580,.25,.25,'sine',.035);v(188,41,.12,.42);break
      case 'grind': case 'railTurn':
        v(950,2500,.19,.31,'noise');v(1290,810,.22,.14,'triangle');break
      case 'feastBeat': v(141,49,.13,.38);v(810,193,.086,.13,'noise');break
      case 'boss': case 'sweep': v(119,59,.45,.45,'triangle');v(75,39,.51,.33,'sine',.22);break
      case 'heartbeat':
        v(102,41,.27,.62);v(94,39,.23,.43,'sine',.144)
        v(277,114,.4,.16,'noise')
        break
      case 'rumble': v(193,52,.92,.66,'noise');v(84,35,.56,.36);break
      case 'arm': v(380,660,.13,.21,'triangle');v(510,790,.12,.21,'triangle',.3);break
      case 'titan': v(69,143,.78,.51,'triangle');v(650,97,.6,.6,'noise');break
      case 'hourglass': v(970,157,.84,.34);break
      case 'ramp': case 'feather': case 'rune':
        v(220,927,.49,.44);v(1200,4100,.53,.19,'noise')
        break
      case 'breakthrough': case 'stamp': case 'gate': case 'packet': case 'lantern': case 'stardust': case 'chest': case 'fragment': case 'escape':
        for(const [i,f] of [440,660,880,1320].entries()) v(f,f,.49,.36,'sine',i*.071)
        break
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
      case 'dodge': {
        const pitch=660*2**((Math.max(1,chain)-1)/6)
        v(1600,160,0.32,0.62,'noise');v(pitch,pitch*2,0.35,0.46,'sine',0.08)
        break
      }
      case 'tier': case 'reward': case 'finish':
        for(const [index,pitch] of [523,659,784].entries()) v(pitch,pitch,0.24,0.33,'triangle',index*0.07)
        break
      case 'slow': case 'cancel': v(680,124,0.48,0.44);break
      case 'finisher': case 'counter': case 'bomb': v(140,36,0.5,0.78);v(2300,91,0.5,0.75,'noise');break
      case 'hit': v(940,335,0.29,0.29);v(1400,620,0.2,0.18,'sine',0.04);v(164,52,0.31,0.57);break
      case 'smash': v(186,42,0.28,0.59,'triangle');v(2070,175,0.25,0.61,'noise');break
      case 'crash':
        v(140,24,0.55,0.83,'triangle');v(3400,120,0.47,1,'noise');break
      case 'dash': v(121,681,0.69,0.55,'triangle');v(300,1780,0.76,0.58,'noise');break
      case 'duck': v(140,830,0.3,0.33,'sawtooth');v(440,2350,0.26,0.29,'noise');break
      case 'sesame': case 'jackpot':
        for(let i=0;i<4;i++) v(410+i*140,710+i*190,0.17,0.32,'sine',i*0.046)
        break
      case 'egg': v(320,480,0.47,0.42);v(480,720,0.57,0.23,'triangle',0.1);break
      case 'soup': v(187,595,0.29,0.36);v(246,372,0.4,0.33,'sine',0.11);break
      case 'meal':
        for(const [i,n] of [523,784,1046,1568].entries()) v(n,n,0.43,0.29,'triangle',0.1+i*0.067)
        break
      case 'boost': v(86,880,0.55,0.49,'triangle');v(680,2300,0.47,0.49,'noise');break
      case 'mini': v(1380,2160,0.46,0.29);v(1960,2920,0.31,0.16,'sine',0.1);break
      case 'gong': v(348,266,0.44,0.32,'triangle');v(475,442,0.4,0.26);break
      case 'wave':
        for(const n of [106,165,287,463]) v(n,n*0.94,1.05,0.31)
        v(1100,110,0.53,0.66,'noise');break
      case 'kite': v(380,1200,0.67,0.35);v(870,1730,0.76,0.22,'sine',0.13);break
      case 'streetSoon': v(680,680,0.18,0.27);v(940,940,0.22,0.26,'sine',0.12);break
      case 'steam': v(2200,750,0.9,0.53,'noise');v(1230,1350,0.46,0.13);break
      case 'wet': case 'surf': v(500,3300,0.57,0.41,'noise');v(1800,340,0.63,0.39,'noise',0.19);break
      case 'leaves': case 'leafCatch':
        for(let i=0;i<5;i++) v(3500,980,0.31,0.23,'noise',i*0.1)
        v(880,1174,0.38,0.23,'triangle');break
      case 'neon': v(260,523,0.38,0.21,'square');break
      case 'bassHit': v(183,42,0.28,0.69);v(1450,470,0.19,0.31,'noise');break
      case 'doupi': v(326,652,0.22,0.32,'triangle');v(784,1046,0.37,0.36,'sine',0.09);break
      case 'plum': v(1540,880,0.32,0.34);v(1160,290,0.67,0.36,'sine',0.08);break
      case 'windSoon': v(510,840,0.19,0.2);v(510,840,0.19,0.2,'sine',0.18);break
      case 'wind': v(480,2070,0.94,0.38,'noise');v(1700,320,0.96,0.26,'noise',0.53);break
      case 'ferry':
        for(const delay of [0,0.47]) {
          v(132,127,1.1,0.47,'triangle',delay)
          v(198,191,1.18,0.34,'sine',delay)
          v(263,254,0.83,0.14,'sawtooth',delay)
        }
        break
      case 'metro': case 'express': case 'coaster': {
        const fast=name==='express'
        v(fast?640:375,fast?310:230,.81,.24,'triangle')
        v(220,fast?4200:2300,.84,.52,'noise')
        v(2400,105,1.17,.63,'noise',.55)
        if(name==='coaster') v(940,380,.78,.22,'sine',.23)
        break
      }
      case 'train':
        v(988,988,0.36,0.25);v(740,740,0.41,0.3,'sine',0.18)
        v(1260,380,0.92,0.42,'noise',0.26)
        for(let i=0;i<6;i++) v(182,62,0.16,0.29,'triangle',0.3+i*0.093)
        break
      case 'bowl': case 'magnet': case 'double': case 'ready': case 'revive':
        v(512,1298,0.36,0.43);v(914,1548,0.29,0.21,'sine',0.067);break
      case 'enter': case 'start': v(405,425,0.59,0.56);v(812,846,0.72,0.33,'sine',0.093);break
    }
  }
}

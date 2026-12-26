import * as T from 'three'

// Zenith, horizon, street bounce and the two bright window ribbons.
const palettes=[
  [0x7c6fb1,0xffc282,0x483751,0xffbe61,0xffe5bc],
  [0x101239,0xaf4baf,0x211833,0xff3298,0x49eeff],
  [0x91cce6,0xffe3c7,0x86899b,0xffeed6,0xc2f5ff],
  [0x253990,0x68e2ff,0x327abe,0x42ffcd,0xc7e4ff],
  [0x381334,0xff7346,0x94230b,0xff4511,0xffb32f]
]
export function probeIndex(ruins,area,weather) {
  return ruins?[2,4,3,0,2,3,3,1][area]:weather
}

export function gradientMap(index) {
  const [top,mid,base,a,b]=palettes[index].map(hex=>new T.Color(hex))
  const w=256,h=128, data=new Float32Array(w*h*4), c=new T.Color()
  for(let y=0;y<h;y++) for(let x=0;x<w;x++) {
    const i=(y*w+x)*4, v=y/h*2-1, u=x/w*2*Math.PI
    const intensity=Math.exp(-((v-.14)**2)*54)*Math.abs(Math.sin(u*3+.4))**32*4.8
    c.copy(mid).lerp(v>0?top:base,Math.min(1,Math.abs(v)*1.45))
    const light=Math.cos(u)>0?a:b
    data[i]=c.r+light.r*intensity
    data[i+1]=c.g+light.g*intensity
    data[i+2]=c.b+light.b*intensity
    data[i+3]=1
  }
  const map=new T.DataTexture(data,w,h,T.RGBAFormat,T.FloatType)
  map.mapping=T.EquirectangularReflectionMapping
  map.needsUpdate=true
  return map
}

export function createProbes(renderer) {
  const pmrem=new T.PMREMGenerator(renderer), probes=[]
  try {
    for(let i=0;i<palettes.length;i++) {
      const source=gradientMap(i)
      try { probes.push(pmrem.fromEquirectangular(source)) }
      finally { source.dispose() }
    }
    return probes
  } catch(error) {
    for(const probe of probes) probe.dispose()
    throw error
  } finally { pmrem.dispose() }
}

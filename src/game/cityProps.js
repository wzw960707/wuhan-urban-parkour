import { body, wheel, fascia } from './vehicles.js'
import { heroAssets } from './heroAssets.js'
import { Kit, PI, light, shade, paintedMetal, contactShade } from './geometry.js'

const skins=['water','works','rail','sweeper','metro','luggage','rail','bench','bamboo','hay','fence','fair']
export function citySkin({district,kind}) {
  if(kind==='bus') return ['tourBus','freight','tourBus','shuttle','service','service',
    'tourBus','shuttle','shuttle','freight','freight','tourBus'][district]??'tourBus'
  if(district==null) return
  if(kind==='taxi'&&[0,3,4,5,7,8,9,11].includes(district)) return 'sweeper'
  if(kind==='low'&&[3,11].includes(district)) return 'fair'
  if(kind==='low'&&[2,6,8].includes(district)) return 'gate'
  if(kind!=='bikes'&&kind!=='barrier') return
  const type=skins[district]
  return type==='sweeper'||type==='fair'?'works':type
}

// Shared 7.1 m chassis, distinct rooflines and silhouettes. No additional
// material or sign per district, even in the double bus rows.
const coaches={tourBus:0xe24a26,service:0xffb800,shuttle:0x0bb696,freight:0x354377}
function coach(type) {
  const k=new Kit(paintedMetal), tint=coaches[type], dark=0x142539, cream=0xfff9de
  const open=type==='tourBus', freight=type==='freight', service=type==='service'
  k.panel(0,.04,0,3.72,9.45,shade,dark,0,-PI/2)
  body(k,[[-3.46,.38],[-3.47,1.167],[3.43,1.167],[3.469,.938],[3.469,.41],[3.24,.34]],2.23,.08,tint)
  k.box(0,.49,0,2.24,.19,7.12,cream)
  body(k,[[1.71,1.2],[1.71,2.742],[3.174,2.742],[3.378,2.52],[3.48,1.357]],2.153,.052,dark)
  body(k,[[1.625,2.746],[1.631,2.881],[3.134,2.887],[3.41,2.732]],2.249,.043,tint)
  k.box(0,2.553,3.425,1.802,.298,.071,0x121724)
  // Dot-matrix route number 701, rendered in the existing unlit batch.
  const digits=['111001010010010','111101101101111','010110010010111']
  for(let i=0;i<digits.length;i++) for(let j=0;j<15;j++) {
    if(digits[i][j]==='1') k.box((i-1)*.219+(j%3-1)*.05,2.656-Math.floor(j/3)*.05,3.472,.041,.04,.02,0xffbf47,light)
  }
  fascia(k,3.56,.823,.812)
  k.box(0,1.187,3.543,2.12,.06,.054,cream)
  k.box(0,1.901,3.479,.054,1.084,.046,0x34546d,undefined,-.075)
  for(const s of [-1,1]) {
    k.beam([s*.925,1.326,3.548],[s*.914,2.485,3.446],.089,.097,cream)
    k.beam([s*.141,1.383,3.549],[s*.765,1.613,3.524],.041,.028,0x0e131e)
    k.beam([s*.39,1.73,3.472],[s*.752,2.326,3.434],.132,.025,0x385971)
    k.beam([s*.982,2.43,3.373],[s*1.23,2.354,3.43],.057,.074,dark)
    k.box(s*1.224,2.184,3.417,.146,.353,.143,tint)
    for(let i=0;i<4;i++) k.box(s*1.127,.802,2.489-i*.235,.016,.067,.14,cream)
  }
  if(open) {
    for(let i=0;i<5;i++) for(const s of [-1,1]) {
      k.box(s*.53,1.6,1.07-i,.75,.78,.2,0xffb631)
      k.box(s*1.06,1.62,1.07-i,.075,.91,.075,cream)
    }
  } else if(freight) {
    for(let j=-1;j<=1;j++) {
      k.box(0,1.93,-.94+1.57*j,1.87,1.42,1.44,0xa56541)
      for(const s of [-1,1]) k.box(0,1.94,-.94+1.57*j+s*.51,1.9,1.45,.09,0xffc053)
    }
  } else {
    k.box(0,2,-.94,2.15,1.55,5.2,service?tint:dark)
    k.box(0,2.82,-.94,2.26,.16,5.2,cream)
    k.box(0,3.08,-.8,1.6,.37,service?3.6:1.73,dark)
  }
  for(const s of [-1,1]) {
    if(open||service) k.box(.78*s,3.01,3.13,.35,.18,.22,service?0xff5704:0xffcd4c,light)
    k.box(s*1.11,open?2:1.27,-.92,.08,.13,5.21,cream)
    for(const z of [-2.32,2.32]) wheel(k,s*1.089,z,.407)
    if(!open&&!freight) for(let i=0;i<5;i++) k.box(s*1.09,2,1.55-i,.07,1.51,.12,cream)
    for(let i=0;i<3;i++) k.box(s*(.19+.22*i),1.25,3.56,.12,.33,.08,service?dark:tint,light,0,0,s*.45)
  }
  return contactShade(k.bake(),[[0,.39,0,2,.45,6,.61],[0,1.26,0,1.86,.24,4.66,.53],
    [0,2.73,2.6,1.75,.34,1.42,.55]])
}

export function streetModel(type) {
  if(type==='tourBus') return heroAssets.model('bus',()=>coach(type))
  if(Object.hasOwn(coaches,type)) return coach(type)
  const k=new Kit(), red=0xef4228, white=0xfff4d1, yellow=0xffc536, dark=0x1a2436, wood=0xa75d31
  const sides=[-1,1]
  k.panel(0,.029,0,3.15,type==='sweeper'?5.53:1.94,shade,dark,0,-PI/2)
  if(type==='fair'||type==='gate') {
    const fair=type==='fair'
    for(const s of sides) {
      k.box(1.12*s,1.54,0,.24,3.08,.32,fair?0x915eff:red)
      for(let i=0;i<6;i++) k.ball(1.12*s,.24+i*.49,.19,.095,.095,.095,i%2?yellow:white,light)
    }
    k.box(0,2.31,0,2.37,1.68,.32,fair?0xbd2774:0x982f22)
    k.box(0,3.11,0,2.55,.14,.45,yellow)
    for(let j=-4;j<=4;j++) k.ball(j*.27,2.89,.22,.098,.098,.098,j%2?0x61fffc:yellow,light)
    for(const s of sides) for(let j=0;j<2;j++) k.beam([0,1.67+.41*j,.21],[s*.55,2+.41*j,.21],.14,.1,white,light)
  } else if(type==='sweeper') {
    k.box(0,.66,0,1.88,.72,3.73,0x088f90)
    k.box(0,1.32,.86,1.77,.86,1.52,0x143352)
    k.box(0,1.29,-.98,1.81,.72,1.81,white)
    k.box(0,1.79,.86,1.93,.09,1.75,white)
    for(const s of sides) {
      k.box(s*.81,1.31,1.59,.1,.89,.12,white)
      k.box(s*.6,.81,1.9,.42,.16,.11,yellow,light)
      k.tube(s*.64,.14,1.66,.31,.46,.24,dark)
      k.tube(s*.64,.28,1.66,.29,.34,.09,yellow)
      for(const z of [-1.27,.74]) k.tube(s*.91,.31,z,.33,.33,.19,dark,undefined,10,0,0,PI/2)
    }
  } else if(type==='bench') {
    for(const s of sides) k.box(s*.77,.28,0,.14,.54,.84,dark)
    for(let i=-1;i<=1;i++) {
      k.box(0,.49,.24*i,2.15,.13,.21,wood)
      k.box(0,.78+i*.15,-.32,2.12,.13,.13,0xd87c3f)
    }
  } else if(type==='hay') {
    for(const s of sides) {
      k.tube(s*.52,.51,0,.51,.51,.88,0xd68e28,undefined,12,PI/2)
      for(const r of [.21,.41]) k.ring(s*.52,.51,.455,r,.045,0xffcf55)
      k.box(s*.52,.96,0,.14,.13,.91,wood)
    }
  } else if(type==='bamboo') {
    for(let i=-5;i<=5;i++) {
      const h=i%2?.98:1.07
      k.tube(.196*i,h/2,0,.081,.082,h,i%2?0x8db630:0xb9c343)
      for(const y of [.25,.77]) k.tube(.196*i,y,0,.094,.094,.058,0x52761f)
    }
    k.box(0,.52,.12,2.2,.17,.13,wood)
  } else if(type==='luggage') {
    for(let j=-1;j<=1;j++) {
      const x=j*.71
      k.box(x,.5,0,.65,.85,.73,[0xdd5444,0x386cad,0xf1a91e][j+1])
      k.box(x,.94,0,.31,.13,.15,dark)
      for(const s of sides) k.box(x+.21*s,.5,0,.049,.86,.76,white)
    }
  } else if(type==='water') {
    k.box(0,.19,0,2.12,.37,.88,red)
    k.box(0,.66,0,2.08,.72,.47,red)
    for(let i=-2;i<=2;i++) k.box(i*.39,.72,.26,.185,.41,.04,white,light,0,0,-.47)
  } else {
    const rail=type==='rail'||type==='fence'
    const base=rail?type==='rail'?0x9a2f20:wood:type==='metro'?0x037fad:yellow
    for(const s of sides) {
      k.box(s*.91,.5,0,.16,1,.21,base)
      k.box(s*.91,.12,0,.29,.21,.81,dark)
      k.box(s*.91,1.01,0,.19,.09,.22,rail?yellow:red,light)
    }
    for(const y of [.31,.79]) k.box(0,y,0,2.12,.21,.18,base)
    if(rail) for(let i=-2;i<=2;i++) k.box(i*.31,.53,0,.095,.54,.14,base)
    else for(let i=-3;i<=3;i++) for(const y of [.31,.79]) k.box(i*.27,y,.106,.123,.21,.043,type==='metro'?white:dark,undefined,0,0,-.42)
  }
  return k.bake()
}

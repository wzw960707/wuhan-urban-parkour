import { heroAssets } from './heroAssets.js'
import * as T from 'three'
import { trails } from './shop.js'
import { LANE, floorAt } from './route.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { Kit, light, PI, shade, profile, contactShade, softCloth, paintedMetal, random, glow } from './geometry.js'

const red=0xff3513, hot=0xff5618, darkRed=0x9b231e, white=0xfff4dc
const fabric=0x182039, leather=0x101527, cloth=0x2a344e, seam=0x535a71, skin=0xda7950, hair=0x211625
function rounded(k,x,y,z,w,h,d,r,c,rz=0,rx=0) {
  k.shape(new RoundedBoxGeometry(w,h,d,2,r),x,y,z,1,1,1,c,undefined,rx,0,rz)
}
function pivot(parent,x,y,z,k,shadows) {
  const group=k ? k.bake() : new T.Group()
  if(shadows) contactShade(group,shadows)
  group.position.set(x,y,z)
  parent.add(group)
  return group
}
function head() {
  const k=new Kit()
  k.tube(0,0,0,0.091,0.098,0.24,skin)
  rounded(k,0,0.178,-0.024,0.296,0.33,0.292,0.105,skin)
  k.ball(0,0.279,0.012,0.208,0.204,0.216,hair,undefined,2)
  k.ball(0,0.177,0.097,0.174,0.13,0.103,hair,undefined,1)
  const rand=random(535)
  for(let i=0;i<28;i++) {
    const angle=rand()*PI*2
    const r=0.035+rand()*0.136
    const x=Math.sin(angle)*r,z=Math.cos(angle)*r
    k.ball(x,0.41-r*0.54+rand()*0.04,z,0.073,0.105+rand()*0.047,0.069,
      [0x19131c,0x2e1e26,0x352433,0x241827][i%4],undefined,0,0.3+z*4,0,0.35-x*3)
  }
  // Over-ear headphones with a narrow illuminated ring.
  for(const s of [-1,1]) {
    k.tube(s*0.177,0.205,0,0.085,0.085,0.091,leather,undefined,16,0,0,PI/2)
    k.tube(s*0.228,0.205,0,0.067,0.067,0.018,red,undefined,16,0,0,PI/2)
    k.tube(s*0.24,0.205,0,0.049,0.049,0.019,cloth,undefined,16,0,0,PI/2)
  }
  // Recessed brushed cups, copper suspension arms and a woven headband.
  for(const s of [-1,1]) {
    k.ring(s*.25,.205,0,.054,.008,0xffc277,paintedMetal,0,PI/2)
    for(let i=-1;i<=1;i++) k.box(s*.253,.205,i*.017,.012,.057-.012*Math.abs(i),.007,leather)
    k.beam([s*.238,.25,-.037],[s*.206,.375,.014],.018,.023,0xf4bc76,paintedMetal)
    k.beam([s*.202,.279,.074],[s*.181,.18,.109],.015,.024,darkRed)
  }
  k.ring(0,.244,0,.211,.009,0xffcf78,paintedMetal,0,0,0,PI)
  k.ring(0,0.238,0,0.21,0.023,leather,undefined,0,0,0,PI)
  return k
}
function jacket(red,hot,darkRed,neon) {
  const k=new Kit(softCloth)
  rounded(k,0,0.062,0,0.432,0.26,0.32,0.084,fabric)
  const shell=profile([[.21,.08],[.237,.13],[.256,.159],[.241,.19],[.226,.26],
    [.253,.4],[.283,.485],[.268,.535],[.22,.58],[.15,.613]],20)
  k.shape(shell,0,0,0,1,1,.76,red)
  k.shape(profile([[.19,.52],[.277,.573],[.304,.62],[.283,.66],[.2,.697],[.158,.69]],20),
    0,0,.073,1,1,.79,hot)
  k.ball(0,0.455,0,0.32,0.213,0.195,hot,undefined,2)
  rounded(k,0,0.12,0,0.5,0.103,0.37,0.042,darkRed)
  rounded(k,0,0.147,0,0.513,0.036,0.378,0.014,hot)
  for(const s of [-1,1]) {
    k.beam([s*0.195,0.55,-0.13],[s*0.212,0.17,-0.11],0.071,0.081,leather)
    k.beam([s*0.2,0.55,0.15],[s*0.197,0.148,0.104],0.051,0.095,leather)
    rounded(k,s*0.233,0.26,0.125,0.052,0.115,0.099,0.018,seam)
  }
  // Hood folds over the shoulder straps.
  k.ball(0,0.596,0.105,0.305,0.143,0.219,darkRed,undefined,2)
  k.ball(0,0.638,0.094,0.29,0.114,0.231,red,undefined,2)
  k.ball(0,0.675,0.033,0.269,0.081,0.196,hot,undefined,2)
  // Two zip compartments, piping, reflective chevron and loose pulls.
  rounded(k,0,0.318,0.244,0.406,0.488,0.216,0.078,leather)
  rounded(k,0,0.345,0.285,0.382,0.432,0.16,0.062,seam)
  rounded(k,0,0.343,0.301,0.378,0.43,0.156,0.061,cloth)
  rounded(k,0,0.213,0.333,0.346,0.181,0.124,0.041,leather)
  k.box(0,0.255,0.399,0.275,0.011,0.012,0x989099)
  for(const s of [-1,1]) {
    k.beam([s*0.133,0.312,0.379],[s*0.155,0.459,0.37],0.015,0.02,seam)
    k.box(s*0.118,0.168,0.398,0.027,0.044,0.013,cloth)
    k.box(s*0.203,0.304,0.31,0.025,0.141,0.046,leather)
    k.box(s*0.205,0.309,0.318,0.028,0.044,0.052,red)
  }
  for(let i=0;i<2;i++) {
    const y=0.371+i*0.061
    for(const s of [-1,1]) k.beam([s*0.076,y-0.02,0.388],[0,y+0.017,0.388],0.028,0.012,i?white:hot,light)
  }
  k.box(-0.097,0.222,0.407,0.019,0.069,0.01,hot,undefined,0,0,-0.24)
  k.box(0,0.172,0.405,0.091,0.035,0.012,red)
  k.box(0,0.172,0.414,0.057,0.008,0.007,white)
  // Padded side panels, running stitches, webbing loops and zip hardware.
  for(const s of [-1,1]) {
    k.beam([s*.124,.655,.292],[s*.239,.574,.219],.017,.018,white)
    k.beam([s*.149,.505,.356],[s*.187,.232,.34],.027,.021,leather)
    for(let i=0;i<6;i++) k.box(s*.146,.282+i*.027,.38,.013,.013,.012,white)
    for(let i=0;i<3;i++) k.box(s*.15,.148+i*.034,.398,.053,.014,.013,seam)
    k.box(s*.179,.236,.389,.041,.06,.022,0xd2a06b,paintedMetal)
    k.box(s*.179,.236,.402,.025,.025,.009,leather)
    k.beam([s*.238,.16,.017],[s*.264,.41,.027],.024,.031,hot)
  }
  k.ring(-.104,.254,.418,.022,.006,0xffc868,paintedMetal)
  k.box(0,.136,.397,.188,.013,.014,0xe9903c)
  if(neon) {
    for(const s of [-1,1]) {
      k.beam([s*0.19,0.51,0.365],[s*0.19,0.16,0.363],0.019,0.023,0xfa65ff,light)
      k.beam([s*0.31,0.67,0.15],[s*0.1,0.59,0.34],0.029,0.026,0xffdc48,light)
      k.panel(s*0.2,0.32,0.39,0.28,0.58,glow,0xa722ed)
    }
    k.box(0,0.14,0.402,0.315,0.022,0.02,0x66fcff,light)
  }
  return k
}
function arm(torso,s,red,hot,darkRed) {
  const k=new Kit(softCloth)
  k.ball(0,-0.032,0,0.121,0.151,0.121,hot,undefined,2)
  k.tube(0,-0.178,0,0.113,0.092,0.295,red)
  for(const y of [-0.115,-0.17]) k.tube(0,y,0,0.118,0.116,0.029,white)
  k.ball(0,-0.309,0,0.098,0.104,0.099,darkRed,undefined,1)
  const upper=pivot(torso,s*0.28,0.515,0,k)
  k.shape(profile([[.076,-.28],[.084,-.229],[.076,-.2],[.102,-.143],
    [.095,-.127],[.112,-.062],[.098,-.019],[.096,.01]]),0,0,0,1,1,1,red)
  k.tube(0,-0.212,0,0.086,0.082,0.059,darkRed)
  k.tube(0,-0.27,0,0.078,0.076,0.04,fabric)
  k.tube(0,-0.306,0,0.057,0.054,0.058,skin)
  rounded(k,0,-0.385,0,0.115,0.153,0.135,0.046,leather)
  rounded(k,-s*0.054,-0.361,-0.036,0.057,0.088,0.066,0.024,skin)
  k.box(0,-0.345,0.068,0.072,0.019,0.01,hot)
  for(let i=0;i<4;i++) k.ball(-s*.02,-.425,i*.029-.045,.049,.047,.018,i%2?cloth:leather)
  k.box(s*.078,-.261,0,.018,.044,.07,seam)
  k.box(s*.09,-.261,0,.012,.024,.047,0x79ebef)
  const lower=pivot(upper,0,-0.311,0,k)
  return {upper,lower}
}
function leg(root,s) {
  const k=new Kit()
  k.tube(0,-0.193,0,0.139,0.105,0.418,fabric)
  k.ball(0,-0.422,0,0.106,0.115,0.105,fabric,undefined,1)
  rounded(k,s*0.112,-0.209,0,0.076,0.196,0.185,0.024,cloth)
  k.box(s*0.145,-0.164,0,0.02,0.042,0.184,leather)
  k.box(s*0.117,-0.19,0.098,0.037,0.071,0.009,hot)
  const hip=pivot(root,s*0.129,0,0,k)
  k.tube(0,-0.172,0,0.107,0.075,0.355,fabric)
  k.ball(0,-0.138,0.016,0.103,0.2,0.106,cloth,undefined,1)
  k.tube(0,-0.296,0,0.094,0.081,0.086,leather)
  k.tube(0,-0.331,0,0.085,0.085,0.024,white)
  k.tube(0,-0.38,0,0.067,0.058,0.095,white)
  k.tube(0,-0.369,0,0.068,0.067,0.017,red)
  const knee=pivot(hip,0,-0.434,0,k)
  // Upturned toe, undercut arch and a separate heel counter.
  const outline=new T.Shape()
  outline.moveTo(-.081,.094)
  outline.bezierCurveTo(-.094,.04,-.065,.002,-.092,-.105)
  outline.bezierCurveTo(-.122,-.282,.096,-.291,.096,-.135)
  outline.lineTo(.081,.089)
  outline.quadraticCurveTo(.01,.136,-.081,.094)
  const midsole=new T.ExtrudeGeometry(outline,{depth:.038,bevelSize:.009,bevelThickness:.008,bevelSegments:2,curveSegments:5})
  k.shape(midsole,0,-.063,0,1,1,1,white,undefined,PI/2)
  rounded(k,0,-0.018,-0.06,0.177,0.104,0.33,0.041,red)
  rounded(k,0,0.018,0,0.17,0.108,0.196,0.029,leather)
  k.box(0,-0.02,0.106,0.11,0.064,0.024,hot)
  k.box(0,0.014,0.106,0.062,0.033,0.022,white)
  for(let i=0;i<4;i++) k.box(0,-0.116,0.042-i*0.073,0.143,0.008,0.04,i%3?0xb8361a:leather)
  for(const d of [-1,1]) k.box(d*0.085,-0.009,-0.095,0.017,0.033,0.141,white,undefined,-0.39)
  for(let i=0;i<4;i++) k.box(0,.038-i*.006,-.088-i*.032,.128,.012,.014,white,undefined,0,i%2?.15:-.15)
  for(const d of [-1,1]) {
    k.beam([d*.094,-.057,.089],[d*.096,-.025,.015],.017,.027,0xffca52)
    k.box(d*.08,-.064,.065,.022,.033,.087,darkRed)
  }
  k.box(0,.025,.106,.038,.087,.018,hot)
  const ankle=pivot(knee,0,-0.42,0,k,[[0,-.053,0,.18,.053,.32,.37]])
  return {hip,knee,ankle}
}

function headgear(guard) {
  const k=new Kit()
  k.ball(0,0.365,0,0.238,0.235,0.239,guard?0x2249ac:0x058366,undefined,2)
  k.tube(0,0.324,0,0.241,0.253,0.046,guard?0x62f5ff:0x153c3e,light,20)
  if(guard) {
    k.tube(0,0.274,0,0.253,0.236,0.052,0x10294b,undefined,20)
    k.ring(0,0.353,0,0.239,0.021,white,light,0,PI/2,0,PI)
    k.box(0,0.276,0.241,0.129,0.033,0.014,0xffb438,light)
    for(const s of [-1,1]) k.box(s*0.224,0.226,0.026,0.063,0.164,0.153,0x23365e)
  } else {
    rounded(k,0,0.332,0.226,0.372,0.046,0.243,0.022,0x75ef7d,0,-0.14)
    k.ball(0,0.6,0,0.042,0.022,0.042,0xdfff76,light,1)
    for(const s of [-1,1]) k.beam([s*0.084,0.417,0.226],[0,0.48,0.211],0.025,0.021,white,light)
  }
  return k
}

function pack(guard) {
  const k=new Kit()
  if(guard) {
    rounded(k,0,0.368,0.394,0.332,0.306,0.076,0.036,0x143878)
    for(const s of [-1,1]) {
      k.beam([0,0.49,0.439],[s*0.129,0.45,0.439],0.032,0.023,0x70fdff,light)
      k.beam([s*0.129,0.45,0.439],[s*0.099,0.312,0.439],0.032,0.023,0x70fdff,light)
      k.beam([s*0.099,0.312,0.439],[0,0.25,0.439],0.032,0.023,0x70fdff,light)
      k.box(s*0.052,0.375,0.444,0.019,0.11,0.02,white,light)
    }
    k.box(0,0.394,0.444,0.173,0.019,0.02,white,light)
  } else {
    rounded(k,0,0.315,0.402,0.49,0.346,0.12,0.044,0x13514a)
    rounded(k,0,0.364,0.461,0.461,0.211,0.055,0.024,0xffb12c)
    for(const s of [-1,1]) {
      k.beam([s*0.217,0.44,0.494],[0,0.321,0.494],0.026,0.02,white,light)
      k.box(s*0.152,0.204,0.464,0.031,0.065,0.018,0xffdd8b)
    }
  }
  return k
}

function board(wave) {
  const k=new Kit(paintedMetal), tint=wave?0x49edff:0xffc640
  rounded(k,0,0.136,0,0.574,0.091,1.62,0.045,wave?0x136fb9:0xb13228)
  rounded(k,0,0.181,0,0.51,0.018,1.46,0.009,leather)
  for(const end of [-1,1]) {
    k.box(0,0.172,end*0.867,0.5,0.069,0.23,tint,light,-end*0.32)
    for(const side of [-1,1]) {
      k.tube(side*0.244,0.073,end*0.57,0.073,0.073,0.101,leather,undefined,10,0,0,PI/2)
      k.tube(side*0.294,0.073,end*0.57,0.043,0.043,0.011,tint,light,10,0,0,PI/2)
    }
  }
  for(const s of [-1,1]) {
    k.box(s*0.271,0.167,0,0.04,0.036,1.62,tint,light)
    if(wave) {
      k.beam([s*0.254,0.145,0.45],[s*0.349,0.29,0.91],0.074,0.063,0xb0ffff,light)
    } else {
      for(let i=0;i<3;i++) k.beam([s*0.25,0.168,0.27+i*0.18],[s*(0.55-0.076*i),0.32,0.83+i*0.077],0.082,0.046,i===1?tint:white,light)
    }
    k.panel(s*0.246,0.112,0.79,0.55,0.4,glow,tint)
  }
  return k
}

// The visor repeats the expression on a rear LED strip for the chase camera.
function visor(state) {
  const k=new Kit()
  const ink={idle:0x83efef,stun:0xff5534,dash:0xffcb37,record:0xfff14d,dodge:0x61ff96}[state]
  for(const f of [-1,1]) {
    const z=f*.267
    rounded(k,0,.207,z,.391,.145,.053,.024,0x0a1227)
    for(const s of [-1,1]) {
      const x=s*.084
      const line=(a,b,c,d)=>k.beam([x+a,.207+b,z+f*.035],[x+c,.207+d,z+f*.035],.021,.021,ink,light)
      if(state==='stun') {
        line(-.034,-.035,.034,.035);line(-.034,.035,.034,-.035)
      } else if(state==='record') {
        line(-.04,0,.04,0);line(0,-.043,0,.043)
      } else if(state==='dodge') {
        line(-.045,-.02,0,.027);line(0,.027,.045,-.02)
      } else if(state==='dash') line(-s*.044,-.025,s*.055,.032)
      else line(0,-.031,0,.031)
    }
  }
  return k
}
function crest() {
  const k=new Kit(paintedMetal)
  for(const s of [-1,1]) {
    for(let i=0;i<3;i++) k.beam([s*.17,.16,.04],[s*(.29+.055*i),.68-i*.13,.1],.094,.075,i%2?0xdf4623:0xffbb4b)
    k.beam([0,.27,.26],[s*.22,.38,.17],.063,.066,0xffce70,light)
    k.ring(s*.255,.09,0,.068,.014,0xffcb73,light)
  }
  k.box(0,.423,.195,.122,.122,.064,0x5cffdb,light,0,0,PI/4)
  return k
}
const palettes={walker:[0xa62636,0xffac3b,0x2f1028],runner:[red,hot,darkRed],guard:[0x197cec,0x49fcff,0x12246f],
  courier:[0x00ba85,0x9aff6c,0x126357],neon:[0xac32ff,0xffdc33,0x45167e]}
const {lerp,damp,clamp}=T.MathUtils
const pose=(run,air,slide,j,s)=>lerp(lerp(run,air,j),slide,s)

// Solve the two leg segments in the sagittal plane. Shoes stay planted
// through compression, and both bindings follow a board during flips.
function plant(leg,drop,z,pitch,spread) {
  const a=0.434,b=0.42
  const length=clamp(Math.hypot(drop,z),0.02,a+b-0.00001)
  const hip=Math.atan2(-z,drop)+Math.acos((a*a+length*length-b*b)/(2*a*length))
  const knee=-Math.acos((length*length-a*a-b*b)/(2*a*b))
  leg.hip.rotation.set(hip,0,spread)
  leg.knee.rotation.x=knee
  leg.ankle.rotation.x=pitch-hip-knee
}

export class Runner {
  constructor(scene) {
    this.group=pivot(scene,0,0,0)
    this.spin=pivot(this.group,0,1,0)
    const root=pivot(this.spin,0,-1,0)
    this.pelvis=pivot(root,0,1,0)
    this.torso=pivot(this.pelvis,0,0,0)
    this.outfits={}
    for(const [id,palette] of Object.entries(palettes)) {
      const jacketGroup=pivot(this.torso,0,0,0,jacket(...palette,id==='neon'),
        [[0,.558,.21,.36,.095,.32,.57],[0,.127,.23,.32,.124,.25,.53],
          [0,.25,.352,.23,.036,.12,.48],[0,.12,0,.32,.09,.26,.32]])
      this.outfits[id]={group:jacketGroup,arms:[-1,1].map(s=>arm(jacketGroup,s,...palette))}
    }
    this.boards={wave:pivot(root,0,0,0,board(true)),crane:pivot(root,0,0,0,board(false))}
    this.head=pivot(this.torso,0,0.627,-0.028,head(),[[0,.096,0,.27,.146,.27,.45]])
    this.faces=Object.fromEntries(['idle','stun','dash','record','dodge'].map(id=>[id,pivot(this.head,0,0,0,visor(id))]))
    this.crown=pivot(this.head,0,0,0,crest())
    const cloak=new Kit(softCloth)
    for(let i=-2;i<=2;i++) {
      cloak.beam([i*.1,0,0],[i*.164,-.65+.06*Math.abs(i),.36],.174,.055,i%2?0xc12b31:0x832037)
      cloak.box(i*.16,-.62+.06*Math.abs(i),.36,.164,.048,.07,0xffce5f,light)
    }
    this.cloak=pivot(this.torso,0,.568,.36,cloak)
    this.helmet=pivot(this.head,0,0,0,headgear(true))
    this.cap=pivot(this.head,0,0,0,headgear(false))
    this.plate=pivot(this.torso,0,0,0,pack(true))
    this.satchel=pivot(this.torso,0,0,0,pack(false))
    const scarf=new Kit()
    scarf.box(0,0,0.241,0.109,0.032,0.482,0xffb629)
    scarf.box(0,0.004,0.405,0.11,0.035,0.042,white,light)
    this.scarf=pivot(this.torso,-0.209,0.678,0.22,scarf)
    this.legs=[-1,1].map(s=>leg(this.pelvis,s))
    // Two restrained local sources separate fabric, skin and metal even in
    // enclosed sections.  They are attached once and follow the runner, so
    // no per-frame material rebuild or light allocation is required.
    this.rimLight=new T.PointLight(0x75dfff,.72,3.6,2)
    this.rimLight.position.set(-.82,1.22,.68)
    this.group.add(this.rimLight)
    this.warmLight=new T.PointLight(0xff9a55,.36,2.6,2)
    this.warmLight.position.set(.7,.7,-.52)
    this.group.add(this.warmLight)
    this.shadow=new Kit().panel(0,0.04,0,1.6,2.05,shade,0x0a0813,0,-PI/2)
      .panel(0.25,0.037,0.96,1.06,3.51,shade,0x15101e,0,-PI/2,-0.21).bake()
    this.guard=new T.Mesh(new T.SphereGeometry(1,20,14),new T.ShaderMaterial({
      transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      uniforms:{strength:{value:0}},
      vertexShader:`varying float rim;
        void main(){
          vec4 v=modelViewMatrix*vec4(position,1.);
          rim=1.-max(dot(normalize(normalMatrix*normal),normalize(-v.xyz)),0.);
          gl_Position=projectionMatrix*v;
        }`,
      fragmentShader:`uniform float strength; varying float rim;
        void main(){ gl_FragColor=vec4(.24,.84,1.,strength*(.04+.86*rim*rim)); }`
    }))
    const wings=new Kit()
    for(const s of [-1,1]) for(let i=0;i<6;i++) {
      wings.beam([s*.22,1.28,.15],[s*(2.13-i*.18),1.92-i*.2,.55],.15,.09,i%2?0xffffac:0x96ffff,light)
    }
    this.wings=wings.bake()
    this.group.add(this.wings)
    this.useModel=heroAssets.bindRunner(this)
    this.group.traverse(object=>{
      if(object.isMesh) {
        object.castShadow=true
        object.receiveShadow=true
      }
    })
    const ring=color=>{
      const mesh=new T.Mesh(new T.RingGeometry(.81,1,48),new T.MeshBasicMaterial({
        color,transparent:true,opacity:.94,depthWrite:false,side:T.DoubleSide,toneMapped:false
      }))
      mesh.rotation.x=-PI/2
      mesh.visible=false
      scene.add(mesh)
      return mesh
    }
    this.landing=ring(0x33fff1)
    this.gong=ring(0xffcb37)
    this.energy=ring(0x51ffdd)
    const flare=new Kit()
    for(let i=0;i<12;i++) {
      const a=i*PI/6
      flare.tube(.74*Math.sin(a),.23,.74*Math.cos(a),.005,.086,.27+.28*(i%2),i%2?0xffce54:0x73ffdd,light,4,-.42)
    }
    this.flares=flare.bake()
    scene.add(this.flares)
    this.underglow=new T.Mesh(new T.PlaneGeometry(1.18,2.48),glow.clone())
    this.underglow.material.vertexColors=false
    this.underglow.rotation.x=-PI/2
    this.underglow.position.y=.085
    root.add(this.underglow)
    scene.add(this.shadow,this.guard)
    this.reset()
  }
  reset() {
    this.crash=this.inertia=this.lateral=this.idleTime=0
    this.previousX=0
    this.phase=this.jump=this.slide=this.lean=this.sprint=0
    this.group.rotation.set(0,0,0)
  }
  update(p,dt,landing=null,menu=false) {
    const hero=p.gear.hero, guard=hero==='guard', courier=hero==='courier', walker=hero==='walker'
    this.idleTime+=dt
    const idle=Math.sin(this.idleTime*2.35)
    const salute=p.salute>p.time?Math.sin(PI*(p.salute-p.time)/.72):0
    const face=p.dead||p.drag?'stun':salute?'record':p.focus?'dodge':p.dash?'dash':'idle'
    for(const id in this.faces) this.faces[id].visible=id===face
    this.crown.visible=this.cloak.visible=walker
    this.torso.scale.set(guard?1.3:courier?.86:walker?1.09:1,guard?1.08:courier?1.12:1,guard?1.19:courier?.91:1)
    this.head.scale.setScalar(courier?.91:hero==='runner'?1.07:1)
    if(dt>0) {
      const lateral=(p.x-this.previousX)/dt
      const force=clamp((lateral-this.lateral)/dt*.002,-.7,.7)+p.windDirection*.42
      this.inertia=damp(this.inertia,force,10,dt)
      this.previousX=p.x
      this.lateral=lateral
    }
    this.cloak.rotation.set(-.23+.13*idle-p.speed*.009,-this.inertia,.12*idle+this.inertia*.32)
    this.crash=p.dead?Math.min(1,this.crash+dt/.62):0
    const riding=p.gear.board!=='shoes'
    const trail=trails[p.gear.trail]
    this.underglow.visible=riding&&!!trail
    if(this.underglow.visible) this.underglow.material.color.set(trail.color)
    this.phase+=dt*(menu?1.6:guard?11:courier?17:riding?4.2:13.2+0.21*(p.speed-15))*(p.y>0?0.4:1)
    const wave=Math.sin(this.phase),stride=Math.cos(this.phase)
    const outfit=p.gear.skin==='classic'?p.gear.hero:p.gear.skin
    this.useModel?.(outfit==='runner')
    for(const id in this.outfits) this.outfits[id].group.visible=id===outfit
    for(const id in this.boards) this.boards[id].visible=id===p.gear.board
    this.helmet.visible=this.plate.visible=p.gear.hero==='guard'
    this.cap.visible=this.satchel.visible=this.scarf.visible=p.gear.hero==='courier'
    this.scarf.rotation.set(-0.14+wave*0.22,-0.41+stride*0.21-this.inertia,0)
    this.satchel.rotation.set(wave*.045,-wave*.08,0)
    this.plate.rotation.set(-wave*.025,wave*.045,0)
    this.rimLight.intensity=.62+.16*Math.sin(this.phase*.7)
    this.warmLight.intensity=.29+.09*Math.cos(this.phase*.63)
    const j=this.jump=damp(this.jump,p.y>0&&!p.grinding?1:0,18,dt)
    const s=this.slide=damp(this.slide,p.slide>0?1:0,p.slide?31:18,dt)
    const d=this.sprint=damp(this.sprint,p.dash||p.boost?1:0,12,dt)
    this.group.scale.setScalar(p.mini?.54:p.giant?1.46:1)
    this.wings.visible=p.ruins&&!!p.flight
    if(this.wings.visible) this.wings.scale.y=1+.077*Math.sin(p.time*8)
    this.shadow.visible=!p.overGap
    this.landing.visible=!!landing
    if(landing) {
      this.landing.position.set(landing.lane*LANE,.15+(p.ruins?0:floorAt(landing.z,p.route,landing.lane)),p.distance-landing.z)
      this.landing.material.color.setHex(landing.danger?0xff263f:0x26fff2)
      this.landing.scale.setScalar(.91+.09*Math.cos(p.time*13))
    }
    const charge=p.dash?p.dash/p.gear.duration:p.energy/100
    this.energy.visible=charge>0&&!menu
    this.energy.geometry.setDrawRange(0,Math.round(48*charge)*6)
    this.energy.position.set(p.x,p.y+p.floor+.072,0)
    this.energy.scale.setScalar(.74+.025*Math.sin(p.time*9))
    this.energy.material.color.setHex(p.dash||charge>=1?0xffb127:p.ruins?0x78ffce:0x50cdff)
    this.flares.visible=!menu&&charge>=1
    if(this.flares.visible) {
      this.flares.position.copy(this.energy.position)
      this.flares.rotation.y=p.time*3
      this.flares.scale.y=.83+.38*Math.sin(p.time*12)
    }
    this.gong.visible=!!p.gong
    if(p.gong) {
      const phase=p.time*1.55%1
      this.gong.position.set(p.x,p.floor+p.y+.075,0)
      this.gong.scale.setScalar(.48+phase*.66)
      this.gong.material.opacity=1-phase*.85
    }
    const turn=clamp((p.lane*LANE-p.x)*0.33,-0.55,0.55)
    this.lean=damp(this.lean,-turn,17,dt)
    this.group.position.set(p.x,p.floor+p.y,0)
    this.group.rotation.set(0,this.lean*0.6+(riding?wave*0.09:0),this.lean*0.24)
    this.spin.rotation.x=p.flip?-PI*2*(1-p.flip/0.5):riding?clamp(-p.vy*0.021,-0.23,0.18)*j:0
    if(this.crash) this.spin.rotation.x=-2*PI*Math.min(1,this.crash/.77)
    if(menu) this.group.rotation.y=idle*.21+.38*Math.sin(this.idleTime*.76)
    const rest=riding?1.033+0.021*wave:0.884+0.084*wave*wave
    const hipY=this.crash?lerp(.84,.235,this.crash):p.grinding?.77:menu?(riding?1.01:.934)+.018*idle:pose(rest,riding?0.911:0.88,riding?0.52:0.343,j,s)-p.land*(1-s)*0.13
    this.pelvis.position.y=hipY
    this.torso.rotation.set(pose(-0.19-d*0.26,-0.32,1.02,j,s)-p.land*0.18*(1-s)+p.drag*0.85,
      (riding?-0.39+wave*0.08:wave*0.18)*(1-s),this.lean*0.78-stride*0.04)
    this.head.rotation.set(0.13+0.1*d-s*0.51, riding?0.26:-wave*0.08,0)
    if(guard) this.torso.rotation.y*=.47
    if(courier) this.torso.rotation.x-=.19*(1-s)
    if(walker) this.torso.rotation.y+=.2*stride
    if(p.leftBus) this.head.rotation.y-=.41
    if(menu) {
      this.torso.rotation.set(-.053+.046*idle,.13*idle,0)
      this.head.rotation.y=.56*Math.sin(this.idleTime*1.34)
    }
    if(this.crash) this.torso.rotation.x=.35*this.crash
    for(let i=0;i<2;i++) {
      const side=i*2-1, f=side*wave, t=side*stride
      const {upper,lower}=this.outfits[outfit].arms[i]
      upper.rotation.set(pose(riding?-0.16+0.46*side:-0.37-0.96*f-0.39*d,-0.29-side*0.96,-1.64,j,s),0,
        side*pose(riding?0.92+0.14*f:0.23+0.096*t,0.75,0.36,j,s))
      lower.rotation.x=pose(riding?0.45:1.32+0.15*f,1.06,0.22,j,s)
      if(p.flight) {
        upper.rotation.set(-0.25,0,side*(2.38+0.09*wave))
        lower.rotation.x=0.46
      }
      if(!p.flight&&!p.slide) {
        if(guard) { upper.rotation.x*=.53;lower.rotation.x+=.38 }
        if(courier) upper.rotation.x-=.47
        if(walker) upper.rotation.z+=side*.44
        if(p.grinding) upper.rotation.set(-.15,0,side*(1.32+.17*f))
        if(menu) {
          upper.rotation.set(-.18+.09*f,0,side*.29)
          lower.rotation.x=.51+.2*f
          if(i) upper.rotation.z+=Math.max(0,idle)**4*1.87
        }
        if(i&&salute) upper.rotation.z+=salute*2.42
      }
      if(this.crash) upper.rotation.set(-.9,0,side*.53)
      const swing=Math.max(0,t)
      const footY=this.crash?.12:riding?0.31:pose(0.12+0.069*f*f+0.445*swing**1.5,0.44+0.135*side,0.142,j,s)
      const footZ=this.crash?-.74:riding?side*0.311:pose(-0.294*f+0.28*swing,-side*0.41,-0.797+i*0.26,j,s)
      const planted=(menu||p.grinding)&&!riding
      plant(this.legs[i],hipY-(planted?.12:footY),planted?side*.16:footZ,riding||planted?0:pose(-swing*0.91,-0.45,0.23,j,s),side*(riding?0.034:0.073))
    }
    this.shadow.position.set(p.x,p.floor,0)
    this.shadow.scale.setScalar(1/(1+p.y*0.19))
    this.guard.visible=p.grace>0
    if(this.guard.visible) {
      this.guard.position.set(p.x,p.floor+p.y+1.02-s*0.41,0)
      this.guard.scale.set(0.83,1.23-s*0.47,1.03+s*0.28)
      this.guard.material.uniforms.strength.value=Math.min(1,p.grace*4)*(0.7+0.23*Math.cos(p.grace*10))
    }
  }
}

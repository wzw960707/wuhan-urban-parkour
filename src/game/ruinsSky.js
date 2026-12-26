import * as T from 'three'
import { random, canvas, texture } from './geometry.js'

// Horizon, zenith, key light, ground bounce, fill, haze density.
const lightTable=[
  [0xffde91,0x337674,0xffe8a1,0x617841,0x89ecbd,.015],
  [0xff773a,0x290e38,0xffb081,0xff532a,0xa09aff,.017],
  [0x7acfea,0x101948,0xc9ffff,0x5d98e7,0x98f6ff,.012],
  [0xffcf82,0x994557,0xffe1aa,0xbc6932,0xffb892,.016],
  [0xffeadf,0x287bc5,0xfff8d5,0x99c8ff,0xb7eaff,.009],
  [0x1689af,0x04214d,0xa6fcff,0x2263a3,0x80edff,.018],
  [0x18656b,0x110f30,0x90ffee,0x307b8b,0xd395ff,.019],
  [0x9361c0,0x130d32,0xd8bbff,0x5d54ad,0xffb884,.013]
].map(([fog,top,key,bounce,fill,density])=>({
  fog:new T.Color(fog),top:new T.Color(top),key:new T.Color(key),bounce:new T.Color(bounce),fill:new T.Color(fill),density
}))

// A single repeatable noise field drives the sky, water and lava.
function turbulence() {
  const rand=random(877)
  const map=texture(canvas(256,256,(c,w,h)=>{
    const data=c.createImageData(w,h)
    for(let i=0;i<data.data.length;i+=4) {
      data.data[i]=rand()*255
      data.data[i+3]=255
    }
    c.putImageData(data,0,0)
  }),true)
  map.colorSpace=T.NoColorSpace
  return map
}
const noise=`
  uniform sampler2D grain;
  uniform float t;
  float n(vec2 p){return texture2D(grain,p/256.).r;}
  float fbm(vec2 p){return .52*n(p)+.29*n(p*2.4)+.14*n(p*5.)+.05*n(p*13.);}
`
const sky=`
  varying vec3 ray;
  uniform vec3 top,horizon;
  uniform float a,b,blend,eclipse;
  ${noise}
  vec3 skyLight(float id,vec2 p,float cloud){
    vec3 tint=vec3(.0);
    float height=p.y;
    vec2 sun=p-vec2(-.22,.18);
    float radius=length(sun);
    float beam=sin(atan(sun.y,sun.x)*32.+t*.31);
    if(id==0.||id==3.||id==4.){
      tint+=vec3(1.,.77,.31)*(.94*exp(-radius*7.)+.19*beam*exp(-radius*4.)+1.-smoothstep(.055,.057,radius));
      tint+=vec3(.68,.54,.41)*smoothstep(.41,.8,cloud);
      if(id==3.){
        float dune=.02*sin(19.*p.x)+.034*sin(9.*p.x+.3);
        tint-=vec3(.28,.16,.06)*(1.-smoothstep(dune,dune+.009,height));
      }
    } else if(id==2.||id==7.){
      vec2 star=p*vec2(214.,193.);
      tint+=vec3(.82,.96,1.)*step(.964,n(floor(star)+.5))*(1.-smoothstep(.0,.26,length(fract(star)-.5)));
      if(id==2.){
        for(int i=0;i<3;i++){
          float s=p.x*7.+float(i)*.83+t*.21;
          float y=height-.17-.064*sin(s)-.022*sin(s*2.)-.017*float(i);
          float curtain=exp(-abs(y)*mix(47.,10.,step(0.,y)))*(.7+.3*n(vec2(29.*s,t*.1)));
          tint+=mix(vec3(.04,.97,.6),vec3(.39,.16,.88),smoothstep(.0,.15,y))*curtain;
        }
      } else {
        tint+=vec3(.36,.17,.54)*cloud*cloud;
        float u=mod(t,8.);
        float flash=(1.-smoothstep(.0,.11,abs(u-.35)))+.6*(1.-smoothstep(.0,.07,abs(u-.58)));
        float bolt=p.x-.26-.04*sin(height*27.)-.04*n(vec2(height*84.,2.));
        tint+=vec3(.65,.67,1.)*flash*(.39*cloud+exp(-abs(bolt)*170.));
      }
    } else if(id==1.) {
      tint+=vec3(.65,.12,.02)*cloud*cloud;
      float eclipse=abs(radius-.11);
      tint+=vec3(1.,.41,.07)*exp(-eclipse*46.);
      tint-=vec3(.68,.17,.06)*(1.-smoothstep(.102,.11,radius));
    } else if(id==5.) {
      float v=(p.x-.18)/(max(.2,1.-height));
      tint+=vec3(.08,.69,.79)*n(vec2(39.*v+t*.31,.1))*smoothstep(-.15,.65,height);
    } else tint+=vec3(.06,.22,.2)*cloud*cloud;
    return tint;
  }
  void main(){
    vec3 dir=normalize(ray);
    vec2 p=dir.xy;
    float cloud=fbm(p*vec2(9.,21.)+vec2(t*.24,0.));
    vec3 base=mix(horizon,top,smoothstep(-.09,.42,p.y));
    vec3 fx=skyLight(a,p,cloud);
    if(blend>0.) fx=mix(fx,skyLight(b,p,cloud),blend);
    if(eclipse>.5) {
      vec2 sun=p-vec2(.16,.172);
      float r=length(sun);
      float veil=abs(p.y-.22-.1*sin(p.x*11.+t*1.9)-.032*cos(p.x*24.+t));
      base=mix(base,vec3(.31,.018,.087),.48);
      fx+=vec3(.08,.76,.66)*exp(-veil*19.)*cloud;
      fx+=vec3(1.7,.21,.045)*exp(-abs(r-.083)*70.);
      fx=mix(-base+.012,fx,smoothstep(.073,.079,r));
    }
    gl_FragColor=vec4(max(vec3(.005),base+fx),1.);
    #include <colorspace_fragment>
  }
`

export function fluid(id,shared) {
  const mat=new T.ShaderMaterial({
    uniforms:{...shared,kind:{value:id}},
    vertexShader:`varying vec3 pos;
      void main(){pos=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);}`,
    fragmentShader:`varying vec3 pos;
      uniform float kind,travel;
      uniform vec3 horizon;
      ${noise}
      void main(){
        vec2 p=pos.xz-vec2(0.,travel);
        float f=fbm(p*vec2(.86,1.64)+vec2(t*.47,-t*.9));
        float w=abs(f-.52);
        vec3 c;
        if(kind==1.){
          c=mix(vec3(.23,.006,.002),vec3(1.,.12,.0),smoothstep(.33,.57,f));
          c+=vec3(1.,.56,.025)*(1.-smoothstep(.02,.102,w));
        } else if(kind==4.){
          c=mix(vec3(.34,.57,.94),vec3(1.,.91,.87),smoothstep(.24,.7,fbm(p*.24+vec2(t*.16,.0))));
        } else {
          float r=n(p*vec2(.39,7.)+vec2(t,.0));
          c=mix(vec3(.004,.036,.067),vec3(.026,.6,.53),f*f)+vec3(.18,.56,.93)*pow(r,6.)*f;
        }
        gl_FragColor=vec4(mix(c,horizon,smoothstep(22.,113.,-pos.z)),1.);
        #include <colorspace_fragment>
      }`
  })
  return mat
}

function dust(shared) {
  const geo=new T.BufferGeometry(), points=[],rand=random(28)
  for(let i=0;i<458;i++) points.push(rand(),rand(),rand())
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
  const field=new T.Points(geo,new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:shared,
    vertexShader:`uniform float a,b,blend,t,travel,resolution;
      varying vec3 hue;
      varying float opacity,id;
      void main(){
        id=fract(position.z*52.5)<blend?b:a;
        vec3 p=position;
        float z=mod(p.z*70.+travel,70.)-65.;
        float x=(p.x-.5)*32.+sin(p.y*42.+t*1.7);
        float v=-1.3;
        hue=vec3(1.,.73,.15);
        if(id==1.){v=3.5;hue=vec3(1.,.24,.018);}
        if(id==2.){v=-1.92;hue=vec3(.89,.98,1.);}
        if(id==3.){v=.22;x=mod(x+t*7.,30.)-15.;hue=vec3(1.,.65,.16);}
        if(id==4.){v=-.75;hue=vec3(1.,.97,.85);}
        if(id==5.){v=2.1;hue=vec3(.47,.96,1.);}
        if(id==6.){v=.75;hue=vec3(.18,1.,.76);}
        if(id==7.){v=-2.4;hue=vec3(.76,.59,1.);}
        float y=mod(p.y*15.+t*v*(.62+p.z),15.)-1.4;
        vec4 mv=viewMatrix*vec4(x,y,z,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp(resolution*(id==5.?.2:.115)/max(-mv.z,1.),1.,18.);
        opacity=.86*smoothstep(.5,5.,-mv.z)*(1.-smoothstep(44.,66.,-mv.z));
      }`,
    fragmentShader:`varying vec3 hue;
      varying float opacity,id;
      void main(){
        vec2 p=gl_PointCoord-.5;
        if(id==0.||id==3.||id==4.) p.y*=2.2;
        float r=length(p);
        if(r>.5)discard;
        float glow=id==5.?(.14+smoothstep(.31,.45,r)):(1.-smoothstep(.19,.5,r));
        gl_FragColor=vec4(hue,opacity*glow);
        #include <colorspace_fragment>
      }`
  }))
  field.frustumCulled=false
  return field
}

export class MythicSky {
  constructor(parent) {
    const uniforms=this.uniforms={eclipse:{value:0},grain:{value:turbulence()},t:{value:0},a:{value:0},b:{value:0},blend:{value:0},
      top:{value:new T.Color()},horizon:{value:new T.Color()},travel:{value:0},resolution:{value:0}}
    const sphere=new T.Mesh(new T.SphereGeometry(186,48,24),new T.ShaderMaterial({
      uniforms,depthWrite:false,side:T.BackSide,fragmentShader:sky,
      vertexShader:`varying vec3 ray;
        void main(){ray=position;
          gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`
    }))
    sphere.renderOrder=-5
    parent.add(sphere,dust(uniforms))
  }
  update(sky,t,distance,id,next,f) {
    const u=this.uniforms
    const a=lightTable[id],b=lightTable[next]
    const fog=sky.scene.fog
    fog.color.lerpColors(a.fog,b.fog,f)
    fog.density=T.MathUtils.lerp(a.density,b.density,f)
    sky.scene.background.copy(fog.color)
    sky.hemi.color.set(0xe0f4ff)
    sky.hemi.groundColor.lerpColors(a.bounce,b.bounce,f)
    sky.hemi.intensity=1.52
    sky.sun.color.lerpColors(a.key,b.key,f)
    sky.sun.intensity=2.1
    sky.fill.color.lerpColors(a.fill,b.fill,f)
    sky.fill.intensity=1.23
    sky.rim.color.copy(sky.sun.color)
    sky.rim.intensity=.6
    u.t.value=t;u.travel.value=distance
    u.a.value=id;u.b.value=next;u.blend.value=f
    u.top.value.lerpColors(a.top,b.top,f)
    u.horizon.value.copy(fog.color)
    u.resolution.value=innerHeight
  }
}

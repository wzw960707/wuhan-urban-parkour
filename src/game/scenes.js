import { Group } from 'three'
import { Kit, PI } from './geometry.js'
import { roads } from './textures.js'
import { street, hill, modern, vignette } from './landmarks.js'
import { bridgeTile } from './bridge.js'
import { metro, terminal, palace, platformTrain, lanterns } from './interiors.js'
import { lake, lakeside, meadow, pasture } from './parks.js'
import { zoo, zooShow } from './zoo.js'
import { canyon, gondola } from './canyon.js'
import { fairground, carnival } from './rides.js'
import { underpass, routeSigns, threshold } from './zones.js'
import { areas, SECTION, TILE, sectionAt, indoors, mod } from './route.js'

const builders=[street,bridgeTile,hill,modern,metro,terminal,palace,lake,zoo,meadow,canyon,fairground]
const variants=[3,1,3,3,1,1,1,2,2,2,2,1,1,1]
const shows=[platformTrain,platformTrain,lanterns,lakeside,zooShow,pasture,gondola,carnival]

function tile(id,v) {
  const k=new Kit()
  const rest=id>=areas.length
  k.panel(0,0,-TILE/2,10.44,TILE,roads[rest?4:id],0xffffff,0,-PI/2,0,1,2)
  if(rest) underpass(k,id>areas.length)
  else builders[id](k,v)
  return k.bake()
}

// Static blocks are shared by every route. Moving scenery has one local
// origin per station, independent of its order in a themed loop.
export class Scenery {
  constructor(scene) {
    this.scene=scene
    this.templates=variants.map((count,id)=>Array.from({length:count},(_,v)=>tile(id,v)))
    for(const kind of ['bridge','palace','grove']) {
      const k=new Kit()
      k.panel(0,0,-TILE/2,10.44,TILE,roads[kind==='palace'?6:kind==='grove'?7:1],0xffffff,0,-PI/2,0,1,2)
      const block=k.bake()
      block.add(threshold(kind))
      this.templates[kind]=[block]
    }
    this.signs=routeSigns()
    this.accents=[2,7,11].map(vignette)
    scene.add(...this.signs,...this.accents.map(a=>a.group))
    this.blocks=new Map()
    this.pool=new Map()
    this.shows=shows.map((setup,i)=>{
      const group=new Group(), animate=[]
      setup(group,animate,i+4)
      scene.add(group)
      return {group,animate}
    })
  }
  update(distance,menu,route,t,finalStretch=false) {
    const first=Math.floor(distance/TILE)-1
    const step=SECTION/TILE
    for(const [index,block] of this.blocks) {
      if(index<first||index>first+4||this.menu!==menu||this.route!==route) {
        this.scene.remove(block)
        this.pool.get(block.userData.key).push(block)
        this.blocks.delete(index)
      }
    }
    this.route=route
    this.menu=menu
    for(let i=first;i<=first+4;i++) {
      let block=this.blocks.get(i)
      if(!block) {
        const id=menu?1:sectionAt(Math.max(i,0)*TILE,route)
        const slot=mod(i,step)
        const type=!menu&&i>=0&&slot===step-1?areas.length+Number(indoors(id)):id
        const dest=sectionAt((i+1)*TILE,route)
        const style=type<areas.length?type:dest===1?'bridge':[2,6].includes(dest)?'palace':dest>=7?'grove':type
        const count=this.templates[style].length
        const variant=count===3&&slot===2?2:slot%Math.min(count,2)
        const key=style+'-'+variant
        if(!this.pool.has(key)) this.pool.set(key,[])
        block=this.pool.get(key).pop()??this.templates[style][variant].clone()
        block.userData={key,type}
        this.scene.add(block)
        this.blocks.set(i,block)
      }
      block.position.z=distance-i*TILE
    }
    const here=menu?1:sectionAt(distance,route)
    const next=menu?-1:sectionAt(distance+SECTION,route)
    const offset=mod(distance,SECTION)
    for(const [id,sign] of this.signs.entries()) {
      sign.visible=!finalStretch&&id===next&&offset>=82&&offset<174
      if(sign.visible) sign.position.z=offset-170
    }
    for(const {group,move,id} of this.accents) {
      group.visible=here===id&&offset<160
      if(group.visible) move(t,offset)
    }
    for(let i=0;i<this.shows.length;i++) {
      const d=here===i+4?offset:next===i+4?offset-SECTION:-Infinity
      const {group,animate}=this.shows[i]
      group.visible=d>=-120&&d<174
      if(group.visible) {
        group.position.z=d
        for(const move of animate) move(t,d)
      }
    }
  }
}

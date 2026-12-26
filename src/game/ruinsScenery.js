import * as T from 'three'
import { TILE, SECTION, sectionAt, mod } from './route.js'
import { panorama, spectacle } from './ruinsBiomes.js'
import { fluid, MythicSky } from './ruinsSky.js'
import { makePaving, Causeway } from './ruinsPaving.js'

export class RuinsScenery {
  constructor(parent) {
    this.root=new T.Group()
    parent.add(this.root)
    this.sky=new MythicSky(this.root)
    this.scenes=[]
    this.tiles=Array.from({length:5},()=>{
      const way=new Causeway(null)
      this.root.add(way)
      return {way}
    })
  }
  prepare(id) {
    if(this.scenes[id]) return this.scenes[id]
    const view=panorama(id)
    if([1,4,5,6].includes(id)) {
      const water=new T.Mesh(new T.PlaneGeometry(128,TILE),fluid(id,this.sky.uniforms))
      water.rotation.x=-Math.PI/2
      water.position.set(0,id===1?-.82:id===4?-6.2:-1.84,-20)
      view.add(water)
    }
    const show=spectacle(id)
    this.root.add(show.group)
    return this.scenes[id]={view,show,road:makePaving(id,this.sky.uniforms.t),pool:[]}
  }
  update(player,distance,t,menu,items,sky,blend) {
    const {route,area}=player
    const next=menu?area:sectionAt(distance+SECTION,route)
    const offset=mod(distance,SECTION)
    this.sky.uniforms.eclipse.value=Number(!menu&&!player.lap&&distance>=player.finish)
    this.sky.update(sky,t,distance,area,next,blend)
    const first=Math.floor(distance/TILE)-1
    const holes=items.filter(o=>o.kind==='chasm'&&!o.gone)
    for(let index=first;index<=first+4;index++) {
      const start=index*TILE, tile=this.tiles[mod(index,5)]
      const id=menu?area:sectionAt(Math.max(start,0),route)
      if(tile.id!==id) {
        if(tile.block) {
          this.root.remove(tile.block)
          this.scenes[tile.id].pool.push(tile.block)
        }
        const theme=this.prepare(id)
        tile.id=id
        tile.block=theme.pool.pop()??theme.view.clone()
        tile.way.material=theme.road
        this.root.add(tile.block)
      }
      tile.way.setTile(start,holes.filter(o=>o.z+o.length>start&&o.z-o.length<start+TILE))
      tile.block.position.z=tile.way.position.z=distance-start
      tile.block.scale.x=index%2?-1:1
    }
    this.scenes.forEach(({show},id)=>{
      const d=area===id?offset:next===id?offset-SECTION:-Infinity
      show.group.visible=d>-112
      if(show.group.visible) {
        show.group.position.z=d
        for(const move of show.moves) move(t,d)
      }
    })
  }
}

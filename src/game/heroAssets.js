import { Group, LoadingManager } from 'three'

// Opt-in only. Keys are also the names used by the procedural factories.
// e.g. { taxi:'models/taxi.glb' } for public/models/taxi.glb.
export const localModels={}
export const slots=['runner','bus','taxi','customsHouse','bridgehead','yellowCrane','galaxy']
export const runnerParts=['Torso','Head','UpperArmL','ForearmL','UpperArmR','ForearmR',
  'ThighL','ShinL','FootL','ThighR','ShinR','FootR']

function validate(slot,root) {
  if(!slots.includes(slot)||!root?.isObject3D) throw Error('未知插槽或无场景')
  let count=0
  root.traverse(node=>{
    if(node.isLight||node.isCamera||node.isSkinnedMesh||node.isInstancedMesh) throw Error('仅支持静态刚性网格')
    if(node.isMesh&&node.geometry.attributes.position?.count>=3) count++
  })
  if(!count) throw Error('空模型')
  if(slot==='runner') for(const name of runnerParts) {
    const part=root.children.find(node=>node.name===name)
    let found=false
    part?.traverse(node=>{ if(node.isMesh) found=true })
    if(!found) throw Error('缺失角色部件 '+name)
  }
}

async function readModel(path) {
  // Allow self-contained local assets only, including embedded images.
  const url=new URL(path,document.baseURI)
  if(url.origin!==location.origin||!url.pathname.endsWith('.glb')) throw Error('需要同源 GLB')
  const response=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(8000)})
  if(!response.ok) throw Error('HTTP '+response.status)
  const data=await response.arrayBuffer()
  if(new DataView(data).getUint32(0,true)!==0x46546c67) throw Error('GLB 文件头无效')
  const manager=new LoadingManager()
  let failed=false
  manager.onError=()=>{ failed=true }
  manager.setURLModifier(uri=>{
    if(!/^(data:|blob:)/.test(uri)) throw Error('请嵌入全部贴图与缓冲区')
    return uri
  })
  const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js')
  const gltf=await new GLTFLoader(manager).parseAsync(data,'')
  if(failed) throw Error('无法解析贴图或缓冲区')
  return gltf.scene
}

export class HeroAssets {
  constructor() { this.templates=new Map() }
  register(slot,root) {
    validate(slot,root)
    this.templates.set(slot,root)
  }
  async load(manifest,read=readModel) {
    await Promise.all(Object.entries(manifest).map(async ([slot,path])=>{
      try {
        if(!slots.includes(slot)) throw Error('未知模型插槽')
        this.register(slot,await read(path))
      } catch(error) {
        console.warn('使用程序模型',slot,error.message)
      }
    }))
  }
  model(slot,fallback) {
    const root=this.templates.get(slot)
    return root?new Group().add(root.clone()):fallback()
  }
  // Replace just the meshes, leaving the existing animated joint hierarchy,
  // board contacts, expression display and equipment transforms in control.
  bindRunner(runner) {
    const root=this.templates.get('runner')
    if(!root) return
    const outfit=runner.outfits.runner
    const nodes=[outfit.group,runner.head,
      ...outfit.arms.flatMap(arm=>[arm.upper,arm.lower]),
      ...runner.legs.flatMap(leg=>[leg.hip,leg.knee,leg.ankle])]
    const rig=nodes.map((joint,i)=>{
      const original=joint.children.filter(child=>child.isMesh)
      const part=root.children.find(child=>child.name===runnerParts[i]).clone()
      joint.add(part)
      return {original,part}
    })
    return enabled=>{
      for(const {original,part} of rig) {
        part.visible=enabled
        for(const mesh of original) mesh.visible=!enabled
      }
    }
  }
}
export const heroAssets=new HeroAssets()

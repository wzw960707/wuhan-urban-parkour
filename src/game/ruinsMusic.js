// Original four-bar variations. The caller schedules sixteenth notes on
// the same Web Audio transport as the Wuhan arrangements.
export const offsets=[-4,6,-16,-7,-10,-19,-13,9]
const progression=[
  [98,87.31,73.42,82.41],[55,55,65.41,58.27],[146.83,110,130.81,164.81],[110,116.54,146.83,110],
  [130.81,164.81,196,146.83],[73.42,98,87.31,110],[123.47,146.83,110,98],[73.42,87.31,65.41,98]
]
export function scoreRuins(play,id,bar,step,stage) {
  const r=progression[id][bar]
  const tone=(ratio,duration,gain,wave='sine',delay=0)=>play(r*ratio,r*ratio,duration,gain,wave,delay)
  const drum=(root,vol)=>{play(root*2.1,root,.27,vol,'sine');play(1700,480,.105,vol*.32,'noise')}
  if(!step) tone(1,1.9,.49)
  if(id===0) {
    if([0,3,6,10,12,15].includes(step)) drum(step%4?139:67,step%4?.41:.67)
    if(step%4===2) play(6000,2600,.12,.18,'noise')
    if([2,7,11].includes(step)) tone([3,4,4.5,6][(step+bar)%4],.43,.32,'triangle')
  } else if(id===1) {
    if([0,6,8,12,14].includes(step)) {
      drum(39,.97)
      play(240,45,.7,.54,'noise')
      tone(1.5,.41,.24,'sawtooth')
    }
    if(step%8===3) play(r*2,r,.48,.49,'triangle')
  } else if(id===2) {
    if([0,5,7,10,14].includes(step)) {
      const n=[3,4,6,4.5,8][(step+bar)%5]
      tone(n,1.92,.27)
      tone(n*2.017,.91,.09)
      tone(n,1.1,.13,'sine',.26)
    }
    if(!step) play(2100,790,1.42,.16,'noise')
  } else if(id===3) {
    if(step%4===0) drum(step===8?120:72,.54)
    if([0,3,5,7,8,10,13,15].includes(step)) {
      const n=[2,2.119,2.52,3,3.1748,3.775][(step+bar*2)%6]
      play(r*n*.95,r*n,.52,.38,'triangle')
      tone(2*n,.24,.069,'sawtooth')
    }
  } else if(id===4) {
    if(step%2===0) {
      const n=[1.5,2,3,4,5,6,4,3][(step/2+bar*2)%8]
      tone(n,1.12,.34,'triangle')
      tone(n*2,.21,.12,'sine',.014)
    }
  } else if(id===5) {
    if([0,7,11].includes(step)) for(let i=0;i<3;i++) {
      const n=r*(step===7?4:3)
      play(n*.91,n,1.36,.42/(i*2+1),'sine',i*.26)
    }
    if(step===4) play(290,770,.78,.23,'noise')
  } else if(id===6) {
    if([0,2,6,9,11,14].includes(step)) {
      const n=[3,4,6,8,5][(bar+step)%5]
      tone(n,.73,.26)
      tone(n*2.71,.16,.095)
      tone(n*.5,1.2,.22,'triangle',.13)
    }
  } else {
    if(step%4===0||step===15) drum(47,.77)
    if(!step||step===8) for(const n of [1,1.5,2,2.4,3]) {
      play(r*n*.993,r*n,1.36,.28/n,'sawtooth')
      tone(n*2,.92,.22/n,'triangle',.036)
    }
    if(step%2===1) tone([2,3,6,4][(bar+step)%4],.17,.14,'square')
  }
  if(stage>=3&&step%8===6) tone(3,.36,.19,'triangle')
  if(stage>=5&&step%4===3) play(5100,1800,.09,.13,'noise')
}

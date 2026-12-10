import type { EnemyId } from '../data/enemies'
import { box, line, poly, type Ink } from './pixelInk'

/** Deliberately placed clusters, not random noise. Native atlas bounds and feet stay unchanged. */
export function creatureDetails(c:Ink,id:EnemyId,frame:number){
  const windup=frame===6,impact=frame===5,step=frame>0&&frame<5?[1,0,-1,0][frame-1]:0
  if(id==='warden'){
    // A rooted elder: one heavy, fungus-encrusted shoulder, one broken antler and exposed heartwood.
    poly(c,'#172e31',[-30,-24,-34,-43,-29,-58,-19,-63,-12,-57,-13,-46,-23,-35,-23,-21])
    poly(c,'#445747',[-31,-41,-26,-56,-20,-59,-15,-55,-17,-46,-25,-32,-27,-25])
    poly(c,'#738267',[-29,-44,-26,-54,-20,-56,-17,-52,-21,-47,-24,-42])
    line(c,'#a2ac86',-27,-52,-20,-55);line(c,'#273b38',-24,-48,-27,-35,2)
    for(const [x,y] of [[-26,-58],[-17,-53],[-29,-48]] as const){
      poly(c,'#263c3c',[x-6,y+2,x-6,y-1,x-2,y-4,x+4,y-3,x+7,y,x+6,y+3])
      poly(c,'#a89979',[x-5,y,x-2,y-3,x+3,y-2,x+5,y,x+1,y+1]);line(c,'#e0cda3',x-3,y-2,x+2,y-2)
      line(c,'#625c51',x-4,y+2,x+4,y+2)
    }
    // Uneven buttress roots. The right hand splinters forward only on the strike frame.
    for(const [x,y,tx,ty] of [[-14,-18,-35,-1],[-4,-17,-17,2],[10,-13,36,-2]] as const){
      line(c,'#213236',x,y,tx,ty,6);line(c,'#666e57',x-1,y,tx-1,ty-1,3);line(c,'#a39d74',x-2,y,tx-2,ty-2)
      line(c,'#344641',tx,ty-2,tx+(tx<0?-3:3),ty+1,2)
    }
    line(c,'#293d37',19,-69,22,-74,5);line(c,'#d0b38c',20,-73,24,-74,2)
    // Bark splits follow the torso, framing (not covering) the old damage tell.
    for(const [x,y,dx] of [[-9,-39,-4],[8,-42,4],[-8,-27,2],[10,-23,3]] as const){
      line(c,'#233a37',x,y,x+dx,y+7,2);line(c,'#9c9d79',x-1,y,x+dx-1,y+6)
    }
    poly(c,'#33483b',[-8,-49,-6,-56,-2,-54,1,-57,8,-54,10,-49,5,-46,-4,-46])
    line(c,'#adba8d',-7,-51,-2,-53);box(c,'#dce7b6',-5,-54,2,2)
    if(windup||impact){
      line(c,'#ecce97',-4,-35,-10,-30);line(c,'#fff0b9',3,-37,8,-42)
      if(impact){poly(c,'#566f56',[25,-19,34,-26,40,-22,37,-14,29,-8]);line(c,'#b3bb8c',30,-18,37,-23,2)}
    }
  }else if(id==='hollow'){
    // Bell-metal rivets, lost heraldry and a torn mantle; distinct from the stone guardian.
    for(const [x,y] of [[-15,-59],[-13,-55],[13,-62],[16,-57],[-12,-31],[10,-29]] as const){box(c,'#352d3e',x,y,3,3);box(c,'#d9b690',x,y,2,1)}
    poly(c,'#35283d',[-23,-46,-29,-27,-35,-9,-29,-4,-25,-8,-21,-4,-19,-12,-23,-18])
    poly(c,'#79505f',[-24,-43,-27,-27,-32,-11,-28,-8,-26,-13,-23,-10,-24,-19]);line(c,'#b07977',-26,-30,-30,-13)
    for(const [x,y] of [[-10,-61],[8,-35],[-8,-15],[18,-53]] as const){line(c,'#34535a',x,y,x+3,y+5,2);box(c,'#669391',x,y,2,2)}
    line(c,'#292333',-6,-78,-2,-75,2);line(c,'#b7a28c',-6,-79,-2,-76)
    if(windup)box(c,'#ffe5af',-6,-70,15,1)
  }else if(id==='archiveHusk'){
    // A keeper carrying sealed folios and a hooked bronze scythe, not a generic hooded enemy.
    poly(c,'#1d3038',[-22,-35,-11,-38,-9,-27,-20,-24]);poly(c,'#a19876',[-20,-34,-12,-36,-11,-28,-19,-26])
    for(let i=0;i<3;i++)line(c,'#575b55',-18,-32+i*2,-13,-33+i*2)
    box(c,'#91635a',-16,-34,2,8);box(c,'#d3ae7b',-16,-30,2,2)
    line(c,'#d0c7a4',20,-58,29,-54);box(c,'#7bafab',24,-54,2,2)
    if(windup)line(c,'#d3f4cb',-16,-25,-19,-32)
  }else if(id==='wolf'){
    for(const [x,y] of [[-8,-20],[-2,-21],[3,-23]] as const)poly(c,'#8e8ca0',[x,y+2,x+2,y-3,x+4,y+1])
    line(c,'#b7b5b1',10,-21,14,-23);box(c,'#d2c4b6',19,-13,2,2)
  }else if(id==='siltmaw'){
    for(const [x,y] of [[-18,-12],[-8,-16],[4,-17]] as const){line(c,'#273f43',x,y,x+4,y+2,2);box(c,'#a7b18b',x,y,3,1)}
  }else if(id==='goblin'){
    poly(c,'#293a35',[-11,-24,-5,-29,-2,-25,-5,-20]);line(c,'#c7bd88',-10,-24,-5,-27)
    box(c,'#bc8b57',-6,-16,2,5);box(c,'#ddd0a3',7,-29,2,2)
  }else if(id==='bandit'){
    poly(c,'#2c293a',[-11,-28,-13,-17,-17,-12,-13,-10,-7,-16,-5,-24]);line(c,'#a86469',-10,-25,-13,-16)
    box(c,'#b99569',-6,-17,2,4);box(c,'#d1c2a3',2,-38,2,1)
  }else if(id==='guardian'){
    line(c,'#2b3e50',-6,-34,-1,-31,2);line(c,'#b3bfc2',-6,-35,-1,-32)
    line(c,'#7d91a2',15,-38,20,-34);box(c,'#729588',-7,-18,3,2)
  }else if(id==='bailiff'){
    line(c,'#dfbe8c',-7,-43,0,-44);box(c,'#e3c79f',1,-14,2,2)
  }else if(id==='skeleton'){
    poly(c,'#4c373e',[-9,-31,-14,-22,-12,-12,-9,-15,-7,-10,-5,-20]);line(c,'#9f715e',-11,-25,-11,-17)
  }else if(id==='bat'||id==='bellwing'){
    const span=id==='bat'?16:23
    line(c,id==='bat'?'#a790ab':'#dfc5db',-span,-22+step,-span+4,-24+step)
  }else if(id==='slime'){
    box(c,'#e3edd2',-6,-16-step,3,1);box(c,'#a7cfc1',-8,-14-step,2,1)
  }else if(id==='omen'||id==='wisp'){
    line(c,id==='omen'?'#f7e1e6':'#e4efd0',-2,-22,1,-27,2)
  }
}

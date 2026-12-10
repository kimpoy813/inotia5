import type { EnemyId } from '../data/enemies'
import { box, line, oval, poly, shade, type Ink } from './pixelInk'

/** Native Chapter V enemy silhouettes. Unlike the shared wolf/bailiff/guardian
 * drawing functions these are unique to the siege: bronze collars, crown lances,
 * cut cistern tools, a door-shield, and the marshal's two-oath cloak. */
export const SIEGE_CELLS:Partial<Record<EnemyId,[number,number]>>={
  'c5-siege-hound':[58,54], 'c5-crown-lancer':[64,78], 'c5-covenant-saboteur':[58,60], 'c5-war-golem':[78,76], 'c5-crown-marshal':[112,102],
}
const iron='#2b3340', bronze='#b08a57', bronzeLit='#e2bd82', cloth='#6b3f4d'
export function siegeCreature(c:Ink,id:EnemyId,f:number,phase=1){
  if(!SIEGE_CELLS[id])return false
  const step=f>0&&f<5?[2,0,-2,0][f-1]:0, attack=f===5||f===6
  if(id==='c5-siege-hound'){
    const body='#9d8567',hide='#c0a680',dark='#5d4f3f',collar=bronze
    for(const [x] of [[-14],[-8],[9],[15]]){line(c,iron,x,-11,x+step,0,3);line(c,shade(body,-30),x-1,-11,x+step,-2,2);box(c,dark,x+step-1,-2,3,1)}
    poly(c,iron,[-19,-10,-23,-15,-23,-24,-17,-19,-12,-16,-4,-20,2,-20,9,-24,13,-29,18,-26,20,-21,23,-17,21,-12,15,-10,9,-13,4,-8,-10,-8,-15,-10])
    poly(c,body,[-19,-12,-21,-16,-21,-21,-16,-17,-11,-13,-4,-18,1,-18,10,-22,14,-27,17,-24,17,-20,21,-16,19,-13,15,-12,10,-15,3,-11,-10,-10])
    poly(c,hide,[-14,-15,-6,-18,1,-18,8,-21,13,-21,16,-19,15,-17,9,-16,4,-13,-3,-13]);line(c,shade(hide,24),-7,-17,7,-20,1)
    box(c,collar,11,-17,4,4);box(c,bronzeLit,12,-16,2,1);box(c,'#3a2d24',11,-17,1,1);box(c,dark,15,-13,2,2)
    box(c,'#e6c9a4',19,-17,2,1);box(c,'#20232c',19,-13,2,2);box(c,attack?'#ffd0bb':'#efe0c8',18,-9,3,1)
    box(c,'#d9c7a1',10,-5,5,1);box(c,'#77664f',-3,-6,4,1);return true
  }
  if(id==='c5-crown-lancer'){
    const plate='#b9ad97',trim='#7c6a52',plume=cloth
    line(c,iron,-7,-14,-7+step,0,4);line(c,iron,7,-14,8-step,0,4);line(c,plate,-6,-14,-5+step,-2,2)
    poly(c,iron,[-11,-16,-13,-31,-9,-46,-2,-52,7,-50,12,-40,11,-27,4,-15,-6,-14])
    poly(c,plate,[-9,-19,-11,-32,-8,-44,-2,-49,5,-47,9,-39,9,-27,3,-17,-5,-17])
    poly(c,trim,[-8,-46,-2,-50,6,-47,8,-42,-4,-40]);box(c,bronze,1,-46,3,3)
    poly(c,iron,[-10,-44,-4,-50,3,-48,8,-43,6,-37,-8,-38]);poly(c,plume,[-8,-46,-3,-51,2,-49,3,-44,-7,-42]);box(c,'#e0c894',-4,-47,2,1)
    box(c,'#1f2630',0,-39,6,2);box(c,'#d8e4e2',1,-38,4,1)
    line(c,iron,-11,-28,-17,-21,3);line(c,plate,-11,-29,-16,-22,1);box(c,trim,-18,-21,4,3)
    line(c,'#94613f',13,-34,24,-52,3);line(c,bronzeLit,13,-38,26,-58,2);poly(c,'#d9dcd2',[24,-57,29,-64,27,-55,23,-51]);line(c,plume,-14,-30,-16,-16,2)
    box(c,bronze,5,-30,5,3);box(c,bronzeLit,6,-29,3,1);return true
  }
  if(id==='c5-covenant-saboteur'){
    const coat='#5d4a56',leather='#7d6449',ash='#b6ac9a'
    line(c,iron,-6,-12,-7+step,0,3);line(c,iron,6,-12,7+step,0,3)
    poly(c,iron,[-9,-13,-11,-30,-7,-41,1,-44,8,-38,9,-24,5,-12,-4,-11])
    poly(c,coat,[-7,-16,-9,-30,-5,-39,1,-41,6,-36,7,-24,3,-15,-3,-14])
    poly(c,shade(coat,20),[2,-40,7,-34,6,-24,2,-19,-1,-28])
    line(c,leather,-7,-30,6,-24,2);box(c,bronze,-5,-27,3,3);box(c,ash,2,-31,4,3)
    poly(c,ash,[-1,-42,-4,-47,1,-49,5,-46,4,-42]);box(c,'#20232c',1,-46,3,1);box(c,'#f2d9a4',2,-45,1,1)
    poly(c,shade(ash,-22),[-3,-44,5,-44,4,-41,-2,-41])
    line(c,'#9a7c56',-10,-22,-18,-16,3);poly(c,'#3c3f46',[-21,-18,-15,-16,-19,-9]);line(c,bronzeLit,-19,-16,-20,-8,1)
    line(c,'#4a4038',7,-20,13,-26,3);poly(c,'#59626b',[11,-28,17,-30,15,-23,10,-22]);box(c,bronze,12,-27,3,2)
    line(c,shade(ash,24),-6,-20,-4,-15,1);line(c,shade(ash,-24),7,-19,9,-13,1);return true
  }
  if(id==='c5-war-golem'){
    const rock='#8794a0',metal='#aebcc8',dark='#5c6a77',door='#6a5a45'
    // Legs: two thick columns on a wide stance, stepping in the walk frames.
    line(c,iron,-9,-20,-11+step,0,8);line(c,rock,-13,-21,-11,-1,4);box(c,dark,-14,0,8,2)
    line(c,iron,10,-20,11-step,0,8);line(c,metal,7,-21,11,-1,4);box(c,dark,7,0,8,2)
    // Torso: barrel chest with a riveted rib band and a vent across the belly.
    poly(c,iron,[-13,-20,-15,-36,-9,-48,0,-51,10,-47,14,-35,12,-21,4,-17,-7,-17])
    poly(c,rock,[-11,-22,-13,-36,-8,-45,0,-48,8,-44,12,-34,10,-23,3,-19,-6,-19])
    poly(c,metal,[-8,-40,0,-47,7,-43,11,-34,7,-28,-5,-27])
    box(c,'#dbe4e6',-2,-44,6,2);line(c,'#c9d4d8',-8,-36,9,-33,1)
    poly(c,bronze,[-12,-29,10,-27,9,-20,-13,-22]);line(c,bronzeLit,-11,-25,8,-23,1)
    for(const [x,y] of [[-9,-24],[-3,-23],[3,-23],[7,-22]])box(c,'#6d5236',x,y,1,1)
    // Head: a square helm above the chest, visor slit, no face.
    poly(c,iron,[-5,-51,-5,-58,0,-61,5,-58,5,-51,0,-49]);poly(c,metal,[-4,-52,-4,-57,0,-59,4,-57,4,-52,0,-50])
    box(c,'#1d242e',-3,-56,6,2);box(c,'#a9e2e8',-2,-56,1,1);box(c,bronze,0,-53,2,2)
    // Left arm braces the door-shield; right arm ends in the hammer fist.
    poly(c,door,[-31,-44,-23,-50,-16,-43,-17,-22,-30,-18]);poly(c,'#8a755a',[-29,-42,-23,-47,-18,-42,-19,-24,-28,-21])
    line(c,'#4c3f31',-28,-38,-20,-35,1);line(c,'#4c3f31',-28,-33,-20,-31,1);box(c,'#3a3128',-22,-28,2,6)
    line(c,iron,-16,-42,-18,-30,5);oval(c,bronze,-19,-28,3,3)
    line(c,iron,12,-44,16,-30,7);line(c,metal,13,-42,16,-31,3);oval(c,'#8f7c63',18,-27,6,6);oval(c,rock,18,-27,3,3)
    if(attack){line(c,'#cfe6ea',18,-27,25,-33,2);poly(c,'#b7d7db',[24,-35,28,-40,26,-31])}
    return true
  }
  // The marshal: helm, shoulder plates and the two-oath cloak. Phase 2 splits the
  // cloak; phase 3 raises both oath-bands as a war drum.
  const p2=phase>=2,p3=phase>=3,plate='#c3b49a',shadow='#8d7f6a',gold=bronzeLit,cloak='#8e3f42'
  line(c,iron,-7,-22,-8+step,0,5);line(c,shadow,-9,-22,-9+step,0,2);box(c,'#3a2f26',-11,0,7,2)
  line(c,iron,7,-22,8-step,0,5);line(c,shadow,9,-22,9-step,0,2);box(c,'#3a2f26',4,0,7,2)
  // Cloak behind the shoulders, widening toward the hem.
  poly(c,iron,[-15,-44,-2,-58,13,-46,15,-24,10,-12,-2,-16,-12,-12,-16,-26])
  poly(c,cloak,[-13,-43,-2,-55,11,-44,12,-26,8,-15,-1,-19,-10,-15,-13,-27])
  poly(c,shade(cloak,-20),[2,-52,10,-43,10,-28,5,-20,-2,-30])
  // Torso plate over the cloak, with the marshal's split sigil.
  poly(c,iron,[-12,-24,-15,-38,-9,-50,0,-53,10,-49,15,-37,12,-25,4,-20,-7,-20])
  poly(c,plate,[-10,-26,-12,-38,-7,-47,0,-50,8,-46,12,-36,9,-27,3,-23,-6,-23])
  poly(c,shadow,[-9,-27,-5,-30,0,-31,5,-29,9,-27,6,-23,-1,-22,-7,-23])
  poly(c,shadow,[3,-46,10,-37,9,-27,4,-23,1,-32]);line(c,gold,0,-46,0,-24,1)
  box(c,gold,-3,-40,6,2);box(c,'#5b4a38',-2,-39,4,1)
  // Pauldrons.
  for(const s of [-1,1]){poly(c,iron,[s*9,-48,s*15,-45,s*16,-36,s*9,-38]);poly(c,plate,[s*10,-46,s*14,-44,s*14,-38,s*10,-39]);box(c,gold,s*12-1,-43,3,1)}
  // Helm with a closed visor and a low crest.
  poly(c,iron,[-6,-52,-6,-59,0,-62,6,-59,6,-52,0,-50]);poly(c,plate,[-4,-53,-4,-58,0,-60,4,-58,4,-53,0,-51])
  box(c,'#1d2430',-4,-57,8,2);box(c,gold,-3,-57,6,1);box(c,'#f2e2ac',-1,-57,1,1)
  poly(c,cloak,[-5,-60,0,-66,5,-60,2,-59,-2,-59])
  // Arms: left rests on the ledger, right holds the oath-band.
  line(c,iron,-13,-38,-17,-28,4);line(c,plate,-14,-37,-17,-29,2);box(c,gold,-19,-27,4,4);box(c,'#3a2f26',-18,-26,2,2)
  line(c,iron,13,-38,17,-28,4);line(c,plate,14,-37,17,-29,2)
  if(p2)for(const s of [-1,1])poly(c,shade(cloak,12),[s*12,-34,s*18,-25,s*15,-15,s*10,-22])
  if(p3){for(const s of [-1,1]){oval(c,'#9a6b3c',s*19,-24,7,7);oval(c,gold,s*19,-24,4,4);box(c,'#3a2f26',s*19-1,-25,2,2);box(c,'#f2e2ac',s*19,-29,1,2)}}
  else box(c,gold,16,-27,5,5)
  return true
}

/** Chapter V item icons. Same 24px grid as every shipped icon; the siege bronze
 * and the two-oath ledger carry the chapter's own marks rather than reusing the
 * archive suncrystal or the northern froststeel. */
export function siegeItem(c:Ink,id:string){
  if(!/^c5-/.test(id))return false
  c.clearRect(0,0,24,24)
  const edge='#202733',bronze='#b08a57',lit='#e2bd82',deep='#6d5236',paper='#d9cfb4'
  if(id==='c5-siege-bronze'){
    poly(c,edge,[3,17,6,8,18,6,21,13,17,21,6,21]);poly(c,bronze,[5,16,8,9,17,8,19,13,16,19,7,19])
    poly(c,lit,[8,10,16,9,16,13,10,14]);box(c,deep,9,15,1,3);box(c,deep,13,14,1,3)
    poly(c,'#3a2d24',[10,10,15,9,15,12,10,13]);box(c,lit,12,10,1,2)
  }else if(id==='c5-record-of-two-oaths'){
    poly(c,edge,[4,4,18,3,20,6,19,21,5,20,3,16]);poly(c,paper,[5,5,17,4,18,6,17,19,6,18,4,15])
    line(c,'#b9ae92',6,8,16,7);line(c,'#b9ae92',6,11,15,10);line(c,'#b9ae92',6,14,13,13)
    poly(c,deep,[14,12,18,11,18,17,15,18]);box(c,bronze,15,13,2,2);box(c,'#8d3d51',10,16,3,3);box(c,lit,10,16,1,1)
  }else if(id==='c5-blade'){
    line(c,edge,5,21,16,5,5);line(c,bronze,5,20,16,5,3);line(c,lit,5,19,16,5)
    poly(c,'#3a2d24',[14,4,19,2,18,7]);box(c,bronze,16,4,3,2);line(c,deep,8,14,11,16,2);line(c,paper,4,20,8,22,1)
  }else if(id==='c5-coat'){
    poly(c,edge,[3,7,8,4,12,5,17,3,21,8,19,13,16,11,19,21,5,21,7,12,4,14])
    poly(c,'#8a7148',[5,8,9,6,12,7,16,5,19,9,17,12,15,10,17,19,7,19,9,11,6,12])
    poly(c,bronze,[10,7,12,9,14,7,13,16,11,17]);line(c,lit,7,9,8,12);box(c,deep,12,13,1,3)
  }else if(id==='c5-guard'){
    poly(c,edge,[4,4,20,4,20,14,12,21,4,14]);poly(c,bronze,[6,6,18,6,18,13,12,18,6,13])
    poly(c,lit,[8,7,16,7,16,12,12,16,8,12]);box(c,deep,11,8,2,7);box(c,paper,7,14,3,2)
  }else if(id==='c5-cowl'){
    poly(c,edge,[3,19,4,8,10,2,17,3,21,10,19,20,15,22,9,19]);poly(c,bronze,[5,18,6,9,11,4,16,5,19,11,17,19,15,20,10,17])
    poly(c,'#2c2620',[9,10,15,8,17,12,15,16,10,15]);line(c,lit,6,11,10,5);box(c,deep,5,14,3,5);box(c,paper,6,14,2,2)
  }else if(id==='c5-boots'){
    for(const [x,y] of [[3,3],[13,5]]){poly(c,edge,[x,y,x+6,y,x+6,y+10,x+9,y+13,x+8,y+17,x-1,y+17,x-1,y+12])
      poly(c,bronze,[x+1,y+2,x+4,y+2,x+4,y+11,x+7,y+14,x+6,y+15,x+1,y+15]);line(c,lit,x+1,y+5,x+4,y+5);box(c,deep,x,y+14,7,1);box(c,paper,x+1,y+17,1,1)}
  }else if(id==='c5-gloves'){
    poly(c,edge,[3,21,3,14,1,9,3,6,6,8,6,3,9,2,11,5,13,3,16,4,17,11,19,9,22,11,20,16,15,21,14,23])
    poly(c,bronze,[5,20,5,13,3,9,4,8,8,12,8,4,9,5,10,12,13,11,14,5,15,7,15,14,19,12,20,12,18,16,13,20])
    poly(c,lit,[4,18,13,18,14,21,5,22]);line(c,deep,5,19,12,20);box(c,paper,7,13,3,3);line(c,edge,8,13,9,15)
  }else if(id==='c5-ring'){
    const ringE=edge,ring='#c9a15f'
    for(let i=0;i<40;i++){const a=i/40*Math.PI*2;box(c,ringE,12+Math.cos(a)*8,13+Math.sin(a)*7,2,2);box(c,ring,11+Math.cos(a)*6.4,12+Math.sin(a)*5.6,2,2)}
    poly(c,bronze,[9,2,15,2,17,6,12,9,7,6]);poly(c,lit,[12,3,15,5,12,7,10,5]);box(c,'#8d3d51',11,4,2,2)
  }else if(id==='c5-charm'){
    const hoop=(x:number)=>{for(let i=0;i<26;i++){const a=i/26*Math.PI*2;box(c,edge,x+Math.cos(a)*5,11+Math.sin(a)*5,1,1);box(c,bronze,x+Math.cos(a)*4,11+Math.sin(a)*4,1,1)}}
    hoop(8);hoop(16);box(c,deep,11,9,2,6);box(c,lit,11,11,2,2);poly(c,paper,[10,5,14,5,15,8,12,10,9,8]);box(c,'#8d3d51',11,6,2,2)
  }
  return true
}

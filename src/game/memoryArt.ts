import type { EnemyId } from '../data/enemies'
import { box, line, oval, poly, shade, type Ink } from './pixelInk'

/** Native Chapter VI enemy silhouettes. The Veil's copies are drawn as half-lit
 * figures: a bright remembered side, a missing side, and a seam of raw archive light
 * where a person would have a spine. The Sovereign is drawn as architecture wearing
 * a face it borrowed from the player's own sibling. */
export const MEMORY_CELLS:Partial<Record<EnemyId,[number,number]>>={
  'c6-memory-wraith':[62,74], 'c6-history-mimic':[66,80], 'c6-memory-echo':[60,72], 'c6-veil-sovereign':[118,108],
}
const inkDeep='#1b2130', glass='#9fd6e2', glassLit='#e2f6fb', seam='#6d5f8f', brass='#c2a166', rot='#4b3b52'

export function memoryCreature(c:Ink,id:EnemyId,f:number,phase=1){
  if(!MEMORY_CELLS[id])return false
  const step=f>0&&f<5?[2,0,-2,0][f-1]:0, attack=f===5||f===6
  if(id==='c6-memory-wraith'){
    // A hooded absence: the left half is drawn, the right half is only a seam.
    for(const [x,y] of [[-7,-3],[-3,-2],[3,-2],[7,-3]]){
      poly(c,inkDeep,[x-2,y+10,x+2,y+10,x+1,y+16,x-1,y+16])
      line(c,glass,x,-6,x+step*.6,y+10,1)
    }
    poly(c,seam,[-12,-8,-16,-26,-9,-44,-1,-50,7,-45,12,-30,9,-10,3,-4,-6,-4])
    poly(c,glass,[-10,-10,-14,-26,-8,-41,-1,-46,5,-42,9,-29,7,-12,2,-7,-5,-7])
    poly(c,glassLit,[-8,-14,-11,-26,-6,-38,-1,-42,2,-38,0,-30,-3,-22,-1,-14])
    // Missing side: the seam, the archive teeth, and one drawn hand.
    line(c,seam,11,-30,14,-14,2);line(c,seam,9,-22,15,-19,2)
    for(const y of [-36,-30,-24,-18])box(c,'#dff4fa',12,y,2,1)
    box(c,glass,10,-5,4,2);box(c,'#0d1420',3,-13,3,2);box(c,attack?'#ffe8d2':glassLit,4,-12,2,1)
    line(c,brass,-12,-18,-18,-11,2);poly(c,rot,[-21,-12,-15,-10,-18,-4])
    box(c,rot,-2,-2,5,1);return true
  }
  if(id==='c6-history-mimic'){
    // A door-shield of borrowed pages with a person folded inside the paper.
    const paper='#dcd3bd',ink='#8c7f66'
    line(c,inkDeep,-6,-12,-7+step,0,3);line(c,inkDeep,6,-12,7+step,0,3)
    poly(c,inkDeep,[-13,-14,-15,-34,-8,-46,0,-49,9,-45,14,-33,12,-14,4,-10,-6,-10])
    poly(c,paper,[-11,-16,-13,-33,-7,-43,0,-46,7,-42,12,-32,10,-16,3,-13,-5,-13])
    for(let x=-9;x<8;x+=4)line(c,ink,x,-38,x,-15,1)
    for(let y=-34;y<-16;y+=4)line(c,ink,-9,y,6,y,1)
    poly(c,seam,[-4,-40,2,-43,6,-37,3,-20,-3,-22]);box(c,glass,-1,-30,3,5)
    box(c,'#f0e6cd',-4,-26,2,3);box(c,glassLit,-3,-24,1,1)
    // Head: a page folded into a face, with an ink mouth.
    poly(c,inkDeep,[-6,-44,-6,-52,-1,-56,4,-52,5,-45,0,-42]);poly(c,paper,[-4,-45,-4,-51,0,-53,3,-50,3,-45,0,-44])
    box(c,'#2a2f3b',-3,-49,6,1);box(c,ink,-2,-46,4,1)
    line(c,brass,-14,-30,-20,-24,2);poly(c,brass,[-22,-26,-17,-27,-19,-20])
    if(attack)for(const side of [-1,1]){line(c,'#e8f7fb',side*2,-46,side*6,-52,1);poly(c,'#cfeaf2',[side*6,-53,side*9,-58,side*6,-50])}
    box(c,rot,-3,-2,6,1);return true
  }
  if(id==='c6-memory-echo'){
    // A child-sized echo with an adult's shadow and a lantern of borrowed morning.
    const warm='#e6c48c'
    line(c,inkDeep,-4,-10,-5+step,0,3);line(c,inkDeep,4,-10,5+step,0,3)
    poly(c,inkDeep,[-9,-12,-10,-26,-4,-34,1,-36,7,-31,8,-20,4,-11,-4,-11])
    poly(c,seam,[-7,-14,-8,-26,-3,-32,1,-34,5,-29,6,-20,3,-14,-3,-14])
    poly(c,warm,[-4,-26,0,-32,3,-26,1,-18,-2,-18]);box(c,'#2b2a24',-3,-24,2,2)
    poly(c,inkDeep,[-6,-34,-6,-40,-1,-43,3,-40,4,-34,-1,-32]);poly(c,'#cbbfa4',[-4,-35,-4,-39,0,-41,2,-38,2,-35,0,-34])
    box(c,'#2a2f3b',-3,-38,1,2);box(c,'#2a2f3b',0,-38,1,2)
    // The shadow is taller than the body and is not attached.
    poly(c,'#0f1420',[8,-16,12,-40,19,-52,25,-44,23,-24,18,-12])
    box(c,warm,-8,-14,4,4);box(c,glassLit,-7,-13,2,2);line(c,brass,-7,-10,-7,-6,1)
    if(attack){oval(c,'#f2e2b4',1,-24,9,9);oval(c,'#cfeaf2',1,-24,5,5)}
    return true
  }
  // The Sovereign: a tower of archive shelves that has learned a face.
  const p2=phase>=2,p3=phase>=3,stone='#8e93a6',stoneLit='#c3c9d9'
  // Robe/tower base and its shelves.
  poly(c,inkDeep,[-22,-2,-30,-40,-18,-74,0,-86,19,-73,30,-39,23,-2,6,4,-7,4])
  poly(c,stone,[-19,-4,-26,-40,-15,-70,0,-81,16,-69,26,-38,20,-5,5,1,-6,1])
  for(let i=0;i<6;i++){const y=-10-i*11;line(c,shade(stone,-26),-22+ i,-40+ i,20-i,y,1);line(c,stoneLit,-18+i,-44+i,17-i,y-2,1)}
  for(const [x,y] of [[-14,-16],[-9,-24],[8,-20],[13,-31],[-12,-40],[9,-45]])box(c,'#d9c9a3',x,y,3,4)
  // Arms: one open ledger, one raised archive key.
  line(c,inkDeep,-24,-56,-33,-40,5);line(c,stone,-24,-55,-32,-41,3);box(c,'#d9c9a3',-40,-44,9,7);line(c,'#8c7f66',-38,-42,-34,-42,1)
  line(c,inkDeep,24,-58,33,-44,5);line(c,stone,24,-57,32,-45,3)
  oval(c,brass,34,-40,5,5);box(c,'#3a3248',33,-42,2,5);box(c,glassLit,33,-46,1,2)
  // The borrowed face: a smooth mask with the sibling's hairline, split by the seam.
  poly(c,inkDeep,[-10,-78,-9,-90,0,-97,10,-89,11,-77,0,-73]);poly(c,stoneLit,[-8,-79,-7,-88,0,-94,8,-87,9,-78,0,-75])
  poly(c,'#3d3350',[-9,-88,-4,-95,0,-96,4,-94,9,-87,4,-90,-1,-89,-5,-90])
  box(c,'#20283a',-6,-82,4,2);box(c,'#20283a',2,-82,4,2);box(c,glassLit,-5,-82,1,1);box(c,glassLit,3,-82,1,1)
  line(c,seam,0,-94,0,-74,1);box(c,'#5d4a63',-2,-76,5,1)
  if(p2)for(const s of [-1,1]){poly(c,seam,[s*14,-64,s*22,-52,s*18,-38,s*12,-48]);box(c,glassLit,s*20-1,-52,2,2)}
  if(p3){for(let i=0;i<10;i++){const a=i/10*Math.PI*2;box(c,seam,Math.cos(a)*30,-58+Math.sin(a)*13,2,2);box(c,glassLit,Math.cos(a)*26,-58+Math.sin(a)*11,1,1)}
    for(const side of [-1,1]){line(c,glassLit,side*8,-98,side*16,-104,1);poly(c,'#cfeaf2',[side*16,-105,side*19,-110,side*16,-102])}}
  if(attack){line(c,'#dff4fa',33,-40,40,-46,2);poly(c,'#b9e2ec',[39,-48,44,-54,42,-44])}
  return true
}

/** Chapter VI item icons on the 24px grid. The memory lens and oath glass are the
 * chapter's own marks; nothing reuses the siege bronze or the testament wards. */
export function memoryItem(c:Ink,id:string){
  if(!/^c6-/.test(id))return false
  c.clearRect(0,0,24,24)
  const edge='#1d2331',glass='#8fd2e0',lit='#e2f6fb',brass='#c2a166',deep='#6d5236',paper='#dcd3bd',violet='#6d5f8f'
  if(id==='c6-memory-lens'){
    for(let i=0;i<40;i++){const a=i/40*Math.PI*2;box(c,edge,12+Math.cos(a)*9,11+Math.sin(a)*9,2,2);box(c,brass,12+Math.cos(a)*7.6,11+Math.sin(a)*7.6,2,2)}
    for(let i=0;i<24;i++){const a=i/24*Math.PI*2;box(c,glass,12+Math.cos(a)*5,11+Math.sin(a)*5,1,1)}
    poly(c,lit,[9,8,13,6,15,9,12,11]);box(c,'#3a3248',11,13,2,3);line(c,paper,8,15,5,21,1)
  }else if(id==='c6-helm'){
    poly(c,edge,[3,20,4,9,10,3,18,4,21,11,19,20,14,22,8,19]);poly(c,'#9aa1b4',[5,19,6,10,11,5,17,6,19,12,17,19,14,20,9,17])
    poly(c,violet,[8,11,16,9,18,13,16,17,9,15]);box(c,glass,10,12,3,2);box(c,glass,14,12,2,2)
    line(c,lit,6,11,10,6);line(c,brass,7,17,16,16);box(c,deep,5,15,3,5)
  }else if(id==='c6-mantle'){
    poly(c,edge,[2,6,8,3,12,5,17,2,22,7,20,13,17,10,20,21,4,21,7,11,4,14])
    poly(c,'#4e4a63',[5,7,9,5,12,6,16,4,19,8,18,12,15,9,17,19,7,19,9,10,6,12])
    poly(c,violet,[10,6,12,8,14,6,13,16,11,17]);line(c,glass,6,8,7,12);box(c,brass,12,12,1,3);box(c,paper,8,18,3,2)
  }else if(id==='c6-oathglass'){
    poly(c,edge,[5,3,19,3,20,13,12,21,4,13]);poly(c,glass,[7,5,17,5,18,12,12,18,6,12])
    poly(c,lit,[9,6,15,6,15,11,12,15]);box(c,violet,11,8,2,7);box(c,brass,8,13,2,2);box(c,paper,15,12,2,3)
  }else if(id==='c6-veil-boots'){
    for(const [x,y] of [[3,3],[13,5]]){poly(c,edge,[x,y,x+6,y,x+6,y+10,x+9,y+13,x+8,y+17,x-1,y+17,x-1,y+12])
      poly(c,'#6a6478',[x+1,y+2,x+4,y+2,x+4,y+11,x+7,y+14,x+6,y+15,x+1,y+15]);line(c,glass,x+1,y+5,x+4,y+5);box(c,violet,x,y+14,7,1);box(c,brass,x+1,y+17,1,1)}
  }else if(id==='c6-veil-gloves'){
    poly(c,edge,[3,21,3,14,1,9,3,6,6,8,6,3,9,2,11,5,13,3,16,4,17,11,19,9,22,11,20,16,15,21,14,23])
    poly(c,'#6a6478',[5,20,5,13,3,9,4,8,8,12,8,4,9,5,10,12,13,11,14,5,15,7,15,14,19,12,20,12,18,16,13,20])
    poly(c,glass,[4,18,13,18,14,21,5,22]);line(c,violet,5,19,12,20);box(c,brass,7,13,3,3);line(c,edge,8,13,9,15)
  }
  return true
}

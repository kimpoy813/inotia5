import type { EnemyId } from '../data/enemies'
import type { Facing } from './types'
import { box, canvas, line, oval, poly, shade, type Ink } from './pixelInk'

// Original sanctuary designs. All coordinates are native pixels, anchored at the feet.
// Phase silhouettes are cosmetic atlases; attack timing and geometry remain in patterns.ts.
const edge='#232632',ivory='#d2c6a6',bright='#f2dfb5',gold='#ab8654',iron='#566676',teal='#538c8e',ink='#333e52'
function shoe(c:Ink,x:number,y:number){
  poly(c,edge,[x-4,y-13,x+3,y-13,x+4,y-4,x+7,y-1,x+6,y+1,x-5,y+1])
  poly(c,'#4c4548',[x-3,y-11,x+2,y-11,x+2,y-3,x+5,y-1,x-3,y-1]);line(c,'#a18b71',x-3,y-2,x+4,y-2)
}
function crystal(c:Ink,x:number,y:number,w:number,h:number,warm=false){
  poly(c,edge,[x,y-h,x+w,y-h*.62,x+w-1,y-2,x,y+2,x-w,y-2,x-w,y-h*.62])
  poly(c,warm?'#b58f59':'#497b87',[x,y-h+2,x+w-2,y-h*.62,x+w-2,y-3,x,y,x-w+2,y-3,x-w+2,y-h*.62])
  poly(c,warm?'#e1bd7a':'#a1d3c9',[x,y-h+2,x+1,y-h*.55,x-1,y-2,x-w+2,y-4,x-w+2,y-h*.6])
  line(c,warm?'#fff0bd':'#e2ead2',x,y-h+3,x-2,y-h*.57)
  line(c,warm?'#b89266':'#6fa8b0',x+1,y-h*.52,x+w-2,y-h*.63)
}
export function testamentCreature(c:Ink,id:EnemyId,f:number,phase=1){
  if(!['sunward','votive','inquisitor'].includes(id))return false
  const walk=f>0&&f<5,step=walk?[-2,-1,2,1][f-1]:0,attack=f===5,cast=f===6,hurt=f===7,dash=f===8,bob=walk&&f%2===0?-1:0
  c.save();c.translate(hurt?-1:dash?2:0,bob)
  if(id==='votive'){
    // A lamp carrier, not an animal with a glowing circle in place of a body.
    // Leaded-glass forewings fold over smaller clockwork hindwings.
    const wing=cast?-8:attack?3:[-3,0,5,1,-4][f%5]
    for(const side of [-1,1]){
      c.save();c.scale(side,1)
      poly(c,edge,[3,-23,7,-37,17,-48+wing,31,-45+wing,37,-33+wing,33,-18,24,-12,12,-15,5,-11])
      poly(c,'#667d82',[6,-23,9,-36,18,-45+wing,30,-42+wing,34,-32+wing,31,-20,23,-15,12,-18,7,-14])
      poly(c,'#b0cebd',[10,-34,18,-43+wing,26,-41+wing,20,-30,11,-25])
      poly(c,'#739d9c',[27,-40+wing,32,-32+wing,29,-24,21,-27]);poly(c,'#d1d8b2',[10,-23,19,-28,22,-18,13,-20])
      poly(c,'#566d87',[24,-25,30,-21,24,-17,22,-19])
      line(c,gold,7,-23,18,-45+wing,2);line(c,'#d4b77a',18,-44+wing,31,-41+wing)
      line(c,'#8c795d',8,-23,30,-40+wing);line(c,'#8c795d',20,-28,24,-15)
      line(c,bright,12,-36,17,-41+wing);box(c,bright,27,-34+wing,2,2)
      poly(c,edge,[5,-18,15,-17,22,-9,20,-3,15,-2,11,-7,5,-8])
      poly(c,'#897f62',[7,-16,14,-15,20,-9,18,-4,14,-5,11,-10,6,-10]);line(c,'#cbbf86',10,-14,17,-8)
      line(c,edge,4,-15,8,-4,2);line(c,'#af9d72',4,-14,8,-4)
      c.restore()
    }
    poly(c,edge,[-5,-34,0,-39,5,-34,7,-17,3,-9,-3,-9,-7,-17])
    poly(c,gold,[-3,-33,0,-36,3,-33,5,-18,2,-11,-2,-11,-5,-18])
    for(let y=-30;y<-12;y+=4){box(c,'#473f43',-3,y,7,2);line(c,'#d1b87b',-3,y,2,y)}
    crystal(c,0,-14,3,15,cast||attack)
    line(c,'#3a3d4b',-2,-34,-6,-42,2);line(c,'#baab80',-3,-35,-7,-42)
    line(c,'#3a3d4b',2,-34,7,-42,2);box(c,bright,-8,-44,2,2);box(c,bright,6,-44,2,2)
  }else if(id==='sunward'){
    poly(c,edge,[-12,-40,10,-41,16,-28,13,-11,18+step,-3,5,-2,-1,-6,-11,-2,-16,-7])
    poly(c,'#787c83',[-10,-38,9,-39,13,-28,10,-12,14+step,-5,6,-5,0,-10,-10,-5,-13,-8])
    line(c,'#b0b4aa',-9,-33,-11,-9);line(c,'#424958',6,-34,9,-10,2)
    shoe(c,-6-step,0);shoe(c,6+step,0)
    poly(c,edge,[-10,-42,-5,-46,7,-46,12,-40,10,-20,6,-15,-6,-16,-11,-24])
    poly(c,ivory,[-9,-41,-4,-44,6,-44,10,-39,8,-21,5,-18,-5,-19,-9,-25])
    poly(c,'#a1a49b',[2,-43,8,-40,7,-24,4,-20,1,-23]);line(c,bright,-7,-40,-6,-28,2)
    for(let y=-35;y<-22;y+=4){line(c,'#a28e6e',-6,y,6,y-1);line(c,'#eecc92',-5,y,0,y)}
    box(c,'#4b4349',-9,-21,18,3);box(c,gold,-2,-21,4,3);box(c,bright,-1,-21,2,1)
    for(const k of [-1,1]){
      const x=k*12,yy=cast&&k>0?-6:0
      poly(c,edge,[x-5,-41+yy,x,-45+yy,x+6,-41+yy,x+5,-31+yy,x-4,-32+yy])
      poly(c,'#c7bb9c',[x-3,-40+yy,x,-43+yy,x+4,-40+yy,x+3,-34+yy,x-3,-34+yy]);line(c,bright,x-2,-40+yy,x+2,-41+yy)
      line(c,edge,x,-32+yy,x+k*2,-22+yy,6);line(c,iron,x,-32+yy,x+k*2,-22+yy,3);box(c,'#a47f66',x+k*2-2,-24+yy,4,4)
    }
    // The censor's shield is an armored folio. Its clasp and written leaves remain legible.
    const sx=attack?-3:-13,sy=attack?-31:-27
    poly(c,edge,[sx-11,sy-6,sx-1,sy-9,sx+10,sy-5,sx+10,sy+16,sx,sy+20,sx-11,sy+15])
    poly(c,'#9a7852',[sx-9,sy-5,sx-1,sy-7,sx+8,sy-4,sx+8,sy+14,sx,sy+17,sx-9,sy+13])
    poly(c,'#d2c09b',[sx-7,sy-3,sx-1,sy-5,sx+6,sy-2,sx+6,sy+12,sx,sy+14,sx-7,sy+11])
    line(c,'#715842',sx-1,sy-4,sx,sy+14,2);line(c,bright,sx-7,sy-3,sx-6,sy+10)
    for(let i=0;i<4;i++){line(c,'#8a806b',sx+1,sy+1+i*3,sx+4,sy+2+i*3);box(c,'#a18f74',sx-5,sy+i*3,2,1)}
    box(c,'#6c5960',sx+5,sy+5,5,4);box(c,'#e3be79',sx+6,sy+6,3,1)
    const wx=cast?23:attack?30:23,top=cast?-61:attack?-42:-52
    line(c,edge,wx,-4,wx,top,4);line(c,'#8c765c',wx,-3,wx,top,2);line(c,'#e5c58c',wx-1,-9,wx-1,top+3)
    crystal(c,wx,top+6,5,12,true);box(c,'#496673',wx-3,top+9,7,3);line(c,bright,wx-4,top+8,wx+4,top+8)
    poly(c,edge,[-8,-44,-9,-54,-5,-61,3,-64,9,-59,11,-51,7,-43,1,-40])
    poly(c,'#c9bea4',[-6,-45,-7,-53,-3,-59,3,-61,7,-57,9,-51,6,-45,1,-43])
    line(c,bright,-4,-56,1,-60,2);poly(c,'#3c4554',[-5,-52,6,-54,7,-50,-3,-48]);box(c,'#bfe0d0',-3,-51,2,1);box(c,'#bfe0d0',4,-52,2,1)
    line(c,gold,2,-59,4,-45);line(c,'#8d765c',-5,-46,3,-44)
  }else{
    // Serev's reliquary collar opens in II; in III its broken vanes expose the human
    // underneath. The empty return hooks and stained cuffs distinguish care from command.
    const spread=phase===1?0:phase===2?12:8
    for(const side of [-1,1]){
      c.save();c.scale(side,1)
      for(let i=0;i<3;i++){
        const x=9+i*9+spread*.7,y=-57+i*6,top=phase===3&&i===1?y-10:y-32+i*3
        poly(c,edge,[x-4,y+5,x-6,top+7,x-2,top,x+4,top+4,x+7,y,x+3,y+8])
        poly(c,'#8f8468',[x-2,y+3,x-4,top+8,x-1,top+2,x+2,top+5,x+5,y,x+2,y+5])
        line(c,'#d6c28c',x-2,top+8,x+1,y);line(c,'#4e6872',x+2,top+9,x+4,y)
        if(phase===2)line(c,'#b7dfce',x-1,top+8,x+1,y-4,2)
        if(phase===3){line(c,edge,x-4,y-10,x+4,y-6,2);box(c,'#b4b6a4',x+3,y+5,2,2)}
      }
      c.restore()
    }
    poly(c,edge,[-21,-59,15,-60,25,-43,22,-25,31+step,-4,19,0,8,-5,0,-1,-9,-4,-24,0,-31,-6,-25,-29])
    poly(c,ink,[-19,-57,14,-58,22,-42,19,-25,28+step,-5,19,-3,8,-9,0,-5,-8,-8,-23,-3,-28,-7,-22,-29])
    for(let x=-20;x<=21;x+=5)line(c,x%2?'#59607a':'#272f43',x*.67,-50,x,-7+Math.abs(x%3),2)
    shoe(c,-10-step,0);shoe(c,10+step,0)
    poly(c,edge,[-13,-62,-6,-68,7,-67,15,-61,16,-40,11,-27,5,-23,-8,-25,-16,-43])
    poly(c,'#928e84',[-11,-61,-5,-65,6,-64,12,-60,13,-41,9,-29,4,-26,-6,-28,-13,-43])
    poly(c,'#c5bfa7',[-10,-59,-3,-63,7,-60,9,-47,3,-43,-7,-47]);line(c,bright,-8,-58,-3,-61,2)
    for(let y=-42;y<-27;y+=4){line(c,'#4c5663',-9,y,9,y-1,2);line(c,'#b6b6a1',-8,y,0,y)}
    poly(c,edge,[-19,-61,-9,-66,-4,-58,-7,-43,-5,-17,-12,-7,-23,-13,-25,-35])
    poly(c,ivory,[-17,-60,-10,-63,-7,-57,-10,-42,-8,-18,-13,-11,-21,-15,-22,-35])
    poly(c,'#a29f93',[-11,-57,-9,-55,-12,-39,-10,-20,-14,-14,-17,-17,-17,-42]);line(c,bright,-17,-56,-19,-26,2)
    poly(c,edge,[6,-65,19,-60,26,-36,22,-15,12,-8,5,-15,8,-40,3,-57])
    poly(c,phase===3?'#a19f95':ivory,[7,-62,17,-58,23,-36,20,-17,12,-12,8,-17,11,-40,6,-57])
    line(c,'#e0cb9d',18,-54,21,-33,2);line(c,'#6f7e83',14,-48,13,-22,2)
    for(const side of [-1,1])for(let i=0;i<4;i++){
      const x=side*(12+i%2*2),y=-36+i*5
      box(c,'#9c7f5e',x-1,y,3,2);box(c,'#ecce90',x,y,1,1)
    }
    if(phase===3){
      poly(c,ink,[18,-35,23,-29,20,-17,12,-12,13,-22,9,-26]);line(c,'#826d68',-20,-20,-15,-15,2)
      box(c,'#b6946d',-21,-23,4,2);line(c,'#5b5864',-15,-48,-11,-41)
    }
    const armY=cast?-8:attack?5:0
    for(const side of [-1,1]){
      const x=side*22,y=side>0?armY:step
      poly(c,edge,[x-6,-57+y,x+5,-58+y,x+8,-46+y,x+6,-29+y,x-2,-26+y,x-5,-37+y])
      poly(c,'#b5b39f',[x-4,-55+y,x+3,-56+y,x+5,-45+y,x+4,-33+y,x-1,-31+y,x-3,-38+y])
      line(c,bright,x-3,-52+y,x-1,-40+y);box(c,'#596773',x-3,-35+y,8,6)
      line(c,gold,x-3,-34+y,x+4,-34+y,2);box(c,'#99725b',x-1,-29+y,5,5);box(c,'#c4a07a',x,-29+y,3,1)
    }
    const wx=cast?29:attack?36:31,top=cast?-91:attack?-65:-80
    line(c,edge,wx,-6,wx,top+10,6);line(c,'#847761',wx,-4,wx,top+10,3);line(c,'#e1c591',wx-1,-6,wx-1,top+12)
    for(let y=-50;y<-12;y+=9)box(c,'#465865',wx-2,y,5,2)
    poly(c,edge,[wx-9,top+15,wx-10,top+4,wx-6,top-1,wx-3,top+5,wx,top+1,wx+3,top+5,wx+7,top,wx+10,top+5,wx+8,top+15])
    line(c,gold,wx-8,top+5,wx-6,top+14,2);line(c,bright,wx-6,top+14,wx+6,top+14,2);line(c,gold,wx+6,top+14,wx+8,top+5,2)
    crystal(c,wx,top+12,5,14,phase!==2)
    if(phase===3){line(c,edge,wx-6,top+7,wx+3,top+10,2);box(c,'#c8d5b8',wx+5,top+20,2,3)}
    // Bare, ageing face below a low ceremonial cap; no borrowed franchise design.
    poly(c,edge,[-10,-64,-11,-76,-7,-84,1,-87,9,-83,12,-75,9,-65,4,-59,-4,-60])
    poly(c,'#9a7761',[-8,-65,-8,-75,-4,-81,2,-83,7,-80,9,-74,7,-66,3,-62,-3,-63])
    poly(c,'#c4a17b',[-6,-73,-3,-78,4,-78,7,-73,5,-67,-1,-65,-5,-67])
    line(c,'#57464a',-5,-71,-1,-71);line(c,'#57464a',3,-71,7,-72);box(c,'#e9d2aa',-3,-70,1,1);box(c,'#e9d2aa',5,-71,1,1)
    line(c,'#7a5f55',1,-69,2,-66);line(c,'#614e4b',-1,-64,4,-65);box(c,'#ddba8d',0,-63,3,1)
    poly(c,edge,[-11,-77,-9,-87,-2,-94,6,-92,11,-83,12,-76,6,-78,0,-82,-6,-78])
    poly(c,phase===3?'#7f8c91':ivory,[-9,-79,-7,-86,-2,-91,5,-89,9,-83,10,-79,6,-81,0,-85,-5,-81])
    line(c,bright,-6,-85,-1,-89);line(c,gold,-9,-79,0,-84,2);line(c,gold,0,-84,10,-79,2)
    if(phase===3)poly(c,edge,[3,-90,6,-92,9,-85,6,-86,4,-81,2,-83])
  }
  c.restore();return true
}

export function naimaSprite(c:Ink,dir:Facing,f:number){
  const side=dir==='east'||dir==='west',back=dir==='north',walk=f>0&&f<5,step=walk?[-2,-1,2,1][f-1]:0,bob=walk&&f%2===0?-1:0
  c.save();if(dir==='west')c.scale(-1,1)
  shoe(c,-4-step,0);shoe(c,4+step,0)
  poly(c,edge,[-9,-31,7,-32,12,-23,10,-12,14+step,-3,5,0,-2,-2,-10,0,-15,-4,-11,-17])
  poly(c,'#596078',[-8,-29,6,-30,10,-23,7,-13,11+step,-4,5,-2,-2,-5,-9,-2,-12,-5,-9,-17])
  line(c,'#858da1',-8,-24,-10,-6,2);line(c,'#323e54',5,-25,7,-6,2)
  poly(c,'#477f7e',[-5,-27,3,-27,5,-14,4,-3,-4,-5,-7,-17]);line(c,'#7ca79c',-4,-24,-3,-6)
  const y=bob,headx=side?2:0
  for(const k of [-1,1]){
    const x=k*10,sy=-25+step*k-(f===6&&k===1?4:0)
    line(c,edge,x,sy,x+k,sy+12,7);line(c,'#626980',x,sy,x+k,sy+10,4)
    line(c,'#97a092',x-1,sy+7,x+2,sy+7,2);box(c,'#88583d',x-1,sy+10,4,3);box(c,'#b28258',x,sy+10,2,1)
  }
  poly(c,edge,[-12,-30,-6,-35,5,-35,13,-29,9,-22,3,-24,-2,-22,-11,-25])
  poly(c,ivory,[-10,-29,-5,-33,5,-33,11,-29,8,-25,3,-27,-2,-24,-9,-26])
  line(c,bright,-8,-29,-4,-32);line(c,'#97998c',0,-28,6,-31);line(c,'#f0d9aa',-8,-26,-3,-25)
  // Separate profile and back constructions preserve the braided bun and real facings.
  c.save();c.translate(headx,y)
  oval(c,edge,side?-6:6,-35,side?5:6,6);oval(c,'#373d44',side?-6:6,-36,side?4:5,4)
  poly(c,edge,[-7,-33,-8,-40,-5,-46,1,-49,7,-45,9,-39,7,-33,2,-30,-4,-31])
  poly(c,'#88583f',[-6,-34,-6,-40,-3,-44,3,-45,6,-41,7,-36,3,-32,-3,-32])
  if(!back){
    poly(c,'#b68158',[-4,-40,-2,-43,3,-43,5,-40,5,-35,1,-33,-3,-35])
    if(side){poly(c,'#ac7650',[6,-40,9,-37,6,-36,5,-33,3,-34]);box(c,'#29282e',4,-39,2,1);box(c,'#ead29c',7,-33,1,2)}
    else{box(c,'#29282e',-4,-39,3,1);box(c,'#29282e',3,-39,3,1);box(c,'#e2c198',-3,-39,1,1);box(c,'#e2c198',4,-39,1,1);line(c,'#573d35',-1,-34,3,-34);box(c,'#dfbb85',-6,-33,1,2);box(c,'#dfbb85',7,-34,1,2)}
  }
  poly(c,'#33373e',[-7,-37,-8,-42,-5,-47,1,-49,6,-46,8,-42,7,-37,4,-40,2,-44,-2,-43,-5,-38])
  for(const [x,yy] of [[-5,-44],[-2,-47],[1,-47],[4,-44],[6,-41]]){box(c,'#686d6c',x,yy,2,1);box(c,'#222830',x+1,yy+1,1,2)}
  if(back){poly(c,'#363c43',[-6,-39,-3,-43,4,-43,7,-39,5,-33,1,-31,-5,-33]);for(let x=-4;x<=4;x+=3)line(c,'#656c6e',x,-38,x+2,-35);oval(c,edge,5,-33,5,4);line(c,'#747879',3,-35,7,-34)}
  c.restore()
  if(!back){
    line(c,'#382f34',-2,-27,-1,-17);oval(c,gold,-1,-16,2,2);line(c,bright,-1,-15,-1,-11);box(c,bright,-1,-12,3,1)
    const bx=side?6:2,by=f===6?-26:-22
    poly(c,edge,[bx-3,by,bx+8,by-2,bx+12,by+3,bx+10,by+16,bx-1,by+18,bx-5,by+13])
    poly(c,'#865d41',[bx-2,by+1,bx+7,by,bx+10,by+4,bx+8,by+14,bx,by+16,bx-3,by+12]);line(c,'#d1b887',bx-1,by+2,bx+6,by+1);line(c,'#4d3c39',bx+1,by+5,bx-1,by+13)
    box(c,'#a87b56',bx-3,by+10,7,3);box(c,'#c39769',bx-2,by+10,5,1)
  }else{box(c,'#4a4d5c',-8,-19,4,7);line(c,'#c3b69a',-8,-18,-5,-18)}
  c.restore()
}

export const TESTAMENT_PROP_SIZE={hospice:[142,132],glassspire:[58,106],vesselbed:[64,66],lensbench:[66,58]} as const
export type TestamentProp=keyof typeof TESTAMENT_PROP_SIZE
export function testamentProp(kind:TestamentProp,v:number){
  const [w,h]=TESTAMENT_PROP_SIZE[kind],{a,c}=canvas(w,h);c.translate(Math.floor(w/2),h-7)
  if(kind==='hospice'){
    const roof=['#4f6577','#5f637c','#4a7178'][v%3],stone='#a5a89a'
    oval(c,'#222e354b',1,0,64,5)
    poly(c,edge,[-59,1,-60,-70,-45,-91,-17,-118,23,-108,58,-79,62,-69,62,0])
    box(c,'#6e7d7e',-57,-70,116,69)
    for(let y=-66;y<-3;y+=7)for(let x=-55+(y%2)*5;x<58;x+=12){
      const ww=Math.min(10,58-x);box(c,shade(stone,(x+y+v*3)%13-6),x,y,ww,5);line(c,'#c4c3ae',x,y,x+ww-1,y);box(c,'#7b8887',x+1,y+4,Math.max(1,ww-2),1)
    }
    box(c,'#546674',51,-65,7,60);line(c,'#b2b8a8',51,-63,51,-5)
    for(const x of [-55,-32,33,54]){box(c,'#747e80',x,-68,4,64);line(c,'#c3c3aa',x,-67,x,-5)}
    poly(c,edge,[-66,-68,-45,-93,-17,-121,23,-111,64,-76,67,-68,60,-64,-61,-64])
    poly(c,roof,[-63,-69,-43,-92,-17,-118,22,-108,61,-75,64,-69,59,-67,-60,-67])
    poly(c,shade(roof,17),[-61,-70,-43,-91,-17,-117,0,-99,13,-70])
    for(let y=-107;y<-70;y+=5){const half=Math.min(58,Math.floor((y+122)*1.5));for(let x=-half;x<half;x+=9){
      if(x>53)continue
      line(c,'#344a5b',x,y,x+7,y+1);line(c,shade(roof,31),x+1,y+1,x+6,y+1);line(c,'#334958',x+6,y+1,x+5,y+4)
    }}
    line(c,'#a9b7b1',-63,-68,64,-68,2);line(c,gold,-43,-94,-17,-120);line(c,gold,-17,-120,24,-110)
    for(const x of [-37,36]){
      poly(c,edge,[x-8,-27,x-8,-51,x,-62,x+8,-51,x+8,-27])
      poly(c,'#7c9292',[x-6,-29,x-6,-50,x,-58,x+6,-50,x+6,-29]);poly(c,v===1?'#cba36d':'#b9cdb6',[x-4,-31,x-4,-49,x,-55,x+4,-49,x+4,-31])
      line(c,'#d8cd96',x-5,-45,x+4,-45);line(c,'#776f65',x,-56,x,-30);line(c,'#f3dca1',x-4,-49,x-3,-43)
      box(c,'#d0cbb5',x-10,-27,20,2);box(c,'#657779',x-8,-25,17,3)
    }
    // Open porch, linen awning, visible empty bed: care rather than a cathedral facade.
    poly(c,edge,[-25,0,-25,-37,-18,-51,1,-57,21,-47,27,-35,27,0]);poly(c,'#4d5f69',[-22,-1,-22,-36,-16,-48,1,-53,18,-44,24,-34,24,-1])
    box(c,'#2d3d49',-18,-34,35,33);box(c,'#a2a99e',-13,-17,24,3);poly(c,'#c1bfab',[-12,-16,6,-16,13,-8,-10,-8]);line(c,'#e0d8b9',-12,-15,5,-15)
    line(c,'#788e91',-13,-20,-13,-1,2);line(c,'#788e91',13,-10,13,-1,2);line(c,'#d4d3b8',-13,-20,-6,-20)
    poly(c,edge,[-48,-37,-38,-51,33,-52,47,-35,44,-28,-46,-28]);poly(c,ivory,[-46,-37,-36,-49,32,-50,45,-35,42,-31,-44,-31])
    for(let x=-38;x<40;x+=12)poly(c,'#8faaa6',[x,-36,x+7,-49,x+11,-49,x+3,-33]);line(c,bright,-45,-33,43,-33)
    for(const x of [-43,43]){box(c,edge,x-2,-32,5,33);box(c,'#807358',x-1,-31,2,31);line(c,'#b0a484',x-1,-30,x-1,-3)}
    box(c,'#646f77',-23,-1,49,3);line(c,'#c6c3ab',-24,-1,25,-1)
    line(c,'#594e43',46,-62,46,-39,4);line(c,'#b8a17b',45,-61,45,-40);line(c,'#8d7c60',45,-39,51,-35,3)
    for(const [x,y] of [[-51,-20],[54,-37],[-29,-59]]){line(c,'#667576',x,y,x+3,y+3);line(c,'#c0bdaa',x-1,y,x+2,y)}
  }else if(kind==='glassspire'){
    oval(c,'#1b2d3d80',0,1,25,6);poly(c,edge,[-23,0,-23,-10,-15,-17,-15,-71,0,-96,16,-71,16,-18,24,-10,24,0])
    poly(c,'#7d8e94',[-21,-1,-21,-9,-12,-15,-12,-70,0,-92,13,-70,13,-16,22,-9,22,-1])
    box(c,'#b9c3b8',-21,-9,42,3);box(c,'#4f626f',-18,-5,36,4)
    poly(c,'#2d4558',[-10,-20,-10,-68,0,-84,10,-68,10,-20]);crystal(c,0,-26,8,45,v!==1)
    for(const x of [-14,12]){box(c,'#a7afa6',x,-68,3,49);line(c,'#e1d8b5',x,-65,x,-22);box(c,gold,x-2,-71,6,3)}
    line(c,'#c4bc93',-14,-69,0,-93,2);line(c,'#738897',0,-93,15,-69,2)
    for(const y of [-18,-14]){line(c,'#d7c393',-17,y,17,y);line(c,'#677a82',-16,y+2,17,y+2)}
    box(c,gold,-3,-94,6,3);box(c,bright,-1,-96,2,2)
    for(const x of [-6,2,8]){box(c,'#3f6170',x,-13,2,3);box(c,'#cfbe8c',x,-13,1,1)}
  }else if(kind==='vesselbed'){
    oval(c,'#172a354c',0,1,28,6)
    if(v===2){
      // The unoccupied Channel seat has an open return handle, never a seated silhouette.
      poly(c,edge,[-18,0,-18,-18,-11,-24,-12,-48,-5,-56,6,-56,13,-47,12,-24,19,-18,19,0])
      poly(c,'#8a9796',[-16,-1,-16,-17,-9,-23,-10,-47,-4,-53,5,-53,11,-46,9,-23,17,-17,17,-1])
      poly(c,'#375965',[-7,-24,-7,-45,-2,-49,4,-49,8,-43,6,-24]);line(c,'#6d9f9e',-5,-43,-4,-26,2)
      poly(c,'#aabbb0',[-13,-16,-6,-23,7,-23,14,-16,11,-10,-11,-10]);poly(c,'#687d83',[-10,-12,11,-12,10,-3,-9,-3])
      for(const x of [-17,16]){line(c,edge,x,-22,x,-5,4);line(c,gold,x,-22,x,-6,2);line(c,bright,x-1,-22,x+2,-22)}
      line(c,'#9ba991',-8,-53,7,-53);box(c,gold,-1,-56,3,4)
    }else{
      for(const x of [-23,22]){line(c,edge,x,-25,x,1,4);line(c,'#899da1',x,-25,x,0,2);box(c,'#d0d2b8',x-1,-25,2,2)}
      poly(c,edge,[-25,-22,10,-26,26,-10,24,-4,-23,-4]);poly(c,'#748c8f',[-23,-21,9,-24,23,-10,22,-7,-22,-7])
      poly(c,'#c6c6ae',[-22,-20,8,-22,20,-10,-20,-10]);poly(c,'#dcd5b7',[-20,-20,-5,-21,-1,-17,-17,-16]);line(c,'#f0dfb4',-19,-20,-6,-20)
      poly(c,v?'#5f768b':'#7d9890',[-6,-19,8,-20,20,-11,19,-7,-7,-9]);line(c,v?'#9fabb5':'#bdc7b0',-5,-17,15,-13)
      for(const x of [-17,-8,2,12])line(c,'#6f8790',x,-24,x,-19)
      line(c,'#b5bfa9',-24,-25,10,-29,2);line(c,'#748a91',10,-29,12,-25)
      line(c,'#4f5863',23,-11,23,-39,3);line(c,gold,23,-38,17,-38,2);crystal(c,17,-28,3,10,false)
      box(c,'#5c6c75',-25,-5,50,2);line(c,'#afc0b7',-24,-6,24,-6)
    }
  }else{
    oval(c,'#16283454',0,1,30,5)
    for(const x of [-25,24]){box(c,edge,x-2,-22,5,24);box(c,'#70838a',x-1,-22,2,21);box(c,'#acb9ad',x-1,-19,1,16)}
    poly(c,edge,[-31,-22,-20,-32,21,-32,31,-22,30,-14,-30,-14]);poly(c,'#8a9b99',[-28,-22,-19,-29,20,-29,28,-22,27,-17,-27,-17]);line(c,'#d4cbb0',-27,-22,26,-22)
    box(c,'#4d646f',-27,-18,54,3);line(c,gold,-26,-18,26,-18)
    const x=v===1?9:-5
    line(c,edge,x,-29,x,-45,5);line(c,'#aa9b78',x,-29,x,-44,3)
    oval(c,edge,x,-42,10,9);oval(c,gold,x,-42,8,7);oval(c,'#466b7c',x,-42,6,5);line(c,'#add4c7',x-3,-45,x+2,-40,2);box(c,'#e8e2bd',x-3,-45,2,1)
    poly(c,'#343845',[-23,-25,-15,-29,-8,-25,-9,-21,-22,-21]);poly(c,'#d3c19a',[-22,-25,-15,-28,-10,-25,-10,-22,-21,-22]);line(c,'#927a5f',-20,-24,-13,-24)
    box(c,'#576e76',16,-29,8,5);box(c,'#b4bda5',17,-29,5,1);line(c,'#c39f67',19,-27,22,-26)
    for(let i=0;i<3;i++){const xx=-8+i*6;line(c,'#476b77',xx,-17,xx,-8);box(c,i===v?'#cbb587':'#738a8c',xx-1,-9,3,2)}
  }
  return a
}

/** Small, physical interaction objects; variant is an exact saved selector state. */
export function testamentFeature(c:Ink,type:string,v:number){
  if(type==='sourceDial'||type==='returnDial'){
    oval(c,'#1a2d3680',0,1,13,4);poly(c,edge,[-12,0,-12,-14,-8,-21,9,-21,12,-14,12,0])
    poly(c,'#7f9598',[-10,-1,-10,-13,-6,-19,7,-19,10,-13,10,-1]);box(c,'#a5b7ac',-9,-14,18,2)
    oval(c,'#394c5d',0,-13,8,6);oval(c,gold,0,-13,6,5);oval(c,'#294e5d',0,-13,4,3)
    const angle=[-2.4,-1.57,-.75][v%3],x=Math.round(Math.cos(angle)*6),y=-13+Math.round(Math.sin(angle)*5)
    line(c,'#f0d89c',0,-13,x,y,2);box(c,bright,-1,-14,2,2)
    for(const [i,xx] of [-7,0,7].entries()){box(c,'#364d59',xx-1,-23,3,3);box(c,i===v?'#dce2bb':'#7e9693',xx,-22,1,1)}
    line(c,'#3d5b65',-7,-6,7,-6);if(type==='sourceDial'){box(c,teal,-6,-4,4,2);line(c,gold,3,-5,7,-3)}else{line(c,gold,-6,-4,-2,-4);line(c,teal,3,-4,7,-4)}
    return true
  }
  if(type==='pump'){
    oval(c,'#21343b',3,0,11,4);oval(c,'#9a8868',3,-2,10,4);oval(c,v?'#6a9ca3':'#3a545e',3,-3,8,2)
    box(c,edge,-9,-21,7,21);box(c,'#546c74',-8,-20,4,19);line(c,'#b0bcb1',-8,-18,-8,-3)
    poly(c,edge,[-10,-21,-9,-26,-5,-27,0,-25,0,-22]);box(c,'#a0a58e',-8,-25,7,3)
    line(c,'#344a58',-2,-22,6,v?-14:-23,3);line(c,'#8b9d9b',-2,-23,6,v?-15:-24)
    line(c,edge,-4,-14,7,-14,4);line(c,'#899f9f',-4,-15,6,-15,2);line(c,'#8d9d95',7,-15,7,-10,2)
    if(v){line(c,'#a6d1c8',7,-10,7,-4);box(c,'#e1e0b9',5,-4,4,1)}return true
  }
  if(type==='admissions'){
    for(const x of [-10,10]){box(c,edge,x-1,-22,3,24);box(c,'#8a755b',x,-21,1,21)}
    box(c,edge,-13,-25,26,20);box(c,'#85765e',-12,-24,24,17);box(c,'#c7bd9a',-10,-22,20,13)
    for(let i=0;i<4;i++){line(c,'#777966',-7,-19+i*2,6-(i%3)*2,-19+i*2)}
    box(c,'#446967',6,-14,4,5);line(c,bright,-11,-24,11,-24);box(c,'#a99163',-2,-8,4,2);return true
  }
  return false
}

import type { EnemyId } from '../data/enemies'
import type { Facing } from './types'
import { box, canvas, line, oval, poly, shade, type Ink } from './pixelInk'

// Original northern designs. Native pixels, shared light direction, no changes to actor hitboxes.
const edge='#1b202c',iron='#626e82',light='#afbac6',bronze='#b39778',cloth='#693d4e'
function boot(c:Ink,x:number,y:number,steel=false){
  poly(c,edge,[x-4,y-18,x+4,y-18,x+5,y-5,x+8,y-1,x+7,y+1,x-5,y+1])
  poly(c,steel?iron:'#50454b',[x-3,y-16,x+3,y-16,x+3,y-4,x+6,y-1,x-3,y-1])
  line(c,steel?light:'#8d7165',x-2,y-14,x-1,y-5);box(c,'#9e8775',x-2,y-2,7,1)
}
function hook(c:Ink,x:number,y:number,out:number,raised:boolean){
  const dx=out*(raised?17:10),dy=raised?-24:12
  line(c,edge,x,y,x+dx,y+dy,4);line(c,'#b7bdc8',x,y,x+dx,y+dy,2)
  line(c,'#7e8799',x+dx,y+dy,x+dx-out*5,y+dy+(raised?5:-3),3)
  line(c,'#e5dac4',x+out,y-1,x+dx,y+dy)
  line(c,bronze,x-4,y+2,x+4,y-2,2)
}
export function covenantCreature(c:Ink,id:EnemyId,f:number){
  if(!['executioner','ashbound','covenantScout'].includes(id))return false
  const walk=f>0&&f<5,step=walk?[2,-2,-2,2][f-1]:0,attack=f===5,cast=f===6,dash=f===8,bob=walk&&f%2===0?-1:0
  c.save();c.translate(dash?2:f===7?-1:0,bob)
  if(id==='covenantScout'){
    poly(c,edge,[-8,-34,5,-36,13,-24,14+step,-8,21+step,-3,7,-4,1,-8,-12,-4,-18,-8,-12,-26])
    poly(c,'#4b3349',[-8,-32,5,-34,10,-24,11+step,-9,16+step,-5,6,-7,0,-11,-11,-7,-15,-9])
    line(c,'#916079',-9,-28,-12,-9);line(c,'#704857',6,-27,9+step,-10,2)
    boot(c,-6-step,0);boot(c,6+step,0)
    poly(c,edge,[-9,-35,-4,-39,5,-38,11,-30,7,-13,-5,-13,-10,-20])
    poly(c,'#4c5667',[-8,-34,-3,-37,5,-36,8,-29,5,-15,-4,-15,-7,-21])
    for(let y=-32;y<-16;y+=4){line(c,'#727d8d',-5,y,6,y-1);box(c,'#303340',0,y+1,3,1)}
    poly(c,'#2c3545',[-7,-30,-2,-29,-2,-19,-6,-20]);poly(c,'#7c8591',[3,-34,6,-32,5,-29,3,-30]);
    for(const x of [-5,4]){box(c,'#b3a28a',x,-24,1,1);box(c,'#b3a28a',x,-19,1,1)}
    line(c,'#b09074',-6,-35,5,-16,2);box(c,'#e0c093',-1,-26,3,2)
    for(const k of [-1,1]){
      const x=k*10,yy=-29+(attack?k*-3:step)
      line(c,edge,x,yy,x+k*3,yy+12,7);line(c,'#72707a',x,yy,x+k*3,yy+9,4)
      box(c,'#a88473',x+k*3-2,yy+10,4,3);hook(c,x+k*3,yy+12,k,(attack||cast)&&k===1)
    }
    poly(c,edge,[-8,-36,-9,-44,-5,-51,3,-52,9,-47,10,-40,5,-34,-4,-34])
    poly(c,'#574254',[-7,-37,-7,-44,-4,-49,3,-50,7,-46,8,-40,4,-36,-3,-36])
    line(c,'#9b7185',-6,-44,-3,-48);poly(c,'#b99982',[-5,-42,5,-43,6,-39,-4,-38])
    box(c,'#242a3a',-4,-41,9,1);box(c,'#ece2b6',-3,-41,2,1);box(c,'#ece2b6',3,-41,2,1)
    line(c,'#382a3b',-4,-37,5,-38,3);box(c,'#bd9e7e',5,-34,2,2)
  }else if(id==='ashbound'){
    for(const x of [-8,8])boot(c,x+(x<0?step:-step),0,true)
    poly(c,edge,[-13,-39,-6,-44,9,-43,15,-35,10,-14,0,-10,-11,-16])
    poly(c,'#566873',[-11,-38,-5,-41,8,-41,12,-34,8,-16,0,-13,-9,-18])
    // Ribs of the training frame remain visible through the missing breastplate.
    for(let i=0;i<5;i++){
      line(c,'#a9b5b4',-8+i,-34+i*4,7-i,-35+i*4,2)
      box(c,'#303b4a',-3,-33+i*4,5,2)
    }
    line(c,bronze,-1,-39,0,-17,2);box(c,'#d1e1d0',-1,-30,2,4)
    poly(c,'#87999d',[-11,-35,-8,-36,-9,-28,-6,-23,-10,-24]);line(c,'#b7c4c0',-10,-34,-10,-30)
    for(const x of [-12,12]){box(c,'#2b3442',x,-39,3,3);box(c,'#b8aa87',x+1,-38,1,1)}
    line(c,'#354550',6,-29,9,-28,2);line(c,'#c1c9bc',4,-21,7,-22)

    for(const k of [-1,1]){
      const x=k*14,yy=cast?-4:0
      oval(c,edge,x,-36+yy,7,7);oval(c,'#75838e',x-1,-37+yy,5,5)
      line(c,edge,x,-32+yy,x+k*2,-18,6);line(c,'#6c838a',x,-32+yy,x+k*2,-18,3)
      box(c,'#bec8bc',x-1,-31+yy,2,3);oval(c,'#92775f',x+k*2,-17,3,3)
    }
    poly(c,edge,[-9,-43,-8,-53,-3,-58,6,-57,10,-50,8,-42,3,-38,-5,-39])
    poly(c,'#7d929a',[-7,-44,-6,-52,-2,-56,5,-55,8,-49,6,-43,2,-41,-4,-41])
    poly(c,'#2a3946',[-4,-50,4,-51,5,-45,-3,-43]);box(c,cast?'#fff0ce':'#b5d9cc',-1,-49,3,2)
    line(c,'#ceb895',-6,-53,3,-55);line(c,'#867366',6,-45,4,-41)
    const tip=attack?-45:-56
    line(c,edge,23,-3,23,tip,4);line(c,'#967762',23,-3,23,tip,2)
    poly(c,'#abbcc3',[19,tip+4,23,tip-3,27,tip+4,23,tip+10]);line(c,'#d6dbcb',23,tip-1,23,tip+7)
    poly(c,cloth,[-10,-20,-4,-18,3,-20,7,-18,8,-7,3,-9,-1,-5,-6,-7,-9,-6]);line(c,'#aa6976',-6,-16,-6,-8)
  }else{
    // Hadrik: a tired human inside an execution coat, not a faceless monster.
    poly(c,edge,[-18,-57,12,-58,23,-43,22,-23,30+step,-5,18,0,8,-4,0,-1,-11,-4,-24,0,-29,-7,-22,-35])
    poly(c,'#3e3545',[-16,-55,12,-56,20,-42,19,-23,27+step,-6,18,-3,9,-8,0,-5,-10,-8,-23,-3,-26,-8,-19,-35])
    for(let i=0;i<9;i++){const x=-19+i*5;line(c,i%2?'#665363':'#302e3b',x*.6,-48,x,-8+(i%3),2)}
    boot(c,-10-step,0,true);boot(c,11+step,0,true)
    poly(c,edge,[-15,-59,-7,-65,9,-64,18,-55,16,-35,11,-23,-9,-24,-18,-37])
    poly(c,iron,[-13,-58,-6,-62,8,-62,15,-54,13,-36,9,-26,-7,-27,-15,-38])
    poly(c,'#9aa3ad',[-11,-55,-5,-59,7,-59,12,-54,10,-48,-2,-46,-11,-48])
    line(c,'#d2c8b6',-10,-54,-4,-57,2);line(c,'#424958',2,-58,2,-46)
    poly(c,cloth,[-5,-45,5,-46,6,-26,10,-12,4,-8,0,-12,-5,-10,-9,-15,-6,-28])
    line(c,'#a3787d',-4,-41,-5,-17);line(c,'#372b3a',4,-42,5,-16,2)
    for(let i=0;i<4;i++){line(c,'#948a8a',-12+i,-39+i*4,-5,-39+i*4);line(c,'#9d9590',6,-39+i*4,12-i,-40+i*4)}
    box(c,'#2b2734',-13,-29,26,3);box(c,bronze,-2,-29,5,3);box(c,'#e4d0a6',-1,-29,2,1)
    for(const k of [-1,1]){
      const x=k*19,yy=k===1&&(attack||cast)?-7:0
      poly(c,edge,[x-6,-57+yy,x,-62+yy,x+7,-58+yy,x+9,-49+yy,x+4,-45+yy,x-6,-47+yy])
      poly(c,k<0?'#8b6e72':iron,[x-4,-56+yy,x,-59+yy,x+5,-56+yy,x+6,-50+yy,x+3,-48+yy,x-4,-49+yy])
      line(c,bronze,x-4,-54+yy,x+4,-55+yy,2)
      line(c,edge,x+1,-47+yy,x+3,-29+yy,8);line(c,iron,x+1,-46+yy,x+3,-32+yy,5)
      line(c,light,x,-43+yy,x+1,-34+yy);box(c,'#927465',x,-31+yy,6,5)
    }
    // Overlapping plates, the left repair, and an empty commission chain break the symmetry.
    poly(c,'#3d4354',[-13,-49,-5,-47,-5,-40,-14,-42]);line(c,'#8d9ba7',-13,-47,-7,-46)
    poly(c,'#465466',[5,-58,13,-54,12,-46,5,-45]);line(c,'#b0b8b9',7,-55,11,-53)
    for(const [x,y] of [[-12,-53],[-9,-47],[9,-52],[-19,-55],[22,-55],[-10,-32],[10,-32]]){box(c,'#302b37',x-1,y,3,2);box(c,'#c8b392',x,y,1,1)}
    for(let i=0;i<4;i++){line(c,'#465363',-23,-42+i*3,-17,-40+i*3);line(c,'#b0a391',-23,-43+i*3,-18,-41+i*3)}
    line(c,'#907381',-20,-21,-22,-10);line(c,'#806171',-20,-20,-17,-18);line(c,'#806171',-21,-15,-18,-13)
    poly(c,'#473544',[-2,-44,3,-44,4,-33,0,-30,-3,-32]);line(c,'#b58a89',-1,-41,0,-35);box(c,'#c5a78d',0,-40,2,1)
    for(let i=0;i<6;i++){const x=8+i,y=-28+i;box(c,'#302b38',x,y,3,2);box(c,'#b7a082',x,y,1,1)}
    poly(c,'#573e48',[13,-22,18,-22,19,-18,16,-15,13,-18]);box(c,'#a5716b',14,-21,3,2)
    // Low, broad blade in idle; a visibly committed raised blade in the attack pose.
    const wx=attack||cast?26:30,top=attack||cast?-76:-54,bottom=attack||cast?-18:-5
    line(c,edge,wx,bottom,wx,top,5);line(c,'#8f7465',wx,bottom,wx,top,3);line(c,'#ceb591',wx-1,bottom-2,wx-1,top+3)
    poly(c,edge,[wx-2,top,wx+8,top-4,wx+9,top+15,wx+4,top+21,wx-3,top+18])
    poly(c,'#98a8b5',[wx,top+1,wx+6,top-2,wx+7,top+14,wx+3,top+18,wx-1,top+16])
    line(c,'#e3ddc6',wx+6,top+1,wx+6,top+13);box(c,'#535e70',wx+1,top+3,2,9)
    poly(c,edge,[-10,-59,-11,-70,-7,-79,1,-82,8,-78,12,-70,10,-59,4,-55,-5,-56])
    poly(c,'#6f7b8d',[-8,-61,-9,-70,-5,-77,1,-79,7,-76,9,-69,8,-60,3,-58,-4,-59])
    line(c,'#c7c1b4',-6,-74,0,-77,2);line(c,'#9aa8b1',-8,-69,-6,-73)
    poly(c,'#9a7c70',[-6,-66,7,-67,6,-60,2,-57,-3,-59]);box(c,'#252630',-6,-66,13,3)
    box(c,'#debd96',-4,-65,2,1);box(c,'#debd96',4,-65,2,1);line(c,'#6a514f',0,-61,4,-60)
    box(c,'#d0b090',-2,-59,4,1)
    line(c,'#414957',5,-75,7,-71,2);line(c,'#b0b4b3',-5,-73,-7,-69)
    line(c,'#695856',5,-64,6,-61);box(c,'#deb995',-4,-62,2,1)
    poly(c,'#899eaf',[-13,-22,-6,-24,-5,-17,-9,-16]);line(c,'#d0c8b4',-12,-21,-8,-22)
    poly(c,'#394355',[8,-22,14,-20,14,-14,10,-12]);line(c,'#98a6b1',10,-21,12,-19)
    if(cast){box(c,'#e5c59b',wx-2,top+11,2,4);box(c,'#bf9f86',-1,-39,1,3)}
  }
  c.restore();return true
}

export function orenSprite(c:Ink,dir:Facing,f:number){
  const back=dir==='north',side=dir==='east'||dir==='west',walk=f>0&&f<5,step=walk?[-2,-1,2,1][f-1]:0,bob=walk&&f%2===0?-1:0
  c.save();if(dir==='west')c.scale(-1,1)
  boot(c,-5-step,0);boot(c,5+step,0)
  poly(c,edge,[-9,-29,-5,-33,6,-33,11,-27,11,-13,15,-4,6,-2,0,-4,-8,-2,-14,-6,-11,-19])
  poly(c,'#46524e',[-8,-28,-4,-31,6,-31,9,-26,8,-12,12,-5,5,-4,0,-7,-7,-4,-11,-7,-9,-19])
  line(c,'#718077',-7,-25,-9,-7,2);line(c,'#303d3c',5,-25,8,-7,2)
  box(c,'#817566',-9,-14,5,5);box(c,'#b09a80',-8,-14,3,1);box(c,'#33413e',3,-12,4,5)
  for(const k of [-1,1]){
    const x=k*10,yy=-26+(k===1&&f===6?-4:step*k)
    line(c,edge,x,yy,x+k,yy+12,6);line(c,'#57635b',x,yy,x+k,yy+9,4);box(c,'#a48772',x-1+k,yy+10,3,3)
  }
  poly(c,'#9b9480',[-10,-29,-6,-33,5,-33,11,-28,7,-24,2,-27,-3,-25,-8,-26])
  for(let i=-8;i<9;i+=3){box(c,i%2?'#d0c3a1':'#b6ac93',i,-30+(i%3),2,3)}
  if(!back){poly(c,cloth,[-4,-30,4,-30,6,-25,2,-23,3,-14,-2,-13,-4,-25]);line(c,'#9b626e',-2,-27,0,-16);oval(c,bronze,6,-22,2,2);box(c,'#e0c89e',5,-23,1,1)}
  c.save();c.translate(side?2:0,bob)
  poly(c,edge,[-7,-32,-8,-40,-6,-45,-2,-48,4,-47,8,-43,8,-35,4,-30,-3,-30])
  poly(c,'#a78873',[-6,-33,-6,-40,-3,-44,4,-43,6,-39,6,-33,3,-31,-2,-31])
  if(!back){
    box(c,'#d0aa86',-3,-41,7,2);box(c,'#3f393b',side?2:-4,-39,3,1);if(!side)box(c,'#3f393b',2,-39,3,1)
    line(c,'#d3c6ad',-5,-34,-1,-31,2);line(c,'#a49b91',1,-31,5,-34,2);box(c,'#795851',0,-34,3,1)
  }
  poly(c,'#7c8588',[-7,-40,-6,-45,-2,-48,4,-47,7,-44,8,-39,5,-41,3,-44,-2,-43,-5,-39])
  line(c,'#b7b8ae',-5,-44,0,-46,2);box(c,'#d5c9ac',-2,-46,2,1)
  if(back){poly(c,'#929a96',[-6,-39,-4,-42,4,-43,7,-39,5,-32,-2,-31,-5,-34]);line(c,'#b8b8a5',-4,-38,-2,-34)}
  c.restore()
  if(side&&!back){poly(c,'#a78873',[7,-39+bob,10,-36+bob,8,-34+bob,6,-34+bob]);box(c,'#d1ae89',8,-36+bob,2,1);box(c,'#383334',5,-38+bob,2,1);box(c,'#c8b9a0',5,-32+bob,2,1)}
  if(!back){
    box(c,'#35423d',-4,-20,3,5);line(c,'#a7977e',-4,-20,-2,-20)
    for(const y of [-20,-17,-14])box(c,'#c0af8e',2,y,1,1)
    box(c,'#7c8170',5,-12,2,3);line(c,'#ad9a80',-8,-12,-5,-10)
  }
  if(!back){line(c,edge,10,-15,13,-24,3);line(c,'#c4a77b',10,-15,13,-24,1);box(c,'#785648',11,-22,2,1)}
  c.restore()
}

export const COVENANT_PROP_SIZE={oathhall:[118,118],wrappedbell:[38,64],trainingrack:[62,56],brazier:[38,48]} as const
export type CovenantProp=keyof typeof COVENANT_PROP_SIZE
export function covenantProp(kind:CovenantProp,variant:number){
  const [w,h]=COVENANT_PROP_SIZE[kind],{a,c}=canvas(w,h);c.translate(Math.floor(w/2),h-7)
  const snow='#bac9cb',shadow='#253749',brick='#566373',warm=variant===1?'#b57d52':'#cb925b'
  if(kind==='oathhall'){
    poly(c,edge,[-55,0,-55,-70,-47,-74,-47,-92,-12,-109,30,-99,51,-78,56,-72,56,-1])
    box(c,shadow,-52,-71,105,70)
    for(let y=-67;y<-6;y+=7)for(let x=-50;x<51;x+=12){
      const xx=x+(y%2?0:6),ww=Math.min(10,52-xx);if(ww<1)continue
      box(c,shade(brick,((x+y+variant*7)%13)-5),xx,y,ww,5);line(c,'#788490',xx,y,xx+ww-2,y)
    }
    for(const [x,y] of [[-43,-59],[-35,-22],[39,-62],[47,-37],[-49,-16],[24,-14]]){
      line(c,'#354754',x,y,x+3,y+3);line(c,'#344651',x+3,y+3,x+2,y+6);box(c,'#8d9b9e',x-1,y,2,1)
    }
    box(c,'#293646',48,-65,5,60);line(c,'#485766',50,-63,50,-5)
    box(c,'#363c49',-51,-69,102,4);line(c,'#9ca5a8',-50,-69,50,-69)
    for(const x of [-50,-30,30,50]){box(c,'#303c4c',x,-67,5,62);line(c,'#8795a0',x,-66,x,-7)}
    poly(c,'#202a38',[-57,-73,-42,-94,-13,-112,30,-101,58,-74,53,-69,-54,-69])
    poly(c,'#425568',[-54,-73,-40,-91,-13,-109,29,-98,54,-74,49,-72,-49,-72])
    for(let i=0;i<8;i++)line(c,i%2?'#667c8c':'#324357',-46+i*12,-77,-13+i*5,-105+i*2)
    // Broken slate courses follow the sloping roof instead of a flat hatch.
    for(let y=-101;y<-76;y+=5){const radius=Math.floor((y+111)*1.45);for(let x=-radius;x<radius+9;x+=8){
      if(x<-48||x>46)continue
      const yy=y+Math.floor((x+13)*.13);line(c,'#2c3e51',x,yy,x+6,yy+1);line(c,'#73899a',x+1,yy+1,x+5,yy+2)
      if((x+y)%3===0)line(c,'#40546b',x+5,yy+2,x+4,yy+4)
    }}
    poly(c,snow,[-55,-75,-41,-94,-13,-111,29,-100,53,-77,35,-80,29,-87,17,-89,-5,-103,-17,-104,-37,-90,-46,-77])
    line(c,'#e1e5da',-40,-94,-13,-110);box(c,'#8fa8b9',-48,-73,95,2)
    for(const x of [-39,35]){
      box(c,'#1e2835',x-4,-55,10,22);box(c,'#5c4b47',x-3,-53,8,19)
      box(c,warm,x-2,-52,6,17);line(c,'#efd098',x-2,-51,x+2,-51);box(c,'#38404c',x,-53,1,18);box(c,'#38404c',x-3,-44,8,2)
      poly(c,snow,[x-7,-32,x-5,-35,x+5,-34,x+8,-32,x+6,-29,x-6,-30])
    }
    poly(c,edge,[-18,-1,-18,-41,-12,-54,-2,-59,7,-58,16,-48,20,-37,20,0])
    poly(c,'#82919c',[-16,-2,-16,-40,-10,-51,-2,-56,6,-55,13,-47,17,-36,17,-2])
    for(const [x,y] of [[-14,-38],[-11,-48],[-3,-54],[6,-52],[13,-42]]){line(c,'#bec2b9',x,y,x+2,y-1);box(c,'#4a5b6c',x+2,y+1,2,2)}
    poly(c,'#333d4a',[-12,-1,-12,-40,-7,-49,1,-52,9,-47,13,-36,13,-1])
    poly(c,'#795948',[-10,-1,-10,-39,-5,-47,1,-50,8,-45,11,-35,11,-1])
    for(let x=-8;x<12;x+=4){line(c,'#382f35',x,-38,x,-2);line(c,'#b18055',x+1,-38,x+1,-2)}
    box(c,'#303646',-10,-28,21,3);box(c,'#303646',-10,-10,21,3);oval(c,'#d7ad78',6,-20,2,2)
    for(const x of [-25,22]){
      poly(c,'#282332',[x-4,-60,x+5,-60,x+5,-19,x,-13,x-4,-19]);poly(c,cloth,[x-3,-59,x+3,-59,x+3,-21,x,-17,x-3,-21]);line(c,'#ad6b77',x-2,-57,x-2,-25)
      box(c,bronze,x-5,-61,11,2)
      line(c,'#462b3c',x+2,-54,x+1,-25);box(c,'#ac8b80',x,-49,1,5);line(c,'#ac8b80',x-2,-46,x+2,-46)
      box(c,'#29313f',x-3,-24,1,3);box(c,'#985b70',x+1,-22,2,1)
    }
    poly(c,snow,[-53,0,-46,-4,-22,-3,-17,-6,19,-5,26,-2,46,-3,54,-1,52,3,-52,3]);box(c,'#6b8191',-14,-1,31,3)
  }else if(kind==='wrappedbell'){
    for(const x of [-14,13]){box(c,edge,x-3,-54,6,56);box(c,'#657686',x-2,-53,3,54);line(c,'#9aabb2',x-2,-51,x-2,-3)}
    box(c,edge,-17,-54,34,7);box(c,'#8b9ba0',-16,-53,32,4);poly(c,snow,[-18,-54,-13,-57,6,-56,17,-55,17,-52,-18,-52])
    line(c,'#574541',0,-49,0,-42,3)
    poly(c,edge,[-11,-20,-9,-37,-5,-44,5,-44,9,-37,11,-23,14,-20,13,-17,-13,-17])
    poly(c,'#a58a69',[-9,-21,-7,-37,-4,-42,4,-42,7,-36,9,-23,12,-20,-11,-20])
    poly(c,'#4c505b',[-10,-35,8,-39,9,-31,-9,-27]);poly(c,'#a0a5a4',[-9,-34,7,-37,8,-33,-8,-29])
    line(c,'#d0cbb2',-8,-33,6,-35);line(c,'#595460',-9,-27,10,-30,4);line(c,'#aeafa2',-9,-27,9,-29,2)
    box(c,'#382e35',-11,-20,23,2);box(c,'#b0bcc1',-16,0,32,2)
  }else if(kind==='trainingrack'){
    for(const x of [-25,24]){line(c,edge,x,-40,x+3,0,6);line(c,'#6d625f',x,-39,x+3,-1,4);line(c,'#a0917a',x-1,-38,x+2,-3)}
    box(c,edge,-29,-35,58,6);box(c,'#857461',-28,-34,56,3);box(c,edge,-29,-12,58,5);box(c,'#877b6b',-28,-11,56,3)
    for(const [i,x] of [-19,-5,10,20].entries()){
      const top=-46+i%2*5;line(c,edge,x,-2,x,top,3);line(c,'#b0b8b8',x,-3,x,top,1)
      if(i%2)poly(c,bronze,[x-4,top+3,x,top-3,x+4,top+3,x+2,top+7,x-2,top+7])
      else {line(c,'#d4c4a3',x-5,-18,x+5,-18,2);box(c,'#785447',x-1,-17,2,9)}
    }
    box(c,'#9c4e60',-1,-32,4,13);line(c,'#d28b87',0,-30,0,-24)
  }else{
    oval(c,edge,0,0,14,4);oval(c,'#73818b',0,-1,12,3)
    for(const x of [-10,10]){line(c,edge,x,-2,x/2,-21,4);line(c,bronze,x,-3,x/2,-21,2)}
    poly(c,edge,[-16,-23,-12,-13,-6,-10,7,-10,13,-15,16,-23]);poly(c,'#867a71',[-13,-22,-10,-15,-5,-13,6,-13,11,-17,13,-22]);line(c,'#d4b591',-13,-22,13,-22,2)
    for(const x of [-7,0,7]){box(c,'#3c414d',x-1,-21,2,7);box(c,'#d19f70',x,-20,1,5)}
    poly(c,'#a3554b',[-10,-24,-7,-30,-4,-29,-3,-36,1,-39,4,-31,8,-33,10,-24,6,-21,-5,-22]);poly(c,'#e9a465',[-7,-24,-4,-30,-2,-28,1,-36,3,-28,6,-29,8,-23,4,-22,-4,-23]);poly(c,'#ffe0a0',[-3,-24,-1,-30,2,-27,4,-23])
    if(variant===2){box(c,'#dbc69c',-6,-18,11,3);box(c,'#8f414d',0,-18,3,3)}
  }
  return a
}

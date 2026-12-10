import type { EnemyId } from '../data/enemies'
import { box, line, oval, poly, type Ink } from './pixelInk'

/** Original native-pixel optional encounter designs. The supplied atlas protocol
 * (nine poses, native/mirrored rows, foot pad 3) is retained; no hit geometry is
 * inferred from these drawings. This is authored draft art, not human approval. */
export const SUPPORT_CELLS:Partial<Record<EnemyId,[number,number]>>={frostHound:[68,54],iceWraith:[64,74],radiantHusk:[84,76],prismGuard:[84,84]}
const edge='#202b3b',steel='#657e91',silver='#b5c8cc',snow='#e0e5d3',brass='#ad8e61',teal='#6aafa8'
function joint(c:Ink,x:number,y:number){oval(c,edge,x,y,4,4);oval(c,brass,x,y,2,2);box(c,'#e9cca0',x-1,y-1,1,1)}
function limb(c:Ink,x:number,y:number,kx:number,ky:number,fx:number,fy:number,light=steel){
  line(c,edge,x,y,kx,ky,7);line(c,light,x,y,kx,ky,4);line(c,silver,x-1,y,kx-1,ky,1)
  joint(c,kx,ky);line(c,edge,kx,ky,fx,fy,6);line(c,light,kx,ky,fx,fy,3);line(c,silver,kx-1,ky,fx-1,fy,1)
}
export function supportCreature(c:Ink,id:EnemyId,f:number){
  if(!SUPPORT_CELLS[id])return false
  const gait=[0,-3,-1,3,1,0,0,-2,4][f],attack=f===5,cast=f===6,hurt=f===7,dash=f===8
  c.save();c.translate(hurt?-2:dash?2:0,0)
  if(id==='frostHound'){
    const crouch=cast?6:attack?-3:dash?-4:hurt?5:0,neck=cast?4:attack?-4:hurt?5:0
    // Far legs first: bent hocks and planted pads, not a translated body frame.
    for(const [x,s] of [[-15,1],[12,-1]]){
      const knee=x+gait*s,foot=x-gait*s
      line(c,edge,x,-19+crouch,knee,-9,6);line(c,'#667d92',x,-18+crouch,knee,-9,4)
      line(c,edge,knee,-9,foot,-4,5);line(c,'#879baa',knee,-8,foot,-3,3);box(c,edge,foot-3,-2,8,3);box(c,'#c4ccbf',foot-2,-2,6,1)
    }
    poly(c,edge,[-17,-27+crouch,-24,-30+crouch,-29,-38+crouch,-31,-35,-28,-24,-21,-19,-15,-20])
    poly(c,'#8ea5b3',[-17,-25+crouch,-23,-28+crouch,-28,-34+crouch,-26,-25,-20,-21]);line(c,snow,-25,-29+crouch,-28,-34+crouch)
    poly(c,edge,[-22,-18+crouch,-20,-29+crouch,-11,-35+crouch,3,-35+crouch,15,-30+crouch,19,-18+crouch,9,-12+crouch,-10,-13+crouch])
    poly(c,'#788fa3',[-20,-19+crouch,-18,-28+crouch,-10,-32+crouch,3,-33+crouch,13,-28+crouch,16,-19+crouch,8,-15+crouch,-10,-16+crouch])
    poly(c,'#b6c8cc',[-18,-27+crouch,-9,-32+crouch,2,-32+crouch,11,-28+crouch,8,-24+crouch,0,-26+crouch,-8,-24+crouch,-14,-25+crouch])
    for(let i=0;i<8;i++){const x=-15+i*4,y=-29+crouch+(i%3);line(c,i%2?snow:'#4f697f',x,y,x+2,y+4)}
    for(const [x,s] of [[-12,-1],[12,1]]){
      const knee=x+gait*s,foot=x-gait*s+(dash?5:0)
      poly(c,edge,[x-4,-22+crouch,x+4,-21+crouch,knee+4,-10,foot+3,-4,foot+6,-2,foot+5,1,foot-3,1,knee-2,-8])
      poly(c,'#a3bac3',[x-2,-21+crouch,x+2,-20+crouch,knee+2,-10,foot+1,-3,foot+4,-1,foot-1,-1,knee,-8])
      line(c,snow,x-2,-20+crouch,knee,-11);box(c,'#4b6178',foot,-2,1,2);box(c,'#4b6178',foot+3,-1,1,2)
    }
    // Heavy mane, separate lower jaw, and the damaged command collar.
    const y=crouch+neck
    poly(c,edge,[7,-25+y,9,-38+y,13,-43+y,19,-39+y,23,-32+y,30,-29+y,30,-24+y,24,-21+y,15,-23+y,10,-19+y])
    poly(c,'#b3c5cc',[9,-26+y,11,-36+y,14,-40+y,19,-36+y,22,-30+y,28,-28+y,28,-25+y,23,-23+y,16,-25+y,11,-22+y])
    poly(c,'#e3e6d4',[11,-34+y,13,-39+y,16,-35+y,15,-29+y,21,-28+y,19,-24+y,14,-27+y,11,-26+y])
    poly(c,'#536d87',[15,-37+y,19,-36+y,21,-31+y,17,-31+y]);line(c,edge,18,-30+y,24,-28+y,2);box(c,'#e2b67c',20,-30+y,2,1)
    box(c,edge,27,-28+y,4,3);box(c,snow,27,-28+y,2,1)
    const jaw=attack?5:cast?3:0
    poly(c,edge,[17,-24+y,26,-24+y,27,-21+y+jaw,21,-20+y+jaw,17,-22+y+jaw]);line(c,'#93a7b6',19,-22+y+jaw,25,-22+y+jaw,2)
    if(attack||cast){box(c,'#bc767f',20,-22+y,4,2);box(c,snow,23,-24+y,1,3);box(c,snow,19,-23+y,1,2)}
    line(c,edge,8,-30+y,14,-21+y,5);line(c,brass,9,-30+y,14,-22+y,3);box(c,'#e4c99d',10,-29+y,2,2);line(c,'#4e4851',12,-25+y,16,-26+y)
    poly(c,'#92bcca',[5,-27+crouch,7,-26+crouch,5,-19+crouch]);line(c,snow,6,-26+crouch,5,-22+crouch)
  }else if(id==='iceWraith'){
    const billow=[0,-3,1,3,-1,4,-4,2,5][f],arm=attack?12:cast?-7:hurt?16:gait
    // An empty, torn courier coat held up by split ice ribs. The open hem and
    // asymmetrical scarf distinguish it from the circular wisps in earlier maps.
    for(let i=0;i<5;i++){
      const x=-13+i*6,y=-12+(i%2)*3
      poly(c,edge,[x-3,-35,x+3,-36,x+4+billow,y,x+billow-2,-2-(i%3)*3,x-2+billow,-13])
      poly(c,i%2?'#467386':'#6a99a9',[x-1,-33,x+1,-33,x+2+billow,y,x+billow-1,-6-(i%3)*3,x+billow,-15])
      line(c,'#b3d7d0',x,-28,x+billow,-14)
    }
    poly(c,edge,[-13,-49,-6,-54,6,-53,14,-46,11,-26,5,-19,-7,-20,-15,-32])
    poly(c,'#3f5f79',[-11,-48,-5,-51,5,-50,11,-45,8,-27,4,-23,-5,-24,-12,-33])
    for(let i=0;i<5;i++){
      const y=-46+i*4;line(c,'#92bcc4',-9+i*.4,y,6-i*.5,y+2,2);line(c,'#233d58',-6,y+2,4,y+3)
    }
    line(c,'#d9e9db',-1,-49,-2,-27,2);line(c,'#4b738e',1,-47,2,-25)
    for(const side of [-1,1]){
      const x=side*13,y=-44,ex=side*(21+(side>0?arm*.35:0)),ey=-31+(side>0?arm:0)
      limb(c,x,y,side*18,-37,ex,ey,'#5a8d9e')
      for(let i=0;i<3;i++)line(c,i%2?'#91bbc9':'#d1e4d8',ex+i*side,ey,ex+(i+2)*side,ey+6+(i%2)*3)
    }
    c.save();if(hurt)c.translate(3,5)
    poly(c,edge,[-8,-49,-10,-59,-6,-67,2,-69,9,-63,9,-54,5,-48,-1,-44])
    poly(c,'#83b2c3',[-6,-50,-8,-58,-4,-65,2,-66,7,-62,7,-55,3,-50,-1,-47])
    poly(c,'#d2e4dc',[-5,-59,-3,-64,1,-65,2,-57,-1,-53]);poly(c,'#34546c',[2,-62,6,-59,4,-52,0,-50,1,-56])
    box(c,'#1e354e',-5,-57,4,2);box(c,'#e7f2dc',-4,-57,2,1);line(c,edge,3,-64,0,-58);line(c,edge,0,-58,2,-54)
    c.restore()
    poly(c,'#49637e',[-10,-49,0,-46,12,-48,17+billow,-40,26+billow*.4,-38,25,-34,14+billow,-36,8,-42,-3,-41,-12,-44])
    line(c,'#accbd0',-9,-48,0,-45);line(c,'#8dabc1',14+billow,-39,24,-37)
    if(cast||attack){for(const [x,y] of [[-23,-55],[22,-53],[18,-13]]){poly(c,'#41738c',[x,y-4,x+2,y,x,y+5,x-2,y]);line(c,snow,x,y-3,x,y)}}
  }else if(id==='radiantHusk'){
    const lean=attack?5:cast?-3:hurt?-5:0
    for(const [x,sign] of [[-14,-1],[14,1]]){
      const knee=x+gait*sign,fx=x-gait*sign
      limb(c,x,-26,knee,-14,fx,-5,'#8d8d7d');oval(c,edge,fx,-4,7,4);oval(c,'#7d8c8e',fx,-3,5,3);box(c,'#c6c8ac',fx-3,-5,4,1);box(c,edge,fx,-4,2,2)
    }
    c.save();c.translate(lean,hurt?6:0)
    // The empty bed harness is the centre of the silhouette, with visible ribs
    // around negative space and loose linen ties. No patient is an enemy here.
    poly(c,edge,[-17,-54,-10,-64,11,-64,19,-53,17,-28,9,-20,-10,-20,-18,-31])
    poly(c,'#929a8c',[-14,-53,-8,-61,9,-61,16,-52,14,-29,7,-23,-8,-23,-15,-32])
    poly(c,edge,[-9,-54,-5,-58,6,-58,11,-51,9,-33,4,-28,-5,-30,-10,-37])
    for(let i=0;i<4;i++){
      const y=-50+i*6;line(c,brass,-15,y,-8,y+1,3);line(c,snow,-14,y,-9,y);line(c,'#6e877f',10,y+1,16,y,3);box(c,'#d4c9a0',12,y,2,1)
    }
    line(c,'#c2b999',-10,-57,0,-62,2);box(c,'#4b6f73',-3,-25,7,4);box(c,'#b9dcc6',-2,-25,3,1)
    line(c,'#4b616c',-13,-53,-22,-35,3);line(c,'#9eb49b',-13,-53,-22,-35)
    for(const sign of [-1,1]){
      const ex=sign*(attack?28:23),ey=attack?-43:cast?-58:-33+gait*sign
      limb(c,sign*19,-50,sign*25,-39,ex,ey,'#a19b7f')
      poly(c,edge,[ex-4,ey-5,ex+4,ey-5,ex+6,ey+5,ex+3,ey+9,ex+1,ey+3,ex-2,ey+3,ex-4,ey+8,ex-6,ey+3])
      line(c,'#c7c8b0',ex-3,ey-3,ex-4,ey+3,2);line(c,'#829b96',ex+3,ey-3,ex+4,ey+4,2)
    }
    poly(c,edge,[-9,-62,-8,-70,7,-70,12,-65,8,-57,-6,-57]);poly(c,'#bbc2a9',[-7,-63,-6,-68,6,-68,9,-64,6,-60,-5,-60])
    box(c,'#344f60',-5,-66,10,3);box(c,'#d4dcae',-4,-65,2,1);box(c,'#8fc9b9',2,-65,2,1)
    poly(c,'#c7c2a5',[-11,-35,-6,-33,-7,-17,-11,-10,-13,-13,-10,-21]);line(c,'#7b8e8e',-8,-29,-9,-18)
    c.restore()
  }else{
    const brace=cast?-4:attack?7:hurt?5:0
    limb(c,-10,-28,-12-gait,-15,-10+gait,-5);limb(c,10,-28,11+gait,-15,13-gait,-5)
    for(const x of [-10+gait,13-gait]){poly(c,edge,[x-4,-5,x+3,-5,x+7,-1,x+5,1,x-5,1]);line(c,silver,x-3,-3,x+4,-1,2)}
    poly(c,edge,[-15,-56,-7,-63,9,-60,17,-49,13,-28,6,-21,-8,-24,-16,-38])
    poly(c,'#4b7786',[-12,-55,-6,-59,8,-57,13,-48,10,-30,5,-25,-6,-27,-12,-39])
    for(let i=0;i<5;i++){line(c,brass,-10,-49+i*4,9,-48+i*4,2);box(c,'#c7cba7',-9,-49+i*4,4,1)}
    // Exposed counterweight on the side opposite the shield.
    limb(c,15,-51,24,-42,25+gait,-26,'#938b70');line(c,edge,26+gait,-28,28+gait,-12,3);line(c,brass,26+gait,-28,28+gait,-12)
    poly(c,edge,[24+gait,-17,31+gait,-18,34+gait,-10,29+gait,-5,23+gait,-9]);poly(c,'#b6aa80',[25+gait,-15,30+gait,-16,32+gait,-10,29+gait,-8,25+gait,-10]);line(c,snow,26+gait,-14,29+gait,-15)
    poly(c,edge,[-8,-59,-11,-69,-5,-78,4,-78,12,-70,10,-61,2,-55]);poly(c,'#93b7b4',[-6,-60,-8,-68,-4,-75,3,-75,9,-69,7,-62,2,-58])
    poly(c,'#c9d4b8',[-6,-69,-3,-74,1,-74,1,-64,-3,-61]);poly(c,'#386373',[3,-73,7,-69,6,-64,2,-61]);line(c,brass,-7,-66,7,-67,2);box(c,'#f1dfac',-4,-66,2,1);box(c,'#f1dfac',4,-67,2,1)
    const sx=-16+brace,sy=cast?-8:attack?3:hurt?5:gait*.3
    poly(c,edge,[sx,sy-66,sx+16,sy-57,sx+16,sy-21,sx+4,sy-6,sx-13,sy-18,sx-18,sy-50])
    poly(c,'#af956a',[sx,sy-63,sx+13,sy-56,sx+13,sy-22,sx+3,sy-10,sx-11,sy-20,sx-15,sy-49])
    poly(c,'#416b7c',[sx,sy-59,sx+10,sy-54,sx+10,sy-24,sx+3,sy-15,sx-8,sy-22,sx-12,sy-48])
    poly(c,'#bad7c4',[sx-1,sy-58,sx-2,sy-36,sx-10,sy-46]);poly(c,'#6ba9aa',[sx+1,sy-56,sx+9,sy-52,sx+7,sy-32,sx,sy-35])
    poly(c,'#94bcac',[sx-3,sy-33,sx+6,sy-29,sx+2,sy-17,sx-7,sy-24]);line(c,'#dce2bc',sx-10,sy-45,sx-8,sy-27)
    line(c,brass,sx,sy-59,sx-2,sy-35,2);line(c,brass,sx-2,sy-35,sx+9,sy-29,2);line(c,brass,sx-2,sy-35,sx-7,sy-24,2)
    for(const [x,y] of [[-12,-48],[0,-61],[11,-55],[10,-23],[2,-12]])box(c,snow,sx+x,sy+y,2,1)
  }
  c.restore();return true
}

export function supplyItem(c:Ink,id:string){
  if(!/^c[34]-(froststeel|suncrystal|coat|cowl|boots|gloves|ring)$/.test(id))return false
  c.clearRect(0,0,24,24)
  if(id==='c3-froststeel'){
    poly(c,edge,[2,15,5,6,16,3,22,9,19,18,8,22]);poly(c,'#758d9f',[4,14,7,8,16,5,20,10,17,17,9,19]);poly(c,silver,[7,8,16,5,19,9,9,13]);line(c,snow,8,8,15,6);line(c,'#3f586d',9,14,17,11,2);line(c,'#d9daca',6,16,10,18)
  }else if(id==='c4-suncrystal'){
    poly(c,edge,[4,18,5,8,12,1,18,7,21,17,14,23]);poly(c,teal,[6,17,7,9,12,4,16,8,18,16,14,20]);poly(c,'#e2ddb1',[12,4,12,13,7,17,7,9]);poly(c,'#9bd5bf',[14,8,17,16,14,19,13,14]);line(c,'#f5edc6',10,8,11,5);line(c,'#31596b',12,13,14,20)
  }else if(id==='c3-coat'){
    poly(c,edge,[3,6,9,3,13,4,17,3,21,7,20,15,17,13,20,22,11,21,3,22,6,12,3,14]);poly(c,'#53677f',[5,7,9,5,13,7,17,5,19,8,18,11,15,10,17,20,11,18,6,20,8,10,5,11]);poly(c,'#b8b9ad',[8,5,10,4,13,6,16,4,18,6,14,10,10,8]);line(c,'#8fa5ae',8,11,6,19);line(c,'#2d415b',14,10,15,18,2);box(c,brass,10,12,5,2);box(c,snow,10,12,2,1)
  }else if(id==='c4-coat'){
    poly(c,edge,[2,8,7,4,10,2,15,2,18,5,22,9,20,14,17,12,19,22,5,22,7,12,4,14]);poly(c,'#c4c5ad',[4,9,8,6,11,5,15,4,18,7,20,10,18,12,15,10,17,20,7,20,9,10,6,12]);poly(c,'#61958f',[9,7,12,9,15,6,14,18,11,20,9,17]);line(c,snow,6,9,8,7);for(let y=10;y<19;y+=3)line(c,'#a7d2bc',10,y,13,y-1);box(c,brass,13,11,3,2)
  }else if(id==='c3-cowl'){
    poly(c,edge,[2,19,4,7,10,2,17,3,21,10,20,20,15,23,9,20]);poly(c,'#75869b',[4,18,6,8,11,4,16,5,19,11,18,18,15,20,10,18]);poly(c,'#30465e',[9,10,14,7,17,11,16,17,11,16]);line(c,silver,6,10,10,5);box(c,brass,5,13,3,5);box(c,'#d7c6a3',5,13,2,2);line(c,'#9bacb7',7,19,11,18)
  }else if(id==='c4-cowl'){
    poly(c,edge,[2,11,4,6,10,3,18,5,22,10,20,17,14,21,5,18]);poly(c,'#c6c7ae',[4,10,5,8,11,5,17,7,20,11,18,15,13,18,6,16]);poly(c,'#3b6474',[5,10,12,9,19,11,17,15,12,16,6,14]);line(c,'#9ed0c0',6,11,11,10);line(c,brass,12,9,12,17,2);box(c,'#ede0b0',12,10,1,2);line(c,'#748a8b',5,7,10,4)
  }else if(id==='c3-boots'){
    for(const [x,y] of [[3,3],[13,5]]){poly(c,edge,[x,y,x+6,y,x+6,y+10,x+9,y+13,x+8,y+17,x-1,y+17,x-1,y+12]);poly(c,'#657e91',[x+1,y+2,x+4,y+2,x+4,y+11,x+7,y+14,x+6,y+15,x+1,y+15]);line(c,silver,x+1,y+5,x+4,y+5);line(c,silver,x+1,y+8,x+4,y+8);box(c,brass,x,y+14,7,1);box(c,'#bfc8bf',x+1,y+17,1,1);box(c,'#bfc8bf',x+5,y+17,1,1)}
  }else if(id==='c4-boots'){
    for(const [x,y] of [[2,4],[12,2]]){poly(c,edge,[x,y,x+7,y,x+6,y+11,x+10,y+15,x+8,y+18,x,y+18,x-1,y+13]);poly(c,'#749e98',[x+2,y+2,x+5,y+2,x+4,y+12,x+8,y+15,x+7,y+16,x+1,y+16,x+1,y+13]);line(c,'#d2d4b7',x+1,y+3,x+5,y+3,2);line(c,'#a6c9b5',x+2,y+5,x+2,y+11);line(c,'#a28c69',x+1,y+16,x+7,y+16)}
  }else if(id==='c3-gloves'){
    poly(c,edge,[3,21,3,14,1,9,3,6,6,8,6,3,9,2,11,5,13,3,16,4,17,11,19,9,22,11,20,16,15,21,14,23]);poly(c,'#778c9d',[5,20,5,13,3,9,4,8,8,12,8,4,9,5,10,12,13,11,14,5,15,7,15,14,19,12,20,12,18,16,13,20]);poly(c,'#b5b9aa',[4,18,13,18,14,21,5,22]);line(c,'#856b5c',5,19,12,20);box(c,'#d2d2b7',7,13,3,3);line(c,edge,8,13,9,15)
  }else{
    poly(c,edge,[4,8,10,2,18,4,22,12,19,20,11,23,3,18,1,12]);poly(c,brass,[5,9,10,5,17,6,19,12,17,18,11,20,5,16,4,12]);poly(c,edge,[8,10,13,8,16,12,14,17,9,16,7,12]);poly(c,'#b8d2bb',[10,3,17,5,17,11,13,13,8,10]);poly(c,'#37596e',[14,5,17,6,16,10,13,12,12,9]);line(c,snow,10,5,9,8);box(c,'#e4cda0',5,13,1,3)
  }
  return true
}

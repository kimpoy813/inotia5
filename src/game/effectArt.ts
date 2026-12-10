import { box, canvas, line, poly } from './pixelInk'
export const EFFECT_IDS=['slash','shadow','fire','holy','poison','arrow','shock','heal','shield','impact','blood','ice','teleport','roots'] as const
export type EffectId=typeof EFFECT_IDS[number]
export const SKILL_EFFECTS:Record<string,EffectId>={
  'knight-1':'slash','knight-2':'shield','knight-3':'shadow','knight-4':'blood','knight-5':'roots','knight-6':'shadow',
  'assassin-1':'slash','assassin-2':'shadow','assassin-3':'slash','assassin-4':'teleport','assassin-5':'poison','assassin-6':'slash',
  'warlock-1':'fire','warlock-2':'shadow','warlock-3':'heal','warlock-4':'shadow','warlock-5':'fire','warlock-6':'shock',
  'priest-1':'holy','priest-2':'heal','priest-3':'shield','priest-4':'holy','priest-5':'heal','priest-6':'holy',
  'ranger-1':'arrow','ranger-2':'roots','ranger-3':'arrow','ranger-4':'arrow','ranger-5':'teleport','ranger-6':'roots',
  'warrior-1':'slash','warrior-2':'impact','warrior-3':'shock','warrior-4':'slash','warrior-5':'shield','warrior-6':'shock',
}
const palettes:Record<EffectId,[string,string,string]>={
  slash:['#7f819d','#d0cad7','#fff0d0'],shadow:['#51465f','#9c86b9','#ded1e5'],fire:['#a95849','#e49a60','#ffe0a0'],holy:['#b19265','#edd699','#fff7d6'],
  poison:['#4e6d64','#92b785','#d7df9c'],arrow:['#806449','#b9b0a0','#e2e4c3'],shock:['#697c96','#b1cbd3','#f1e8d4'],heal:['#537a6f','#98c4a1','#e5e9b5'],
  shield:['#6d7f96','#b9c5cc','#f2d9a0'],impact:['#947066','#dab691','#fff0be'],blood:['#7c384a','#ba6278','#e9ad9e'],ice:['#537988','#8ebdcb','#dcf2e4'],
  teleport:['#695478','#b2a1cb','#e5d3da'],roots:['#4e6959','#92a27a','#d8ce9e'],
}
/** Cosmetic strips. Their footprint never defines the authoritative telegraph or hit area. */
export function effectAtlas(id:EffectId){
  const {a,c}=canvas(512,64),[dark,mid,light]=palettes[id]
  for(let f=0;f<8;f++){
    c.save();c.translate(f*64+32,32)
    const travel=f/7,k=1-travel,r=9+travel*19
    if(id==='slash'){
      const points:number[]=[]
      for(let i=0;i<12;i++){const ang=-1.3+i*.22+travel*.7;points.push(Math.round(Math.cos(ang)*r),Math.round(Math.sin(ang)*r))}
      for(let i=11;i>=0;i--){const ang=-1.3+i*.22+travel*.7;points.push(Math.round(Math.cos(ang)*(r-2-5*k)),Math.round(Math.sin(ang)*(r-2-5*k)))}
      poly(c,mid,points);line(c,light,r-1,-4,r-2,5,2)
    }else if(id==='arrow'){
      const x=-12+f*3;line(c,dark,x-14,1,x+12,1,3);line(c,mid,x-13,0,x+12,0)
      poly(c,light,[x+13,0,x+7,-4,x+8,0,x+7,4]);line(c,mid,x-11,0,x-15,-4);line(c,light,x-9,0,x-13,4)
    }else if(id==='shield'){
      const w=11+Math.floor(f/3);poly(c,dark,[-w,-17,0,-22,w,-17,w-2,3,0,14,-w+2,3]);poly(c,mid,[-w+2,-16,0,-20,w-2,-16,w-4,2,0,11,-w+4,2]);poly(c,'#263743',[-w+4,-15,0,-17,w-4,-15,w-6,1,0,8,-w+6,1]);line(c,light,-8,-15,0,-18,2)
    }else if(id==='heal'||id==='holy'){
      const y=8-f*3;box(c,dark,-3,y-15,7,23);box(c,mid,-2,y-14,5,21);box(c,mid,-10,y-8,21,5);box(c,light,-1,y-13,2,19);box(c,light,-9,y-7,19,2)
    }else if(id==='roots'){
      for(let i=0;i<5;i++){const x=-22+i*10,bend=x*.5;line(c,dark,x,15,bend,5-f*3,4);line(c,mid,x,14,bend,6-f*3,2);line(c,light,bend,6-f*3,bend+4,1-f*2)}
    }else if(id==='fire'){
      for(let i=0;i<4;i++){const x=-13+i*8,y=7-((f+i)%4)*4;poly(c,dark,[x-6,y+7,x-5,y-3,x,y-14-f%3,x+2,y-5,x+6,y+2,x+2,y+8]);poly(c,mid,[x-3,y+6,x-2,y-3,x,y-9,x+3,y+1,x+1,y+7]);poly(c,light,[x-1,y+5,x,y-2,x+2,y+4])}
    }else if(id==='ice'){
      for(let i=0;i<4;i++){const x=-17+i*11,y=10-f;poly(c,dark,[x-5,y,x-3,y-10,x,y-18-i%2*5,x+5,y-7,x+2,y+2]);poly(c,mid,[x-3,y-1,x,y-16-i%2*5,x+2,y-7,x,y]);line(c,light,x,y-13,x,y-3)}
    }else if(id==='blood'||id==='poison'){
      for(let i=0;i<6;i++){const ang=i*2.4,x=Math.cos(ang)*r,y=Math.sin(ang)*r*.6+f;poly(c,dark,[x,y-5,x+3,y,x+2,y+4,x-2,y+4,x-3,y]);box(c,mid,x-1,y,2,3);box(c,light,x-1,y,1,1)}
    }else{
      for(let i=0;i<8;i++){
        const ang=i*Math.PI/4+f*.14,x=Math.cos(ang)*r,y=Math.sin(ang)*r*.65
        if(id==='shadow'||id==='teleport'){poly(c,dark,[x-4,y+5,x-3,y-4,x+2,y-8,x+4,y-1,x+1,y+5]);line(c,mid,x-1,y+1,x+1,y-5);box(c,light,x,y-4,1,2)}
        else {line(c,dark,x*.45,y*.45,x,y,3);line(c,mid,x*.55,y*.55,x,y);box(c,light,x,y,2,2)}
      }
    }
    // Sparse pixel splinters, with an upper-left highlight. Never more than eight per cell.
    for(let i=0;i<8;i++){
      const ang=i*2.4+f*.12,x=Math.round(Math.cos(ang)*(r+3)),y=Math.round(Math.sin(ang)*(r+2))
      if(Math.abs(x)<31&&Math.abs(y)<31)box(c,i%3?mid:light,x,y,1+(i%4===0?1:0),1)
    }
    c.restore()
  }
  return a
}

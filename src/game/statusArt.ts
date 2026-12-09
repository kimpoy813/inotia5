import type { GlyphId, StatusId } from './types'
import { iconTexture } from './iconArt'
import { box, canvas, line, poly } from './pixelInk'

export const STATUS_ART:Record<StatusId,{name:string;glyph:GlyphId;color:string}>={
  poison:{name:'Poisoned',glyph:'bottle',color:'#a8bf72'},burn:{name:'Burning',glyph:'flame',color:'#e79a65'},
  bleed:{name:'Bleeding',glyph:'sword',color:'#d07b83'},stun:{name:'Stunned',glyph:'sparkle',color:'#e8c985'},
  slow:{name:'Slowed',glyph:'boots',color:'#97bfd2'},silence:{name:'Silenced',glyph:'bell',color:'#b0a0c5'},
  sunder:{name:'Sundered',glyph:'shield',color:'#c0917a'},might:{name:'Inspired',glyph:'blades',color:'#e9b984'},
  regen:{name:'Renewal',glyph:'leaf',color:'#a8c5a0'},shield:{name:'Guarded',glyph:'shield',color:'#b9d6df'},
  root:{name:'Rooted',glyph:'roots',color:'#a1b68a'},veil:{name:'Veiled',glyph:'ghost',color:'#c3b0df'},
}
const cache=new Map<StatusId,HTMLCanvasElement>()
/** Twelve native-size status badges; shape and text both carry meaning, never color alone. */
export function statusTexture(id:StatusId){
  const existing=cache.get(id);if(existing)return existing
  const {a,c}=canvas(24,24),art=STATUS_ART[id]
  c.drawImage(iconTexture(art.glyph,art.color),0,0)
  if(id==='poison'){
    box(c,'#222632',8,11,8,5);box(c,'#d6e2b3',9,12,2,2);box(c,'#d6e2b3',13,12,2,2);box(c,'#d6e2b3',11,15,2,2)
  }else if(id==='bleed'){
    poly(c,'#682f40',[15,12,11,18,12,22,16,23,19,20,18,17]);poly(c,'#e09b91',[15,15,13,19,14,21,16,20]);
  }else if(id==='silence'||id==='sunder'){
    line(c,'#171923',5,21,20,4,3);line(c,art.color,5,21,20,4)
  }else if(id==='slow'){
    line(c,'#d4e5e8',17,1,17,10);line(c,'#d4e5e8',13,3,21,8);line(c,'#d4e5e8',13,8,21,3)
  }else if(id==='regen'){
    box(c,'#171923',15,13,9,10);box(c,'#dfedc5',18,14,2,8);box(c,'#dfedc5',15,17,8,2)
  }else if(id==='stun'){
    line(c,'#d0aa6d',3,20,10,22);line(c,'#d0aa6d',14,22,21,20)
  }else if(id==='might'){
    poly(c,'#f4d89e',[12,1,6,7,9,7,9,11,15,11,15,7,18,7])
  }
  cache.set(id,a);return a
}

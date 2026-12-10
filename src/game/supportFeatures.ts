import { box, canvas, line, oval, poly } from './pixelInk'

/** Two bespoke workstations, using the same bottom-centred seven-pixel world
 * anchor as existing features. These images do not add collision geometry. */
export function supportFeature(type:string){
  if(type!=='payCounter'&&type!=='rakingBench')return undefined
  const {a,c}=canvas(type==='payCounter'?48:56,48)
  c.translate(a.width/2,41)
  const edge='#242c39',wood='#566477',pale='#d5ccab',brass='#ad8960'
  oval(c,'#15222ba0',0,1,a.width/2-3,4)
  for(const x of [-17,13]){
    poly(c,edge,[x,-12,x+5,-12,x+5,1,x+2,3,x,2]);box(c,wood,x+1,-11,3,12);box(c,'#99a5a1',x+1,-10,1,9)
  }
  poly(c,edge,[-23,-15,-17,-22,17,-22,23,-15,21,-9,-21,-9])
  poly(c,'#8b8b7e',[-21,-15,-16,-20,16,-20,21,-15,19,-12,-19,-12])
  line(c,'#c2b79b',-19,-15,19,-15);box(c,'#454d5f',-20,-11,40,2)
  if(type==='payCounter'){
    // Hand crank, paired roll, and six retained tally tabs.
    poly(c,edge,[-13,-17,-14,-32,-9,-36,10,-36,14,-32,13,-17])
    poly(c,'#6d8492',[-11,-18,-12,-31,-8,-34,9,-34,12,-31,11,-18])
    box(c,'#2c3c4d',-8,-31,17,8);box(c,pale,-7,-30,15,5)
    for(let i=0;i<6;i++)box(c,i===5?'#a65e55':'#65737b',-6+i*2,-29,1,3)
    line(c,'#b7c3b7',-10,-32,9,-32);line(c,'#3c5266',10,-30,10,-19)
    poly(c,'#cec4a5',[-8,-23,7,-23,8,-16,4,-13,-9,-14]);line(c,'#898779',-6,-21,4,-21);line(c,'#898779',-6,-18,1,-18)
    oval(c,edge,13,-25,4,5);oval(c,brass,13,-25,3,4);line(c,edge,15,-25,19,-28,3);line(c,brass,15,-25,19,-28);box(c,'#ddc89d',19,-30,3,4)
    box(c,'#9b7758',-15,-17,4,5);box(c,'#d0ae80',-15,-17,3,1)
    poly(c,'#4b4655',[-5,-8,8,-8,9,-3,-7,-3]);box(c,'#c4b697',-4,-7,10,3);line(c,'#74695c',-3,-6,4,-6)
  }else{
    // A physically separate cool side shutter and a capped focusing lens.
    poly(c,edge,[-15,-20,0,-24,12,-19,8,-11,-11,-11])
    poly(c,pale,[-13,-19,0,-22,9,-18,6,-13,-10,-13])
    line(c,'#878d80',-8,-18,2,-19);line(c,'#878d80',-7,-16,4,-17);line(c,'#b5ad91',-5,-14,2,-15)
    line(c,edge,13,-18,15,-32,5);line(c,brass,14,-18,16,-31,2)
    poly(c,edge,[10,-29,12,-36,20,-38,25,-33,23,-27,17,-24])
    poly(c,'#789995',[12,-29,14,-34,20,-35,23,-32,21,-28,17,-27]);poly(c,'#304b60',[14,-30,16,-33,21,-32,19,-28,16,-28]);line(c,'#b5c2a3',14,-34,19,-35)
    line(c,'#ab8060',16,-28,21,-31,2)
    poly(c,edge,[-24,-17,-24,-35,-17,-38,-13,-34,-13,-20])
    poly(c,'#6f8d94',[-22,-18,-22,-34,-18,-35,-15,-33,-15,-21])
    for(let y=-32;y<-20;y+=3){line(c,'#c7d5bf',-21,y,-16,y-1);line(c,'#3a586b',-21,y+1,-16,y)}
    line(c,'#dcc69b',-23,-18,-14,-20);box(c,brass,-18,-36,2,1)
    // The thin side-light marks are painted reflections, not a bloom effect.
    line(c,'#c6d5ba',-12,-18,-8,-19);line(c,'#bdcbb3',-11,-15,-6,-16)
  }
  return a
}

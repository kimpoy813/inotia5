import { supplyItem } from './supportArt'
import { siegeItem } from './siegeArt'
import { memoryItem } from './memoryArt'
import { ITEMS } from '../data/items'
import { SKILLS } from '../data/classes'
import { iconTexture } from './iconArt'
import { box, canvas, line, poly } from './pixelInk'

const material:Record<string,string>={
  iron:'#9b96b6',daggers:'#c0b5bc',staff:'#b77d65',scepter:'#dec391',bow:'#9eaa78',blade:'#c3ced0',edge:'#a3d2df',
  'spire-weapon':'#92b695',buckler:'#a5aead',focus:'#a0bad1',cowl:'#9c8ca7',coat:'#ac8c6a',brigandine:'#839aad',wraps:'#bc9e79',boots:'#987554',
  pendant:'#dcad68',ring:'#b7977f',onyx:'#b09bd0',crest:'#d6ad71',sigil:'#bfa4dd',hp:'#d16d7c',mp:'#76b5d6',cleanse:'#dbceaa',herb:'#92b697',ore:'#9caab8',essence:'#bea2d4',
  dispatch:'#d2b88b',shard:'#bea3e1','bell-key':'#c2ab83','archive-bronze':'#bba078',rainmantle:'#839eb5',bellarm:'#d4b78d','letters-ring':'#be9a83',oathweave:'#a9c6bd',dawnseal:'#ebc789',cipherheart:'#c4b0de',
}
/** Source for the ID-specific shipped icons; glyph renderer remains the unknown-ID fallback. */
export function itemIconTexture(id:string){
  const item=ITEMS[id],{a,c}=canvas(24,24)
  if(!item)return a
  if(supplyItem(c,id)||siegeItem(c,id)||memoryItem(c,id))return a
  c.drawImage(iconTexture(item.icon,material[id]??'#b7a58d',false),0,0)
  if(id==='edge'||id==='bellarm'){
    const glow=id==='edge'?'#d8ecda':'#e8d4a2';line(c,glow,12,11,16,7);box(c,'#425c68',14,9,1,2);box(c,glow,10,12,2,2)
  }
  if(id==='spire-weapon'){
    c.clearRect(0,0,24,24);line(c,'#233a3d',6,21,16,3,5);line(c,'#778b65',6,20,16,3,3);line(c,'#c4ce97',6,19,16,3)
    line(c,'#6c8c6b',11,12,4,8,2);line(c,'#789a76',14,7,20,10,2);poly(c,'#c5dcb1',[11,8,14,3,17,7,14,11]);box(c,'#f0e4af',14,6,1,3)
  }
  if(['pendant','onyx','crest','sigil','letters-ring','dawnseal','cipherheart'].includes(id)){
    const centers:Record<string,string>={pendant:'#ffe4a2',onyx:'#332541',crest:'#a7686c',sigil:'#d9d3f0','letters-ring':'#b8d2c4',dawnseal:'#fff0be',cipherheart:'#cbe4dd'}
    poly(c,'#342c42',[12,7,16,11,12,17,8,12]);poly(c,centers[id],[12,8,15,11,12,15,9,12]);box(c,'#e9d8b6',11,9,1,2)
  }
  if(id==='dispatch'){box(c,'#8d3d51',14,13,5,5);box(c,'#c99478',15,14,3,1);box(c,'#edc69b',16,15,1,2)}
  if(id==='rainmantle'){line(c,'#d1c6ab',8,6,10,17);line(c,'#334963',15,6,16,18);box(c,'#cfa86b',11,9,2,2)}
  if(id==='oathweave'){line(c,'#d0e0c7',7,12,13,17,2);line(c,'#b37d87',8,14,12,18)}
  if(id==='buckler'){box(c,'#e6d2a8',10,8,2,7);box(c,'#857485',10,12,2,2)}
  if(id==='covenant-key'||id==='sealed-writ'){
    c.clearRect(0,0,24,24)
    poly(c,'#272936',[4,3,17,3,20,6,18,21,5,20,3,17]);poly(c,'#c6bd9e',[5,4,16,4,18,6,17,19,6,18,5,16])
    line(c,'#f1ddac',6,5,15,5);line(c,'#837b70',7,8,15,8);line(c,'#837b70',7,10,12,10);line(c,'#968d77',7,13,11,13)
    box(c,id==='sealed-writ'?'#4c707e':'#92495e',13,12,6,7);box(c,id==='sealed-writ'?'#c5d7d0':'#e4b59a',14,13,3,2)
    if(id==='covenant-key'){line(c,'#2d2c3b',14,12,16,15);line(c,'#2d2c3b',16,15,14,18)}
    else {line(c,'#e2c99b',13,16,18,16);line(c,'#b28b63',12,19,20,19)}
  }
  if(id==='oathsteel'){
    c.clearRect(0,0,24,24);poly(c,'#222836',[3,21,8,14,16,4,22,2,20,9,11,17,6,23]);poly(c,'#8097a8',[7,16,16,6,20,4,18,9,10,17]);line(c,'#e9debd',10,14,19,5)
    line(c,'#b49573',5,12,13,20,3);line(c,'#e1c59a',5,12,12,19);line(c,'#6f4155',4,21,8,17,3);box(c,'#d4c0a0',3,21,2,1)
  }
  if(id==='hearthpin'){
    c.clearRect(0,0,24,24);poly(c,'#252b37',[3,19,3,8,8,3,17,3,21,8,21,20]);poly(c,'#8f9fa8',[5,18,5,9,9,5,16,5,19,9,19,18]);box(c,'#34434b',8,9,8,9)
    line(c,'#e7d4ac',6,8,9,5);box(c,'#d4c09c',5,12,2,3);box(c,'#d4c09c',17,12,2,3);poly(c,'#d6a17a',[10,17,9,14,12,11,14,15,13,17]);box(c,'#ffde99',11,15,2,2)
  }
  if(id==='free-witness'){
    c.clearRect(0,0,24,24);poly(c,'#252835',[5,4,16,3,21,9,21,16,16,22,7,21,2,16,2,10]);poly(c,'#baa27c',[6,6,15,5,19,10,19,15,15,20,8,19,4,15,4,11]);poly(c,'#313340',[8,8,14,7,17,11,17,14,14,17,9,17,6,14,6,11])
    line(c,'#f2d6a2',5,10,7,7);box(c,'#4c4550',7,5,1,3);box(c,'#4c4550',11,4,1,3);box(c,'#4c4550',15,5,1,3)
  }
  if(id==='recall-docket'){
    // A charcoal carbon roll, three destination redactions and its copper counterseal.
    c.clearRect(0,0,24,24);poly(c,'#252a34',[4,2,18,2,21,5,19,21,5,23,2,18]);poly(c,'#6b6970',[5,3,17,3,19,5,17,20,6,21,4,17]);poly(c,'#b8b2a2',[7,5,17,4,16,18,7,20]);line(c,'#e4d5b6',7,5,17,4);line(c,'#333640',8,8,15,7,2);line(c,'#333640',8,11,15,10,2);line(c,'#333640',8,14,13,13,2);box(c,'#92624c',14,15,6,6);box(c,'#d9b18a',15,16,3,2);line(c,'#50404b',16,19,19,17);line(c,'#aaa49b',3,4,5,19,2)
  }
  if(id==='handover-book'){
    // A sewn teal shift book, open correction slip and second pencil, not another seal.
    c.clearRect(0,0,24,24);poly(c,'#26313c',[3,4,16,2,20,5,20,20,7,23,3,20]);poly(c,'#547d77',[4,5,15,4,18,6,18,19,7,21,4,19]);poly(c,'#cfcaad',[7,6,16,5,16,18,8,19]);line(c,'#ece2bd',8,7,15,6);line(c,'#6e7c79',9,10,14,9);line(c,'#6e7c79',9,13,14,12);line(c,'#b68370',9,16,14,15);line(c,'#a9b49d',5,6,6,19);box(c,'#dad0ac',3,9,3,1);box(c,'#dad0ac',3,15,3,1);line(c,'#314455',18,4,21,18,3);line(c,'#d4aa69',18,4,21,18);box(c,'#ede1bd',20,19,2,2)
  }
  if(id==='channel-docket'){
    c.clearRect(0,0,24,24);poly(c,'#253140',[3,4,16,2,21,6,20,20,6,23,2,18]);poly(c,'#6c8d88',[4,5,15,4,19,7,18,18,6,21,4,17]);poly(c,'#cdbf96',[7,5,15,4,18,7,17,17,8,19]);line(c,'#efe0b0',8,6,14,5);line(c,'#546d72',9,9,15,8);line(c,'#b37c71',9,12,15,10);line(c,'#546d72',9,14,14,13);box(c,'#d2b17c',3,15,5,3);box(c,'#42465c',16,5,3,4)
  }
  if(id==='release-edge'){
    c.clearRect(0,0,24,24);poly(c,'#293442',[5,21,7,14,16,3,22,2,21,9,11,17,8,22]);poly(c,'#84bbb5',[8,14,17,5,20,4,19,9,11,15]);poly(c,'#dce3bb',[9,13,17,5,20,4,15,10]);line(c,'#477b86',13,12,18,8);line(c,'#ae8a58',5,11,13,19,3);line(c,'#f1d29a',5,11,8,13);line(c,'#f1d29a',11,16,13,18);line(c,'#4e5968',4,22,8,18,3);box(c,'#d9bf87',4,21,2,1)
  }
  if(id==='handlamp'){
    c.clearRect(0,0,24,24);poly(c,'#26313d',[6,8,6,5,9,2,15,2,18,5,18,8,20,10,18,21,6,21,4,10]);poly(c,'#b39b6d',[7,7,7,5,10,3,14,3,17,5,17,7,15,6,14,5,10,5,9,7]);poly(c,'#566d72',[6,11,18,11,16,20,8,20]);poly(c,'#e5bd72',[8,12,16,12,14,18,10,18]);poly(c,'#fff0ac',[11,17,11,13,13,10,14,15,13,17]);line(c,'#e6c28b',6,10,18,10,2);line(c,'#b2956a',7,21,17,21);line(c,'#233d4d',9,12,10,19);line(c,'#233d4d',15,12,14,19)
  }
  if(id==='open-hand'){
    c.clearRect(0,0,24,24);poly(c,'#283645',[6,22,5,14,2,10,3,7,7,10,7,4,9,3,11,5,12,2,14,3,15,6,17,4,19,5,19,12,21,11,22,14,17,20,16,23]);poly(c,'#769c95',[7,21,7,14,4,10,5,9,9,12,9,5,10,6,11,12,13,11,13,4,14,6,15,12,17,12,18,6,18,14,20,13,20,15,15,20,15,21]);line(c,'#c3ccb0',8,14,13,17);poly(c,'#d7c49b',[6,18,15,18,16,21,7,22]);line(c,'#7e785f',8,20,13,20);box(c,'#efddaa',7,19,2,1)
  }
  if(id==='wardglass'){
    c.clearRect(0,0,24,24);poly(c,'#29333f',[12,1,21,7,22,15,16,22,7,22,1,15,3,7]);poly(c,'#baaa7e',[12,3,19,8,20,14,15,20,8,20,3,14,5,8]);poly(c,'#527986',[12,5,17,9,18,14,14,18,9,18,5,13,7,9]);poly(c,'#a9d6c3',[11,6,11,11,6,13,7,9]);poly(c,'#779da2',[13,7,17,10,17,13,12,12]);poly(c,'#bdd0af',[11,13,16,15,13,18,9,17,6,14]);line(c,'#e3d4a5',4,11,7,7);line(c,'#4b606f',12,5,12,12);line(c,'#4b606f',12,12,5,14);line(c,'#4b606f',12,12,17,16);box(c,'#ead5a0',11,11,2,2)
  }
  return a
}
export function skillIconTexture(id:string){
  const s=SKILLS[id],{a,c}=canvas(24,24);if(!s)return a
  c.drawImage(iconTexture(s.icon,s.color,true),0,0)
  // Class-specific marks belong to the illustration, not the rarity/slot frame.
  if(s.owner==='assassin'&&s.kind==='strike'){line(c,'#f4d5b7',17,3,21,8);line(c,'#b16e8a',18,3,22,8)}
  if(s.id==='warlock-5'){poly(c,'#edb073',[6,4,9,10,7,14,4,10]);poly(c,'#ffdeb2',[7,7,8,10,6,12]);line(c,'#9d647c',15,3,13,7)}
  if(s.id==='ranger-4'){for(let i=0;i<3;i++){line(c,'#ddd0a4',6+i*5,4,3+i*5,12);poly(c,'#b4ca99',[3+i*5,10,5+i*5,11,2+i*5,14])}}
  if(s.id==='priest-5'){line(c,'#f6e0ac',5,18,18,18);line(c,'#a8cdad',6,19,17,19)}
  if(s.id==='warrior-5'){line(c,'#e9ce9f',5,6,5,15,2);line(c,'#a8bdce',18,6,18,15,2)}
  return a
}

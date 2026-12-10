import type { EnemyId } from './enemies'
import type { Point, RegionId } from '../game/types'
export const TILE = 16
export type Ground = 'grass' | 'path' | 'stone' | 'water' | 'bridge' | 'moss' | 'wall' | 'slate' | 'snow' | 'abyss' | 'cobbles' | 'marble' | 'grate'
export type Decor = 'pine' | 'oak' | 'rock' | 'house' | 'fence' | 'bush' | 'lamp' | 'well' | 'column' | 'arch' | 'crystal' | 'banner' | 'crate' | 'lily' | 'wardhall' | 'balcony' | 'stall' | 'skiff' | 'shelf' | 'bell' | 'organ' | 'lift' | 'oathhall' | 'wrappedbell' | 'trainingrack' | 'brazier' | 'hospice' | 'glassspire' | 'vesselbed' | 'lensbench'
export type Prop = Point & { kind: Decor; variant: number; solid?: boolean }
export type Feature = Point & { id: string; name: string; kind: 'npc' | 'exit' | 'loot' | 'shrine' | 'inspect' | 'rune' | 'chest'; to?: { region: RegionId; x: number; y: number }; needs?: string; item?: string; qty?:number; palette?: number; entry?: 'hidden' | 'warned'; icon?: string; when?:{flag:string;is:string} }
export type Spawn = Point & { id: EnemyId; key: string; entry?: 'hidden' | 'warned'; needs?:string; when?:{flag:string;is:string} }
export type MapDef = { id: RegionId; name: string; sub: string; w: number; h: number; seed: number; tiles: Ground[]; blocked: boolean[]; props: Prop[]; features: Feature[]; spawns: Spawn[] }
export const coord = (x: number, y: number): Point => ({ x: Math.round((x + .5) * TILE), y: Math.round((y + .5) * TILE) })
export const VILLAGE_START = coord(18, 22)
export const random = (seed: number) => () => { seed = (Math.imul(1664525,seed) + 1013904223) >>> 0; return seed / 4294967296 }
function build(id: RegionId, name: string, sub: string, w: number, h: number, seed: number, ground: Ground) {
  const m: MapDef = { id, name, sub, w, h, seed, tiles: Array<Ground>(w*h).fill(ground), blocked: Array<boolean>(w*h).fill(false), props:[], features:[], spawns:[] }
  const tile = (x: number,y: number,g: Ground) => { if (x>=0 && x<w && y>=0 && y<h) m.tiles[y*w+x] = g }
  const rect = (x: number,y: number,ww: number,hh: number,g: Ground) => { for(let j=y;j<y+hh;j++) for(let i=x;i<x+ww;i++) tile(i,j,g) }
  const ellipse = (x: number,y: number,rx: number,ry: number,g: Ground) => {
    for(let j=Math.floor(y-ry);j<=y+ry;j++) for(let i=Math.floor(x-rx);i<=x+rx;i++) if (((i-x)/rx)**2+((j-y)/ry)**2 < 1 + .11*Math.sin(i*.91+j*1.8)) tile(i,j,g)
  }
  const road = (points: number[][], radius: number, g: Ground = 'path') => {
    for(let i=1;i<points.length;i++) { const [ax,ay]=points[i-1], [bx,by]=points[i]; const n=Math.ceil(Math.hypot(bx-ax,by-ay)*1.6)
      for (let j=0;j<=n;j++) ellipse(ax+(bx-ax)*j/n,ay+(by-ay)*j/n,radius,radius*.8,g)
    }
  }
  const prop = (kind: Decor, x: number, y: number, variant=0, solid=false) => { m.props.push({kind,...coord(x,y),variant,solid}); if(solid) {
    const xr = kind==='wardhall'||kind==='oathhall'||kind==='hospice'?3:kind==='house'||kind==='balcony'?2:kind==='well'||kind==='shelf'||kind==='organ'?1:0, ya = kind==='wardhall'?4:kind==='oathhall'||kind==='hospice'?2:kind==='house'||kind==='balcony'?2:kind==='well'?1:0
    for(let j=Math.floor(y)-ya;j<=Math.floor(y);j++) for (let i=Math.floor(x)-xr;i<=Math.floor(x)+xr;i++) if(i>0&&i<w&&j>0&&j<h) m.blocked[j*w+i]=true
  } }
  const feature = (id: string,name: string,kind: Feature['kind'],x: number,y: number, extra: Partial<Feature>={}) => { m.features.push({id,name,kind,...coord(x,y),...extra}) }
  const exit = (id:string,name:string,x:number,y:number,region:RegionId,tx:number,ty:number,needs?:string) => feature(id,name,'exit',x,y,{to:{region,...coord(tx,ty)},needs})
  const spawn = (id: EnemyId, points: number[][], entry?:Spawn['entry']) => points.forEach(([x,y]) => m.spawns.push({id,key:`${m.id}-${m.spawns.length}`,...coord(x,y),entry}))
  const flora = (amount:number, allow:(x:number,y:number)=>boolean, pines=.65) => {
    const rng=random(seed*129)
    for(let i=0;i<amount*5 && amount>0;i++) { const x=1+Math.floor(rng()*(w-2)), y=1+Math.floor(rng()*(h-2));
      if(!allow(x,y)||!['grass','moss','snow'].includes(m.tiles[y*w+x])||m.blocked[y*w+x]) continue
      if(m.props.some(p=>Math.hypot(p.x-coord(x,y).x,p.y-coord(x,y).y)<28)) continue
      if(m.features.some(f=>Math.hypot(f.x-coord(x,y).x,f.y-coord(x,y).y)<35)) continue
      if(m.spawns.some(e=>Math.hypot(e.x-coord(x,y).x,e.y-coord(x,y).y)<28)) continue
      const t=rng(), v=Math.floor(rng()*4)
      prop(t<.78?(rng()<pines?'pine':'oak'):t<.90?'bush':'rock',x,y,v,t<.78 || t>=.90); amount--
    }
  }
  const finish = () => { m.props.sort((a,b)=>a.y-b.y); return m }
  return { m, tile, rect, ellipse, road, prop, feature, exit, spawn, flora, finish }
}
const village = (()=>{
  const { m,tile,rect,ellipse,road,prop,feature,exit,spawn,flora,finish }=build('village','Lumenford Village','The last light of the frontier',58,39,41,'grass')
  ellipse(21,20,16,12,'grass');
  for(let y=0;y<m.h;y++) {const x=39+Math.round(Math.sin(y*.24)*1.8);for(let i=-1;i<=2;i++)tile(x+i,y,'water')}
  road([[4,22],[12,22],[17,21],[27,22],[35,22],[52,22],[55,22]],2.45,'stone')
  road([[20,5],[21,15],[21,24],[21,31],[16,34]],1.65,'path')
  road([[8,11],[12,15],[12,22],[11,29]],1.35)
  road([[25,15],[31,13],[34,14],[35,22],[33,29],[27,32]],1.3)
  for(let y=0;y<m.h;y++) {const x=39+Math.round(Math.sin(y*.24)*1.8);for(let i=-1;i<=2;i++)tile(x+i,y,y>=20&&y<=23?'bridge':'water')}
  ellipse(21,20,8.25,4.8,'stone'); rect(48,21,7,3,'path')
  ;[[11,12,0],[21,10,1],[30,12,2],[13,29,2],[25,30,0],[33,29,1],[47,15,1]].forEach(([x,y,v])=>prop('house',x,y,v,true))
  ;[[10,18],[14,20],[20,16],[27,20],[31,23],[35,20],[44,20],[52,21],[21,28],[10,30]].forEach(([x,y],i)=>prop('lamp',x,y,i%2))
  ;[[15,12],[16,12],[26,12],[27,12],[31,29],[30,29],[29,29],[10,28],[9,28]].forEach(([x,y],i)=>prop('fence',x,y,i%3,true))
  prop('well',24,23,0,true);prop('banner',21,19,0);prop('banner',50,19,1)
  prop('crate',31,20,0);prop('crate',32,20,1);prop('oak',15,17,2,true);prop('oak',29,25,0,true)
  feature('tarek','Captain Tarek','npc',22,18,{palette:0}); feature('lyra','Lyra','npc',11,16,{palette:1}); feature('corin','Corin · Merchant','npc',30,21,{palette:2})
  feature('mara','Mara · Blacksmith','npc',31,14,{palette:3}); feature('bess','Bess · Lampkeeper','npc',13,24,{palette:2}); feature('ellan','Ellan','npc',19,28,{palette:4})
  feature('echo-bellrope','Weathered Bellrope','inspect',25,17,{icon:'echo'});
  feature('vigil','Wayside Shrine','shrine',20,23); feature('cache-village','Abandoned Footlocker','chest',8,29,{item:'ring'})
  exit('to-road','Whisperpine Road',54,22,'road',5,22,'q1'); exit('to-pass','Ashen Pass',51,32,'pass',6,17,'q10')
  spawn('omen',[[16,20]]); flora(157,(x,y)=>x<8||x>34||y<8||y>30||((x<16||x>27)&&y!==18),.49)
  return finish()
})()
const road = (()=>{
  const {ellipse,road,prop,feature,exit,spawn,flora,finish}=build('road','Whisperpine Road','The wind carries unfamiliar names',66,41,82,'grass')
  ellipse(31,11,10,7,'water'); ellipse(43,31,10,6,'moss'); ellipse(17,31,7,6,'moss'); ellipse(54,13,7,6,'moss')
  road([[3,22],[14,22],[22,20],[31,22],[38,22],[50,18],[62,16]],2.5)
  road([[14,23],[16,28],[20,30],[28,29],[31,23]],1.4);road([[38,22],[42,26],[47,27],[56,24],[59,19]],1.65)
  ellipse(17,29,4.7,3.8,'path'); ellipse(34,23,4.7,3.4,'path')
  ;[[7,20],[17,27],[26,22],[48,16],[59,15]].forEach(([x,y])=>prop('lamp',x,y))
  prop('rock',36,18,2,true);prop('crate',17,30,1);prop('banner',15,27,0);prop('column',42,28,1,true)
  feature('seris','Seris','npc',17,28,{palette:4});feature('road-shrine','Pilgrim’s Shrine','shrine',19,28)
  feature('veilstone','Fractured Waystone','inspect',43,28,{needs:'q4'});feature('cache-road','Smuggler’s Cache','chest',51,29,{item:'edge'})
  ;[[13,25],[24,24],[30,21],[47,23],[36,29]].forEach(([x,y],i)=>feature(`herb-${i}`,'Moonmint','loot',x,y,{item:'herb'}))
  ;[[22,27],[50,21],[51,27]].forEach(([x,y],i)=>feature(`ore-${i}`,'Pine-Iron Vein','loot',x,y,{item:'ore'}))
  exit('to-village','Lumenford Village',3,22,'village',51,22);exit('to-forest','Hollowwood Forest',62,16,'forest',5,25,'q4')
  spawn('slime',[[15,20],[21,22],[27,20],[32,25],[38,24]]);spawn('goblin',[[41,21],[52,16]]);spawn('bat',[[37,17],[52,24]]);spawn('bandit',[[47,28],[57,20]]);
  flora(220,(x,y)=>x<11||x>17||y<18||y>27);return finish()
})()
const forest = (()=>{
  const {ellipse,road,prop,feature,exit,spawn,flora,finish}=build('forest','Hollowwood Forest','Beneath a canopy that remembers',64,44,219,'moss')
  ellipse(22,13,9,5,'water');ellipse(42,21,5,5,'water');ellipse(31,35,9,4,'grass');ellipse(54,10,9,5,'grass')
  road([[3,25],[9,25],[16,27],[23,27],[30,24],[39,27],[48,24],[55,17],[61,13]],2.05)
  road([[28,25],[29,31],[38,32],[44,30],[51,25]],1.45);road([[30,24],[34,18],[37,15],[47,14],[55,17]],1.65)
  ellipse(22,28,5,3.8,'path');ellipse(41,31,5.5,3.7,'path');ellipse(56,16,5.6,4.2,'stone')
  ;[[13,23],[27,29],[36,16],[49,24]].forEach(([x,y])=>prop('lamp',x,y,1))
  prop('arch',60,13,1);prop('column',52,15,2,true);prop('column',57,18,1,true);prop('column',61,15,0,true);prop('crate',42,31);prop('banner',22,26,1)
  feature('guard','Wounded Sentinel','npc',20,29,{palette:0});feature('forest-shrine','Sentinel’s Shrine','shrine',23,29)
  feature('dispatch','Lost Dispatch','loot',42,30,{item:'dispatch',needs:'q6'});feature('ruin','Oath Gate','inspect',57,15,{needs:'q8'})
  feature('echo-sap','Amber Handprint','inspect',41,15,{icon:'echo'});
  feature('cache-forest','Overgrown Coffer','chest',37,14,{item:'onyx'});feature('ore-forest','Pine-Iron Vein','loot',39,33,{item:'ore'});feature('herb-forest','Moonmint','loot',18,28,{item:'herb'})
  exit('to-road','Whisperpine Road',3,25,'road',59,17);exit('to-spire','The Fallen Spire',60,13,'spire',6,23,'q8')
  spawn('wolf',[[11,25],[15,28],[26,24],[30,27],[37,26],[47,25]]);spawn('spider',[[31,32],[44,30],[46,14]]);spawn('wisp',[[36,18],[52,19]]);spawn('bandit',[[40,29]])
  flora(245,()=>true,.88);return finish()
})()
const spire = (()=>{
  const {m,rect,prop,feature,exit,spawn,finish}=build('spire','The Fallen Spire','The roots of the world are listening',68,42,581,'wall')
  ;[[3,18,12,11],[13,18,10,10],[13,9,6,11],[16,10,11,5],[23,8,15,8],[23,14,8,16],[15,25,9,9],[21,26,13,10],[27,18,10,9],[39,17,4,10],[42,8,12,26],[39,12,7,20]].forEach(([x,y,w,h])=>rect(x,y,w,h,'slate'))
  rect(25,21,12,3,'stone');rect(42,15,10,13,'stone');rect(45,13,5,2,'stone');rect(45,28,5,2,'stone');rect(37,20,2,5,'slate')
  for(let y=9;y<33;y++)for(let x=42;x<54;x++) if((x===42||x===53)&&(y<13||y>28))m.tiles[y*m.w+x]='abyss'
  ;[[6,18],[11,26],[20,24],[15,12],[26,16],[30,21],[34,23],[40,18],[40,27],[44,12],[50,12],[43,31],[51,31]].forEach(([x,y],i)=>prop(i%3===0?'crystal':'column',x,y,i%3,i%3!==0))
  prop('arch',37.5,19,2);prop('banner',32,19,2);prop('crystal',49,11,2);prop('crystal',47,31,0)
  rect(55,9,8,25,'abyss');prop('column',55,14,1,true);prop('column',55,31,1,true);prop('crystal',55,19,1);prop('crystal',58,26,2);prop('column',61,12,0,true);prop('column',61,32,1,true)
  feature('spire-shrine','Vestibule Shrine','shrine',8,24)
  feature('inscription','Weathered Inscription','inspect',16,20);feature('tide','Tide Rune','rune',34,12);feature('thorn','Thorn Rune','rune',27,32);feature('ember','Ember Rune','rune',14,12)
  feature('oath-door','Warden’s Threshold','inspect',35,22);feature('spire-treasure','Sealed Reliquary','chest',30,34,{item:'crest'})
  exit('to-forest','Hollowwood Forest',4,23,'forest',58,15);exit('spire-return','Return to Lumenford',47,29,'village',25,21,'boss-cleared')
  spawn('skeleton',[[12,21],[28,12],[25,31],[29,24]]);spawn('guardian',[[20,21],[29,27],[32,13]]);spawn('bat',[[17,25],[31,32]]);spawn('wisp',[[24,19]]);spawn('warden',[[48,20]])
  return finish()
})()
const pass = (()=>{
  const {ellipse,road,prop,feature,exit,spawn,flora,finish}=build('pass','Ashen Pass','The last watch before the capital',37,31,772,'snow')
  ellipse(14,9,6,5,'abyss');ellipse(27,22,6,7,'abyss');road([[3,17],[12,17],[18,14],[24,13],[29,9],[31,6]],2.25)
  prop('arch',31,7,2);prop('crystal',27,10,2);prop('rock',22,13,1,true);prop('banner',30,10,2)
  feature('horizon','Kingdom Overlook','inspect',31,9);feature('cache-pass','Wayfarer’s Gift','chest',28,13,{item:'sigil'});exit('to-village','Lumenford Village',4,17,'village',49,30)
  feature('veyra','Veyra','npc',29,9);feature('echo-ridge','A Watchman’s Locket','inspect',19,15,{icon:'echo'});feature('pass-shrine','Waywatch Shrine','shrine',10,17)
  exit('to-capital','Vesperhold · Lantern Ward',31,6,'capital',6,31,'q11')
  spawn('siltmaw',[[21,11]]);spawn('bellwing',[[25,12]]);flora(71,()=>true);return finish()
})()
const capital = (()=>{
  const {rect,ellipse,road,prop,feature,exit,finish}=build('capital','Vesperhold','The Lantern Ward · Capital of the Crown',57,40,937,'wall')
  rect(3,6,51,31,'cobbles'); rect(1,23,55,4,'water')
  rect(13,22,4,6,'stone');rect(33,22,5,6,'marble');rect(49,22,3,6,'stone')
  road([[4,31],[18,30],[35,30],[50,31]],2,'stone');road([[15,20],[26,18],[35,17],[49,16]],2,'stone')
  ellipse(31,18,9,3.8,'marble');rect(31,10,7,5,'stone');rect(47,12,6,5,'slate');rect(8,32,7,3,'slate')
  ellipse(8,17,4,3.5,'moss');ellipse(47,34,6,2.5,'moss');ellipse(25,9,4.6,2.2,'moss')
  ;[[8,12,0],[15,12,1],[22,13,2],[43,12,1],[7,28,2],[20,34,1],[31,35,0],[42,34,2],[52,35,0]].forEach(([x,y,v])=>prop('balcony',x,y,v,true))
  prop('wardhall',35,12,0,true);prop('organ',50,12,0,true);prop('lift',11,33,0);prop('arch',5,31,2)
  ;[[5,32],[11,29],[22,28],[27,33],[33,28],[38,28],[47,29],[12,20],[19,21],[24,16],[30,15],[37,16],[42,18],[51,19]].forEach(([x,y],i)=>prop('lamp',x,y,i%3))
  ;[[10,27,0],[27,25,1],[45,25,0]].forEach(([x,y,v])=>prop('skiff',x,y,v))
  ;[[24,33,1],[27,29,0],[39,31,2],[17,18,1],[44,20,0]].forEach(([x,y,v])=>prop('stall',x,y,v))
  ;[[8,17,1],[41,8,2],[52,31,0],[24,9,2],[46,33,1]].forEach(([x,y,v])=>prop('oak',x,y,v,true))
  prop('well',29,20,1,true);prop('banner',31,15,2);prop('banner',40,15,2);prop('crate',12,35,2)
  feature('city-shrine','Lantern Refuge','shrine',27,31);feature('mira','Mira','npc',19,30);feature('echo-door','Mira’s Doorframe','inspect',22,31,{icon:'echo'});
  feature('veyra-city','Veyra','npc',17,18,{needs:'q11'});feature('iona','Archivist Iona','npc',35,16)
  feature('census-stone','Census of the Living','inspect',25,19,{icon:'plaque'});feature('gatekeeper','Crown Gatekeeper','npc',47,16)
  feature('ren','Provisioner Ren','npc',40,30);feature('forge-city','Cinder & Nail','npc',11,19)
  exit('to-pass','Ashen Pass',4,31,'pass',30,7)
  feature('archive-steps','Archive · Public Stair','exit',50,15,{to:{region:'archive',...coord(48,34)},needs:'q12',entry:'warned'})
  feature('archive-culvert','Archive · Quiet Culvert','exit',11,34,{to:{region:'archive',...coord(9,34)},needs:'q12',entry:'hidden'})
  return finish()
})()
const archive = (()=>{
  const {rect,ellipse,prop,feature,exit,spawn,finish}=build('archive','The Drowned Archive','The names the water kept',56,41,757,'wall')
  rect(5,25,46,13,'slate');rect(5,31,46,5,'stone');rect(9,6,40,14,'slate');rect(15,10,30,5,'stone')
  rect(3,19,50,6,'water');rect(26,15,7,15,'marble');rect(26,20,7,3,'grate')
  ellipse(18,29,3.2,2.2,'water');ellipse(39,32,3.5,2.2,'water');ellipse(16,10,3.1,1.6,'water');ellipse(43,17,3,1.75,'water')
  prop('arch',29,25,2);prop('arch',29,18,2);prop('organ',32,10,1,true);prop('lift',45,8,1)
  ;[[7,29,1],[12,31,0],[20,32,2],[24,27,1],[36,27,0],[43,30,2],[48,29,1],[12,13,0],[19,8,1],[22,17,2],[38,8,0],[38,15,1]].forEach(([x,y,v])=>prop('shelf',x,y,v,true))
  ;[[10,28],[13,24],[22,27],[26,25],[32,25],[44,24],[47,36],[25,15],[33,15],[36,10],[44,11]].forEach(([x,y],i)=>prop('lamp',x,y,i%3))
  ;[[17,23],[22,19],[39,23],[48,20],[10,18],[24,10],[9,35]].forEach(([x,y],i)=>prop('crystal',x,y,i%3))
  feature('archive-shrine','Siltlight Shrine','shrine',29,34);feature('echo-letter','Dry Envelope','inspect',14,8,{icon:'echo'});feature('echo-watch','Unfinished Watch Roster','inspect',20,14,{icon:'echo'})
  feature('west-wheel','West Water Wheel','inspect',12,26,{icon:'wheel',needs:'q13'});feature('east-wheel','East Water Wheel','inspect',45,26,{icon:'wheel',needs:'q13'})
  feature('sealing-press','Sealing Press','inspect',33,12,{icon:'plaque'});feature('seris-archive','Seris','npc',39,12,{needs:'q14'})
  feature('bronze-culvert','Bronze Drain Basket','chest',7,35,{item:'archive-bronze',entry:'hidden'});
  feature('bronze-steps','Crown Supply Chest','chest',49,35,{item:'hp',entry:'warned'});
  exit('to-capital','Back to the Lantern Ward',27,36,'capital',27,31);exit('archive-lift','Lift to the Lantern Ward',45,8,'capital',36,15,'q15')
  exit('to-bellvault','Vault of the Last Bell',46,10,'bellvault',26,33,'q14')
  spawn('bailiff',[[45,33],[41,34]],'warned');spawn('siltmaw',[[12,34]],'hidden')
  spawn('siltmaw',[[19,25],[35,30],[17,13]]);spawn('bellwing',[[24,26],[35,26],[24,13]]);spawn('archiveHusk',[[29,15]])
  return finish()
})()
const bellvault = (()=>{
  const {rect,ellipse,prop,feature,exit,spawn,finish}=build('bellvault','Vault of the Last Bell','There was a second watchman',52,38,1187,'wall')
  rect(7,6,38,25,'abyss');rect(13,8,27,22,'slate');rect(16,10,21,18,'marble');ellipse(26,20,9,6.2,'stone');
  rect(23,27,7,9,'grate');rect(20,31,13,5,'slate');rect(23,31,7,5,'marble')
  ;[[14,10],[14,17],[14,25],[38,10],[38,17],[38,25]].forEach(([x,y],i)=>prop('column',x,y,i%3,true))
  ;[[11,13],[12,23],[17,12],[36,12],[37,21],[21,28],[31,28],[20,32],[32,32]].forEach(([x,y],i)=>prop(i%3===0?'lamp':'crystal',x,y,i%3))
  prop('bell',26,12,0,true);prop('banner',19,11,2);prop('banner',33,11,2);prop('arch',26,28,2)
  feature('vault-shrine','Last Watch Shrine','shrine',23,32);feature('bell-altar','Altar of the Last Bell','inspect',26,13.5,{icon:'altar'});feature('echo-bell','Maker’s Mark','inspect',33,14,{icon:'echo'})
  exit('to-archive','The Drowned Archive',26,35,'archive',45,12);spawn('hollow',[[26,18]])
  return finish()
})()
// Chapter III is additive. No tiles, solids, or old feature coordinates above are changed.
const covenant=(()=>{
  const {rect,ellipse,road,prop,feature,exit,spawn,flora,finish}=build('covenant','Ashen Covenant Outpost','A refuge with the locks on the wrong side',58,40,1429,'snow')
  ellipse(8,12,7,9,'abyss');ellipse(50,32,6,5,'abyss')
  rect(10,4,43,23,'wall');rect(13,10,37,16,'cobbles');rect(27,24,7,6,'stone')
  road([[4,34],[12,34],[21,31],[30,28],[30,23],[30,18],[49,18]],2,'path')
  rect(18,22,11,5,'stone');rect(13,13,7,5,'slate')
  for(const [x,y,v] of [[17,19,0],[29,16,1],[42,19,2]])prop('oathhall',x,y,v,true)
  prop('arch',30,25,2);prop('arch',48,16,1);prop('banner',27,24,2);prop('banner',34,24,2)
  prop('wrappedbell',36,21,1,true);prop('wrappedbell',38,21,2,true);prop('crate',19,24,1);prop('crate',20,24,2)
  for(const [x,y] of [[13,33],[24,30],[28,24],[33,19],[46,18],[20,22]])prop('lamp',x,y,2)
  feature('oren','Oren · Retired Courier','npc',24,25)
  feature('veyra-covenant','Veyra','npc',20,27)
  prop('brazier',28,25,0)
  feature('covenant-shrine','Refuge Hearth','shrine',27,26)
  feature('echo-commission','Returned Commissions','inspect',20,23,{icon:'book'})
  exit('covenant-return','Vesperhold',4,34,'capital',49,8)
  exit('to-training','The Quiet Curriculum',49,18,'training',5,26,'q17')
  feature('covenant-side-stair','Veyra’s Side Stair','exit',15,15,{to:{region:'training',...coord(10,10)},needs:'covenant-oath-decided',when:{flag:'covenant-trust',is:'trust'}})
  spawn('covenantScout',[[37,18],[43,21]],'warned')
  spawn('ashbound',[[19,33]])
  flora(72,(x,y)=>y>28||x<9||x>53,.95)
  return finish()
})()
const training=(()=>{
  const {rect,prop,feature,exit,spawn,finish}=build('training','The Quiet Curriculum','Every lesson had an unsigned last page',62,40,1511,'wall')
  rect(3,21,21,14,'slate');rect(21,23,27,6,'marble');rect(7,6,19,13,'slate');rect(11,17,5,8,'stone')
  rect(43,7,16,26,'cobbles');rect(29,17,8,13,'stone');rect(34,11,12,6,'slate');rect(34,14,5,12,'slate')
  for(const [x,y,v] of [[9,7,0],[21,8,1],[8,16,2],[18,23,0],[49,8,1],[55,14,2]])prop('shelf',x,y,v,true)
  for(const [x,y] of [[8,24],[21,30],[29,23],[37,22],[44,28],[48,15],[54,10],[13,17]])prop('lamp',x,y,2)
  prop('trainingrack',16,16,0,true);prop('trainingrack',52,19,1,true)
  prop('banner',30,19,2);prop('banner',35,19,2);prop('arch',42,22,2);prop('organ',54,22,2,true)
  for(const [x,y] of [[6,30],[23,27],[32,22],[46,29]])prop('column',x,y,1,true)
  feature('signature-register','Countersignature Register','inspect',12,10,{icon:'book',needs:'q18'})
  feature('kill-order','Sealed Termination Order','inspect',50,12,{icon:'seal',needs:'q18'})
  feature('echo-chalk','Chalk Calendar','inspect',48,27,{icon:'plaque',needs:'q19'})
  feature('echo-latch','Two-Sided Latch','inspect',16,29,{icon:'lever'})
  feature('training-shrine','Apprentices’ Vigil','shrine',10,26)
  feature('training-cache','Retired Quartermaster’s Chest','chest',21,12,{item:'mp'})
  // Additive postscript: the original collision grid, encounters and exits are unchanged.
  feature('dispatch-carbon','Outstanding Dispatch Carbon','inspect',35,13,{icon:'book',needs:'q27'})
  feature('countermand-press','Countermand Press','inspect',51,24,{icon:'lever',needs:'q27'})
  exit('training-return','Ashen Covenant Outpost',4,26,'covenant',47,18)
  exit('to-witness','Shrine of the Unwritten',55,10,'witness',26,35,'covenant-oath-decided')
  spawn('covenantScout',[[30,25],[44,27]]);spawn('ashbound',[[22,24],[47,20]])
  return finish()
})()
const witness=(()=>{
  const {rect,ellipse,prop,feature,exit,spawn,m,finish}=build('witness','Shrine of the Unwritten','A name is not a command',52,42,1697,'abyss')
  rect(8,7,37,22,'slate');rect(13,11,26,15,'stone');ellipse(26,18,9,7,'marble')
  rect(19,28,14,11,'snow');rect(23,25,7,13,'stone');rect(19,28,14,1,'grate')
  for(const [x,y] of [[11,11],[11,19],[11,25],[41,11],[41,19],[41,25]])prop('column',x,y,2,true)
  for(const [x,y] of [[17,13],[36,13],[16,24],[36,24],[22,31],[31,32]])prop('lamp',x,y,2)
  prop('arch',26,27,2);prop('wrappedbell',23,10,1,true);prop('wrappedbell',29,10,2,true);prop('brazier',26,12,2);prop('banner',21,12,2);prop('banner',32,12,2)
  prop('crystal',10,31,2);prop('crystal',40,32,0)
  feature('echo-footprints','Silt in the Threshold','inspect',22,34,{icon:'plaque',needs:'q19'})
  feature('echo-whistle','Notched Whistle','inspect',31,34,{icon:'echo'})
  feature('witness-shrine','Unwritten Vigil','shrine',22,36)
  feature('witness-latch','Oath Latch','inspect',26,30,{icon:'lever'})
  feature('unbinding-brazier','Unbinding Brazier','inspect',26,12.5,{icon:'altar',needs:'q20'})
  exit('witness-return','The Quiet Curriculum',26,38,'training',54,12)
  exit('witness-trail','Trail to the Refuge',31,37,'covenant',30,27)
  spawn('executioner',[[26,18]]);m.spawns[m.spawns.length-1].needs='q20'
  spawn('ashbound',[[31,23]]);Object.assign(m.spawns[m.spawns.length-1],{needs:'q20',when:{flag:'covenant-proof',is:'borrowed'}})
  return finish()
})()
// Chapter IV: an inhabited refuge, an accessible research sanctuary, and a gated annex.
const pilgrim=(()=>{
  const {rect,road,prop,feature,exit,spawn,flora,finish}=build('pilgrim','Aurel Reach','A door outside the register',64,42,1847,'grass')
  rect(0,0,64,6,'wall');rect(5,9,54,22,'cobbles');rect(20,17,13,11,'marble')
  road([[3,28],[13,27],[26,25],[39,24],[55,16]],2,'stone')
  rect(9,31,45,5,'water');rect(17,30,4,7,'bridge');rect(43,30,4,7,'bridge')
  road([[18,37],[28,37],[46,37],[52,36]],1.8,'path')
  prop('hospice',15,17,0,true);prop('hospice',39,16,1,true);prop('hospice',53,11,2,true)
  prop('vesselbed',18,22,0);prop('vesselbed',33,23,1);prop('lensbench',23,19,0)
  prop('glassspire',8,18,0,true);prop('glassspire',55,24,2,true);prop('well',51,39,2,true)
  for(const [x,y] of [[11,25],[20,26],[29,23],[38,26],[49,24],[54,15],[18,31],[45,31]])prop('lamp',x,y,1)
  prop('stall',34,27,1);prop('banner',8,26,0);prop('banner',56,18,0)
  feature('naima','Naima · Hospitaller','npc',25,22)
  feature('admissions-board','Admissions Board','inspect',17,21,{icon:'admissions',needs:'q22'})
  feature('manual-pump','Hand-Operated Water Pump','inspect',48,37,{icon:'pump'})
  feature('echo-door-count','The Door Count','inspect',32,25,{icon:'plaque'})
  feature('ward-rota','Voluntary Shift Rota','inspect',31,19,{icon:'book',needs:'q28'})
  feature('pilgrim-shrine','The Open Ward','shrine',28,25)
  exit('pilgrim-return','Ashen Covenant Outpost',3,28,'covenant',47,25)
  exit('to-sanctuary','Glass Sanctuary · Public Stair',56,15,'sanctuary',7,32,'q22')
  feature('witness-stair','Glass Sanctuary · Witness Door','exit',49,24,{to:{region:'sanctuary',...coord(48,30)},needs:'q22',when:{flag:'sanctuary-route',is:'witness'}})
  spawn('sunward',[[36,37],[43,38]])
  flora(46,(x,y)=>x<6||x>58||y>36,.12)
  return finish()
})()
const sanctuary=(()=>{
  const {rect,prop,feature,exit,spawn,m,finish}=build('sanctuary','The Glass Sanctuary','A correction is not a relic',58,42,1993,'wall')
  rect(5,7,48,29,'marble');rect(24,4,11,9,'stone')
  rect(13,17,8,9,'water');rect(36,17,8,9,'water');rect(25,15,8,19,'stone')
  for(const [x,y,v] of [[8,12,0],[49,12,1],[8,29,2],[49,29,0]])prop('glassspire',x,y,v,true)
  for(const [x,y] of [[12,10],[19,10],[39,10],[46,10]])prop('column',x,y,0,true)
  for(const [x,y,v] of [[23,18,0],[35,18,1],[23,27,1],[35,27,0]])prop('glassspire',x,y,v,true)
  prop('lensbench',10,16,1);prop('lensbench',47,16,2);prop('vesselbed',29,10,2)
  for(const [x,y] of [[10,28],[22,15],[35,15],[47,28],[26,8],[32,8]])prop('lamp',x,y,1)
  feature('echo-first-letter','First Research Letter','inspect',10,14,{icon:'book',needs:'q23'})
  feature('echo-second-letter','The Corrected Experiment','inspect',47,14,{icon:'book',needs:'q23'})
  feature('testament-table','The Empty Vessel Seat','inspect',29,12,{icon:'seal',needs:'q23'})
  feature('echo-field-margin','An Unfinished Margin','inspect',46,33,{icon:'echo'})
  feature('ward-exits','Ordinary Ward Release','inspect',40,31,{icon:'lever',needs:'q28'})
  feature('sanctuary-shrine','The Unclaimed Light','shrine',29,32)
  exit('sanctuary-return','Aurel Reach',7,33,'pilgrim',54,17)
  exit('to-annex','The Mercy Annex',29,5,'annex',29,40,'q23')
  spawn('votive',[[24,22],[35,21],[17,29]])
  spawn('sunward',[[9,26],[12,30]])
  for(const e of m.spawns.filter(e=>e.id==='sunward'))e.when={flag:'sanctuary-route',is:'writ'}
  return finish()
})()
const annex=(()=>{
  const {rect,prop,feature,exit,spawn,m,finish}=build('annex','The Mercy Annex','Two seals on the same command',60,46,2131,'wall')
  rect(5,28,49,14,'slate');rect(7,27,16,10,'cobbles');rect(37,27,15,11,'cobbles')
  rect(14,5,31,19,'marble');rect(24,22,11,11,'stone');rect(24,25,11,1,'grate')
  for(const [x,y,v] of [[9,32,0],[12,38,1],[44,33,2],[49,39,0]])prop('vesselbed',x,y,v,true)
  for(const [x,y,v] of [[18,29,1],[40,29,2],[29,7,0]])prop('lensbench',x,y,v)
  for(const [x,y,v] of [[16,10,1],[42,10,2],[16,22,0],[42,22,1]])prop('glassspire',x,y,v,true)
  for(const [x,y] of [[22,9],[36,9],[19,22],[39,22],[25,29],[34,29],[17,37],[40,38]])prop('lamp',x,y,1)
  prop('shelf',7,29,2,true);prop('shelf',51,29,1,true);prop('arch',29,26,0)
  feature('annex-contract','Joint Research Contract','inspect',12,30,{icon:'book',needs:'q24'})
  feature('source-selector','Feed Selector','inspect',21,32,{icon:'sourceDial',needs:'q24'})
  feature('return-selector','Return Selector','inspect',37,32,{icon:'returnDial',needs:'q24'})
  feature('mercy-console','The Mercy Console','inspect',29,28,{icon:'lever',needs:'q24'})
  feature('annex-release','Patients’ Manual Release','inspect',29,7,{icon:'altar',needs:'q25'})
  feature('annex-shrine','The Attendants’ Lamp','shrine',29,38)
  exit('annex-return','The Glass Sanctuary',29,41,'sanctuary',29,8)
  exit('annex-lift','Hospice Service Lift · Aurel Reach',32,40,'pilgrim',29,25,'q25')
  spawn('sunward',[[17,35],[44,35]]);spawn('votive',[[39,30]])
  spawn('inquisitor',[[29,14]]);m.spawns[m.spawns.length-1].needs='q25'
  spawn('votive',[[35,17]]);Object.assign(m.spawns[m.spawns.length-1],{needs:'q25',when:{flag:'testament-method',is:'sever'}})
  return finish()
})()
// Chapter V enters through the annex's existing southern service door. The exit
// sits on the apron beside the shrine, outside the sealed ward grates, and does
// not replace or move any shipped feature. It closes if custody was never recorded.
annex.features.push({id:'to-refugee-road',name:'Service Road · The Displaced',kind:'exit',...coord(35,40),to:{region:'refugee-road',...coord(2,20)},needs:'q28'})
// Preserve the northern layout; append an exit on its existing eastern courtyard.
covenant.features.push({id:'to-pilgrim',name:'Pilgrim Road · Aurel Reach',kind:'exit',...coord(49,25),to:{region:'pilgrim',...coord(5,28)},needs:'q21'})
// A single new exit; the original capital and all eight legacy collision grids are intact.
capital.features.push({id:'to-covenant',name:'Northern Road · Covenant Outpost',kind:'exit',...coord(50,7),to:{region:'covenant',...coord(6,33)},needs:'q16'})
// Optional III/IV workshops and records. No old geometry/foliage or spawn key changes.
covenant.features.push(
  {id:'c3-pay-counter',name:'Refuge Pay Counter',kind:'inspect',...coord(23,28),icon:'payCounter',needs:'c3-side-testimony'},
  {id:'c3-steel-a',name:'Confiscated Froststeel',kind:'chest',...coord(38,32),item:'c3-froststeel',qty:4},
  {id:'c3-ore',name:'Relay Repair Iron',kind:'chest',...coord(34,32),item:'ore',qty:2},
  {id:'c3-boots-cache',name:'Quartermaster’s Boot Locker',kind:'chest',...coord(15,23),item:'c3-boots'},
)
training.features.push(
  {id:'c3-winter-ledger',name:'Ration Issue Ledger',kind:'inspect',...coord(18,12),icon:'book',needs:'c3-side-testimony'},
  {id:'c3-steel-b',name:'Cold Forge Stock',kind:'chest',...coord(24,15),item:'c3-froststeel',qty:3},
  {id:'c3-dust',name:'Relay Insulation Stock',kind:'chest',...coord(9,18),item:'essence',qty:2},
  {id:'c3-hood',name:'Night Watch Locker',kind:'chest',...coord(45,9),item:'c3-cowl'},
)
covenant.spawns.push({id:'frostHound',key:'c3-hound-west',...coord(34,34),needs:'c3-side-testimony'},{id:'frostHound',key:'c3-hound-east',...coord(40,34),needs:'c3-side-testimony'})
training.spawns.push({id:'iceWraith',key:'c3-wraith-ledger',...coord(15,13),needs:'c3-side-testimony'},{id:'iceWraith',key:'c3-wraith-store',...coord(24,17),needs:'c3-side-testimony'})
pilgrim.features.push(
  {id:'c4-crystal-a',name:'Unbound Ward Lenses',kind:'chest',...coord(39,38),item:'c4-suncrystal',qty:4},
  {id:'c4-ore',name:'Pump Repair Stock',kind:'chest',...coord(25,38),item:'ore',qty:2},
  {id:'c4-boots-cache',name:'Night Shift Locker',kind:'chest',...coord(34,20),item:'c4-boots'},
)
sanctuary.features.push(
  {id:'c4-erased-chart',name:'The Erased Ward Chart',kind:'inspect',...coord(46,23),icon:'book',needs:'c4-side-testimony'},
  {id:'c4-dust',name:'Lamp Insulation Stock',kind:'chest',...coord(10,22),item:'essence',qty:2},
  {id:'c4-visor',name:'Lensworker’s Locker',kind:'chest',...coord(41,10),item:'c4-cowl'},
)
annex.features.push(
  {id:'c4-raking-bench',name:'Raking-Light Copy Bench',kind:'inspect',...coord(47,36),icon:'rakingBench',needs:'c4-side-testimony'},
  {id:'c4-crystal-b',name:'Discarded Calibration Lenses',kind:'chest',...coord(50,32),item:'c4-suncrystal',qty:3},
)
sanctuary.spawns.push({id:'radiantHusk',key:'c4-husk-basin',...coord(48,24),needs:'c4-side-testimony'},{id:'radiantHusk',key:'c4-husk-stores',...coord(11,23),needs:'c4-side-testimony'})
annex.spawns.push({id:'prismGuard',key:'c4-prism-bench',...coord(47,34),needs:'c4-side-testimony'})
// Chapter V: a refugee road, the besieged citadel, and the Crown's detention vault.
// Layouts are authored here (not the proposed grayboxes) with reciprocal exits and
// a boss yard on the citadel map whose rune-seal and return door sit outside it.
const refuge=(()=>{
  const {rect,ellipse,road,prop,feature,exit,spawn,flora,finish}=build('refugee-road','The Road of the Displaced','Ruts, torn canvas and a queue that has stopped moving',54,38,5171,'grass')
  ellipse(7,9,6,6,'water');ellipse(46,7,8,5,'moss');ellipse(9,29,6,5,'moss')
  road([[2,20],[9,20],[17,19],[26,20],[35,19],[44,20],[51,20]],2.4)
  road([[17,19],[15,24],[13,30],[16,33]],1.5);road([[36,19],[38,25],[42,30]],1.4)
  rect(20,25,15,7,'path');rect(22,26,11,4,'stone')
  ;[[18,10,0],[24,12,1],[31,10,2],[41,13,0]].forEach(([x,y,v])=>prop('house',x,y,v,true))
  prop('oathhall',9,16,2,true);prop('banner',16,21,0);prop('banner',38,21,1);prop('crate',14,27);prop('crate',15,27,1)
  prop('brazier',26,27,0);prop('brazier',27,27,1);prop('column',33,26,2,true)
  for(const [x,y] of [[6,21],[13,20],[21,21],[29,21],[37,20],[45,21],[49,19]])prop('lamp',x,y,1)
  feature('c5-ilan','Ilan · Road Warden','npc',27,24)
  feature('refugee-shrine','The Soup Line','shrine',24,22)
  feature('c5-convoy-ledger','The Convoy Ration Ledger','inspect',29,23,{icon:'scroll',needs:'q29'})
  feature('c5-supply-a','Siege Bronze','chest',13,31,{item:'c5-siege-bronze',qty:2})
  feature('c5-herb','Torn Herb Satchel','chest',42,31,{item:'herb',qty:3})
  exit('to-annex','The Mercy Annex · Service Road',2,20,'annex',34,40)
  exit('to-siege','Siege of Greyhaven',51,20,'siege-citadel',27,34,'q30')
  spawn('c5-siege-hound',[[8,14],[22,8],[33,14],[46,15],[12,26]])
  spawn('c5-crown-lancer',[[44,6],[6,14],[47,27]])
  flora(150,(x,y)=>y<13||y>30||x<6||x>48,.82)
  return finish()
})()
const siege=(()=>{
  const {rect,ellipse,prop,feature,exit,spawn,flora,finish}=build('siege-citadel','The Siege of Greyhaven','The walls hold. The people inside are still deciding whom they hold.',56,40,5319,'stone')
  rect(0,0,56,5,'wall');rect(0,0,5,40,'wall');rect(51,0,5,40,'wall');rect(0,35,56,5,'wall')
  rect(6,6,44,27,'cobbles');rect(22,11,12,18,'slate');rect(26,28,4,7,'stone')
;rect(20,15,16,1,'grate');rect(20,25,16,1,'grate')
  ellipse(12,31,3,2,'water');ellipse(44,31,3,2,'water')
  for(const [x,y,v] of [[9,8,0],[46,8,1],[9,31,2],[46,31,0],[17,22,1],[38,22,2]])prop('column',x,y,v,true)
  prop('oathhall',13,12,0,true);prop('oathhall',42,12,1,true)
  prop('wrappedbell',27,9,1,true);prop('wrappedbell',30,9,2,true)
  prop('brazier',22,13,0);prop('brazier',33,13,1);prop('brazier',22,23,2);prop('brazier',33,23,0)
  prop('trainingrack',12,19,0,true);prop('crate',43,25);prop('crate',44,25,1)
  for(const [x,y] of [[7,20],[17,7],[27,7],[38,7],[48,20],[17,28],[38,28]])prop('lamp',x,y,1)
  feature('c5-sela','Sela · Crown Witness','npc',17,20)
  feature('c5-record','The Recovered Record','inspect',46,17,{icon:'scroll',needs:'q31'})
  feature('c5-side-record','A Witness Account','inspect',9,26,{icon:'echo',needs:'c5-side-testimony'})
  feature('c5-seal','The Rune-Sealed Yard','inspect',27,26,{icon:'rune',needs:'q31'})
  feature('c5-citadel-cache','Siege Store Locker','chest',13,26,{item:'c5-siege-bronze',qty:3})
  feature('c5-ore','Collapsed Smithy','chest',45,17,{item:'ore',qty:2})
  feature('c5-essence','Rubble Candle Soot','chest',15,33,{item:'essence',qty:2})
  feature('c5-cowl','Marshal’s Spare Helm','chest',41,30,{item:'c5-cowl',qty:1})
  feature('citadel-shrine','The Gatehouse Shrine','shrine',9,23)
  exit('to-refuge','The Refugee Road',27,34,'refugee-road',51,23)
  exit('to-prison','Crown Detention Vault',49,19,'crown-prison',27,36,'q32')
  spawn('c5-covenant-saboteur',[[45,10],[10,17],[40,20]])
  spawn('c5-war-golem',[[14,16],[39,16]])
  spawn('c5-crown-lancer',[[27,20]])
  flora(24,(x,y)=>x<6||x>49||y>33,.1)
  return finish()
})()
const prison=(()=>{
  const {rect,prop,feature,exit,spawn,finish}=build('crown-prison','The Crown Detention Vault','Every cell faces the altar. Every road out passes the marshal.',48,36,5477,'wall')
  rect(4,3,40,30,'slate');rect(18,4,12,26,'cobbles');rect(18,26,12,7,'marble');rect(23,22,2,4,'grate')
  for(let i=0;i<5;i++){rect(6,6+i*5,9,3,'grate');rect(33,6+i*5,9,3,'grate')}
  for(const [x,y,v] of [[8,4,0],[39,4,1],[8,28,2],[39,28,0],[17,6,1],[30,6,2],[17,24,0],[30,24,1]])prop('column',x,y,v,true)
  prop('wrappedbell',23,8,1,true);prop('wrappedbell',24,8,2,true)
  prop('brazier',20,10,0);prop('brazier',27,10,1);prop('brazier',20,18,2);prop('brazier',27,18,0)
  prop('shelf',12,12,1,true);prop('shelf',35,12,2,true);prop('crate',12,20);prop('crate',36,21,1)
  for(const [x,y] of [[18,12],[29,12],[18,20],[29,20],[10,31],[37,31]])prop('lamp',x,y,2)
  feature('c5-edrin','Edrin · Crown Knight','npc',15,28)
  feature('c5-altar','The Altar of Two Oaths','inspect',23,6,{icon:'altar',needs:'q34'})
  feature('c5-side-seal','Impounded Testimony','chest',35,24,{item:'c5-guard',qty:1})
  feature('c5-prison-bronze','Vault Bronze','chest',12,24,{item:'c5-siege-bronze',qty:2})
  feature('prison-shrine','The Condemned’s Lamp','shrine',38,32)
  exit('to-citadel','The Siege of Greyhaven',27,31,'siege-citadel',49,22)
  // Chapter VI's road leaves the vault once the verdict is a written record.
  exit('to-memory','The Memory Road',42,15,'memory-road',5,20,'q34')
  spawn('c5-war-golem',[[13,15],[34,15]])
  spawn('c5-crown-lancer',[[23,13]])
  // The marshal holds the vault itself: he is the yard's last door, not a road guard.
  spawn('c5-crown-marshal',[[27,8]])
  return finish()
})()

// Chapter VI. The Veil's copies are drawn on the same 16px grid as every other map;
// the geometry is authored here rather than imported from the unbuilt campaign kit.
const memoryRoad=(()=>{
  const {rect,ellipse,road,prop,feature,exit,spawn,flora,finish}=build('memory-road','The Memory Road','A road the Veil keeps for people who cannot object',52,38,5623,'moss')
  ellipse(8,8,7,5,'water');ellipse(43,9,8,6,'grass');ellipse(7,30,6,5,'grass')
  road([[3,20],[11,20],[19,19],[28,20],[37,19],[46,20],[50,20]],2.3)
  road([[19,19],[21,26],[24,31]],1.4);road([[37,19],[40,25],[44,29]],1.4)
  rect(22,12,12,6,'slate');rect(24,13,8,3,'marble')
  ;[[13,11,0],[30,8,1],[41,12,2]].forEach(([x,y,v])=>prop('column',x,y,v,true))
  prop('oathhall',31,8,1,true);prop('brazier',22,19,0);prop('brazier',33,19,1)
  prop('crystal',16,24,1,true);prop('crystal',36,24,2,true);prop('shelf',44,14,1,true)
  for(const [x,y] of [[6,21],[14,20],[22,21],[30,21],[38,20],[46,21],[12,15]])prop('lamp',x,y,0)
  feature('c6-halden','Halden · The Archivist','npc',26,17)
  feature('memory-shrine','The Still Morning','shrine',24,23)
  feature('c6-loom','The Memory Loom','inspect',29,22,{icon:'scroll',needs:'q35'})
  feature('c6-cache-a','Glass in the Moss','chest',10,28,{item:'c6-memory-glass',qty:2})
  feature('c6-supply-a','A Dropped Satchel','chest',42,26,{item:'c6-memory-glass',qty:2})
  feature('c6-herb','Cold-Herb Stand','chest',40,30,{item:'herb',qty:3})
  exit('to-prison','The Crown Detention Vault',2,20,'crown-prison',43,19)
  exit('to-history','The False History',49,20,'false-history',27,33,'q35')
  spawn('c6-memory-wraith',[[9,13],[24,9],[38,14],[45,27],[14,25]])
  spawn('c6-memory-echo',[[33,28],[20,32]])
  flora(120,(x,y)=>y<12||y>29||x<6||x>47,.7)
  return finish()
})()
const falseHistory=(()=>{
  const {rect,ellipse,road,prop,feature,exit,spawn,flora,finish}=build('false-history','The False History','A Greyhaven where the gate never opened and nobody had to choose',54,40,5779,'cobbles')
  rect(0,0,54,4,'wall');rect(0,0,4,40,'wall');rect(50,0,4,40,'wall');rect(0,36,54,4,'wall')
  rect(5,5,44,30,'cobbles');rect(20,10,14,20,'marble');rect(24,26,6,9,'slate')
  road([[6,20],[27,20],[46,20]],2.2)
  ellipse(11,30,4,3,'water');ellipse(44,30,4,3,'water')
  for(const [x,y,v] of [[9,8,0],[44,8,1],[9,32,2],[44,32,0],[16,15,1],[37,15,2]])prop('column',x,y,v,true)
  prop('wrappedbell',25,7,1,true);prop('wrappedbell',28,7,2,true)
  prop('oathhall',12,11,0,true);prop('oathhall',41,11,1,true)
  prop('brazier',21,12,0);prop('brazier',33,12,1);prop('brazier',21,24,2);prop('brazier',33,24,0)
  prop('banner',24,9,0);prop('banner',29,9,1);prop('crate',45,22);prop('crate',46,22,1)
  for(const [x,y] of [[6,20],[18,7],[27,6],[36,7],[47,20],[18,29],[36,29]])prop('lamp',x,y,1)
  feature('c6-orla','Orla · Keeper of the Door','npc',18,22)
  feature('c6-mirae','Mirae · Former Servant','npc',36,24)
  feature('c6-bren','Bren · The Debt Keeper','npc',27,14)
  feature('c6-yesra','Yesra · The Sleepless Guest','npc',27,30)
  feature('history-shrine','A Morning That Never Happened','shrine',10,24)
  feature('c6-false-roll','The False Household Roll','inspect',32,20,{icon:'echo',needs:'q36'})
  feature('c6-memory-writ','A Writ for the Unasked','inspect',16,26,{icon:'echo',needs:'q36'})
  feature('c6-household','The Copy’s Own Household','inspect',34,24,{icon:'echo',needs:'q36'})
  feature('history-press','The Copying Press','inspect',32,30,{icon:'rune',needs:'q38'})
  feature('c6-host','The Borrowed Host','inspect',26,27,{icon:'echo',needs:'q39'})
  feature('c6-lens','The Reading Drawer','chest',31,17,{item:'c6-memory-lens',qty:1})
  feature('c6-cache-b','A Bottled Morning','chest',14,33,{item:'c6-memory-glass',qty:2})
  feature('c6-ore','Torn Scaffold','chest',41,33,{item:'ore',qty:2})
  exit('to-road','The Memory Road',27,35,'memory-road',49,22)
  // The reliquary opens once the borrowed host is released (q39), i.e. while q40 is live.
  exit('to-reliquary','The Memory Reliquary',23,4,'memory-reliquary',23,29,'q39')
  spawn('c6-history-mimic',[[12,16],[42,16],[38,27]])
  spawn('c6-memory-wraith',[[28,12],[19,27],[45,25]])
  spawn('c6-memory-echo',[[33,20],[16,12],[40,29]])
  flora(18,(x,y)=>x<6||x>47||y>33,.2)
  return finish()
})()
const reliquary=(()=>{
  const {rect,prop,feature,exit,spawn,finish}=build('memory-reliquary','The Memory Reliquary','Every shelf is a person the Veil decided to keep',46,34,5933,'wall')
  rect(3,3,40,28,'slate');rect(16,3,14,26,'marble');rect(20,22,6,7,'cobbles');rect(21,10,4,10,'grate')
  for(let i=0;i<4;i++){rect(5,6+i*6,10,4,'grate');rect(31,6+i*6,10,4,'grate')}
  for(const [x,y,v] of [[7,4,0],[38,4,1],[7,29,2],[38,29,0],[15,7,1],[30,7,2],[15,25,0],[30,25,1]])prop('column',x,y,v,true)
  prop('shelf',10,10,1,true);prop('shelf',35,10,2,true);prop('shelf',10,20,0,true);prop('shelf',35,20,1,true)
  prop('brazier',17,12,0);prop('brazier',28,12,1);prop('brazier',17,22,2);prop('brazier',28,22,0)
  prop('organ',22,5,0,true);prop('banner',20,4,0);prop('banner',25,4,1)
  for(const [x,y] of [[18,16],[27,16],[10,27],[34,27]])prop('lamp',x,y,2)
  feature('c6-vesper','Vesper · Reliquary Keeper','npc',14,28)
  feature('c6-remembrance','The Reading Roll','inspect',22,8,{icon:'altar',needs:'q40'})
  feature('reliquary-shrine','The Quiet Return','shrine',36,30)
  feature('c6-cache-c','A Shelf Left Open','chest',9,16,{item:'c6-memory-glass',qty:2})
  feature('c6-essence','Candle of Kept Hours','chest',33,16,{item:'essence',qty:2})
  feature('c6-veil-cowl','A Helm With No Face','chest',30,27,{item:'c6-helm',qty:1})
  exit('to-history','The False History',23,30,'false-history',27,5)
  spawn('c6-memory-echo',[[11,8],[34,9]])
  spawn('c6-history-mimic',[[12,22],[33,22]])
  // The Sovereign stands where the reliquary keeps its oldest presumption.
  spawn('c6-veil-sovereign',[[23,6]])
  return finish()
})()

export const MAPS: Record<RegionId,MapDef> = { village,road,forest,spire,pass,capital,archive,bellvault,covenant,training,witness,pilgrim,sanctuary,annex,
  'refugee-road':refuge,'siege-citadel':siege,'crown-prison':prison,
  'memory-road':memoryRoad,'false-history':falseHistory,'memory-reliquary':reliquary }
export function tileBlocked(map:MapDef,x:number,y:number,gate=false) {
  if(x<1||y<1||x>=map.w-1||y>=map.h-1)return true
  if(map.id==='spire'&&!gate&&(x===37||x===38)&&y>=20&&y<=24)return true
  const i=y*map.w+x, t=map.tiles[i]
  if((map.id==='archive'||map.id==='witness'||map.id==='annex'||map.id==='siege-citadel'||map.id==='crown-prison'||map.id==='memory-reliquary')&&t==='grate'&&!gate)return true
  return map.blocked[i]||t==='wall'||t==='water'||t==='abyss'
}

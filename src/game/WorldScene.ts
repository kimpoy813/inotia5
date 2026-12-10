import Phaser from 'phaser'
import { RELAY_SOURCES, RELAY_RETURNS } from '../data/chapterFour'
import { personaId, personFor } from '../data/chronicle'
import { ENEMIES } from '../data/enemies'
import { TILE, random } from '../data/maps'
import { npcLook, type Look } from '../data/npcs'
import { audio, type Theme } from './audio'
import { distance } from './navigation'
import { type Actor, Game, type Visual } from './model'
import { DIRECTIONS, HUMAN_H, HUMAN_W, humanAtlas } from './peopleArt'
import { FOOT_PAD, SPRITE_FRAMES } from './pixelInk'
import { enemyAtlas, featureTexture, groundTexture, propTexture } from './pixels'
import { isBoss } from './patterns'
import { SCENERY_URLS, sceneryProp } from './sceneryArt'
import { assetRef, humanAsset, terrainAsset, variantAsset } from './assetRegistry'
import { EFFECT_IDS, SKILL_EFFECTS } from './effectArt'
import { SceneAssets } from './SceneAssets'
import { GROUND_BLOCK, createGroundPainter } from './highDensityGround'
import { createTerrainPainter } from './terrain'
import { BIOMES, EFFECT_ART, EFFECT_STRIPS, NPC_ART, PROP, actorUrl, appearanceUrl, authoredProps, biomeFor, effectUrl, propUrl, structureUrl, tilesetUrl } from './packArt'
import { SLATE_PALETTE, SPIRE_PALETTE, VILLAGE_PALETTE, broadleaf3q, cottage3q, fence3q, pine3q, rock3q, spire3q } from './structures'
import { GROUND_ROWS } from './assetRegistry'
import type { Character, Point } from './types'

const heightOver=(a:Actor)=>isBoss(a.foe)?a.foe==='inquisitor'?98:85:a.foe==='sunward'?65:a.foe==='votive'?55:a.foe==='ashbound'?58:a.foe==='covenantScout'?52:a.foe==='archiveHusk'?61:a.foe==='guardian'?53:a.foe==='skeleton'?48:a.foe==='bailiff'?46:a.foe?['slime','spider','wolf','siltmaw'].includes(a.foe)?25:36:43
const fliers=new Set(['wisp','bat','bellwing','omen','votive'])
/** Per-creature display multiplier on the authored sprite. The pack draws every
 *  actor at 32px source scale, but a Warden is meant to tower over a hero and a
 *  slime is meant to be knee-high, so the silhouette is restored here rather
 *  than by baking different-sized frames. */
const ENEMY_SCALE:Record<string,number>={
  warden:1.9,inquisitor:1.6,executioner:1.6,hollow:1.6,'c5-crown-marshal':1.7,'c6-veil-sovereign':1.8,
  guardian:1.25,archiveHusk:1.2,bailiff:1.05,orc:1.05,ashbound:1.1,radiantHusk:1.15,prismGuard:1.2,
  skeleton:1,slime:.8,rat:.8,siltmaw:.85,spider:1,bat:.85,bellwing:.9,wisp:1,goblin:.9,wolf:1.1,
}
const color=(s:string)=>parseInt(s.slice(1),16)
const markGold=0xf4cf83
const uv=(i:number)=>i%1
/** Deterministic 0-1 hash used for phase-locking visual noise to world position. */
const hash2=(x:number,y:number)=>{let h=Math.imul(x+37,0x27d4eb2d)^Math.imul(y+91,0x165667b1);h^=h>>>15;h=Math.imul(h,0x85ebca6b);h^=h>>>13;return (h>>>0)/4294967296}
/** Offscreen canvas whose drawing surface is `density`x the logical 16px tile. */
/** How many device pixels one art pixel occupies. The canvas is sized at
 * `viewport / factor`, and the camera is zoomed by the same factor, so the world
 * framing is unchanged while tiles gain real resolution. */
export const renderFactor=()=>2
/** Camera zoom. Higher shows less world. Collision and world units are untouched.
 *
 * Framing is chosen from the reference, not from the art's native resolution.
 * At zoom 1.6 the 1280px viewport shows ~50 tiles across, which is the
 * screenshot framing the brief benchmarks against: characters read large, houses
 * sit in a landscape, and the multi-tile architecture is visible at once.
 *
 * Zoom 2 (one source pixel per device pixel) was measured and rejected: it is
 * pixel-exact but far too tight, showing ~40 tiles and cropping buildings. Pixel
 * crispness is preserved instead by sampling the pack 1:1 in world pixels while
 * keeping NEAREST filtering everywhere, so the only resampling is the integer-ish
 * 1.6 camera step, not a blur of the source. */
export const cameraZoom=()=>{
  return 1.6
}
/** Offscreen canvas whose drawing surface is `density`x the logical tile footprint. */
const groundBlockCanvas=(cols:number,rows:number,density:number)=>{
  const a=document.createElement('canvas');a.width=cols*TILE*density;a.height=rows*TILE*density
  const c=a.getContext('2d',{willReadFrequently:true})!;c.imageSmoothingEnabled=false;return {a,c}
}
const particleColors={village:0xe9cd89,road:0xdbc28f,forest:0xa0cdb6,spire:0xc0a8d8,pass:0xc5dfed,capital:0x91bac8,archive:0x91c1b9,bellvault:0xc0a8cd,covenant:0xc5d5df,training:0xc6b9a1,witness:0xb0cbdf,pilgrim:0xe1c99d,sanctuary:0xc2dfce,annex:0xb1ccd3,'refugee-road':0xc9b98f,'siege-citadel':0xd0a984,'crown-prison':0x9fb2c4,'memory-road':0xb9c7de,'false-history':0xc9bfd8,'memory-reliquary':0xa8b4cf}
type DrawEvent= Visual & { born:number; duration:number; sprite?:Phaser.GameObjects.Sprite }
export class WorldScene extends Phaser.Scene {
  private epochSeen=-1
  private art!:SceneAssets
  private artRevision=0
  private environment:Phaser.GameObjects.GameObject[]=[]
  private actors=new Map<string,Phaser.GameObjects.Sprite>()
  private props=new Map<string,Phaser.GameObjects.Image>()
  private features=new Map<string,Phaser.GameObjects.Image>()
  private labels=new Map<string,Phaser.GameObjects.Text>()
  private scenery!:Phaser.GameObjects.Graphics
  private foreground!:Phaser.GameObjects.Graphics
  private underlay!:Phaser.GameObjects.Graphics
  private glow!:Phaser.GameObjects.Graphics
  private ambient: {x:number;y:number;v:number;p:number}[]=[]
  private water:Point[]=[]
  private drawEvents:DrawEvent[]=[]
  private follow:string|null=null
  private frameTime=0
  private victoryUntil=0
  /** Authoritative record of every authored asset the current scene intended to
   *  use versus the ones actually resident in the texture cache. The brief asks
   *  for expected-vs-loaded proof, so this is populated at request time and read
   *  by the diagnostics panel and by tests/visual-pass.spec.ts. */
  readonly packReport={expected:new Set<string>(),loaded:new Set<string>(),missing:new Set<string>()}
  constructor(private sim:Game){super({key:'World'})}
  private primeArt(){
    this.art.beginRegion()
    this.art.request(terrainAsset(this.sim.map.id))
    for(const a of this.sim.party)if(a.character)this.art.request(humanAsset(a.character,a.key))
    for(const a of this.sim.enemies)if(a.foe){this.art.request(assetRef('enemy',a.foe));if(a.foe==='inquisitor')for(const phase of [2,3])this.art.request(assetRef('enemy',`inquisitor-phase-${phase}`))}
    for(const f of this.sim.mapFeatures){
      if(f.kind==='npc'){const look=npcLook(f.id);if(look)this.art.request(humanAsset(look,f.id))}
      else {const kind=f.icon??(f.kind==='loot'?f.item==='herb'?'herb':f.item==='ore'?'ore':'scroll':f.kind);for(let v=0;v<3;v++)this.art.request(variantAsset('features',kind,v))}
    }
    for(const kind of ['coin','scroll','clapper','drop'])this.art.request(variantAsset('features',kind))
    for(const p of this.sim.map.props)if(this.staticProp(p.kind))this.art.request(variantAsset('props',p.kind,p.variant))
    for(const id of EFFECT_IDS)this.art.request(assetRef('effects',id))
  }
  private staticProp(kind:string){return ['lamp','well','crate','shelf','bell','organ','lift','oathhall','wrappedbell','trainingrack','brazier','hospice','glassspire','vesselbed','lensbench'].includes(kind)}

  /** Resolve a map prop to authored art, or nothing so the caller can fall back.
   *
   *  Houses use the pack's three-quarter buildings sized to the same world
   *  footprint the procedural facade occupied, so nothing about reachability or
   *  depth sorting changes. The returned `size` is the display size, which for a
   *  96px building is wider than one 32px cell — deliberately, because these are
   *  multi-tile structures, exactly as the old ones were. */
  private authoredProp(kind:string,variant:number,region:string):{key:string;size:[number,number];glow?:number}|undefined{
    const biome=biomeFor(region)
    if(kind==='house'){
      const size:['house'|'blacksmith'|'shop',number]=[['shop','house','blacksmith'][variant%3] as 'shop'|'house'|'blacksmith',variant%3]
      const url=structureUrl(biome,size[1])
      const key=`pack-struct-${biome}-${size[1]}`
      if(url&&this.textures.exists(key)){
        const src=this.textures.get(key).getSourceImage() as HTMLImageElement
        return {key,size:[src.width??96,src.height??96]}
      }
      return undefined
    }
    const prop=PROP[kind]
    if(!prop)return undefined
    const key=`pack-prop-${kind}`
    if(!this.textures.exists(key))return undefined
    const src=this.textures.get(key).getSourceImage() as HTMLImageElement
    const w=src.width||32,h=src.height||32
    return {key,size:[w*prop.scale,h*prop.scale],glow:kind==='brazier'?0xffb57a:kind==='lamp'?0xf5d79a:undefined}
  }

  /** Queue every authored asset this region needs and record what is expected.
   *
   *  These are plain `load.image` calls with a stable key, so the loader reports
   *  success or failure per key. That is what makes the expected-vs-loaded panel
   *  honest: a key that 404s never enters `loaded`, instead of a getter silently
   *  returning procedural art. */
  private loadPack(){
    const pack=(key:string,url:string,cell?:[number,number])=>{
      if(this.textures.exists(key)){this.packReport.loaded.add(key);return}
      if(this.packReport.expected.has(key))return
      this.packReport.expected.add(key)
      if(cell)this.load.spritesheet(key,url,{frameWidth:cell[0],frameHeight:cell[1]})
      else this.load.image(key,url)
    }
    const biome=biomeFor(this.sim.map.id)
    // Every biome sheet is loaded, because one region draws from several: the
    // village needs forest dirt for its road and swamp water for its pond, and the
    // authored transitions only exist within a pair.
    for(const name of BIOMES)pack(`pack-tileset-${name}`,tilesetUrl(name))

    // Party and companions: the authored class atlases, already in the engine's
    // 60x54 / 4-facing / 9-frame contract.
    for(const a of this.sim.party){
      const character=a.character
      if(!character)continue
      pack(`pack-appear-${character.classId}-${character.dye%6}`,appearanceUrl(character.classId,character.dye),[60,54])
    }
    // NPCs share the class atlases where the look maps, so a named merchant is the
    // pack's merchant and not a recoloured hero.
    for(const f of this.sim.mapFeatures){
      if(f.kind!=='npc')continue
      const id=NPC_ART[f.id]
      if(!id)continue
      pack(`pack-${id}`,actorUrl(id),[60,54])
    }
    for(const a of this.sim.enemies){
      if(!a.foe)continue
      const phase=a.foe==='inquisitor'&&a.phase>1?`${a.foe}-phase-${a.phase}`:a.foe
      const id=`enemy-${phase}`
      pack(`pack-${id}`,actorUrl(id),[60,54])
    }
    for(const kind of authoredProps)pack(`pack-prop-${kind}`,propUrl(kind)!)
    // Authored combat effects: 4 frames of 32x32 per strip.
    for(const strip of EFFECT_STRIPS)pack(`pack-fx-${strip}`,effectUrl(strip),[32,32])
    for(let v=0;v<3;v++){
      const url=structureUrl(biome,v)
      if(url)pack(`pack-struct-${biome}-${v}`,url)
    }
    this.load.once(Phaser.Loader.Events.COMPLETE,()=>{
      for(const key of this.packReport.expected){
        if(this.textures.exists(key)&&!this.textures.get(key).key.startsWith('__MISSING')){
          this.packReport.loaded.add(key)
        }else{
          this.packReport.missing.add(key)
        }
      }
      this.reportPack()
    })
    this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR,()=>{
      // A 404 here is the reason the fallback shows; record it rather than hiding it.
      this.artRevision++
    })
  }
  private reportPack(){
    if(this.packReport.missing.size){
      console.warn('[pack] missing authored art:',[...this.packReport.missing].join(', '))
    }
  }
  preload(){
    this.art=new SceneAssets(this);this.primeArt()
    for(const [key,url] of Object.entries(SCENERY_URLS))this.load.image(`scenery-${key}`,url)
    this.loadPack()
  }
  create(){
    for(const key of Object.keys(SCENERY_URLS))if(this.textures.exists(`scenery-${key}`))this.textures.get(`scenery-${key}`).setFilter(Phaser.Textures.FilterMode.NEAREST)
    this.input.on('pointerdown',(p:Phaser.Input.Pointer)=>{if(p.button===0){audio.unlock();const v=p.positionToCamera(this.cameras.main) as Phaser.Math.Vector2;this.sim.click(v)}})
    this.events.once(Phaser.Scenes.Events.SHUTDOWN,()=>{this.input.removeAllListeners();this.tweens.killAll()})
    this.makeGlow()
    this.scenery=this.add.graphics().setDepth(-1950)
    this.underlay=this.add.graphics().setDepth(-1500)
    this.foreground=this.add.graphics().setDepth(3100)
    this.glow=this.add.graphics().setDepth(2900)
    this.cameras.main.setRoundPixels(true)
    this.cameras.main.setZoom(cameraZoom())
    this.rebuild()
    this.artRevision=this.art.revision
  }
  private makeGlow(){
    if(this.textures.exists('softlight'))return
    const t=this.textures.createCanvas('softlight',64,64)!;const c=t.context, g=c.createRadialGradient(32,32,0,32,32,32)
    g.addColorStop(0,'rgba(255,255,255,.65)');g.addColorStop(.25,'rgba(255,255,255,.26)');g.addColorStop(.7,'rgba(255,255,255,.06)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,64,64);t.refresh()
  }
  private store(key:string,source:HTMLCanvasElement){const t=this.textures.addCanvas(key,source)!;t.setFilter(Phaser.Textures.FilterMode.NEAREST);return t}
  /** Authored hero atlas, when the pack supplied one for this class. */
  private atlas(look:Look,id?:string){
    const npc=NPC_ART[id??'']
    if(npc&&this.textures.exists(`pack-${npc}`))return `pack-${npc}`
    const dyed=`pack-appear-${look.classId}-${look.dye%6}`
    if(this.textures.exists(dyed))return dyed
    const own=`pack-class-${look.classId}`
    if(this.textures.exists(own))return own
    const loaded=this.art.request(humanAsset(look,id));if(loaded)return loaded
    const person=id&&personFor(id)?.id,key=`person-${person??'custom'}-${look.classId}-${look.dye}-${look.skin}-${look.style}`
    if(!this.textures.exists(key)){
      const t=this.store(key,humanAtlas(look.classId,look.dye,look.skin,look.style,person||undefined))
      for(let dir=0;dir<4;dir++)for(let f=0;f<SPRITE_FRAMES;f++)t.add(dir*SPRITE_FRAMES+f,0,f*HUMAN_W,dir*HUMAN_H,HUMAN_W,HUMAN_H)
    }
    return key
  }
  private getEnemy(a:Actor){
    const phase=a.foe==='inquisitor'?a.phase:1,id=phase>1?`${a.foe}-phase-${phase}`:a.foe!
    if(this.textures.exists(`pack-enemy-${id}`))return `pack-enemy-${id}`
    const loaded=this.art.request(assetRef('enemy',id));if(loaded)return loaded
    const key=`monster-${id}`
    if(!this.textures.exists(key)){
      const {a:image,w,h}=enemyAtlas(a.foe!,phase),t=this.store(key,image)
      for(let dir=0;dir<2;dir++)for(let f=0;f<SPRITE_FRAMES;f++)t.add(dir*SPRITE_FRAMES+f,0,f*w,dir*h,w,h)
    }
    return key
  }
  private light(x:number,y:number,tint:number,scale:number,alpha:number){
    const light=this.add.image(x,y,'softlight').setTint(tint).setScale(scale).setAlpha(alpha).setBlendMode(Phaser.BlendModes.ADD).setDepth(-2000)
    this.environment.push(light);return light
  }
  /** Three-quarter architecture and vegetation, drawn at 2x and displayed at the same
   * logical footprint the flat props used. Returns the key of a cached texture. */
  private structure(kind:'house'|'pine'|'oak'|'rock'|'fence'|'spire',variant:number,region:string){
    const size:{[k:string]:[number,number]}={house:[116,104],pine:[46,78],oak:[64,62],rock:[40,28],fence:[70,18],spire:[44,64]}
    const [w,h]=size[kind]
    const key=`struct-${kind}-${variant%3}-${region}`
    if(this.textures.exists(key))return key
    const density=2
    const a=document.createElement('canvas');a.width=w*density;a.height=h*density
    const c=a.getContext('2d')!;c.imageSmoothingEnabled=false;c.scale(density,density)
    const slate=['spire','bellvault','archive','capital'].includes(region)
    const pal=region==='spire'||region==='bellvault'?SPIRE_PALETTE:slate?SLATE_PALETTE:VILLAGE_PALETTE
    if(kind==='house')cottage3q(c,w,h,pal,variant)
    else if(kind==='pine')pine3q(c,w,h,variant)
    else if(kind==='oak')broadleaf3q(c,w,h,variant)
    else if(kind==='rock')rock3q(c,w,h,variant)
    else if(kind==='fence')fence3q(c,w,h,variant)
    else spire3q(c,w,h,variant)
    this.store(key,a)
    return key
  }

  private rebuild(preserveCamera=false){
    const scroll={x:this.cameras.main.scrollX,y:this.cameras.main.scrollY}
    this.primeArt()
    this.epochSeen=this.sim.epoch;this.follow=null
    for(const o of this.environment)o.destroy();this.environment=[];this.props.clear()
    for(const map of [this.actors,this.features,this.labels]){for(const o of map.values())o.destroy();map.clear()}
    this.tweens.killAll();for(const e of this.drawEvents)e.sprite?.destroy();this.drawEvents=[];this.water=[]
    this.art.releaseUnused()
    const map=this.sim.map
    const camera=this.cameras.main;camera.setBackgroundColor(['pilgrim','sanctuary'].includes(map.id)?0x263c45:map.id==='annex'?0x172a39:map.id==='spire'||map.id==='bellvault'?0x131521:map.id==='capital'||map.id==='archive'?0x101e2a:0x233533)
    camera.setBounds(0,0,map.w*TILE,map.h*TILE)
    const terrainSheet=this.textures.exists('scenery-terrain')?this.textures.get('scenery-terrain').getSourceImage() as HTMLImageElement:undefined
    const groundKey=this.art.request(terrainAsset(map.id))
    const regionSheet=groundKey?this.textures.get(groundKey).getSourceImage() as HTMLImageElement:undefined
    // Authored terrain: the pack ships 32px corner-matched tiles, which span exactly
    // 2x2 of our 16px world cells. Composition happens in 32px cells with no
    // scaling, so the shipped transition art is used as drawn.
    const packSheets:Record<string,HTMLImageElement>={}
    for(const name of BIOMES){const key=`pack-tileset-${name}`;if(this.textures.exists(key))packSheets[name]=this.textures.get(key).getSourceImage() as HTMLImageElement}
    const painter=Object.keys(packSheets).length?createTerrainPainter({map,sheets:packSheets,biome:biomeFor(map.id),at:(x,y)=>x<0||y<0||x>=map.w||y>=map.h?undefined:map.tiles[y*map.w+x]}):undefined
    const legacyPainter=!painter&&regionSheet?createGroundPainter({map,sheet:regionSheet,rows:GROUND_ROWS,at:(x,y)=>x<0||y<0||x>=map.w||y>=map.h?undefined:map.tiles[y*map.w+x]}):undefined
    const density=2,block=GROUND_BLOCK
    for(let by=0;by<map.h;by+=block)for(let bx=0;bx<map.w;bx+=block){
      const key=`ground-${map.id}-${painter?'pack':legacyPainter?'hd':'legacy'}-${bx}-${by}`
      const cols=Math.min(block,map.w-bx),rows=Math.min(block,map.h-by)
      if(!this.textures.exists(key)){
        if(painter){
          const a=document.createElement('canvas')
          a.width=cols*TILE;a.height=rows*TILE
          const c=a.getContext('2d',{willReadFrequently:false})!
          painter.paintBlock(c,bx,by,cols,rows)
          this.store(key,a)
        }else if(legacyPainter){
          const {a,c}=groundBlockCanvas(cols,rows,density)
          let painted=false
          for(let j=0;j<rows;j++)for(let i=0;i<cols;i++)painted=legacyPainter(c,bx+i,by+j,i*TILE*density,j*TILE*density,density)||painted
          if(painted)this.store(key,a)
          else this.store(key,groundTexture(map,bx,by,cols,rows,terrainSheet,regionSheet))
        }else this.store(key,groundTexture(map,bx,by,cols,rows,terrainSheet,regionSheet))
      }
      this.environment.push(this.add.image(bx*TILE,by*TILE,key).setOrigin(0).setDepth(-2100).setDisplaySize(cols*TILE,rows*TILE))
    }
    for(const [i,p] of map.props.entries()){
      // Architecture and vegetation are drawn as real three-quarter volumes. The old
      // flat cut-outs were the main reason the world read as cardboard.
      const structured:{[k:string]:string}={house:'house',pine:'pine',oak:'oak',rock:'rock',fence:'fence',bush:'bush',crystal:'crystal'}
      const kind=structured[p.kind]
      if(kind){
        // Authored art first. The pack's props are 32/64px cut-outs drawn from the
        // same palette as its terrain, so they sit in the world rather than on it.
        const authored=this.authoredProp(p.kind,p.variant,map.id)
        if(authored){
          // Directional cast shadow: light comes from upper-left, so every solid
          // prop throws a soft ellipse down and to the right. This is what stops
          // authored sprites reading as decals pasted on the ground.
          const [aw,ah]=authored.size
          if(!['bush','crystal'].includes(p.kind)){
            const sh=this.add.ellipse(p.x+aw*.20,p.y-1,aw*.86,Math.max(7,ah*.16),0x0d0f14,.30)
              .setDepth(p.y-0.5)
            this.environment.push(sh)
          }
          const pic=this.add.image(p.x,p.y,authored.key).setOrigin(.5,1).setDepth(p.y)
          pic.setDisplaySize(aw,ah)
          this.environment.push(pic);this.props.set(String(i),pic)
          if(authored.glow)this.light(p.x,p.y-ah*.62,authored.glow,1.5,.30)
          continue
        }
        const key=this.structure(kind as 'house'|'pine'|'oak'|'rock'|'fence'|'spire',p.variant,map.id)
        const pic=this.add.image(p.x,p.y,key).setOrigin(.5,1).setDepth(p.y)
        // struct-* textures carry 2x native pixels; display them at the logical footprint.
        const [lw,lh]=({house:[116,104],pine:[46,78],oak:[64,62],rock:[40,28],fence:[70,18],spire:[44,64],bush:[64,62],crystal:[44,64]} as Record<string,[number,number]>)[kind]
        const small=p.kind==='bush'||p.kind==='crystal'
        pic.setDisplaySize(small?lw*.42:lw,small?lh*.40:lh)
        this.environment.push(pic);this.props.set(String(i),pic)
        continue
      }
      const painted=sceneryProp(p.kind,p.variant,map.id,i)
      const imported=painted&&this.textures.exists(`scenery-${painted.id}`)?painted:undefined
      const refined=this.staticProp(p.kind)?this.art.request(variantAsset('props',p.kind,p.variant)):undefined
      const key=imported?`scenery-${imported.id}`:refined??`prop-${map.id}-${p.kind}-${p.variant}`
      if(!this.textures.exists(key))this.store(key,propTexture(p.kind,p.variant,map.id))
      if(imported?.id==='cottage')this.environment.push(this.add.ellipse(p.x,p.y-2,112,21,0x18141d,.45).setDepth(-1955))
      if(imported&&(p.kind==='oak'||imported.id==='hollowOak'))this.environment.push(this.add.ellipse(p.x+1,p.y+1,imported.width*.74,10,0x15201e,.48).setDepth(-1955))
      const pic=this.add.image(p.x,p.y+(imported?2:7),key).setOrigin(.5,1).setDepth(p.y)
      if(imported){
        pic.setDisplaySize(imported.width,imported.height??imported.width*pic.frame.height/pic.frame.width)
        if(imported.shade)pic.setTint(imported.shade)
      }
      this.environment.push(pic);this.props.set(String(i),pic)
      if(p.kind==='glassspire')this.light(p.x,p.y-42,p.variant===1?0xa3d7c9:0xf4d4a0,1.8,.35)
      if(p.kind==='hospice'){this.light(p.x-37,p.y-44,0xf5db9e,1.3,.25);this.light(p.x+36,p.y-44,0xb4dac7,1.3,.22)}
      if(p.kind==='lensbench')this.light(p.x,p.y-34,0xadd9cc,.8,.22)
      if(p.kind==='brazier')this.light(p.x,p.y-18,0xffb57a,1.9,.50)
      if(p.kind==='oathhall'){this.light(p.x-39,p.y-43,0xffb268,1.2,.30);this.light(p.x+35,p.y-43,0xffb268,1.2,.30)}
      if(p.kind==='lamp')this.light(p.x+6,p.y-19,0xffb268,1.24,.45)
      if(p.kind==='crystal')this.light(p.x,p.y-13,p.variant%2?0xbe86c3:0x8ddfc0,1,.42)
      if(p.kind==='bell')this.light(p.x,p.y-31,0xcba59b,3.5,.45)
      if(p.kind==='wardhall'){this.light(p.x-24,p.y-24,0xffba73,1.9,.41);this.light(p.x+20,p.y-15,0xffbf9c,1.6,.31)}
      if(p.kind==='shelf'||p.kind==='organ')this.light(p.x,p.y-10,0x6a9eab,1.5,.38)
      if(p.kind==='house'||p.kind==='balcony'){this.light(p.x-24,p.y-10,0xffb573,1.05,.23);this.light(p.x+26,p.y-10,0xffb573,.91,.26)}
    }
    const rng=random(map.seed*1951);this.ambient=Array.from({length:map.id==='capital'?97:['pass','covenant','witness'].includes(map.id)?63:43},()=>({x:rng()*1280,y:rng()*710,v:5+rng()*18,p:rng()}))
    map.tiles.forEach((t,i)=>{if(t==='water'&&rng()<.34)this.water.push({x:(i%map.w+.15+rng()*.55)*TILE,y:(Math.floor(i/map.w)+.2+rng()*.62)*TILE})})
    this.updateActors()
    const p=this.sim.activeActor;camera.centerOn(p.x,p.y-16)
    if(preserveCamera)camera.setScroll(scroll.x,scroll.y)
    if(!preserveCamera&&this.sim.save.settings.motion&&this.sim.epoch>1){camera.resetFX();camera.fadeIn(270,12,19,24)}
  }
  private featureKey(name:string,variant=0){
    const loaded=this.art.request(variantAsset('features',name,variant));if(loaded)return loaded
    const key=`feature-${name}-${variant}`
    if(!this.textures.exists(key))this.store(key,featureTexture(name,variant))
    return key
  }
  private sprite(a:Actor,key:string){
    let s=this.actors.get(a.key)
    if(!s){s=this.add.sprite(a.x,a.y,key,0).setOrigin(.5,1);this.actors.set(a.key,s)}
    else if(s.texture.key!==key)s.setTexture(key,0)
    return s
  }
  private updateActors(){
    const t=this.sim.time
    const all=[...this.sim.party,...this.sim.enemies], ids=new Set(all.map(a=>a.key))
    for(const [id,s] of this.actors)if(!ids.has(id)){s.destroy();this.actors.delete(id)}
    for(const a of all){
      const char=a.character as Character|undefined
      const s=this.sprite(a,char?this.atlas(char,a.key):this.getEnemy(a))
      const living=this.sim.health(a)>0,body=s.frame.height,yLift=a.foe&&fliers.has(a.foe)?-Math.round(Math.sin(t/240+a.x)*2):0
      const dir=char?DIRECTIONS.indexOf(a.facing):a.facing==='west'?1:0
      const anim=a.animation&&t<a.animation.until?a.animation:null
      const frame=!living?7:a.hurt>t?7:a.roll?8:anim?anim.id==='slash'?5:anim.id==='dash'?8:6:a.warning?6:a.moving?1+Math.floor(t/(isBoss(a.foe)?160:105))%4:a.foe&&fliers.has(a.foe)?Math.floor(t/135)%5:0
      const death=a.deadAt?t-a.deadAt:1000
      s.setVisible(living||death<590).setFrame(dir*SPRITE_FRAMES+frame).setPosition(Math.round(a.x),Math.round(a.y+FOOT_PAD+yLift+(living?0:Math.min(12,death/38)))).setDepth(a.y+(a===this.sim.activeActor ? .1 : 0))
      // Authored pack art is drawn at its native size and then scaled by a single
      // per-creature factor, so a boss occupies the same world footprint the
      // procedural 86x88 atlas used to. Scaling from the frame's own pixels keeps
      // the pack's pixel grid intact instead of stretching to an arbitrary width.
      const grow=a.foe?ENEMY_SCALE[a.foe]??1:1
      s.setAlpha(living?(a.effects.veil?.end??0)>t?.52:1:Math.max(0,1-death/590)).setAngle(living?a.roll?(a.aim.x<0?-1:1)*20:0:isBoss(a.foe)?Math.min(11,death/50):Math.min(27,death/10))
        .setDisplaySize(s.frame.width*grow,body*grow*(living?1:Math.max(.55,1-death/1700)))
      if(a.hurt>t&&living)s.setTintFill(0xffd7bf);else if(a.vulnerable>t&&living)s.setTint(0xf1e0a4);else s.clearTint()
      if(a===this.sim.activeActor&&this.follow!==a.key){this.follow=a.key;this.cameras.main.startFollow(s,true,.13,.13,0,12)}
    }
  }
  private updateFeatures(guide:ReturnType<Game['guidance']>){
    const {mapFeatures,drops}=this.sim,needed=new Set<string>(),points=guide?.points??[],t=this.sim.time
    const track=(f:Point)=>points.some(p=>distance(f,p)<3)
    for(const f of mapFeatures){
      needed.add(f.id)
      const look=f.kind==='npc'?npcLook(f.id):undefined
      const type=f.icon??(f.kind==='loot'?f.item==='herb'?'herb':f.item==='ore'?'ore':'scroll':f.kind)
      const variant=type==='sourceDial'?Math.max(0,RELAY_SOURCES.indexOf(String(this.sim.save.flags['relay-source']) as typeof RELAY_SOURCES[number])):type==='returnDial'?Math.max(0,RELAY_RETURNS.indexOf(String(this.sim.save.flags['relay-return']) as typeof RELAY_RETURNS[number])):type==='pump'?Number(this.sim.save.flags['echo:manual-pump']===true):f.kind==='exit'?this.sim.unlocked(f)?0:1:f.kind==='rune'?f.id==='tide'?1:f.id==='thorn'?2:0:type==='wheel'&&this.sim.save.flags[f.id]?1:0
      const key=look?this.atlas(look,personaId(f.id)):this.featureKey(type,variant)
      let pic=this.features.get(f.id)
      if(!pic){pic=this.add.image(f.x,f.y+(look?FOOT_PAD:7),key,look?0:undefined).setOrigin(.5,1).setDepth(f.y+.06);this.features.set(f.id,pic)}
      else if(pic.texture.key!==key)pic.setTexture(key)
      if(type==='echo')pic.setAlpha(this.sim.save.flags[`echo:${f.id}`]?.62:1)
      if(f.kind==='rune')pic.setAlpha(this.sim.save.flags.runes||(f.id==='ember'&&this.sim.runeIndex>0)||(f.id==='tide'&&this.sim.runeIndex>1)?1:.62)
      if(f.kind==='npc'&&(track(f)||distance(this.sim.activeActor,f)<63)||f.kind==='exit'||track(f)&&f.kind!=='loot'){
        const label=this.label(f.id,f.name);label.setPosition(Math.round(f.x),Math.round(f.y-(look?52:31))).setVisible(true).setColor(track(f)?'#f4d693':f.kind==='exit'?(variant?'#b0aaa0':'#b0ded1'):'#e4d7bc')
      }else this.labels.get(f.id)?.setVisible(false)
      if(track(f))this.diamond(this.glow,f.x,f.y-(look?62:42)+Math.sin(t/330)*2,markGold,4)
      if(!look&&['exit','shrine','rune'].includes(f.kind)){
        this.scenery.lineStyle(1,variant?0xb9aa90:f.kind==='shrine'?markGold:0x92d6bc,.19+Math.sin(this.frameTime/540)*.055).strokeEllipse(f.x,f.y,f.kind==='exit'?30:25,9)
      }
    }
    for(const d of drops){
      needed.add(d.key);const key=this.featureKey(d.gold?'coin':d.stack?.id==='dispatch'?'scroll':d.stack?.id==='bell-key'?'clapper':'drop');let slot=this.features.get(d.key)
      if(!slot){slot=this.add.image(d.x,d.y+7,key).setOrigin(.5,1).setDepth(d.y);this.features.set(d.key,slot)}
      slot.y=d.y+7+Math.round(Math.sin(t/270+d.x)*1.5)
      const tint=d.stack?.id==='shard'?0xefbcf6:d.gold?markGold:0xd6bade
      this.scenery.lineStyle(1,tint,.32).strokeEllipse(d.x,d.y,17,5)
      this.glow.lineStyle(1,tint,.18).lineBetween(d.x,d.y-13,d.x,d.y-22-Math.sin(t/290)*3)
    }
    for(const [id,o] of this.features)if(!needed.has(id)){o.destroy();this.features.delete(id);this.labels.get(id)?.destroy();this.labels.delete(id)}
    if(this.sim.map.id==='archive'&&!this.sim.gate){
      const g=this.glow,x=26*16,y=21*16
      g.fillStyle(0x162634,.78).fillRect(x,y-16,112,18);g.lineStyle(2,0x90bbbe,.82).lineBetween(x,y-3,x+112,y-3)
      for(let i=0;i<=14;i++){const xx=x+i*8;g.fillStyle(i%2?0x738f96:0x3a5765,.9).fillRect(xx,y-23,3,26);g.fillStyle(0xc1956c,.71).fillRect(xx,y-23,3,2)}
    }
    if(this.sim.map.id==='annex'&&!this.sim.gate){
      const g=this.glow,x=24*16,y=25*16
      g.fillStyle(0x253c4b,.92).fillRect(x,y-4,11*16,8)
      for(let i=0;i<22;i++){g.fillStyle(i%2?0x748d98:0xb2c3b4,1).fillRect(x+i*8,y-20,3,24);g.fillStyle(0xc6ab79,1).fillRect(x+i*8,y-21,3,2)}
      g.fillStyle(0x4c6f75,1).fillRect(x+72,y-17,32,8);g.fillStyle(0xdfc595,1).fillRect(x+84,y-16,6,6)
    }
    if(this.sim.map.id==='witness'&&!this.sim.gate){
      const g=this.glow,x=19*16,y=28*16
      g.fillStyle(0x263243,.88).fillRect(x,y-4,14*16,8)
      for(let i=0;i<28;i++){g.fillStyle(i%2?0x627585:0x98a9b0,.92).fillRect(x+i*8,y-17,3,23);g.fillStyle(0xc3a58a,1).fillRect(x+i*8,y-18,3,2)}
    }
    if(this.sim.map.id==='spire'&&!this.sim.gate){
      const g=this.glow;g.lineStyle(2,0x78c5c0,.77);for(let i=0;i<7;i++)g.lineBetween(600+i*2,318,600+i*2,400);g.fillStyle(0x47878f,.2).fillRect(600,317,13,83)
    }
  }
  private label(key:string,text:string){
    let l=this.labels.get(key)
    if(!l){l=this.add.text(0,0,text,{fontFamily:'DM Sans, sans-serif',fontSize:'9px',color:'#eadbbd',stroke:'#101b21',strokeThickness:3,fontStyle:'bold',resolution:2}).setOrigin(.5,1).setDepth(3100);this.labels.set(key,l)}
    return l
  }
  private diamond(g:Phaser.GameObjects.Graphics,x:number,y:number,tint:number,size:number){
    g.fillStyle(0x121a21,.8).fillTriangle(x,y-size-2,x-size-2,y,x,y+size+2).fillTriangle(x,y-size-2,x+size+2,y,x,y+size+2)
    g.lineStyle(1,tint,.92).strokePoints([{x,y:y-size},{x:x+size,y},{x,y:y+size},{x:x-size,y}],true);g.fillStyle(tint,1).fillRect(Math.round(x)-1,Math.round(y)-1,2,2)
  }
  private groundFx(guide:ReturnType<Game['guidance']>){
    const g=this.scenery,u=this.underlay,t=this.sim.time,s=this.sim.save.settings.motion, map=this.sim.map, camera=this.cameras.main
    for(const p of this.water){const phase=(t/420+p.y/8+p.x/15)%8,k=s?Math.sin(phase):.6;g.fillStyle(0xa2cbc5,.10+.13*Math.abs(k)).fillRect(Math.round(p.x+(s?k*3:0)),Math.round(p.y),3+Math.abs(k)*6,1)}
    if(s) for(const [i,p] of map.props.entries())if(p.kind==='lamp'){const k=(Math.sin(t/60+i)+Math.sin(t/34+i*7))*.72,x=p.x+6,y=p.y-26;u.fillStyle(0xffd299,.85).fillRect(Math.round(x+k),Math.round(y+k),2,3);u.fillStyle(0xffe7af,.46).fillRect(x,y-2-k,1,2)}
    const party=[...this.sim.party,...this.sim.enemies]
    for(const a of party){
      if(this.sim.health(a)<=0)continue
      const x=Math.round(a.x),y=Math.round(a.y), selected=a===this.sim.target,hero=a===this.sim.activeActor, e=a.foe?ENEMIES[a.foe]:null
      const wide=isBoss(a.foe)?54:a.foe==='wolf'||a.foe==='siltmaw'||a.foe==='archiveHusk'?34:22
      u.fillStyle(0x0d181e,.53).fillEllipse(x,y+1,wide,8)
      if(hero||selected){u.lineStyle(1,hero?0xe6d6a2:0xe99d8d,.75).strokeEllipse(x,y+1,wide+5,9);if(selected)u.fillStyle(0xcf746b,.13).fillEllipse(x,y+1,wide+5,11)}
      if(a.effects.shield){this.glow.lineStyle(1,0xa2dac2,.43).strokeEllipse(x,y-13,26,29)}
      if(a.vulnerable>t){this.glow.lineStyle(1,markGold,.63).strokeEllipse(x,y-31,44,56)}
      if(a.warning){
        const w=a.warning,k=Phaser.Math.Clamp((t-w.start)/(w.end-w.start),0,1),c=w.pattern==='summon'?0xd7ba84:w.pattern==='fan'?0xd1acdf:0xf3a18a
        const end=(ang:number,r:number)=>({x:w.x+Math.cos(ang)*r,y:w.y+Math.sin(ang)*r})
        if(w.pattern==='ring'){
          const inner=w.inner!, stroke=w.r-inner
          u.lineStyle(stroke,c,.12+k*.22).strokeCircle(w.x,w.y,inner+stroke/2)
          u.lineStyle(1,0xf4b69c,.92).strokeCircle(w.x,w.y,w.r).strokeCircle(w.x,w.y,inner+stroke*k)
          u.lineStyle(2,0xa8dfc9,.8).strokeCircle(w.x,w.y,inner)
          for(let i=0;i<16;i++){const p=end(i*Math.PI/8,w.r-3);u.fillStyle(0xffc0a3,.84).fillRect(p.x-1,p.y-1,2,2)}
        }else if(w.pattern==='charge'){
          const length=w.length??0, nx=Math.cos(w.angle+Math.PI/2)*w.r,ny=Math.sin(w.angle+Math.PI/2)*w.r,tip=end(w.angle,length)
          u.fillStyle(c,.14+k*.19).fillPoints([{x:w.x+nx,y:w.y+ny},{x:tip.x+nx,y:tip.y+ny},{x:tip.x-nx,y:tip.y-ny},{x:w.x-nx,y:w.y-ny}],true)
          u.lineStyle(1,c,.94).lineBetween(w.x+nx,w.y+ny,tip.x+nx,tip.y+ny).lineBetween(w.x-nx,w.y-ny,tip.x-nx,tip.y-ny).strokeCircle(tip.x,tip.y,w.r)
          for(let i=1;i<=3;i++){const p=end(w.angle,length*i/4),v=length*.08;u.lineStyle(1,c,.42+k*.47).strokePoints([{x:p.x-nx*.45,y:p.y-ny*.45},{x:p.x+Math.cos(w.angle)*v,y:p.y+Math.sin(w.angle)*v},{x:p.x+nx*.45,y:p.y+ny*.45}])}
        }else if(w.pattern==='sweep'){
          const arc=w.arc!,pts=Array.from({length:15},(_,i)=>end(w.angle-arc+i/14*arc*2,w.r))
          u.fillStyle(c,.14+k*.22).fillPoints([{x:w.x,y:w.y},...pts],true);u.lineStyle(1,c,.94).strokePoints([{x:w.x,y:w.y},...pts],true)
          u.lineStyle(1,c,.44+k*.36).strokePoints(Array.from({length:15},(_,i)=>end(w.angle-arc+i/14*arc*2,w.r*k)))
        }else if(w.pattern==='bolt'||w.pattern==='barrage'||w.pattern==='fan'){
          const fan=w.pattern==='barrage'?.35:.025,len=w.length??(w.pattern==='barrage'?124:104)
          if(w.rays){for(const angle of w.rays){const p=end(angle,len);u.lineStyle(5,c,.11+k*.16).lineBetween(w.x,w.y,p.x,p.y);u.lineStyle(1,c,.57+k*.37).lineBetween(w.x,w.y,p.x,p.y)}}
          else{const l=end(w.angle-fan,len),r=end(w.angle+fan,len),p=end(w.angle,len);u.fillStyle(c,.13+k*.15).fillTriangle(w.x,w.y,l.x,l.y,r.x,r.y);u.lineStyle(1,c,.77).lineBetween(w.x,w.y,p.x,p.y)}
        }else{
          u.fillStyle(c,.14+k*.20).fillCircle(w.x,w.y,w.r);u.lineStyle(1,c,.84).strokeCircle(w.x,w.y,w.r);u.lineStyle(1,c,.64).strokeCircle(w.x,w.y,Math.max(2,w.r*k));
          if(w.pattern==='spikes')for(const angle of [0,Math.PI/2,Math.PI,Math.PI*1.5])u.lineStyle(1,c,.62).lineBetween(w.x+Math.cos(angle)*w.r*.65,w.y+Math.sin(angle)*w.r*.65,w.x+Math.cos(angle)*w.r,w.y+Math.sin(angle)*w.r)
        }
      }
      if(e&&(selected||this.sim.health(a)<e.hp||a.threat)&&!isBoss(a.foe)){
        const yy=y-heightOver(a)-6, width=28;this.glow.fillStyle(0x121920,.93).fillRect(x-width/2-1,yy-1,width+2,4);this.glow.fillStyle(selected?0xed9a82:0xb67378,1).fillRect(x-width/2,yy,width*this.sim.health(a)/e.hp,2)
        if(selected)this.label(`enemy-${a.key}`,e.name).setPosition(x,yy-3).setVisible(true).setColor('#f2d1bf');else this.labels.get(`enemy-${a.key}`)?.setVisible(false)
      }
      if(e&&guide?.points.some(p=>p===a)&&!selected&&!a.threat)this.diamond(this.glow,x,y-heightOver(a)-11,markGold,3)
    }
    for(const [key,l] of this.labels)if(key.startsWith('enemy-')&&`enemy-${this.sim.selected}`!==key)l.setVisible(false)
    const active=this.sim.activeActor
    for(const trap of this.sim.traps){u.lineStyle(1,0xa6c993,.78).strokeEllipse(trap.x,trap.y,21,13);u.strokeRect(trap.x-5,trap.y-4,10,8);u.lineBetween(trap.x-4,trap.y-3,trap.x+4,trap.y+3);u.lineBetween(trap.x+4,trap.y-3,trap.x-4,trap.y+3)}
    for(const p of this.sim.projectiles){const c=color(p.color),y=Math.round(p.y-9),x=Math.round(p.x);this.foreground.lineStyle(p.owner.foe?3:2,c,.86).lineBetween(x-p.dir.x*9,y-p.dir.y*9,x,y);this.foreground.fillStyle(0xffefc6,.87).fillRect(x-1,y-1,3,3)}
    if(this.sim.destination){const p=this.sim.destination;u.lineStyle(1,0xe4cc90,.62).strokeEllipse(p.x,p.y,11+Math.sin(t/150)*4,7);u.fillStyle(markGold,.8).fillRect(p.x,p.y,1,1)}
    if(this.sim.target&&distance(active,this.sim.target)<50&&s)this.glow.lineStyle(1,0xf3c68b,.16).lineBetween(active.x,active.y,this.sim.target.x,this.sim.target.y)
    if(map.id==='capital'||map.id==='archive'){
      for(const p of this.water){if((p.x*7+p.y*9)%5>1)continue;const amber=map.id==='capital'&&Math.abs(p.y-415)<27,gold=amber?0xf5a76c:0x7cb9c0,ix=Math.round(p.x+(s?Math.sin(t/740+p.y)*4:0));g.fillStyle(gold,amber?.23:.12).fillRect(ix,p.y,7+(p.x%5),1)}
    }
    if(s){
      const k=this.frameTime/1000,c=particleColors[map.id],v=camera.worldView,gx=this.foreground
      for(const m of this.ambient){const nx=((m.x+m.v*k*.47)%Math.max(v.width,1))+v.x,ny=((m.y+(['pass','covenant','witness'].includes(map.id)?m.v:k%2)*k*.86)%Math.max(v.height,1))+v.y
        const alpha=.15+Math.sin(k*2+m.p*23)**2*.36
        if(map.id==='capital'){const ry=v.y+(m.y+k*m.v*5.3)%Math.max(v.height,1), rx=v.x+(m.x+k*m.v*1.4)%Math.max(v.width,1);gx.lineStyle(1,c,m.p*.19+.055).lineBetween(rx,ry,rx-2-m.p*3,ry+6+m.p*9);if(m.p>.84)g.lineStyle(1,0xb1b9c0,.20).strokeEllipse(rx-2,ry+7,6+2*Math.sin(k*6+m.p),3)}
        else if(['pass','covenant','witness'].includes(map.id))gx.fillStyle(c,alpha).fillRect(Math.floor(nx),Math.floor(ny),m.p>.7?2:1,1)
        else if(map.id==='road'&&m.p>.77)gx.lineStyle(1,c,.18).lineBetween(nx,ny,nx-2,ny+7)
        else gx.fillStyle(c,alpha).fillRect(Math.round(nx),Math.round(ny),m.p>.84?2:1,map.id==='forest'&&m.p>.65?2:1)
      }
    }
  }
  private effects(){
    const t=this.frameTime,g=this.foreground,motion=this.sim.save.settings.motion
    for(const e of this.sim.consumeVisuals()){
      if(e.sound)audio.play(e.sound)
      if(e.sound==='victory')this.victoryUntil=t+5500
      if(e.kind==='step'||e.kind==='text'&&!e.text)continue
      if(e.kind==='text'){
        const label=this.add.text(Math.round(e.x),Math.round(e.y-27),e.text??'',{fontFamily:'DM Sans, sans-serif',fontSize:e.heavy?'15px':'12px',fontStyle:'bold',color:e.color,stroke:'#191824',strokeThickness:3,resolution:2}).setOrigin(.5).setDepth(3200)
        this.tweens.add({targets:label,y:label.y-(motion?27:5),alpha:0,duration:690,delay:130,onComplete:()=>label.destroy()});this.environment.push(label)
        if(this.environment.length%30===0)this.environment=this.environment.filter(o=>!!o.scene)
        continue
      }
      // Authored effect art takes precedence; the procedural strip remains only for
      // effect families the pack does not cover, so nothing silently loses its
      // animation.
      const id=e.skillId?SKILL_EFFECTS[e.skillId]:e.kind==='slash'?'slash':e.kind==='heal'?'heal':e.kind==='impact'?'impact':undefined
      const strip=id?EFFECT_ART[id]:undefined
      const authoredKey=strip&&this.textures.exists(`pack-fx-${strip}`)?`pack-fx-${strip}`:undefined
      const key=authoredKey??(id&&this.art.request(assetRef('effects',id)))
      const sprite=key&&this.drawEvents.filter(e=>e.sprite).length<48?this.add.sprite(Math.round(e.x),Math.round(e.y-13),key,0).setDepth(3050):undefined
      if(sprite){
        if(authoredKey){
          // The pack's strips are drawn facing right, so aim them at the target; the
          // strip itself already carries the arc, trail and impact.
          if(id==='slash')sprite.setRotation(e.angle??0)
          const scale=e.kind==='burst'?Math.min(1.9,Math.max(.72,(e.size??32)/30)):1
          sprite.setScale(scale)
        }else{
          if(id==='slash'||id==='arrow')sprite.setRotation(e.angle??0)
          sprite.setScale(e.kind==='burst'?Math.min(1.6,Math.max(.65,(e.size??32)/32)):.8)
        }
      }
      this.drawEvents.push({...e,born:t,sprite,duration:e.kind==='level'?860:e.kind==='death'?650:e.kind==='slash'?275:435})
      if(e.heavy&&motion&&e.kind!=='hit')this.cameras.main.shake(105,.003)
    }
    this.drawEvents=this.drawEvents.filter(e=>{if(e.born+e.duration>t)return true;e.sprite?.destroy();return false})
    for(const e of this.drawEvents){
      const f=(t-e.born)/e.duration,k=1-f,c=color(e.color),z=e.size??21,x=e.x,y=e.y-8, angle=e.angle??0, v=e.variation??0
      if(e.sprite){const n=e.sprite.texture.frameTotal-1;e.sprite.setFrame(motion?(n>8?Math.min(7,Math.floor(f*8)):Math.min(n,Math.floor(f*(n+1)))):Math.min(n,Math.floor(n/2))).setAlpha(k>.3?1:k/.3);continue}
      if(e.kind==='slash'){
        const a0=angle-.99+f*.45,a1=angle+.97+f*.60,r=z*(.65+.35*f)
        g.lineStyle(8-f*4,c,k*.22).beginPath().arc(x,y,r,a0-.12,a1+.2).strokePath()
        g.lineStyle(4-f*2,c,k*.88).beginPath().arc(x,y,r,a0,a1).strokePath()
        g.lineStyle(2,0xffefcf,k*.86).beginPath().arc(x,y,r+1,a0+.18,a1-.26).strokePath()
        if(motion&&f<.65)g.lineStyle(1,c,k*.58).beginPath().arc(x,y,r-5,a0-.18,a1-.63).strokePath()
      }else if(e.kind==='cast'||e.kind==='heal'){
        const r=(e.kind==='heal'?19:Math.min(z,30)*.76)*(1+f*.5),tip=e.kind==='heal'?y-11-f*12:y-9
        g.fillStyle(c,k*.17).fillCircle(x,tip,r*.64);g.lineStyle(1,c,k*.64).strokeEllipse(x,y+7,r*2,r*.74)
        g.fillStyle(c,k*.75).fillTriangle(x-r*.52,tip,x,tip-r,x+r*.52,tip).fillTriangle(x-r*.52,tip,x,tip+r,x+r*.52,tip)
        g.fillStyle(0xffefd0,k*.8).fillRect(Math.round(x-1),Math.round(tip-4),2,8)
      }else if(e.kind==='burst'||e.kind==='level'||e.kind==='impact'){
        const r=z*(.35+f*.68);g.fillStyle(c,k*.11).fillCircle(x,y,r*.83);g.lineStyle(2,c,k*.63).strokeCircle(x,y,r)
        if(v===8){for(let i=0;i<11;i++){const p=i*2.4, d=z*.63*(.35+uv(i*.56)),a=x+Math.cos(p)*d,b=y+Math.sin(p)*d;g.fillStyle(c,k*.8).fillTriangle(a-3,b,a+(i%2?3:-2),b-17*k,a+4,b)}}
        else if(v%2===1||e.kind==='level')g.lineStyle(1,c,k*.69).strokePoints([{x,y:y-r},{x:x+r,y},{x,y:y+r},{x:x-r,y}],true)
        if(v%3===0)g.lineStyle(1,0xf5e5be,k*.5).strokeCircle(x,y,r*.71)
      }
      const ct=e.kind==='death'?21:e.kind==='level'?16:e.kind==='burst'||e.kind==='impact'?12:7
      for(let i=0;i<ct;i++){
        const a=i*2.399+(e.x+e.y)*.03+v*.56, d=z*(.2+f*.82)*(.32+uv(i*.382)), yy=y+Math.sin(a)*d-f*(e.kind==='heal'?32:13)
        g.fillStyle(i%4?c:0xffe8bd,k*(.45+uv(i*.145)*.45)).fillRect(Math.round(x+Math.cos(a)*d),Math.round(yy),i%5===0?3:1,i%3===0?2:1)
      }
    }
  }
  /** Moving highlights over authored water, plus a wake line at every water edge.
   *  Drawn as thin additive strokes into the foreground so the pack's water tiles
   *  underneath are never overwritten. Deterministic per cell, so replays match. */
  private ripples(t:number){
    const map=this.sim.map
    const g=this.foreground
    const step=3
    for(let y=0;y<map.h;y+=step)for(let x=0;x<map.w;x+=step){
      if(map.tiles[y*map.w+x]!=='water')continue
      const phase=hash2(x,y)*6.283
      const cx=x*TILE+8+Math.sin(t*0.8+phase)*5
      const cy=y*TILE+8+Math.cos(t*0.6+phase*1.7)*3
      const a=.10+.07*Math.sin(t*1.6+phase)
      g.lineStyle(1,0xa8e0e2,a).lineBetween(cx-5,cy,cx+1,cy)
      if(hash2(x+7,y+3)>.55)g.lineStyle(1,0xd6f3f0,a*.7).lineBetween(cx+2,cy-2,cx+5,cy-2)
    }
  }
  update(_time:number,delta:number){
    this.frameTime+=Math.min(delta,80)
    this.sim.advance(delta)
    if(this.epochSeen!==this.sim.epoch)this.rebuild()
    else if(this.artRevision!==this.art.revision&&!this.load.isLoading())this.rebuild(true)
    if(!this.load.isLoading())this.artRevision=this.art.revision
    this.updateActors();this.scenery.clear();this.underlay.clear();this.glow.clear();this.foreground.clear()
    const guide=this.sim.guidance();this.updateFeatures(guide);this.groundFx(guide);this.effects()
    this.art.flush()
    // Canopies and tall architecture fade only where they overlap a living party member.
    const t=this.frameTime/1000
    for(const [i,p] of this.sim.map.props.entries()){
      if(!['oak','pine','house','wardhall','balcony','arch','oathhall','hospice','glassspire'].includes(p.kind))continue
      const pic=this.props.get(String(i));if(!pic)continue
      const occluded=this.sim.party.some(a=>this.sim.health(a)>0&&Math.abs(a.x-pic.x)<pic.displayWidth*.4&&a.y<pic.y-7&&a.y>pic.y-pic.displayHeight+8)
      const alpha=occluded?.38:1;if(pic.alpha!==alpha)pic.setAlpha(alpha)
      // Foliage sway: rotation about the base, phase-locked to world position so
      // neighbouring trees move independently but never jitter or drift.
      if(p.kind==='oak'||p.kind==='pine'){
        const phase=hash2(p.x|0,p.y|0)*6.283
        const amp=p.kind==='pine'?0.012:0.017
        if(!this.sim.save.settings.motion)pic.setRotation(0)
        else pic.setRotation(Math.sin(t*0.9+phase)*amp)
      }
    }
    // Water flicker is drawn as light, not as replacement tiles, so the authored
    // water art stays intact and the flow reads without a second atlas.
    if(this.sim.save.settings.motion)this.ripples(t)
    const sim=this.sim,map=sim.save.region,a=sim.activeActor
    const theme:Theme=sim.panel==='over'?'defeat':this.frameTime<this.victoryUntil?'victory':sim.dialog?'story':sim.bossSeen&&sim.boss?sim.boss.foe==='hollow'?'lastwatch':sim.boss.foe==='inquisitor'?'mercyclause':'boss':sim.enemies.some(e=>e.threat===a)?'combat':map==='pass'?'forest':map
    audio.use(theme)
  }
}
export function mountWorld(parent:HTMLElement,sim:Game){
  // Internal resolution and camera zoom move together: `factor` is how many device
  // pixels one art pixel is worth. Lower factor = more real pixels per world tile,
  // identical framing and identical 16px collision grid.
  const size=()=>{const d=parent.getBoundingClientRect(),f=renderFactor();return {width:Math.max(150,Math.round(d.width/f)),height:Math.max(150,Math.round(d.height/f))}}
  const game=new Phaser.Game({type:Phaser.AUTO,parent,...size(),backgroundColor:'#152126',pixelArt:true,roundPixels:true,
    scale:{mode:Phaser.Scale.NONE},render:{antialias:false,roundPixels:true,powerPreference:'low-power'},input:{keyboard:false,gamepad:false},
    audio:{noAudio:true},fps:{target:60},banner:false,scene:[new WorldScene(sim)]})
  // Diagnostics handle, opt-in via ?diagnostics=1.
  //
  // The evidence specs need to read the live scene rather than trust the manifest:
  // that is how "the intended textures actually render" is proved. Production
  // players never ask for it, so it stays out of the normal path without needing a
  // separate build, and the scene is reachable only when explicitly requested.
  try{if(new URLSearchParams(location.search).get('diagnostics')==='1')
    (window as unknown as {__veilbound?:Phaser.Game}).__veilbound=game}catch{/* non-browser */}
  const ro=new ResizeObserver(()=>{if(game.isBooted){const {width,height}=size();game.scale.resize(width,height);game.scale.updateBounds();game.scene.getScene('World')?.cameras.main.setZoom(cameraZoom())}});ro.observe(parent)
  return ()=>{ro.disconnect();game.destroy(true)}
}

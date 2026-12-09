import Phaser from 'phaser'
import { assetDimensions, type AssetRef } from './assetRegistry'

/** A scene owns GPU textures; the registry owns only metadata. No 288-appearance preload. */
export class SceneAssets {
  private attempted=new Set<string>()
  private failed=new Set<string>()
  private resident=new Set<string>()
  private needed=new Set<string>()
  private queued=false
  revision=0
  constructor(private scene:Phaser.Scene){
    scene.load.on('filecomplete',(key:string)=>{
      if(!key.startsWith('redesign-'))return
      const texture=scene.textures.get(key);texture.setFilter(Phaser.Textures.FilterMode.NEAREST)
      this.resident.add(key);this.revision++
    })
    scene.load.on('loaderror',(file:Phaser.Loader.File)=>{
      if(file.key.startsWith('redesign-'))this.failed.add(file.key)
    })
  }
  request(ref:AssetRef|undefined):string|undefined {
    if(!ref)return undefined
    const {key,asset}=ref;this.needed.add(key)
    if(this.scene.textures.exists(key))return key
    if(this.attempted.has(key)||this.failed.has(key))return undefined
    this.attempted.add(key)
    if('cell' in asset && (ref.group==='human'||ref.group==='enemy'||ref.group==='effects')){
      const [w,h]=asset.cell,[width,height]=assetDimensions(asset)
      this.scene.load.spritesheet(key,asset.url,{frameWidth:w,frameHeight:h,endFrame:width/w*height/h-1})
    }else this.scene.load.image(key,asset.url)
    this.queued=true
    return undefined
  }
  /** Called once after a batch, not per actor or render tick. */
  flush(){if(this.queued&&!this.scene.load.isLoading()){this.queued=false;this.scene.load.start()}}
  beginRegion(){this.needed.clear()}
  /** Only call after the old display list has been destroyed at a safe scene transition. */
  releaseUnused(){
    for(const key of this.resident)if(!this.needed.has(key)){
      this.scene.textures.remove(key);this.resident.delete(key);this.attempted.delete(key)
    }
  }
  get count(){return this.resident.size}
}

import type { AssetRef } from './assetRegistry'

/** UI-only CPU image cache. Failed URLs are remembered; appearance pickers cannot grow it without bound. */
const cache = new Map<string, Promise<HTMLImageElement | undefined>>()
const failures = new Set<string>()
const LIMIT = 40
export function loadArtImage(ref:AssetRef|undefined):Promise<HTMLImageElement|undefined> {
  if(!ref||typeof Image==='undefined'||failures.has(ref.asset.url))return Promise.resolve(undefined)
  const url=ref.asset.url,existing=cache.get(url)
  if(existing){cache.delete(url);cache.set(url,existing);return existing}
  const pending=new Promise<HTMLImageElement|undefined>(resolve=>{
    const image=new Image();image.decoding='async'
    image.onload=()=>resolve(image)
    image.onerror=()=>{failures.add(url);resolve(undefined)}
    image.src=url
  })
  cache.set(url,pending)
  while(cache.size>LIMIT)cache.delete(cache.keys().next().value!)
  return pending
}

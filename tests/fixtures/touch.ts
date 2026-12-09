import { expect, type Locator } from '@playwright/test'

/** Check the rendered state, not merely a CSS source reference or asset count. */
export async function uiTexture(control:Locator,id:string,property='background-image'){
  const element=control.first()
  await expect(element).toBeVisible()
  await expect.poll(()=>element.evaluate((node,key)=>getComputedStyle(node).getPropertyValue(key),property)).toContain(`/art/production/ui/${id}.png`)
  const decoded=await element.evaluate(async(node,key)=>{
    const value=getComputedStyle(node).getPropertyValue(key),url=value.match(/url\(["']?([^"')]+)["']?\)/)?.[1]
    if(!url)throw Error(`No rendered ${key} texture`)
    const image=new Image();image.src=url;await image.decode()
    return {width:image.naturalWidth,height:image.naturalHeight}
  },property)
  expect(decoded.width).toBeGreaterThan(0);expect(decoded.height).toBeGreaterThan(0)
}

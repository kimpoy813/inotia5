import { inflateSync } from 'node:zlib'

/** Small test-only RGBA8 PNG reader. No browser or runtime dependency for native-cell checks. */
export function rgbaPng(bytes:Buffer){
  if(bytes.subarray(0,8).toString('hex')!=='89504e470d0a1a0a')throw new Error('Not a PNG')
  const width=bytes.readUInt32BE(16),height=bytes.readUInt32BE(20)
  if(bytes[24]!==8||bytes[25]!==6||bytes[28]!==0)throw new Error('Expected noninterlaced RGBA8 PNG')
  const chunks:Buffer[]=[]
  for(let i=8;i<bytes.length;){const size=bytes.readUInt32BE(i),type=bytes.subarray(i+4,i+8).toString();if(type==='IDAT')chunks.push(bytes.subarray(i+8,i+8+size));i+=size+12}
  const stride=width*4,packed=inflateSync(Buffer.concat(chunks)),rgba=new Uint8Array(stride*height)
  const paeth=(a:number,b:number,c:number)=>{const p=a+b-c,pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-c);return pa<=pb&&pa<=pc?a:pb<=pc?b:c}
  for(let y=0;y<height;y++){
    const start=y*(stride+1),filter=packed[start]
    if(filter>4)throw new Error('Unknown PNG filter')
    for(let x=0;x<stride;x++){
      const i=y*stride+x,a=x>=4?rgba[i-4]:0,b=y?rgba[i-stride]:0,c=x>=4&&y?rgba[i-stride-4]:0
      rgba[i]=(packed[start+x+1]+(filter===0?0:filter===1?a:filter===2?b:filter===3?Math.floor((a+b)/2):paeth(a,b,c)))&255
    }
  }
  return {width,height,rgba}
}

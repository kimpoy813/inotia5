from pathlib import Path
from PIL import Image
import json
root=Path(__file__).resolve().parent/'public'
m=json.loads((root/'art/redesign/manifest.json').read_text())
count=0
for group in ('human','enemy','terrain','props','features','items','skills','effects','ui'):
 for key,entry in m[group].items():
  path=root/entry['url'].lstrip('/')
  with Image.open(path) as im:
   assert im.mode=='RGBA',(group,key,im.mode)
   if group in ('human','enemy','effects'):
    w,h=entry['cell'];n=entry['frames'];rows=len(entry.get('rows',[0]));assert im.size==(w*n,h*rows),(key,im.size)
    for y in range(rows):
     for x in range(n):assert im.crop((x*w,y*h,(x+1)*w,(y+1)*h)).getbbox(),(key,x,y)
   elif group=='terrain':assert im.size==(80,208),(key,im.size)
   elif group=='ui':assert im.size==(192,64),(key,im.size)
   else:assert list(im.size)==entry['size'],(key,im.size)
   assert im.getbbox(),(group,key)
  count+=1
assert count==539,count
assert len(m['human'])==302 and len(m['enemy'])==16 and len(m['skills'])==36 and len(m['items'])==36
print(f'PASS: {count} manifest PNGs, native dimensions, nonempty animation cells and expected catalog counts.')

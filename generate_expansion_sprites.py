"""Original procedural candidate assets for Chapters III–VII. Requires Pillow.
Does not execute the original generator's top-level loops or overwrite existing artwork."""
from pathlib import Path
import ast, json, math, random
from PIL import Image, ImageDraw
root=Path(__file__).resolve().parent
out=root/'public/art/expansion'
source=ast.parse((root/'generate_sprites.py').read_text())
# Reuse only pure drawing functions and the palette constants; do not run original generation.
wanted={'P','rgb','shade','human','enemy','prop','icon'}
constants={'E','GOLD','HI','STEEL','classes','skins','dyes','props','grounds'}
nodes=[]
for node in source.body:
 if isinstance(node,(ast.FunctionDef,ast.ClassDef)) and node.name in wanted: nodes.append(node)
 elif isinstance(node,ast.Assign) and all(isinstance(t,ast.Name) and t.id in constants for t in node.targets): nodes.append(node)
ns={'Image':Image,'ImageDraw':ImageDraw,'math':math,'random':random}
exec(compile(ast.Module(body=nodes,type_ignores=[]),'<original sprite functions>','exec'),ns)
human,enemy,prop,icon,shade=[ns[k] for k in ('human','enemy','prop','icon','shade')]
M={'version':1,'notes':'Original programmatic candidate art; review at native scale. Not hand-painted or gameplay screenshots.','human':{},'enemy':{},'terrain':{},'props':{},'items':{},'portraits':{},'cinematics':{},'effects':{}}
def put(group,key,im,**meta):
 path=f'{group}/{key}.png';p=out/path;p.parent.mkdir(parents=True,exist_ok=True);im.save(p,optimize=True)
 M[group][key]={'url':'/art/expansion/'+path,'size':list(im.size),**meta}
 return im
def atlas(w,h,rows,frames,draw):
 a=Image.new('RGBA',(w*frames,h*rows))
 for row in range(rows):
  for f in range(frames):
   im=draw(row,f)
   assert im.size==(w,h)
   a.paste(im,(f*w,row*h))
 return a
def tint(c,n):return shade(c,n)
grounds=['grass','path','stone','water','bridge','moss','wall','slate','snow','abyss','cobbles','marble','grate']
def terrain(palette,seed):
 grass,path,stone=palette;rng=random.Random(seed);im=Image.new('RGBA',(80,208));d=ImageDraw.Draw(im)
 cols=[grass,path,stone,'#405f73','#8b7152',tint(grass,-18),tint(stone,-35),tint(stone,-15),'#a6b5be','#181826',stone,tint(stone,24),'#54515d']
 for y,g in enumerate(grounds):
  for x in range(5):
   ox=x*16;oy=y*16;c=cols[y];d.rectangle((ox,oy,ox+15,oy+15),fill=c)
   if g in ('stone','wall','slate','cobbles','marble','bridge','grate'):
    for dy in (0,8):
     d.line((ox,oy+dy,ox+15,oy+dy),fill=tint(c,-24))
     mid=ox+(4 if dy else 11)
     d.line((mid,oy+dy,mid,oy+dy+7),fill=tint(c,-22))
     d.line((ox,oy+dy+1,ox+15,oy+dy+1),fill=tint(c,19))
   elif g=='water':
    for dy in (3,10):d.line((ox+2,oy+dy,ox+10,oy+dy),fill=tint(c,22))
   for _ in range(8):
    xx=ox+rng.randrange(16);yy=oy+rng.randrange(16);d.point((xx,yy),fill=tint(c,rng.choice([-14,-8,10,18])))
 return im
def sigil(d,x,y,c,r):
 d.polygon([(x,y-r),(x+r,y),(x,y+r),(x-r,y)],fill=tint(c,-28),outline=tint(c,55))
 d.line((x-r+2,y,x,y-r+2,x+r-2,y),fill=tint(c,65),width=1)
def plate(ch,palette,ending=False):
 # Pixel landscape study, not a painted character scene.
 w,h=320,180;im=Image.new('RGBA',(w,h));d=ImageDraw.Draw(im);grass,path,stone=palette
 for y in range(h):d.line((0,y,w,y),fill=tint(stone,-45+int(y*.20)))
 d.ellipse((129,20,191,82),fill=tint(path,22),outline=tint(path,55),width=2)
 if ch>=6:d.ellipse((136,23,190,78),fill='#25202e')
 rng=random.Random(ch*97+int(ending))
 for layer,(base,c) in enumerate([(93,tint(stone,-28)),(119,tint(stone,-12)),(150,tint(grass,-25))]):
  pts=[(0,h),(0,base)]+[(x,base-rng.randrange(6,32)) for x in range(0,w+16,16)]+[(w,h)]
  d.polygon(pts,fill=c)
 for x in range(12,w,32):
  top=88+rng.randrange(-10,16);d.rectangle((x,top,x+15,154),fill=tint(stone,-25),outline='#22202b');d.polygon([(x-3,top),(x+7,top-18),(x+18,top)],fill=tint(path,-30));d.rectangle((x+6,top+13,x+9,top+21),fill=tint(path,30))
 d.polygon([(0,h),(120,133),(193,133),(w,h)],fill=tint(path,-23))
 for i in range(20):
  x=rng.randrange(w);y=rng.randrange(135,h);d.line((x,y,x+3,y),fill=tint(path,8))
 return im.resize((960,540),Image.Resampling.NEAREST)
def effect(color,mode):
 def frame(row,f):
  im=Image.new('RGBA',(64,64));d=ImageDraw.Draw(im);r=5+f*3;a=int(255*(1-f/9));c=(*ns['rgb'](color),a)
  if mode=='charge':d.line((4,32-f,58,32+f),fill=c,width=max(1,5-f//2));d.polygon([(58,32),(48,27),(48,37)],fill=c)
  elif mode=='fan':
   for j in (-1,0,1):d.line((32,34,32+j*r,34-r),fill=c,width=2)
  else:d.ellipse((32-r,32-r//2,32+r,32+r//2),outline=c,width=2)
  return im
 return atlas(64,64,1,8,frame)
for n in range(3,8):
 ch=json.loads((root/f'docs/campaign/chapter-{n}.json').read_text())
 for npc in ch['npcs']:
  k=npc['id'];color=npc['color'];cls=npc['classId'];sk=npc['skin'];sty=npc['style']
  a=atlas(60,54,4,9,lambda row,f:human(cls,row,f,color,sk,sty,k))
  put('human',k,a,cell=[60,54],rows=['south','west','east','north'],frames=9,footPad=3)
  face=human(cls,0,0,color,sk,sty,k).crop((11,0,49,33)).resize((152,132),Image.Resampling.NEAREST)
  put('portraits',k,face,description='Enlarged pixel portrait candidate; replace with bespoke portrait if appropriate.')
 for foe in ch['enemies']:
  k=foe['id'];w,h=foe['cell'];family=foe['artFamily'];color=foe['color']
  def draw(row,f):
   im=enemy(family,w,h,color,f)
   if foe['style']=='boss':
    d=ImageDraw.Draw(im);sigil(d,w//2,h//3,color,5)
   return im.transpose(Image.Transpose.FLIP_LEFT_RIGHT) if row else im
  put('enemy',k,atlas(w,h,2,9,draw),cell=[w,h],frames=9,rows=['east','west'],footPad=3,artFamily=family)
 for item in ch['items']:put('items',item['id'],icon(item['icon'],item['color'],item['id']))
 for region in ch['maps']:
  rid=region['id'];pal=region['palette'];put('terrain',rid,terrain(pal,region['seed']),tile=16,columns=5,rows=grounds)
  for k in sorted(set(p['kind'] for p in region['props'])):
   w,h=ns['props'][k]
   for v in range(3):
    im=prop(k,w,h,v)
    # Regional palette shifts deliberately preserve alpha and existing material shading.
    delta=tuple((a-b)//5 for a,b in zip(ns['rgb'](pal[2]),(110,110,110)))
    pixels=im.load()
    for y in range(h):
     for x in range(w):
      r,g,b,a=pixels[x,y]
      if a:pixels[x,y]=(max(0,min(255,r+delta[0])),max(0,min(255,g+delta[1])),max(0,min(255,b+delta[2])),a)
    put('props',f'{rid}-{k}-{v}',im,anchor=[.5,1])
 for label in ('opening','ending'):
  put('cinematics',f'chapter-{n}-{label}',plate(n,ch['maps'][0]['palette'],label=='ending'),description='Pixel landscape study; not final cinematic illustration.')
 for phase in ch['enemies'][-1]['phases']:
  put('effects',f'{ch["enemies"][-1]["id"]}-phase-{phase["phase"]}',effect(ch['enemies'][-1]['color'],phase['geometry']),cell=[64,64],frames=8,rows=['effect'],fps=16)
(out/'manifest.json').write_text(json.dumps(M,indent=2))
# Validate manifest coverage, RGBA and exact animation frame boundaries.
count=0
for group,entries in M.items():
 if not isinstance(entries,dict):continue
 for key,e in entries.items():
  with Image.open(root/'public'/e['url'].lstrip('/')) as im:
   assert im.mode=='RGBA' and list(im.size)==e['size'] and im.getbbox(),key
   if 'frames' in e:
    w,h=e['cell'];rows=len(e['rows']);assert im.size==(w*e['frames'],h*rows),key
    for row in range(rows):
     for f in range(e['frames']):assert im.crop((f*w,row*h,(f+1)*w,(row+1)*h)).getbbox(),(key,row,f)
  count+=1
assert len(M['human'])==15 and len(M['enemy'])==25 and len(M['items'])==50 and len(M['terrain'])==15
print('PASS:',count,'expansion PNGs', {k:len(v) for k,v in M.items() if isinstance(v,dict)})

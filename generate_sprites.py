from PIL import Image, ImageDraw
from pathlib import Path
import random, math, json, hashlib, zipfile
root=Path(__file__).resolve().parent; art=root/'public/art/redesign'; M={'version':1,'human':{},'enemy':{},'terrain':{},'props':{},'features':{},'items':{},'skills':{},'effects':{},'ui':{},'notes':'Original programmatically drawn candidate art; no extracted franchise art. Review before shipping.'}
def save(im,p):
 q=art/p; q.parent.mkdir(parents=True,exist_ok=True);im.save(q);return '/art/redesign/'+p
def rgb(c):return tuple(int(c[i:i+2],16) for i in (1,3,5)) if isinstance(c,str) else c
def shade(c,n):return tuple(max(0,min(255,v+n)) for v in rgb(c)[:3])
E='#22202b'; GOLD='#c6a36c'; HI='#f1d6a0'; STEEL='#aab8c0'
class P:
 def __init__(self,w,h):self.im=Image.new('RGBA',(w,h));self.d=ImageDraw.Draw(self.im);self.x=w//2;self.y=h-3
 def poly(self,pts,c,edge=None):self.d.polygon([(self.x+x,self.y+y) for x,y in pts],fill=c,outline=edge)
 def rect(self,x,y,w,h,c):self.d.rectangle((self.x+x,self.y+y,self.x+x+w-1,self.y+y+h-1),fill=c)
 def line(self,pts,c,w=1):self.d.line([(self.x+x,self.y+y) for x,y in pts],fill=c,width=w)
 def ell(self,x,y,rx,ry,c,edge=None):self.d.ellipse((self.x+x-rx,self.y+y-ry,self.x+x+rx,self.y+y+ry),fill=c,outline=edge)
 def gem(self,x,y,c,r=3):self.poly([(x,y-r),(x+r,y),(x,y+r),(x-r,y)],c,E);self.line([(x-r+1,y),(x,y-r+1)],shade(c,75));self.rect(x,y-1,1,1,'#fff2cf')
 def plate(self,pts,c):self.poly(pts,c,E);self.line(pts[:3],shade(c,50));self.line(pts[-2:],shade(c,-45))
 def weapon(self,x,y,tx,ty,c=STEEL,w=3):
  self.line([(x,y),(tx,ty)],E,w+3);self.line([(x,y),(tx,ty)],shade(c,-38),w+1);self.line([(x,y),(tx,ty)],c,w);self.line([(x-1,y),(tx-1,ty)],shade(c,65));self.line([(x-4,y-1),(x+4,y+1)],E,3);self.line([(x-3,y-1),(x+3,y+1)],GOLD,2);self.rect(x-1,y,3,4,'#6a493a')
classes={'knight':('#665d87','#3d3b54','#bca0df'),'assassin':('#893f50','#463442','#d59b8e'),'warlock':('#733e6c','#442c52','#ec956c'),'priest':('#a7b0ac','#5f7379','#f2cf82'),'ranger':('#627e54','#3e5342','#d8b276'),'warrior':('#688c9b','#4a5261','#e6ba72')}
skins=['#e9bc92','#b98260','#875b53','#efcbb9'];dyes=['#a44b50','#4e9094','#847dab','#ae8546','#658757','#a7a6aa']
# Costume clusters are layered, not tinted across the complete sprite.
def human(cls,direction,f,dye=None,skin=0,style=0,person=None):
 p=P(60,54);base,armor,accent=classes[cls];cloth=dye or base;skin=skins[skin];heavy=cls in ('knight','warrior');caster=cls in ('warlock','priest');hood=cls in ('ranger','warlock','assassin');back=direction==3;side=direction in (1,2);walk=[0,2,0,-2,0,0,0,0,0][f];bob=1 if f in (2,4,7) else 0;lean=3 if f==8 else 0
 # feet, legs and layered cape
 p.ell(0,1,11,2,(13,14,23,85));p.poly([(-10,-32),(8,-32),(12,-7),(7,-4),(0,-7),(-8,-3),(-13,-7)],shade(cloth,-43),E);p.poly([(-8,-30),(-1,-30),(-1,-9),(-7,-5),(-10,-8)],cloth);p.line([(-9,-25),(-10,-12),(-8,-8)],shade(cloth,35));p.line([(3,-27),(7,-12),(6,-7)],shade(cloth,-25))
 for s in (-1,1):
  x=s*4;yy=s*walk;p.plate([(x-3,-15),(x+3,-15),(x+3+yy,-5),(x+2+yy,-2),(x-3+yy,-2)],armor);p.plate([(x-3+yy,-6),(x+3+yy,-6),(x+5+yy,0),(x-4+yy,0)],'#494553');p.line([(x-2+yy,-4),(x+1+yy,-4)],GOLD)
 # body shaped as tapering torso; collar, cloth, chest
 p.plate([(-9,-33+bob),(-5,-36+bob),(6,-36+bob),(10,-31+bob),(7,-17+bob),(-7,-17+bob)],armor)
 p.poly([(-6,-32+bob),(0,-34+bob),(6,-31+bob),(4,-21+bob),(-4,-20+bob)],cloth,E)
 p.poly([(-5,-31+bob),(-1,-32+bob),(0,-22+bob),(-4,-23+bob)],shade(cloth,35));p.poly([(1,-32+bob),(5,-30+bob),(4,-23+bob),(1,-22+bob)],shade(cloth,-28))
 if heavy:
  for y in (-31,-27,-23):p.line([(-6,y+bob),(0,y+2+bob),(6,y+bob)],shade(armor,55));p.line([(-5,y+1+bob),(0,y+3+bob),(5,y+1+bob)],shade(armor,-30))
  p.gem(0,-28+bob,accent,2)
 elif caster:p.line([(-4,-33+bob),(-3,-21+bob),(0,-17+bob),(3,-21+bob),(4,-33+bob)],GOLD);p.gem(0,-26+bob,accent,2)
 else:p.line([(-6,-31+bob),(6,-22+bob)],'#b08b62',2);p.rect(-1,-28+bob,3,3,E)
 p.rect(-7,-18+bob,14,3,'#3c3035');p.rect(-6,-18+bob,12,1,GOLD);p.rect(-2,-19+bob,4,4,GOLD);p.rect(-1,-18+bob,2,2,E)
 # arms / pauldrons
 for s in (-1,1):
  x=s*10;ay= -28+bob + (2 if s*walk>0 else 0);attack=f in (5,6);tx=x+s*(5 if attack else 2);ty=ay-(8 if attack and s==1 else -9)
  p.line([(x,ay),(tx,ty)],E,6);p.line([(x,ay),(tx,ty)],armor,4);p.line([(x-1,ay),(tx-1,ty)],shade(armor,45),1);p.ell(tx,ty,2,2,skin,E)
  if heavy:p.plate([(x-5,ay-4),(x-2,ay-7),(x+3,ay-6),(x+5,ay-2),(x+3,ay+3),(x-3,ay+2)],shade(armor,25));p.line([(x-3,ay-4),(x+2,ay-5)],GOLD);p.rect(x-2,ay,2,1,HI)
  else:p.plate([(x-3,ay-5),(x+3,ay-5),(x+3,ay+1),(x-3,ay+2)],cloth)
 # head, hair, hood; face direction variations
 hy=-38+bob;hair={'tarek':'#837167','lyra':'#c4a36c','veyra':'#332d41','seris':'#c2b7cd','iona':'#88766b'}.get(person,'#54404c' if style==0 else '#9a7652')
 p.poly([(-8,hy-7),(-4,hy-10),(4,hy-10),(8,hy-6),(8,hy+4),(3,hy+8),(-4,hy+7),(-8,hy+2)],hair,E)
 if hood:
  p.poly([(-10,hy+4),(-10,hy-3),(-6,hy-10),(0,hy-12),(6,hy-10),(10,hy-3),(10,hy+4),(5,hy+7),(-5,hy+7)],shade(cloth,-23),E);p.line([(-8,hy-3),(-5,hy-9),(0,hy-10),(5,hy-8)],shade(cloth,45));p.line([(-8,hy+4),(-6,hy+7),(5,hy+7)],GOLD)
 if not back:
  p.poly([(-5,hy-3),(-1,hy-5),(5,hy-3),(6,hy+3),(2,hy+7),(-3,hy+6),(-6,hy+2)],skin,E);p.poly([(-5,hy-2),(-2,hy-4),(1,hy-3),(-2,hy+3),(-4,hy+3)],shade(skin,28));p.line([(-4,hy),( -1,hy)],'#4b3941');p.line([(2,hy),(4,hy)],'#4b3941');p.rect(-3,hy+1,1,1,'#f8eedb');p.rect(3,hy+1,1,1,'#f8eedb');p.rect(0,hy+3,2,1,shade(skin,-45));p.line([(-2,hy+5),(2,hy+5)],shade(skin,-30))
  if hood:p.line([(-6,hy-3),(-3,hy-6),(3,hy-6),(6,hy-3)],shade(cloth,25),2)
  else:p.poly([(-7,hy-7),(-3,hy-9),(4,hy-8),(7,hy-4),(2,hy-5),(-1,hy-2),(-2,hy-5),(-6,hy-1)],hair);p.line([(-5,hy-7),(-1,hy-8),(3,hy-7)],shade(hair,42))
  if cls=='assassin':p.poly([(-5,hy+2),(5,hy+2),(4,hy+6),(-3,hy+7)],shade(cloth,-35));p.line([(-4,hy+3),(4,hy+3)],shade(cloth,30))
 else:p.line([(-4,hy-7),(-5,hy),(0,hy+5)],shade(hair if not hood else cloth,45),2)
 if side:
  # Three-quarter profile, with one visible eye and a projected nose.
  p.poly([(-6,hy-5),(2,hy-6),(5,hy-2),(8,hy+1),(5,hy+2),(5,hy+5),(0,hy+7),(-4,hy+5)],skin,E)
  p.poly([(-6,hy-5),(-2,hy-6),(0,hy-1),(-2,hy+4),(-5,hy+3)],hair if not hood else shade(cloth,-22))
  p.rect(3,hy-1,2,1,'#483740');p.rect(4,hy,1,1,'#f6e8d2');p.rect(5,hy+3,1,1,shade(skin,-40))
  if cls=='assassin':p.poly([(-4,hy+2),(6,hy+2),(4,hy+6),(-1,hy+7)],shade(cloth,-30),E)
 if back:
  p.poly([(-7,-32+bob),(0,-35+bob),(7,-32+bob),(9,-18+bob),(0,-20+bob),(-9,-17+bob)],shade(cloth,-15),E);p.line([(-4,-31+bob),(-4,-20+bob)],shade(cloth,35),2);p.line([(0,-33+bob),(0,-21+bob)],shade(cloth,-30),2);p.line([(4,-31+bob),(5,-21+bob)],shade(cloth,25));p.gem(0,-29+bob,accent,2)
 if cls=='knight':p.line([(-7,hy-7),(0,hy-11),(7,hy-7)],GOLD,2);p.gem(0,hy-6,accent,2)
 if cls=='priest':p.line([(-5,hy-8),(0,hy-10),(5,hy-8)],GOLD);p.gem(0,hy-6,accent,2)
 # equipment follows action pose
 sy=-19+bob; tx=25 if f==5 else 20;ty=-33 if f==5 else -43 if f==6 else -7
 if cls in ('knight','warrior'):p.weapon(12,sy,tx,ty,STEEL,4 if cls=='knight' else 3)
 if cls=='warrior':p.plate([(-17,-31),(-10,-34),(-3,-31),(-4,-20),(-10,-13),(-16,-20)],'#708493');p.line([(-15,-30),(-10,-32),(-5,-30)],GOLD,2);p.gem(-10,-24,accent,3)
 if cls=='assassin':p.weapon(13,sy,22,ty,STEEL,2);p.weapon(-13,sy,-22,-12 if f!=5 else -31,STEEL,2)
 if caster:
  p.line([(15,-2),(15,-43)],E,4);p.line([(15,-2),(15,-43)],'#896b4d',2);p.line([(14,-5),(14,-42)],GOLD);p.ell(15,-44,5,5,shade(accent,-42),E);p.gem(15,-44,accent,4)
  if f==6:p.ell(15,-44,7,7,(250,199,123,45));p.gem(15,-44,accent,4)
 if cls=='ranger':
  p.line([(12,-36),(18,-31),(20,-25),(18,-18),(12,-12)],E,4);p.line([(12,-36),(18,-31),(20,-25),(18,-18),(12,-12)],GOLD,2);p.line([(12,-36),(10,-25),(12,-12)],'#e7dcb8');p.line([(9,-24),(25,-24)],STEEL);p.poly([(25,-24),(21,-26),(21,-22)],STEEL)
 im=p.im
 if direction==1:im=im.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
 # east/west slight 3/4 silhouette: offset whole torso only via affine not smoothing
 if f==8:im=im.rotate(-12 if direction!=1 else 12,resample=Image.Resampling.NEAREST,center=(30,51))
 return im
for cls in classes:
 for dye in range(6):
  for skin in range(4):
   for style in range(2):
    atlas=Image.new('RGBA',(540,216))
    for row in range(4):
     for f in range(9):atlas.paste(human(cls,row,f,dyes[dye],skin,style),(f*60,row*54))
    k=f'{cls}-{dye}-{skin}-{style}';M['human'][k]={'url':save(atlas,'humans/'+k+'.png'),'cell':[60,54],'rows':['south','west','east','north'],'frames':9,'footPad':3}
npcs={'tarek':('warrior',3,1,0),'lyra':('priest',1,0,1),'veyra':('assassin',0,2,1),'seris':('warlock',2,3,1),'guard':('warrior',3,0,1),'mara':('warrior',0,2,1),'corin':('ranger',4,1,0),'iona':('priest',3,1,1),'mira':('ranger',2,3,0),'gatekeeper':('knight',5,0,0),'ren':('ranger',1,1,0),'forge-city':('warrior',1,2,1),'ellan':('ranger',1,2,1),'bess':('priest',3,1,1)}
for k,(cls,dye,skin,style) in npcs.items():
 a=Image.new('RGBA',(540,216))
 for row in range(4):
  for f in range(9):a.paste(human(cls,row,f,dyes[dye],skin,style,k),(f*60,row*54))
 M['human'][k]={'url':save(a,'npcs/'+k+'.png'),'cell':[60,54],'rows':['south','west','east','north'],'frames':9,'footPad':3}
# Enemy families: original silhouette and material, special boss armor/bark.
enemies={'omen':(48,43,'#bb8ce6'),'slime':(48,43,'#6cbca6'),'goblin':(48,43,'#87985c'),'bat':(48,43,'#9287b9'),'bandit':(48,43,'#a76e59'),'wolf':(48,43,'#789496'),'spider':(48,43,'#a983ac'),'wisp':(48,43,'#80d9c7'),'skeleton':(48,53,'#d4c4a2'),'guardian':(54,57,'#6da8ae'),'siltmaw':(62,43,'#7f9b70'),'bellwing':(62,43,'#b09cd4'),'bailiff':(48,50,'#bc8d66'),'archiveHusk':(67,67,'#80b9b3'),'hollow':(100,94,'#c39c82'),'warden':(86,88,'#81a970')}
def enemy(k,w,h,c,f):
 p=P(w,h);lo=shade(c,-48);hi=shade(c,55);mid=shade(c,-20);s=[0,2,0,-2,0,0,0,0,0][f];attack=f in (5,6);hurt=f==7;p.ell(0,1,min(w//3,22),3,(15,17,24,75))
 if k=='slime':
  H=24+abs(s)*2+(3 if attack else 0);p.poly([(-20,0),(-18,-8),(-12,-10),(-11,-H+7),(-5,-H),(5,-H),(12,-H+8),(14,-8),(19,-4),(20,0),(9,2),(-12,2)],lo,E);p.poly([(-14,-5),(-9,-H+8),(-4,-H+2),(5,-H+2),(11,-H+8),(13,-5),(5,-2),(-8,-2)],c);p.line([(-9,-H+7),(-5,-H+3),(2,-H+3)],hi,2);p.ell(-5,-H+11,2,3,E);p.ell(5,-H+11,2,3,E);p.rect(-5,-H+9,1,2,'#fff0db');p.rect(5,-H+9,1,2,'#fff0db');p.gem(1,-7,'#b8ddc4',4)
 elif k in ('omen','wisp'):
  y=-19+s;p.poly([(-13,y+8),(-11,y-4),(-5,y-11),(0,y-18),(3,y-10),(9,y-8),(13,y-1),(9,y+8),(2,y+12),(-5,y+9)],lo,E);p.poly([(-8,y+4),(-6,y-5),(0,y-11),(6,y-5),(8,y+1),(2,y+8)],c);p.gem(0,y,c,7);p.gem(0,y,'#f8e9d1',3)
  for i in range(5):p.gem(int(math.sin(i*2+f*.5)*17),y+int(math.cos(i*2+f*.5)*13),hi,1)
 elif k in ('bat','bellwing'):
  y=-20;ww=w//2-3
  for sign in (-1,1):
   pts=[(sign*3,y),(sign*8,y-7),(sign*(ww-8),y-11+s*2),(sign*ww,y-5+s*2),(sign*(ww-3),y+7),(sign*(ww-8),y+3),(sign*(ww-12),y+9),(sign*8,y+4)]
   p.poly(pts,lo,E);p.line(pts[1:4],c,2);p.line([(sign*5,y),(sign*(ww-8),y-9+s*2)],hi);p.line([(sign*5,y),(sign*(ww-12),y+7)],mid)
  p.poly([(-6,y+4),(-6,y-5),(-3,y-10),(0,y-5),(4,y-10),(6,y-4),(6,y+6),(0,y+11)],c,E);p.rect(-4,y-2,2,1,'#f6ca9b');p.rect(2,y-2,2,1,'#f6ca9b');p.gem(0,y+4,GOLD if k=='bellwing' else hi,3)
 elif k in ('wolf','siltmaw'):
  for x in (-15,-8,8,15):p.plate([(x-3,-14),(x+2,-14),(x+2+s*(1 if x>0 else -1),-2),(x-3+s*(1 if x>0 else -1),0)],lo)
  p.poly([(-24,-14),(-20,-23),(-15,-17),(-9,-24),(4,-25),(12,-29),(17,-30),(20,-24),(min(w//2-2,28),-17),(20,-12),(10,-15),(4,-10),(-12,-10)],lo,E);p.poly([(-17,-17),(-8,-22),(5,-23),(12,-27),(17,-25),(20,-20),(11,-17),(3,-14),(-10,-14)],c);p.line([(-12,-21),(-3,-23),(8,-25),(14,-28)],hi,2);p.rect(17,-23,2,2,'#edba8b');p.rect(min(w//2-4,23),-17,3,2,E)
  if k=='siltmaw':
   for i in range(-15,12,5):p.poly([(i,-23),(i+3,-30),(i+6,-24)],hi,E)
 elif k=='spider':
  for sign in (-1,1):
   for i in range(4):
    pts=[(sign*5,-13),(sign*(12+i%2*5),-24+i*5+s),(sign*(18+i%2*3),-12+i*3-s)];p.line(pts,E,4);p.line(pts,c,2);p.line(pts[:2],hi)
  p.ell(0,-18,10,10,lo,E);p.ell(-2,-20,6,6,c);p.gem(0,-21,hi,4);p.ell(0,-9,6,5,mid,E)
  for x in (-4,-1,2,4):p.rect(x,-10,1,1,'#ffdb9b')
 else:
  # biped armor proportions, distinct shoulders, crest, weapon and monster material
  boss=k in ('hollow','warden','archiveHusk');H=min(h-5,78 if boss else 46 if k in ('guardian','bailiff','skeleton') else 36);B=int(H*.22);head=-int(H*.8);ch=-int(H*.52)
  for sign in (-1,1):
   x=sign*int(B*.55);p.plate([(x-5,ch+6),(x+5,ch+6),(x+5+s*sign,-6),(x+7+s*sign,0),(x-6+s*sign,0)],lo);p.line([(x-2,ch+9),(x-2+s*sign,-6)],c,2)
  p.poly([(-B,ch-12),(-B//2,head+3),(B//2,head+3),(B,ch-12),(B-3,ch+8),(B//2,-9),(-B//2,-9),(-B+3,ch+8)],lo,E);p.plate([(-B+3,ch-13),(0,ch-17),(B-3,ch-13),(B-6,ch+2),(0,ch+8),(-B+6,ch+2)],c);p.gem(0,ch-6,hi,5 if boss else 3)
  for sign in (-1,1):
   x=sign*(B+3);p.line([(x,ch-8),(x+sign*(5 if attack else 2),ch+12)],E,9 if boss else 6);p.line([(x,ch-8),(x+sign*(5 if attack else 2),ch+12)],mid,6 if boss else 4);p.plate([(x-6,ch-12),(x,ch-18),(x+6,ch-12),(x+4,ch-5),(x-5,ch-5)],c);p.line([(x-4,ch-12),(x,ch-16),(x+4,ch-12)],hi)
  r=8 if boss else 6;p.poly([(-r,head+5),(-r-1,head-4),(-r//2,head-10),(r//2,head-10),(r+1,head-4),(r,head+5),(0,head+9)],c,E);p.poly([(-r+2,head-3),(0,head-6),(r-2,head-3),(r-3,head+4),(0,head+6),(-r+3,head+4)],lo);p.rect(-r+3,head,3,2,'#f0d49f');p.rect(r-5,head,3,2,'#f0d49f')
  if k=='warden':
   for sign in (-1,1):
    p.line([(sign*B,ch-14),(sign*(B+6),head-5),(sign*(B+11),head-13)],lo,5);p.line([(sign*(B+6),head-5),(sign*(B+3),head-18)],c,3);p.line([(sign*B,ch-1),(sign*(B-5),-7)],hi,2)
  elif k in ('guardian','hollow','bailiff','archiveHusk','bandit','goblin','skeleton'):
   x=min(w//2-9,B+5);p.weapon(x,ch+10,min(w//2-3,x+9),head-8 if attack else -4,STEEL,5 if boss else 2)
   if k in ('hollow','bailiff','guardian'):p.plate([(-B-8,ch-9),(-B+1,ch-15),(-B+9,ch-9),(-B+7,ch+11),(-B,ch+17),(-B-6,ch+11)],mid);p.gem(-B,ch,GOLD,4)
  if k=='goblin':p.poly([(-8,head),(-15,head-4),(-9,head+7)],c,E);p.poly([(8,head),(15,head-4),(9,head+7)],c,E)
  if k=='skeleton':
   for yy in range(ch-11,ch+3,4):p.line([(-B+3,yy),(0,yy+2),(B-3,yy)],hi,2)
  if k in ('hollow','archiveHusk','warden'):
   for x,y in [(-B+4,ch-2),(B-3,ch-2),(0,head-7)]:p.gem(x,y,hi,3)
 if hurt:p.line([(-5,-8),(4,-16)],'#f4e0c2')
 return p.im
for k,(w,h,c) in enemies.items():
 a=Image.new('RGBA',(w*9,h*2))
 for f in range(9):
  im=enemy(k,w,h,c,f);a.paste(im,(f*w,0));a.paste(im.transpose(Image.Transpose.FLIP_LEFT_RIGHT),(f*w,h))
 M['enemy'][k]={'url':save(a,'enemies/'+k+'.png'),'cell':[w,h],'frames':9,'rows':['native','mirrored'],'footPad':3}
regions={'village':('#536c42','#927b59','#7a8077'),'road':('#465f3b','#8c7356','#686f66'),'forest':('#314b43','#62624e','#555f68'),'spire':('#474258','#605969','#65627a'),'pass':('#8196a4','#79818a','#657784'),'capital':('#394e4c','#505b5e','#65737b'),'archive':('#334b4c','#4c5961','#52656e'),'bellvault':('#3a414d','#545364','#69617c')}
grounds=['grass','path','stone','water','bridge','moss','wall','slate','snow','abyss','cobbles','marble','grate']
for region,(grass,path,stone) in regions.items():
 a=Image.new('RGBA',(80,16*len(grounds)))
 for row,g in enumerate(grounds):
  for v in range(5):
   r=random.Random(f'{region}/{g}/{v}');c={'grass':grass,'moss':shade(grass,-15),'path':path,'stone':stone,'water':'#32546b','bridge':'#775c44','wall':shade(stone,-30),'slate':shade(stone,-10),'snow':'#a8b7bd','abyss':'#171c2b','cobbles':stone,'marble':shade(stone,30),'grate':'#45555d'}[g]; im=Image.new('RGBA',(16,16),c);d=ImageDraw.Draw(im)
   if g in ('stone','slate','cobbles','wall','marble'):
    for y in (0,8):
     off=4 if y==8 else 0
     for x in range(-8+off,16,8):
      d.rectangle((x,y,x+7,y+7),fill=shade(c,r.randint(-10,12)),outline=shade(c,-22));d.line((x+1,y+1,x+6,y+1),fill=shade(c,15));d.line((x+1,y+1,x+1,y+5),fill=shade(c,8))
    if v in (2,4):d.line((2,2,5,4,4,7,9,10),fill=shade(c,-30))
   elif g in ('bridge','grate'):
    for y in range(0,16,4):d.line((0,y,15,y),fill=shade(c,-35));d.line((0,y+1,15,y+1),fill=shade(c,20))
    for x in (1,14):d.line((x,0,x,15),fill=shade(c,-12),width=2)
   elif g=='water':
    for i in range(5):
     x,y=r.randrange(13),r.randrange(16);d.line((x,y,x+r.randrange(2,5),y),fill=shade(c,r.randint(9,27)))
   elif g!='abyss':
    for i in range(12):
     x,y=r.randrange(16),r.randrange(16);col=shade(c,r.choice([-15,-8,9,17]));d.point((x,y),fill=col)
     if g in ('grass','moss') and i<4:d.line((x,y,x-1,y-2,x+1,y-1),fill=col)
     elif g=='path' and i<4:d.line((x,y,x+1,y),fill=col)
   a.paste(im,(v*16,row*16))
 M['terrain'][region]={'url':save(a,'terrain/'+region+'.png'),'cell':[16,16],'rows':grounds,'columns':5}
# Props use exact original native footprints. Each is an independent transparent PNG.
props={'pine':(60,84),'oak':(70,71),'rock':(42,30),'house':(110,104),'fence':(21,24),'bush':(37,31),'lamp':(22,48),'well':(45,39),'column':(30,54),'arch':(88,104),'crystal':(36,46),'banner':(22,42),'crate':(30,24),'lily':(18,12),'wardhall':(114,126),'balcony':(106,110),'stall':(59,46),'skiff':(72,28),'shelf':(57,52),'bell':(140,140),'organ':(76,108),'lift':(53,40)}
def prop(k,w,h,v):
 p=P(w,h);r=random.Random(f'{k}/{v}');a=w//2-3;b=h-5;stone='#777b7d';wood='#886344';green=['#456e48','#375a49','#536b4e'][v%3];roof=['#72545d','#536b75','#786148'][v%3]
 if k in ('pine','oak','bush'):
  if k!='bush':p.plate([(-5,0),(-4,-b+15),(3,-b+13),(6,0)],wood);p.line([(-2,-b+18),(-2,-4)],shade(wood,40),2)
  if k=='pine':
   for i in range(4):
    y=-b+i*int(b*.19);x=int(a*(.35+i*.2));p.poly([(0,y),(-x,y+int(b*.35)),(-x+7,y+int(b*.32)),(-x+9,y+int(b*.41)),(0,y+int(b*.37)),(x,y+int(b*.39)),(x-3,y+int(b*.29))],shade(green,-20),E);p.poly([(0,y+2),(-x+3,y+int(b*.32)),(-x+8,y+int(b*.3)),(0,y+int(b*.26)),(x-4,y+int(b*.34))],green);p.line([(0,y+3),(-x+4,y+int(b*.3))],shade(green,38),2)
  else:
   # Continuous canopy silhouette with many interlocking clusters and top-left highlights.
   for i in range(34):
    ang=r.uniform(0,math.tau);rr=r.uniform(.05,.85);x=int(math.cos(ang)*(a-6)*rr);y=int(-b*.56+math.sin(ang)*b*.37*rr);rad=r.randint(max(4,a//6),max(6,a//3));p.ell(x,y,rad,max(4,rad-2),shade(green,-31),E)
   for i in range(55):
    ang=r.uniform(0,math.tau);rr=r.uniform(.02,.76);x=int(math.cos(ang)*(a-6)*rr);y=int(-b*.57+math.sin(ang)*b*.33*rr);rad=r.randint(3,max(5,a//4));p.ell(x,y,rad,max(2,rad-3),shade(green,r.randrange(-12,28)));p.line([(x-rad+1,y),(x-rad//2,y-2),(x+1,y-3)],shade(green,36))
   for i in range(80):
    x=r.randint(-a+6,a-6);y=r.randint(-b+10,-max(10,b//3));xx=p.x+x;yy=p.y+y
    if 0<=xx<w and 0<=yy<h and p.im.getpixel((xx,yy))[3]:p.line([(x,y),(x+2,y-1)],shade(green,r.randrange(15,40)))
 elif k in ('house','wardhall','balcony','stall'):
  body=int(b*.58);p.plate([(-a+5,-body), (a-5,-body),(a-5,0),(-a+5,0)],'#a49a80');p.rect(-a+7,-body+5,2,body-6,wood);p.rect(a-9,-body+5,2,body-6,wood)
  for y in range(-body+8,0,10):p.line([(-a+8,y),(a-8,y)],'#827b6b')
  p.poly([(-a,-body),(0,-b),(a,-body),(a-5,-body+6),(-a+5,-body+6)],shade(roof,-30),E);p.poly([(-a+4,-body),(0,-b+3),(a-4,-body),(a-7,-body+3),(-a+7,-body+3)],roof)
  for y in range(-b+10,-body+2,6):
   ww=int(a*(y+b)/(b-body));p.line([(-ww+2,y),(ww-2,y)],shade(roof,-21));p.line([(-ww+2,y-1),(ww-2,y-1)],shade(roof,23))
   for x in range(-ww+4,ww-4,9):p.line([(x,y-4),(x-2,y)],shade(roof,-12))
  for x in (-a//2,a//2):p.rect(x-5,-body+12,11,15,E);p.rect(x-4,-body+13,9,12,'#e0bb78');p.line([(x,-body+13),(x,-body+25)],wood,2);p.line([(x-4,-body+19),(x+4,-body+19)],wood,2)
  p.poly([(-9,0),(-9,-23),(-5,-28),(5,-28),(9,-23),(9,0)],wood,E);p.line([(-6,-22),(-6,-2)],shade(wood,45),2);p.rect(4,-12,2,2,GOLD)
 elif k in ('rock','crystal'):
  if k=='rock':p.plate([(-a,0),(-a+1,-b//2),(-a//2,-b),(a//3,-b+3),(a,-b//2),(a,0)],stone);p.poly([(-a+3,-b//2),(-a//2,-b+2),(a//3,-b+5),(0,-b//2),(-a//2,-4)],shade(stone,22));p.line([(0,-b//2),(3,-3)],shade(stone,-30))
  else:
   for x,hh in ((-9,b//2),(0,b),(8,b*2//3)):
    p.plate([(x-5,0),(x-6,-hh+8),(x,-hh),(x+5,-hh+8),(x+5,0)],'#7a9eb2');p.line([(x,-hh+2),(x-3,-hh+9),(x-3,-2)],'#c7e0cf',2)
 elif k in ('arch','column'):
  xs=[0] if k=='column' else [-a+10,a-10]
  for x in xs:
   p.plate([(x-9,0),(x-9,-b+8),(x+9,-b+8),(x+9,0)],stone)
   for y in range(-b+12,0,9):p.line([(x-8,y),(x+8,y)],shade(stone,-32));p.line([(x-7,y+1),(x+6,y+1)],shade(stone,23))
   for y in (-b+7,-5):p.plate([(x-12,y),(x+12,y),(x+12,y+5),(x-12,y+5)],shade(stone,15))
  if k=='arch':
   p.poly([(-a,-b+25),(-a+8,-b+8),(0,-b),(a-8,-b+8),(a,-b+25),(a-16,-b+25),(a-21,-b+16),(0,-b+12),(-a+21,-b+16),(-a+16,-b+25)],stone,E);p.line([(-a+8,-b+8),(0,-b+2),(a-8,-b+8)],shade(stone,40),2);p.gem(0,-b+10,GOLD,4)
 elif k in ('bell','organ'):
  if k=='bell':
   p.poly([(-a+12,-8),(-a+18,-b//2),(-a+25,-b+22),(-13,-b+5),(13,-b+5),(a-25,-b+22),(a-18,-b//2),(a-12,-8)],'#876644',E);p.poly([(-a+20,-11),(-a+27,-b//2),(-a+34,-b+23),(-12,-b+8),(3,-b+8),(-9,-b//2),(-18,-11)],'#bd9860');p.ell(0,-8,a-12,8,'#5b4438',E);p.ell(0,-8,a-24,4,'#332e31');p.ell(0,0,9,4,GOLD,E);p.line([(-a+20,-22),(a-20,-22)],HI,2)
  else:
   for i,x in enumerate(range(-a+5,a-3,7)):
    hh=b-abs(x)*2;p.plate([(x,-12),(x,-hh),(x+5,-hh),(x+5,-12)],'#a78b5e');p.rect(x+1,-hh+4,1,hh-18,HI)
   p.plate([(-a,-21),(a,-21),(a,0),(-a,0)],wood)
 elif k=='lamp':p.plate([(-2,0),(-2,-b+14),(2,-b+14),(2,0)],wood);p.plate([(-7,-b+6),(0,-b),(7,-b+6),(6,-b+17),(-6,-b+17)],GOLD);p.rect(-4,-b+7,9,9,'#f3d78c');p.line([(0,-b+7),(0,-b+15)],wood)
 elif k=='banner':p.line([(-a,0),(-a,-b),(a,-b)],wood,2);p.poly([(-a+2,-b+2),(a,-b+2),(a,-8),(0,-14),(-a+2,-8)],roof,E);p.line([(-a+3,-b+3),(-a+3,-12)],GOLD);p.gem(0,-b//2,GOLD,3)
 elif k=='lily':p.ell(0,-2,a,3,green,E);p.gem(1,-5,'#d6b4c4',2)
 elif k=='skiff':p.poly([(-a,-b+6),(-a+7,-3),(a-8,0),(a,-b+5),(a-10,-b+1),(-a+10,-b+1)],wood,E);p.poly([(-a+9,-b+5),(a-9,-b+5),(a-14,-7),(-a+15,-7)],'#493c35');p.line([(-a+4,-b+6),(a-4,-b+6)],GOLD)
 elif k=='well':p.ell(0,-b//2,a,9,stone,E);p.rect(-a,-b//2,a*2,14,stone);p.ell(0,-b//2,a,8,shade(stone,35),E);p.ell(0,-b//2,a-5,5,'#253b45',E);p.line([(-a+4,-b//2+9),(-a+4,-b),(a-4,-b),(a-4,-b//2+9)],wood,3)
 elif k=='fence':
  for x in (-a+2,a-2):p.plate([(x-2,0),(x-2,-b+3),(x,-b),(x+2,-b+3),(x+2,0)],wood)
  for y in (-b+7,-6):p.line([(-a,y),(a,y)],wood,3);p.line([(-a,y-1),(a,y-1)],shade(wood,40))
 else:
  p.plate([(-a,-b),(a,-b),(a,0),(-a,0)],wood)
  for y in range(-b+5,0,6):p.line([(-a+2,y),(a-2,y)],shade(wood,-26));p.line([(-a+2,y-1),(a-2,y-1)],shade(wood,30))
  if k=='crate':p.line([(-a+2,-b+3),(a-2,-2)],GOLD,3);p.line([(a-2,-b+3),(-a+2,-2)],GOLD,2)
  if k=='shelf':
   for y in range(-b+10,-2,13):
    for x in range(-a+5,a-5,5):p.rect(x,y-7,3,7,r.choice([roof,green,'#b39a6f',stone]))
 return p.im
for k,(w,h) in props.items():
 for v in range(3):M['props'][f'{k}-{v}']={'url':save(prop(k,w,h,v),f'props/{k}-{v}.png'),'size':[w,h]}
# Item/skill symbols designed at 24x24; outline and directional metal highlights.
def icon(g,c,seed):
 p=P(24,24);p.y=20;lo=shade(c,-55);hi=shade(c,65);r=random.Random(seed)
 if g in ('sword','blades','hammer','wand','cross','bow'):
  if g=='bow':p.line([(-7,-17),(0,-19),(7,-13),(7,-6),(0,0)],E,4);p.line([(-7,-17),(0,-19),(7,-13),(7,-6),(0,0)],GOLD,2);p.line([(-7,-17),(0,0)],'#e5dcc0');p.line([(-7,-2),(7,-17)],STEEL,2)
  elif g=='blades':p.weapon(-5,-4,7,-18,STEEL,2);p.weapon(5,-4,-7,-18,c,2)
  elif g=='hammer':p.line([(-7,-1),(5,-16)],E,4);p.line([(-7,-1),(5,-16)],GOLD,2);p.plate([(-2,-17),(4,-20),(10,-14),(5,-9)],STEEL)
  elif g in ('wand','cross'):p.line([(-6,0),(6,-18)],E,4);p.line([(-6,0),(6,-18)],GOLD,2);p.gem(6,-17,c,4);p.line([(2,-14),(9,-10)],GOLD,2)
  else:p.weapon(-6,-3,8,-18,c,3)
 elif g=='bottle':p.poly([(-5,-15),(-3,-18),(3,-18),(5,-15),(4,-11),(8,-8),(8,-3),(5,0),(-5,0),(-8,-3),(-8,-8),(-4,-11)],'#647689',E);p.poly([(-6,-8),(6,-8),(7,-4),(4,-2),(-4,-2),(-6,-4)],c);p.rect(-4,-19,8,3,wood if 'wood' in globals() else GOLD);p.line([(-5,-9),(-5,-4)],hi,2)
 elif g in ('gem','orb','sparkle','sun','target','ring'):
  if g in ('ring','target','sun'):p.ell(0,-10,9,9,lo,E);p.ell(0,-10,7,7,GOLD if g=='ring' else c);p.ell(0,-10,4,4,E);p.gem(0,-10,c,3)
  else:p.gem(0,-10,c,9);p.poly([(-5,-11),(0,-18),(1,-10),(-2,-4)],hi)
  if g=='ring':p.gem(0,-17,c,4)
 elif g in ('shield','mail','helmet','boots','hand','bag','chest'):
  pts={'shield':[(-9,-17),(0,-20),(9,-17),(7,-5),(0,0),(-7,-5)],'mail':[(-9,-16),(-4,-20),(4,-20),(9,-16),(10,-10),(5,-9),(5,0),(-5,0),(-5,-9),(-10,-10)],'helmet':[(-8,-5),(-9,-15),(-5,-20),(5,-20),(9,-15),(8,-5),(3,-1),(-3,-1)],'boots':[(-8,-18),(3,-18),(3,-7),(9,-5),(9,0),(-8,0)],'hand':[(-7,-15),(-4,-19),(2,-20),(5,-15),(7,-12),(9,-10),(4,-4),(4,0),(-5,0),(-5,-8)],'bag':[(-6,-14),(-4,-19),(4,-19),(6,-14),(9,-7),(7,0),(-7,0),(-9,-7)],'chest':[(-10,-13),(-7,-17),(7,-17),(10,-13),(10,0),(-10,0)]}[g];p.plate(pts,c);p.line(pts[:3],hi,2);p.line([(-5,-8),(0,-5),(5,-8)],GOLD);p.gem(0,-10,GOLD,2)
 elif g in ('flame','ghost','heart','leaf','wind','waves','roots','scroll','stone','bell'):
  if g=='flame':p.poly([(-8,-4),(-7,-11),(-2,-14),(1,-21),(4,-12),(8,-8),(7,-2),(0,0)],lo,E);p.poly([(-5,-4),(-2,-11),(1,-15),(4,-8),(5,-3),(0,-1)],c);p.gem(0,-5,hi,3)
  elif g=='heart':p.poly([(-10,-12),(-6,-18),(-1,-16),(0,-12),(3,-17),(8,-17),(10,-11),(6,-5),(0,0),(-7,-6)],c,E);p.line([(-8,-12),(-5,-16),(-2,-15)],hi,2)
  elif g=='ghost':p.poly([(-8,0),(-8,-12),(-5,-18),(0,-20),(6,-17),(8,-12),(8,0),(3,-3),(0,0),(-4,-3)],c,E);p.rect(-4,-12,2,3,E);p.rect(3,-12,2,3,E)
  elif g=='leaf':p.poly([(-8,-2),(-7,-13),(0,-18),(9,-20),(7,-10),(0,-3)],c,E);p.line([(-8,0),(6,-17)],hi,2);p.line([(-2,-8),(-5,-13)],hi)
  elif g in ('wind','waves','roots'):
   for i in range(3):p.line([(-10,-15+i*5),(-5,-17+i*5),(1,-12+i*5),(7,-15+i*5),(10,-17+i*5)],lo,3);p.line([(-10,-16+i*5),(-5,-18+i*5),(1,-13+i*5),(7,-16+i*5)],c,2)
  elif g=='scroll':p.plate([(-8,-19),(7,-19),(7,-3),(10,0),(-7,0),(-9,-3)],'#d4bf96');p.line([(-5,-13),(4,-13)],'#856747');p.line([(-5,-10),(3,-10)],'#856747');p.gem(3,-4,c,3)
  elif g=='bell':p.plate([(-9,-4),(-6,-8),(-5,-15),(0,-19),(5,-15),(6,-8),(9,-4)],GOLD);p.ell(0,-3,8,2,lo,E);p.ell(0,0,2,2,HI,E)
  else:p.plate([(-9,-3),(-9,-10),(-4,-18),(4,-18),(9,-9),(7,-2)],c);p.line([(-6,-10),(-3,-15),(3,-15)],hi,2)
 else:p.gem(0,-10,c,8)
 return p.im
items=dict(x.split(':') for x in 'iron:sword daggers:blades staff:wand scepter:cross bow:bow blade:sword edge:sword spire-weapon:sparkle buckler:shield focus:orb cowl:helmet coat:mail brigandine:mail wraps:hand boots:boots pendant:gem ring:ring onyx:ring crest:sun sigil:gem hp:bottle mp:bottle cleanse:scroll herb:leaf ore:stone essence:gem dispatch:scroll shard:gem bell-key:bell archive-bronze:stone rainmantle:mail bellarm:sword letters-ring:ring oathweave:hand dawnseal:sun cipherheart:ghost'.split())
colors=['#96aebd','#b7a0d5','#9eae79','#cfaa70','#bc7d87','#7cc1b7']
for i,(k,g) in enumerate(items.items()):
 c={'hp':'#ba525c','mp':'#659dc6','herb':'#7da77b','ore':'#80929b','archive-bronze':'#bc986a','bellarm':'#e1be73','shard':'#c7a1d6'}.get(k,colors[i%6]);M['items'][k]={'url':save(icon(g,c,k),f'items/{k}.png'),'size':[24,24]}
skills={'knight':'sword shield target heart roots orb','assassin':'blades ghost target wind bottle sparkle','warlock':'flame ghost waves orb sparkle sun','priest':'sun heart shield sparkle cross flame','ranger':'bow roots target wind ghost sparkle','warrior':'sword shield wind blades helmet hammer'}
for cls,ss in skills.items():
 for i,g in enumerate(ss.split(),1):
  k=f'{cls}-{i}';M['skills'][k]={'url':save(icon(g,classes[cls][2],k),f'skills/{k}.png'),'size':[24,24]}
features={'exit':'orb','shrine':'cross','herb':'leaf','chest':'chest','rune':'gem','inspect':'scroll','ore':'stone','echo':'ghost','scroll':'scroll','coin':'ring','drop':'bag','clapper':'bell','wheel':'sun','npc':'ghost','bell':'bell','book':'scroll','seal':'gem','lever':'hammer','plaque':'scroll','altar':'cross'}
for k,g in features.items():
 for v in range(3):
  im=Image.new('RGBA',(32,34)); im.paste(icon(g,colors[v],k), (4,5));M['features'][f'{k}-{v}']={'url':save(im,f'features/{k}-{v}.png'),'size':[32,34]}
# VFX frames 64x64, 8-frame strips; effects remain cosmetic, use engine timing.
for k,c in {'slash':'#e5d7be','shadow':'#b99ad9','fire':'#ec946d','holy':'#f2d38d','poison':'#9cbc71','arrow':'#d1e2c5','shock':'#a5b7d7','heal':'#92d5b1','shield':'#a4bfe2','impact':'#f3cd9b','blood':'#c26e7b','ice':'#91c8e5','teleport':'#b8a7dc','roots':'#a8ba7a'}.items():
 a=Image.new('RGBA',(64*8,64))
 for f in range(8):
  im=Image.new('RGBA',(64,64));d=ImageDraw.Draw(im);rad=5+f*3;alpha=int(255*(1-f/9));col=(*rgb(c),alpha);hi=(*shade(c,55),alpha)
  if k in ('slash','shadow','arrow'):
   d.arc((32-rad,32-rad,32+rad,32+rad),205+f*6,355+f*4,fill=col,width=3);d.arc((33-rad,33-rad,31+rad,31+rad),215+f*6,340+f*4,fill=hi,width=1)
  else:
   d.ellipse((32-rad,32-rad//2,32+rad,32+rad//2),outline=col,width=2)
   for i in range(8):
    ang=i*math.pi/4+f*.2;x=32+int(math.cos(ang)*rad);y=32+int(math.sin(ang)*rad*.75);d.line((x,y,x,y-3-f//2),fill=hi,width=1)
  a.paste(im,(f*64,0))
 M['effects'][k]={'url':save(a,f'effects/{k}.png'),'cell':[64,64],'frames':8,'fps':16}
# UI corner/border, slots and interface states in a pixel atlas.
ui=Image.new('RGBA',(32*6,32*2));d=ImageDraw.Draw(ui)
for i in range(12):
 x=i%6*32;y=i//6*32;c=['#b79057','#647f81','#9c6273','#a3a8aa','#9684b6','#e5c282'][i%6];d.rectangle((x+1,y+1,x+30,y+30),fill='#20232e',outline=shade(c,-35));d.rectangle((x+3,y+3,x+28,y+28),outline=c);d.line((x+4,y+4,x+27,y+4),fill=shade(c,40));d.line((x+4,y+27,x+27,y+27),fill=shade(c,-35))
 for xx,yy in [(x+4,y+4),(x+27,y+4),(x+4,y+27),(x+27,y+27)]:d.rectangle((xx-1,yy-1,xx+1,yy+1),fill=c)
M['ui']['slots']={'url':save(ui,'ui/slots.png'),'cell':[32,32],'columns':6,'rows':2}
(art/'manifest.json').write_text(json.dumps(M,indent=2))
# Preview of authored assets, nearest scaling, no screenshots claimed.
from PIL import ImageFont

try:
 font=ImageFont.truetype('DejaVuSans.ttf',15);title=ImageFont.truetype('DejaVuSerif-Bold.ttf',27)
except OSError:
 font=ImageFont.load_default();title=ImageFont.load_default()
preview=Image.new('RGB',(1080,810),'#20252e');d=ImageDraw.Draw(preview);d.text((28,19),'ECLIPSE OF THE VEIL  /  PIXEL ASSET STUDY',font=title,fill='#e9d5ac');d.text((30,59),'Native-size sprites shown at 2× or 3× nearest-neighbor. Candidate artwork.',font=font,fill='#b4b7bd')
for i,k in enumerate(classes):
 x=35+i*173;y=94;im=human(k,0,0);im=im.resize((120,108),Image.Resampling.NEAREST);preview.paste(im,(x,y),im);d.text((x+6,y+112),k.upper(),font=font,fill='#e9d5ac')
for i,k in enumerate(enemies):
 x=26+i%8*130;y=240+i//8*140;w,h,c=enemies[k];im=enemy(k,w,h,c,0);scale=min(2,110/w,105/h);im=im.resize((int(w*scale),int(h*scale)),Image.Resampling.NEAREST);preview.paste(im,(x+(110-im.width)//2,y+100-im.height),im);d.text((x,y+106),k,font=font,fill='#d2c6ad')
for i,k in enumerate(['oak','pine','house','arch','bell','crystal','lamp','well']):
 x=28+i*130;y=530;w,h=props[k];im=prop(k,w,h,0);scale=min(1.5,116/w,125/h);im=im.resize((int(w*scale),int(h*scale)),Image.Resampling.NEAREST);preview.paste(im,(x+(110-im.width)//2,y+125-im.height),im);d.text((x,y+129),k,font=font,fill='#d2c6ad')
for i,(k,g) in enumerate(items.items()):
 if i>=32:break
 im=icon(g,colors[i%6],k).resize((32,32),Image.Resampling.NEAREST);preview.paste(im,(28+i*32,717),im)
preview.save(root/'sprite_preview.png')
print({k:len(v) for k,v in M.items() if isinstance(v,dict)})

"""Explicit, small-batch authoring of original native metal/leather touch frames.
Never run during a build. --apply is required to install; drafts are the default.
These are UI objects, not stand-ins for character/environment artwork.
"""
from pathlib import Path
from PIL import Image, ImageDraw
import argparse, math, json
ROOT = Path(__file__).resolve().parents[1]
apply = argparse.ArgumentParser()
apply.add_argument('--apply', action='store_true')
args = apply.parse_args()
OUT = ROOT / ('public/art/production/ui' if args.apply else 'art-drafts/mobile-ui')
OUT.mkdir(parents=True, exist_ok=True)
EDGE='#171923'; GOLD='#b79057'; HI='#e5ce97'; STEEL='#62676c'; PANEL='#222632'
assets={}

def save(name, image, usage):
    image.save(OUT / f'{name}.png', optimize=True)
    assets[name]={'url':f'/art/production/ui/{name}.png','size':list(image.size),'source':'Original programmatic pixel artwork; scripts/author-mobile-ui.py','requirements':[f'mobile-ui/{name}'],'runtime':usage,'rights':{'basis':'Original project-authored pixel UI','note':'No extracted franchise textures; no third-party licence grant asserted.'},'review':{'status':'pending','note':'Requires native-size and production-browser review; no human acceptance claimed.'}}

def disc(size=64, state='normal', heavy=False):
    im=Image.new('RGBA',(size,size));d=ImageDraw.Draw(im);m=size//2
    # Deliberate stepped metal bands, a lit upper-left edge and hand-placed rivets.
    for inset,col in [(1,EDGE),(2,'#463c35'),(3,HI),(4,GOLD),(6,'#69543e'),(7,'#151a24'),(9,'#4b4843'),(10,PANEL)]:
        d.ellipse((inset,inset,size-1-inset,size-1-inset),fill=col)
    d.arc((4,4,size-5,size-5),190,290,fill='#f2ddb1',width=2)
    d.arc((5,5,size-6,size-6),5,100,fill='#564737',width=2)
    for angle in (45,135,225,315):
        a=math.radians(angle);x=round(m+math.cos(a)*(m-6));y=round(m+math.sin(a)*(m-6))
        d.rectangle((x-1,y-1,x+1,y+1),fill='#392f2b');d.point((x-1,y-1),fill=HI);d.point((x,y),fill=GOLD)
    # Sparse leather stitches follow the inner edge, not a noisy whole-surface fill.
    for angle in range(0,360,30):
        a=math.radians(angle);x=round(m+math.cos(a)*(m-12));y=round(m+math.sin(a)*(m-12))
        d.point((x,y),fill='#5b5144')
    if heavy:
        for angle in (0,90,180,270):
            a=math.radians(angle);x=round(m+math.cos(a)*(m-6));y=round(m+math.sin(a)*(m-6))
            d.polygon([(x,y-3),(x+3,y),(x,y+3),(x-3,y)],fill='#9a774d',outline=HI)
    if state=='pressed':
        d.arc((9,9,size-10,size-10),185,355,fill='#141820',width=3)
        d.arc((7,7,size-8,size-8),5,160,fill='#eeddb6',width=2)
    elif state=='disabled':
        d.ellipse((3,3,size-4,size-4),outline='#717273',width=2)
    elif state=='locked':
        d.arc((m-6,m-9,m+6,m+7),180,360,fill='#a6a29a',width=3)
        d.rounded_rectangle((m-8,m-1,m+8,m+11),radius=2,fill='#343941',outline='#b5ac95',width=1)
        d.line((m,m+3,m,m+7),fill='#171923',width=2)
    elif state=='interact':
        d.arc((8,8,size-9,size-9),20,150,fill='#88b99e',width=2)
        d.arc((8,8,size-9,size-9),200,330,fill='#88b99e',width=2)
    return im

for name,state in [('attack-normal','normal'),('attack-pressed','pressed'),('attack-interact','interact')]:save(name,disc(88,state,True),'ClassicControls contextual action background')
for name,state in [('quickslot-normal','normal'),('quickslot-pressed','pressed'),('quickslot-disabled','disabled'),('quickslot-locked','locked')]:save(name,disc(64,state),'ClassicControls ability/item state background')
base=disc(112,heavy=True);d=ImageDraw.Draw(base)
for angle in range(0,360,45):
    a=math.radians(angle);x=56+round(math.cos(a)*33);y=56+round(math.sin(a)*33)
    points=[]
    for rr,aa in [(5,0),(-3,-.7),(-3,.7)]:points.append((x+math.cos(a+aa)*rr,y+math.sin(a+aa)*rr))
    d.polygon(points,fill='#8b7856',outline='#cbb180')
save('joystick-base',base,'ClassicJoystick fixed directional pad')
knob=disc(48);d=ImageDraw.Draw(knob);d.ellipse((18,18,30,30),fill='#434842',outline='#a59068');d.line((21,22,27,22),fill=HI);save('joystick-knob',knob,'ClassicJoystick captured-pointer thumb')
for name in ['target-cycle','dodge','page-switch']:
    im=disc(56);d=ImageDraw.Draw(im)
    if name=='target-cycle':
        d.ellipse((18,18,38,38),outline=HI,width=2);d.ellipse((25,25,31,31),outline=GOLD)
        for a,b,c,e in [(28,13,28,21),(28,35,28,43),(13,28,21,28),(35,28,43,28)]:d.line((a,b,c,e),fill=GOLD,width=2)
    elif name=='dodge':
        for y in [21,28,35]:d.line((16,y,30,y,38,y-6),fill=HI,width=2)
    else:
        d.arc((16,16,40,40),200,350,fill=HI,width=2);d.polygon([(39,19),(40,27),(33,24)],fill=HI)
        d.arc((16,16,40,40),20,170,fill=GOLD,width=2);d.polygon([(17,37),(16,29),(23,32)],fill=GOLD)
    save(name,im,'ClassicControls separate utility button')

def frame(w,h,accent=GOLD):
    im=Image.new('RGBA',(w,h));d=ImageDraw.Draw(im)
    for box,col in [((1,1,w-2,h-2),EDGE),((2,2,w-3,h-3),accent),((3,3,w-4,h-4),'#54493c'),((4,4,w-5,h-5),'#161d28')]:d.rectangle(box,outline=col)
    for x,y,dx,dy in [(3,3,1,1),(w-4,3,-1,1),(3,h-4,1,-1),(w-4,h-4,-1,-1)]:
        d.line((x,y,x+dx*9,y),fill=HI);d.line((x,y,x,y+dy*9),fill=HI)
        d.polygon([(x+dx*2,y+dy*2),(x+dx*5,y+dy*2),(x+dx*2,y+dy*5)],fill=accent)
    return im
save('party-frame',frame(144,52),'ClassicParty portrait stack framing')
save('minimap-frame',frame(144,108),'Classic minimap border image')
save('panel-corner',frame(32,32),'Shortcut editor ornamental corners')
for name,accent in [('hp-frame','#b96e78'),('mp-frame','#849dbe'),('xp-frame','#cbb06d')]:
    im=frame(80,12,accent);save(name,im,'ClassicParty named resource meter border')
if args.apply:
    manifest_path=ROOT/'public/art/production/manifest.json'
    manifest=json.loads(manifest_path.read_text()) if manifest_path.exists() else {'version':1,'notes':'Actual files only. Approval and runtime checks are independent of file presence.','assets':{}}
    for name,e in assets.items():manifest['assets'][f'mobile-ui/{name}']=e
    manifest_path.write_text(json.dumps(manifest,indent=2)+'\n')
print(f'Authored {len(assets)} original UI textures at {OUT.relative_to(ROOT)}. Approval remains pending.')

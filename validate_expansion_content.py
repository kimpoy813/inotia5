"""Static expansion content validator; no runtime gameplay claims."""
import json
from pathlib import Path
from collections import deque
root=Path(__file__).resolve().parent
cs=[json.loads((root/f'docs/campaign/chapter-{i}.json').read_text()) for i in range(3,8)]
maps={m['id']:m for c in cs for m in c['maps']}
quests={q['id']:q for c in cs for q in c['quests']}
items={i['id'] for c in cs for i in c['items']}
enemies={e['id'] for c in cs for e in c['enemies']}
assert (len(maps),len(quests),len(items),len(enemies))==(15,40,50,25)
assert all(f'q{i}' in quests for i in range(17,47))
for m in maps.values():
 w,h=m['w'],m['h'];assert len(m['tiles'])==len(m['blocked'])==w*h
 def cell(f):return (f['x']//16,f['y']//16)
 start=cell(m['entry']);seen={start};q=deque([start])
 while q:
  x,y=q.popleft()
  for dx,dy in [(1,0),(-1,0),(0,1),(0,-1)]:
   a,b=x+dx,y+dy
   if 0<=a<w and 0<=b<h and not m['blocked'][b*w+a] and (a,b) not in seen:seen.add((a,b));q.append((a,b))
 for f in m['features']+m['spawns']:
  assert cell(f) in seen,(m['id'],f)
 for f in m['features']:
  if f['kind']=='exit' and f['to']['region'] in maps:
   dest=maps[f['to']['region']];a,b=cell(f['to']);assert not dest['blocked'][b*dest['w']+a]
   assert any(g.get('to',{}).get('region')==m['id'] for g in dest['features'] if g['kind']=='exit')
for q in quests.values():
 for o in q['objectives']:
  m=maps[o['map']];target=o['target']
  if o['event']=='kill':assert sum(s['id']==target for s in m['spawns'])>=o['count']
  elif o['event'] in ('talk','inspect'):assert any(f['id']==target for f in m['features'])
  elif o['event']=='collect':assert target in items
  elif o['event']=='visit':assert target==m['id']
 if q.get('prize'):assert q['prize'] in items
print('PASS: 15 reachable graybox maps, 40 quests, 25 enemies, 50 items; reciprocal internal exits and objective targets.')

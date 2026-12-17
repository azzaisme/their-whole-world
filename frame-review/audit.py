from pathlib import Path
import json,sys,collections
import numpy as np
root=Path(sys.argv[1])
def name(c,i):
 return next((n for l,r,n in c if l<=i<r),c[-1][-1])
def spans(ix):
 if not len(ix):return []
 return [(int(j[0]),int(j[-1])) for j in np.split(ix,np.where(np.diff(ix)>1)[0]+1)]
def run(stem):
 p=root/stem
 d=json.load(open(p.with_suffix('.json')))
 a=d['actions'];m=d['meta'];f=d['frames'];n=len(f)
 assert [r['i']for r in f]==list(range(n))
 flags=[{}for r in f];vv={}
 for k in set().union(*(v.keys() for v in f)):
  if not isinstance(next(v[k] for v in f if k in v),list):continue
  z=np.array([r[k] if isinstance(r.get(k),list) else [np.nan]*3 for r in f])/10000
  if z.ndim!=2:continue
  vel=np.diff(z,axis=0,prepend=z[:1])*30
  speed=np.linalg.norm(vel,axis=1); jerk=np.linalg.norm(np.diff(vel,axis=0,prepend=vel[:1]),axis=1)
  vv[k]=[z,speed,jerk]
  for j in np.where((speed>5.5)|((jerk>1.55)&(speed>.015)))[0]:flags[j]['jump'+k]=round(float(max(speed[j],jerk[j]*1.25)),2)
 def top(t,lim=10):
  return sorted(t,reverse=True)[:lim]
 print('\n',p,n,'----')
 print('jump',[(round(float(x),1),int(i),k)for x,i,k in top((np.nanmax(v[2]),np.nanargmax(v[2]),k)for k,v in vv.items() if np.isfinite(v[2]).any())])
 for key in ['p','k','b']:
  if key+'f0' not in vv:continue
  for foot in ['0','1']:
   arr,speed,j=vv[key+'f'+foot]
   if np.isfinite(arr[:,1]).any():
    b=np.nanargmin(arr[:,1]);low=np.where(arr[:,1]<-.04)[0]
    if low.size:print(key+'f'+foot,'low',round(arr[b,1],3),b,spans(low)[:5])
    for i in low:flags[i]['foot'+key+foot]=round(float(-arr[i,1]),4)
 if not p.with_suffix('.stats').exists():return
 z=np.loadtxt(p.with_suffix('.stats'),delimiter=',')
 if len(z)<n: print(len(z),'incomplete');return
 assert len(z)==n and np.array_equal(z[:,0],np.arange(n))
 delta=z[:,3]/np.maximum(z[:,2],1);delta[0]=0
 mea=z[:,4]/np.maximum(z[:,2],1)/3;mea[0]=0
 for i in np.where((delta>.28)|(mea>38))[0]:flags[i]['pop']=round(max(delta[i],mea[i]/120),3)
 print('pop',spans(np.where((delta>.28)|(mea>38))[0])[:10], 'peak',int(np.argmax(delta)),round(max(delta),2))
 for j,k in [(5,'p'),(14,'k'),(23,'b')]:
  pix=z[:,j];vis=z[:,j+1];ratio=vis/np.maximum(pix,1)
  if not pix.max():continue
  low=np.where(ratio<.48)[0];border=np.where(z[:,j+2]>2)[0]
  if len(low) or len(border):print(k,'obscured',spans(low)[:6],'edges',spans(border)[:7])
  for i in low:flags[i]['occlude'+k]=round(1-ratio[i],2)
 for j,k in [(32,'pk'),(34,'pb'),(36,'kb')]:
  common=z[:,j]/z[:,1]**2;deep=z[:,j+1]
  worst=common*deep
  if not max(common):continue
  cl=np.where((common>.01)&(deep>.1))[0]
  print('contact',k,spans(cl)[:7], 'peak',round(max(worst),3),np.argmax(worst))
  for i in cl:flags[i]['near'+k]=round(worst[i],5)
 ev=collections.defaultdict(list)
 for l in open(p.with_suffix('.events')):
  t,id,o,pixels,depth,hidden=l.split(',')
  t=int(t);o=int(o);area=int(pixels)/(z[t,1]**2);depth=float(depth)
  if area>.0008 and depth>.015:
   ev[id+':'+str(o)+'/'+m[o][0]].append((depth*area,t,depth,area))
 for v,k in top(((max(v),k)for k,v in ev.items()),12):
  print('  ',k,len(ev[k]),'peak',v[1],f'{v[2]:.3f}',f'{v[3]:.3f}',name(a,v[1]),',',spans(np.array([i[1] for i in ev[k]]))[:3])
 for k,v in ev.items():
  for s,i,depth,area in v:
   if s>.00015:flags[i]['overlap'+k]=round(float(s),6)
 groups=[]
 for l,r,title in a:
  r=min(r,n)
  if title==a[-1][2]:r=n
  sel=flags[l:r];assert len(sel)
  peaks={}
  for j,g in enumerate(sel,l):
   for k,val in g.items():
    if k not in peaks or peaks[k][0]<val:peaks[k]=(val,j)
  groups.append(dict(a=l,b=r,action=title,peaks=peaks))
 assert sum(x['b']-x['a'] for x in groups)==n
 p.with_suffix('.audit').write_text(json.dumps(dict(n=n,actions=groups,frames=flags),separators=(',',':')))
for stem in sys.argv[2:]:run(stem)

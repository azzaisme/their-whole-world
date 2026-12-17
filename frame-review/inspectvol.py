import json,sys,collections
from pathlib import Path
for name in sys.argv[1:]:
 p=Path(name); meta=json.load(open(p.with_suffix('.json')))['meta']
 dims={int(x[0]):[round(float(z),2)for z in x[1:]] for x in (l.split(',')for l in open(p.with_suffix('.dims')))}
 a=collections.defaultdict(list)
 for l in open(p.with_suffix('.vol')):
  t,i,j,k,c,d,x,y,z,vid=l.split(',')
  a[i,int(k)].append((float(d),int(t),int(c),int(j),int(vid)))
 print(name,'depth frame pts mesh vertex')
 for w,key in sorted([(max(vals),key) for key,vals in a.items()],reverse=True)[:16]:
  i,k=key;vs=a[key]
  print(i,k,meta[k][0],len(vs),*w,'|',*dims.get(k,[]))

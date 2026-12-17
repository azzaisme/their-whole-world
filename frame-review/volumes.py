import json,sys,subprocess
from pathlib import Path
if len(sys.argv)<2:
 s=Path('render.cpp').read_text()
 s=s[:s.index('void frame(M v')]+Path('collide.cpp').read_text()+'\n'+s[s.index('int main('):]
 s=s.replace('int fd=open','FILE *in=fopen(argv[4],"r");int ix=0;while(fscanf(in,"%d",&shapes[ix])==1)ix++;int fd=open')
 Path('volumes.cpp').write_text(s)
 subprocess.run('g++ -std=c++20 -O3 -march=native -ffast-math -fno-strict-aliasing volumes.cpp -o volumes'.split(),check=True)
else:
 for n in sys.argv[2:]:
  p=Path(sys.argv[1])/n
  info=json.load(open(p.with_suffix('.json')))['meta']
  p.with_suffix('.shapes').write_text('\n'.join(str({'BoxGeometry':1,'RoundedBoxGeometry':1,'SphereGeometry':2,'CylinderGeometry':3}.get(q[1],0)) for q in info))
  subprocess.run(['./volumes',*[str(p)+'.'+k for k in ['bin','vol','dims','shapes']]],check=True)

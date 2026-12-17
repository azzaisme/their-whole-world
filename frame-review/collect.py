import base64,os,sys,tempfile,subprocess,shutil,json,time
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path.cwd()
catalog=json.loads((root/'cuts.json').read_text())
def cuts(c):
 return catalog[c]
out=root/sys.argv[1]
out.mkdir(exist_ok=True)
os.chdir(root.parent/'src')
entry=Path('game.js').read_text().replace("from './","from '../").replace('requestAnimationFrame(frame)','void 0')
entry=entry.replace("    illuminateFamily()\n    cullScenery()", "    if(window.dumpMode){world.updateMatrixWorld(true);return}\n    illuminateFamily()\n    cullScenery()")
entry+='\n'+(root/'collect.js').read_text()
with tempfile.TemporaryDirectory(dir='.') as tmp:
 js=Path(tmp)/'game.js'
 js.write_text(entry)
 subprocess.run(['node_modules/.bin/esbuild',str(js),'--bundle','--minify','--outfile='+tmp+'/out.js'],check=True)
 page=Path('../index.html').read_text()
 data=page[:page.index('<script>try{')+len('<script>try{')]+(Path(tmp)/'out.js').read_text().replace('TITLE_WEBP',base64.b64encode(Path('title.webp').read_bytes()).decode())+page[page.rindex('}catch(error){\n const notice'):]
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required'])
 for c in sys.argv[2:]:
  n=int(c[0]);f=c[1]=='F';pt=cuts(c);start=time.time()
  print('begin',c,pt[-1],flush=True)
  p=b.new_page(viewport={'width':896,'height':504})
  p.on('pageerror',lambda e:print('ERROR',e,flush=True))
  p.set_content(data,timeout=60000)
  p.evaluate('beginCapture',[n,f])
  trace=[]
  limit=int(os.environ.get('STOP','7500'))
  with open(out/(c+'.bin'),'wb') as file:
   while len(trace)<limit:
    s,rows,done=p.evaluate('capture',min(80,limit-len(trace)))
    file.write(base64.b64decode(s))
    trace.extend(rows)
    if done:break
  meta=p.evaluate('getMeta()')
  pt[-1][1]=len(trace)
  (out/(c+'.json')).write_text(json.dumps(dict(actions=pt,meta=meta,frames=trace),separators=(',',':')))
  print(c,len(trace),'frames',len(meta),'objects',round((out/(c+'.bin')).stat().st_size/1e6,1),'MB',round(time.time()-start,1),'s',flush=True)
  p.close()
 b.close()

from playwright.sync_api import sync_playwright
from pathlib import Path
import subprocess,base64,shutil,tempfile
with tempfile.TemporaryDirectory(dir='.') as d:
 src=Path(d)/'scene.js';out=Path(d)/'out.js'
 src.write_text(Path('game.js').read_text().replace("from './","from '../").replace('requestAnimationFrame(frame)','void 0')+'\n'+Path('still-life.js').read_text())
 subprocess.run(['node_modules/.bin/esbuild',str(src),'--bundle','--outfile='+str(out)],check=True)
 with sync_playwright() as w:
  b=w.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox','--enable-unsafe-swiftshader'])
  p=b.new_page()
  p.on('pageerror',lambda e:print(e,flush=True))
  p.on("console",lambda m:print(m.text[:400]) if m.type=="error" else None)
  p.set_content(Path('shell.html').read_text().replace('CODE',out.read_text().replace('TITLE_WEBP',base64.b64encode(Path('title.webp').read_bytes()).decode())))
  url,wick=p.evaluate('bakeTitle()')
  print(wick)
  Path('title-reference.webp').write_bytes(base64.b64decode(url.split(',')[1]))

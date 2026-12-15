"""Exercise the actual standalone build in Chromium. Run after build.py."""
from pathlib import Path
import shutil
from playwright.sync_api import sync_playwright
url='http://localhost:9983/'
html=Path(__file__).resolve().parents[1]/'index.html'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox','--enable-unsafe-swiftshader'])
 errors=[]
 def load(script='',touch=False):
  p=b.new_page(viewport={'width':375,'height':812},has_touch=touch)
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.route(url+'**',lambda r:r.fulfill(path=html,content_type='text/html') if r.request.url==url else r.abort())
  if script:p.add_init_script(script)
  p.goto(url)
  return p
 p=load("""localStorage.world3=JSON.stringify({chapter:99,vol:43,sketch:'data:image/jpeg;base64,/9j/'})
 localStorage.worldPhotos='null'""")
 p.wait_for_selector('#play')
 assert p.locator('#play').inner_text()=='Start'
 for w,h in [(320,568),(375,812),(812,375),(1280,720)]:
  p.set_viewport_size({'width':w,'height':h})
  assert p.evaluate("""()=>{const buttons=['play','photos','sound','gear'].map(id=>document.getElementById(id).getBoundingClientRect())
  return buttons.every((a,i)=>a.width>=44&&a.height>=44&&a.x>=0&&a.right<=innerWidth&&a.y>=0&&a.bottom<=innerHeight&&buttons.slice(i+1).every(b=>a.right<=b.x||b.right<=a.x||a.bottom<=b.y||b.bottom<=a.y))}"""),(w,h)
  p.focus('#gear');p.keyboard.press('Space')
  p.wait_for_selector('#panel[open]')
  assert p.evaluate('panel.scrollWidth<=panel.clientWidth')
  p.keyboard.press('Escape')
  p.wait_for_selector('#panel',state='hidden')
 print('Menu and keyboard OK',flush=True)
 p.click('#sound');p.click('#sound')
 assert p.evaluate('vol.value')=='43'
 p.click('#photos');p.wait_for_selector('#album[open]');p.keyboard.press('Escape')
 p.evaluate("""()=>{window.pad={buttons:Array.from({length:16},()=>({pressed:false})),axes:[0,0]};navigator.getGamepads=()=>[null,pad]}""")
 def button(i):
  p.evaluate('i=>pad.buttons[i].pressed=true',i)
  p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))')
  p.evaluate('i=>pad.buttons[i].pressed=false',i)
  p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))')
 button(9);assert p.evaluate('panel.open')
 button(13);button(13);button(1);assert not p.evaluate('panel.open')
 print('Gamepad settings and mute OK',flush=True)
 p.close()
 p=load("""Object.defineProperty(window,'localStorage',{get(){throw new Error('disabled')}})""")
 p.click('#gear');assert p.locator('#storage').is_visible()
 p.close()
 p=load("""const old=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return type.includes('webgl')?null:old.call(this,type,...args)}""")
 assert p.locator('#problem').is_visible() and 'WebGL 2' in p.inner_text('#problemText')
 p.close()
 print('No storage and no GPU OK',flush=True)
 p=load("localStorage.world3=JSON.stringify({chapter:4,narrate:false})",True)
 p.set_viewport_size({'width':640,'height':360})
 p.tap('#play')
 p.wait_for_function('menu.hidden && !document.getElementById("pause").hidden',timeout=90000)
 cd=p.context.new_cdp_session(p)
 def touch(kind,points):
  cd.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':[dict(x=x,y=y,id=j) for j,(x,y) in enumerate(points)]})
 touch('touchStart',[(333,202)]);touch('touchMove',[(354,199)]);touch('touchCancel',[])
 touch('touchStart',[(333,202)]);touch('touchEnd',[])
 p.evaluate("""()=>{window.lost=document.querySelector('canvas').getContext('webgl2').getExtension('WEBGL_lose_context');lost.loseContext()}""")
 p.wait_for_selector('#problem[open]')
 p.evaluate('lost.restoreContext()')
 p.wait_for_selector('#problem',state='hidden')
 p.wait_for_timeout(900)
 p.keyboard.press('Escape');p.wait_for_selector('#panel[open]')
 p.click('#back')
 p.wait_for_selector('#panel',state='hidden')
 assert p.evaluate("JSON.parse(localStorage.world3).chapter===4")
 assert not errors,errors
 print('Touch, context recovery and resume OK',flush=True)
 b.close()

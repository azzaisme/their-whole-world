"""Exercise the actual standalone build in Chromium. Run after build.py."""
from pathlib import Path
import shutil,sys
from zipfile import ZipFile
from playwright.sync_api import sync_playwright
url='http://localhost:9983/'
html=Path(__file__).resolve().parents[1]/'index.html'
with ZipFile(html.with_name('their-whole-world-itch.zip')) as archive:
 assert archive.namelist()==['index.html'] and archive.read('index.html')==html.read_bytes(), 'Repackage index.html before running browser checks'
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
 p=load("""localStorage.world3=JSON.stringify({chapter:99,done:'false',nursery:'bad',vol:43,sketch:'data:image/jpeg;base64,/9j/'})
 localStorage.worldPhotos='null'""")
 p.wait_for_selector('#play')
 assert p.locator('#play').inner_text()=='Start'
 for w,h in [(320,568),(375,812),(812,375),(1280,720)]:
  p.set_viewport_size({'width':w,'height':h})
  assert p.evaluate("""()=>{const buttons=['play','photos','sound','gear'].map(id=>document.getElementById(id).getBoundingClientRect())
  return buttons.every((a,i)=>a.width>=44&&a.height>=44&&a.x>=0&&a.right<=innerWidth&&a.y>=0&&a.bottom<=innerHeight&&buttons.slice(i+1).every(b=>a.right<=b.x||b.right<=a.x||a.bottom<=b.y||b.bottom<=a.y))}"""),(w,h)
  p.focus('#gear');p.keyboard.press('Space')
  p.wait_for_selector('#panel[open]')
  assert p.evaluate('''()=>panel.scrollWidth<=panel.clientWidth && document.activeElement.id==='vol' &&
    [...document.querySelectorAll('#bar button:not([hidden])')].every(el=>{
      const r=el.getBoundingClientRect()
      return r.top>=0 && r.bottom<=innerHeight && r.width>=44 && r.height>=44 &&
        el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
    })'''),(w,h)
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
 p=load()
 p.keyboard.press('Tab')
 assert p.evaluate("document.activeElement.id==='play'")
 p.click('#gear')
 p.locator('#vol').press('Home')
 p.locator('#speech').press('End')
 for key in ['narrate','subtitles','extras','hints','instant','toggle','soft','still']:
  p.locator('#'+key).press('Space')
 p.select_option('#firstParent',label='Mother')
 p.select_option('#role',label='Father')
 p.reload()
 p.click('#gear')
 assert p.evaluate('[vol.value,speech.value,narrate.checked,subtitles.checked,extras.checked,hints.checked,instant.checked,toggle.checked,soft.checked,still.checked,role.value,firstParent.value]')==['0','100',False,True,True,False,True,True,True,True,'Father','Mother']
 p.click('#restart');p.click('#cancel');assert p.is_visible('#back')
 p.close()
 p=load('''localStorage.world3=JSON.stringify({vol:'bad',speech:999,firstParent:'unknown',narrate:[],subtitles:'false',role:'unknown'})''')
 assert p.evaluate('[vol.value,speech.value,narrate.checked,subtitles.checked,role.value,firstParent.value]')==['65','78',True,False,'Mother','Father']
 p.close()
 print('Settings persistence, restart cancellation and damaged preferences OK',flush=True)
 p=load("""Object.defineProperty(window,'localStorage',{get(){throw new Error('disabled')}})""")
 p.click('#gear');assert p.locator('#storage').is_visible()
 p.close()
 p=load("""const old=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return type.includes('webgl')?null:old.call(this,type,...args)}""")
 assert p.locator('#problem').is_visible() and 'WebGL 2' in p.inner_text('#problemText')
 p.close()
 print('No storage and no GPU OK',flush=True)
 # Revisit via Settings has two stacked dialogs. A corrupt sibling must
 # neither break export nor make replay start behind the underlying dialog.
 p=load('''localStorage.world3=JSON.stringify({chapter:0,completed:true,narrate:false})
 let c=document.createElement("canvas");c.width=c.height=80
 localStorage.worldPhotos=JSON.stringify(["data:image/jpeg;base64,/9j/",c.toDataURL("image/jpeg")])''')
 p.set_viewport_size({'width':812,'height':375})
 p.click('#gear');p.click('#collection')
 with p.expect_download() as downloaded:
  p.click('#booklet')
 assert downloaded.value.path().read_bytes()[:2]==bytes([255,216])
 assert p.is_visible('#photoWarning') and p.locator('#strip button').count()==1
 p.click('#closeAlbum')
 assert p.evaluate('panel.open')
 p.click('#collection');p.click('#revisit')
 p.wait_for_function('__og.state.mode==="game" && __og.state.chapter===1 && !__og.state.paused',timeout=90000)
 p.wait_for_selector('#pause')
 # Sample at input dispatch, before the automatic crawl can finish and
 # clear the gesture between the keyboard event and the next browser call.
 p.evaluate('''()=>{window.presses=[];addEventListener("keydown",e=>{
   if(e.code==="Space")presses.push([e.isTrusted,panel.open,__og.state.held])
 })}''')
 for i in range(3):
  p.click('#pause')
  if i==1:p.keyboard.press('Escape')
  else:p.click('#back')
  p.keyboard.down('Space')
  presses=p.evaluate('presses')
  assert presses==[[True,False,True]]*(i+1),presses
  p.keyboard.up('Space')
  assert not p.evaluate('__og.state.held')
 print('Partial album export, nested replay and immediate Space after resume OK',flush=True)
 p.close()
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
 if '--nursery' in sys.argv:
  # Exercise real key presses, reloads and touch. Coordinates were read
  # from the rendered 812 x 375 window, independently of the hit test.
  p.close()
  p=load(touch=True)
  p.set_viewport_size({'width':812,'height':375})
  def wait(expr):
   p.wait_for_function('()=>{const s=__og.state;return '+expr+'}',timeout=120000)
  def resume():
   p.reload()
   assert p.inner_text('#play')=='Resume'
   p.tap('#play')
   wait("s.mode==='game' && !s.paused")
  p.keyboard.press('Enter')
  wait("s.mode==='story' && s.line!==null")
  p.click('#pause')
  p.locator('#subtitles').check()
  assert p.inner_text('#words')
  p.click('#back')
  p.keyboard.press('Enter')
  wait("s.mode==='game' && s.cue==='touch'")
  p.keyboard.down('Space')
  wait("s.release")
  p.keyboard.up('Space')
  wait("s.stage===2")
  assert p.evaluate("JSON.parse(localStorage.worldPhotos)[0].length>500")
  resume()
  wait("s.action==='sway' && s.cue==='touch'")
  p.touchscreen.tap(450,170)
  wait("s.action==='lullaby'")
  # Taps within a beat should carry into the next note, even when
  # down and up both occur between two draws.
  points=[(351,72),(361,173),(383,110),(423,125),(453,216)]
  tune=[0,1,2,4,3,2,1,0]
  for i,n in enumerate(tune):
   if i==3:
    wait("s.progress>=.25 && JSON.parse(localStorage.world3).windowBeat===3")
    resume()
    wait("s.action==='lullaby' && s.progress===.375")
   if i in [0,3]:p.wait_for_function("()=>__og.state.action==='lullaby' && __og.state.starsReady",timeout=60000)
   p.touchscreen.tap(*points[n])
   p.wait_for_timeout(310)
  wait("s.stage===3")
  resume()
  wait("s.action==='settle' && s.cue==='touch'")
  assert p.evaluate("JSON.parse(localStorage.world3).song")==tune
  p.tap('#pause')
  p.click('#restart');p.click('#again')
  assert p.inner_text('#play')=='Start'
  assert not p.evaluate("JSON.parse(localStorage.world3).nursery")
  assert not errors,errors
  print('Keyboard skip, live captions, saved grip, rapid notes, mid-song resume and restart OK')
 if '--feel' in sys.argv:
  # Start the packaged page with a real click. Listen only to trusted
  # presses and sample game state after the next rendered frame.
  p.close()
  def night(mark,toggle=False,still=False):
   p=load(f"""localStorage.world3=JSON.stringify({{chapter:0,nursery:'{mark}',instant:true,
     narrate:false,toggle:{str(toggle).lower()},still:{str(still).lower()}}})""",True)
   p.set_viewport_size({'width':844,'height':390})
   p.click('#play')
   p.wait_for_function("()=>__og.state.cue==='touch'",timeout=60000)
   p.evaluate("""()=>{
    window.samples=[]
    for(const name of ['keydown','pointerdown'])addEventListener(name,e=>{
      if(!e.isTrusted||e.repeat)return
      const before=__og.state
      requestAnimationFrame(()=>{
        const after=__og.state
        const save=JSON.parse(localStorage.world3)
        samples.push({event:e.code||e.pointerType,before:before.frames,after:after.frames,
          ms:Math.round(performance.now()-e.timeStamp),cue:after.cue,held:after.held,
          beat:save.nursery==='settle'?8:save.windowBeat||0})
      })
    })
   }""")
   return p
  p=night('grip')
  p.mouse.move(338,165)
  for i in range(12):
   if i%2:p.keyboard.down('Space')
   else:p.mouse.down()
   p.wait_for_function(f'()=>samples.length>{i}',timeout=5000)
   if i%2:p.keyboard.up('Space')
   else:p.mouse.up()
  samples=p.evaluate('samples')
  assert all(e['after']>e['before'] and e['cue']=='hold' and e['held'] for e in samples),samples
  print('First frame responses',samples,flush=True)
  p.mouse.down()
  p.keyboard.press('Space')
  assert p.evaluate('__og.state.held')
  p.mouse.move(-10,212);p.mouse.up()
  assert not p.evaluate('__og.state.held')
  p.keyboard.down('Space')
  p.keyboard.press('Enter')
  assert p.evaluate('__og.state.held')
  p.keyboard.up('Space')
  assert not p.evaluate('__og.state.held')
  p.close()
  tune=[0,1,2,4,3,2,1,0]
  points=[(365,76),(375,178),(398,115),(440,131),(471,226)]
  for scheme in ['Space','Toggle touch','Mouse swipe']:
   p=night('window',scheme=='Toggle touch',scheme=='Toggle touch')
   p.wait_for_function("()=>__og.state.starsReady",timeout=60000)
   for j,n in enumerate(tune):
    if scheme=='Space':p.keyboard.press('Space')
    elif scheme=='Toggle touch':p.touchscreen.tap(*points[n])
    else:
     p.mouse.move(*points[n])
     if not j:p.mouse.down()
    if scheme!='Mouse swipe':p.wait_for_timeout(110)
   if scheme=='Mouse swipe':p.mouse.up()
   p.wait_for_function("()=>__og.state.stage===3",timeout=16000)
   samples=p.evaluate('samples')
   assert len(samples)==(1 if scheme=='Mouse swipe' else 8),samples
   assert p.evaluate("JSON.parse(localStorage.world3).song")==tune
   assert not p.evaluate('__og.state.held')
   print(scheme,'eight notes',samples,flush=True)
   p.close()
  assert not errors,errors
  print('First frame, shared holds, outside release, keys, Toggle Hold and swipe OK',flush=True)
 b.close()

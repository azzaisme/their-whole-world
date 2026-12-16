from pathlib import Path
import tempfile,base64,subprocess,json,shutil
from playwright.sync_api import sync_playwright
# Run from src. Keep the real audio clock during speech and advance quiet
# intervals in fixed simulation steps. Each browser context starts fresh.
driver = r"""
window.watch=async({role,fast,interrupt})=>{
 const delay=ms=>new Promise(r=>setTimeout(r,ms))
 $('role').value=role
 $('narrate').checked=$('subtitles').checked=$('hints').checked=true
 $('toggle').checked=role==='Father'
 $('extras').checked=!fast
 unlock();await audio.resume();await Promise.all(Object.values(loads))
 const errors=[]
 // The last 12 ms of the recorded tail are faded in say().
 for(const id of Object.keys(script)){
  const buffer=clips[id]
  for(let ch=0;ch<buffer.numberOfChannels;ch++){
   const tail=buffer.getChannelData(ch).subarray(-Math.ceil(buffer.sampleRate*.012))
   if(tail.some(sample=>Math.abs(sample)>.001))throw Error('audible tail inside fade '+id)
  }
 }
 let tick=0,active=null,events=[],paused=false,albumTest=false
 const describe=()=>mode==='game'? [C,stage,visitName()||'-',visitName()?visit.age.toFixed(1):u.toFixed(1)].join('/'):mode
 const msg=(...a)=>console.log('TEST',tick.toFixed(2),...a)
 const native=AudioBufferSourceNode.prototype.start
 AudioBufferSourceNode.prototype.start=function(...args){
   if(!this.lineId)return native.apply(this,args)
   const id=this.lineId
   if(active)throw Error('overlap '+id)
   const clip=active={id,src:this,time:tick,at:audio.currentTime,duration:this.buffer.duration,scene:describe()}
   const end=this.onended
   this.onended=()=>{
    const len=audio.currentTime-clip.at
    if(len+.025<clip.duration)errors.push('short audio '+id)
    clip.actual=len;clip.endScene=describe()
    active=null;end()
   }
   events.push(clip);msg(id,clip.scene,clip.duration.toFixed(2))
   native.apply(this,args)
 }
 quietMenu();await Promise.resolve()
 let prevC=-1
 for(let i=0;i<30000 && mode!=='loop';i++){
   if(active){
    const ahead=tick-active.time-(audio.currentTime-active.at)
    if(ahead>0)await delay(ahead*1000)
   }
   if(active&&speaking!==active.src){throw Error('aborted '+active.id)}
   if(active && $('words').textContent!==script[active.id])throw Error('caption mismatch '+active.id)
   dt=.05;time+=dt;clock+=dt;tick+=dt
   if(mode==='menu'&&(tick>5.2||fast&&tick>.45))start()
   if(mode==='story'||mode==='out')candleBeat()
   else if(mode==='game'){
    if(C!==prevC){msg('CHAPTER',C);prevC=C;if(C===6)save.keepsake=fast?'block':'bear'}
    if(interrupt&&active&&tick-active.time>.48&&((active.id==='guide'&&!paused)||(active.id==='wood'&&!albumTest))){
     const isPanel=active.id==='guide'
     if(isPanel){pause();paused=true}else{showAlbum();albumTest=true}
     await delay(160);frame(performance.now());await delay(120)
     if(audio.state!=='suspended'||!active)throw Error('pause failed')
     ;(isPanel?panel:album).close();await delay(120)
     if(audio.state!=='running')throw Error('resume failed')
     dt=.05
    }
    if(!fast&&cue.kind==='release'&&buttonDown)up();else if(fast&&C===0&&stage===0&&t>15.3&&!held)down();else if(release&&held){if($('toggle').checked)down();else up()}
    else if(!held&&hint&&(fast||cue.kind==='touch'&&guideAge>.42)){down()}
    if(fast&&held)pointerSpeed=4
    playScene()
    cameraBeat(!C||C===8,C===3||C===4,false);if(!C||C===8)cradleMotion()
    if(C===7&&speaking)throw Error('talk during hospital')
    if(shot>=0)shot=-1
    if(fade){fade+=dt;if(fade>2.05)init(C+1)}
   }
   if(pendingLine)await Promise.resolve()
   if(i%200===0)await delay(1)
 }
 if(interrupt && !(paused && albumTest))throw Error('pause coverage')
 if(mode!=='loop'||active||speaking||pendingLine||errors.length)throw Error('incomplete '+errors.join(','))
 return events.map(({src,...e})=>e)
}
"""
expected={'idle': 'menu', 'wick': 'story', 'littleHand': 'story', 'teaCold': 'story', 'stillThere': 'story', 'stayed': 'story', 'humming': 'story', 'passedOn': 'story', 'out': 'out', 'dark': 'out', 'guide': '0/0/-', 'spread': '0/0/-', 'letGo': '0/1/-', 'night': '0/2/listen', 'sweep': '0/2/sway', 'stars': '0/2/-', 'sleep': '0/3/settle', 'crawl': '1/-3/crawl', 'ball': '1/0/roll', 'steps': '1/2/-', 'hug': '1/4/nestle', 'wood': '2/0/pushBack', 'tower': '2/3/-', 'copy': '2/4/mess', 'art': '2/6/admire', 'school': '3/0/pack', 'gate': '3/2/courage', 'run': '3/4/-', 'bell': '4/0/chime', 'seat': '4/2/steady', 'ride': '4/3/returnRide', 'sofa': '5/0/brew', 'noHurry': '5/1/-', 'boxes': '6/0/album', 'bear': '6/2/pick', 'tidy': '6/5/empty', 'door': '6/5/marks', 'last': '8/0/-', 'finger': '0/0/-'}
with tempfile.TemporaryDirectory(dir='.') as tmp, sync_playwright() as pw:
 d=Path(tmp)
 s=Path('game.js').read_text().replace("from './","from '../").replace('requestAnimationFrame(frame)','void 0')
 (d/'check.js').write_text(s+'\n'+driver)
 subprocess.run(['node_modules/.bin/esbuild',str(d/'check.js'),'--bundle','--outfile='+str(d/'out.js')],check=True)
 font=next(Path('node_modules/@fontsource/cormorant-garamond/files').glob('*-latin-500-normal.woff2'))
 html=Path('shell.html').read_text().replace('FONT',base64.b64encode(font.read_bytes()).decode()).replace('CODE',(d/'out.js').read_text().replace('TITLE_WEBP',base64.b64encode(Path('title.webp').read_bytes()).decode()))
 b=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required'])
 tested=set()
 for fast,role in enumerate(('Mother','Father')):
  p=b.new_page(viewport={'width':528,'height':298})
  errors=[]
  p.on('pageerror',lambda err:errors.append(str(err)))
  p.set_content(html)
  events=p.evaluate('opt=>watch(opt)',dict(role=role,fast=bool(fast),interrupt=not fast))
  assert not errors,errors
  excluded={'guide','bear','noHurry','door','last'} if fast else {'finger'}
  assert [e['id'] for e in events]==[k if k!='guide' or not fast else 'finger'
    for k in expected if k!='finger' and (k=='guide' or k not in excluded)]
  for e in events:
   k=e['id']
   assert k not in excluded and e['scene'].rsplit('/',1)[0]==expected[k],e
   assert e['actual']+.025>=e['duration'],e
   tested.add(k)
  print(role,len(events),'recordings completed',flush=True)
  p.close()
 assert tested==set(json.loads(Path('candle.json').read_text()))
 b.close()

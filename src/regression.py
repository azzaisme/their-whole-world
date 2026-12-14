from playwright.sync_api import sync_playwright
from pathlib import Path
import subprocess,sys,base64,tempfile,shutil
src=Path('game.js').read_text().replace("from './","from '../").replace('requestAnimationFrame(frame)','void 0')
src+="""
let released=new Set(),history=[],duration=0,paused=0,records=[],lastId,stuck=0
window.audioCheck=async()=>{
 await Promise.all(Object.values(loads))
 if(!Object.keys(script).every(k=>clips[k]?.duration>.5))throw Error('Missing narration')
 $('subtitles').checked=true;mode='menu';say('tower',true);await Promise.resolve()
 if(!speaking||$('words').textContent!==script.tower)throw Error('Subtitle mismatch')
 hush();$('subtitles').checked=false;mode='game'
 return Object.keys(clips).length
}
window.transferCheck=()=>{
 const info={samples:0,maxLength:0,maxSlip:0}
 let previous=null
 for(let frame=0;frame<=720;frame++){
  time=t=cradleAge=9+frame/60;dt=1/60;held=t>16.8
  cradleMotion()
  const child=infant.parent
  if(Math.abs(child.scale.x-.91)>.0001)throw Error('Newborn changed size')
  if(t>14.44&&child.position.distanceTo(new V(.281,.811,-1.094))>.001)throw Error('Mattress drift')
  if(Math.abs(child.position.z+.576)<.31&&child.position.y<1.43)throw Error('Baby crossed rail')
  for(const {palm,side,upper,sleeve} of hero.userData.sleeves){
   if(t<14.62){
    const p=palm.localToWorld(new V(0,0,.084))
    const anchor=child.localToWorld(new V(side<0?-.401:.153,side<0?-.044:-.127,-.117))
    info.maxSlip=Math.max(info.maxSlip,p.distanceTo(anchor))
   }
   for(const link of [upper,sleeve]){
    info.maxLength=Math.max(info.maxLength,link.scale.y)
    for(let j=-5;j<=5;j++){
     const pt=link.localToWorld(new V(0,j*.1,0))
     if(Math.abs(pt.z+.576)<.12&&pt.y<1.31)throw Error('Sleeve crossing rail '+t)
    }
   }
  }
  if(previous&&previous.distanceTo(child.position)>.025)throw Error('Jump in transfer')
  previous=child.position.clone()
  info.samples++
 }
 if(info.maxSlip>.001||info.maxLength>.445)throw Error(JSON.stringify(info))
 return info
}
window.lightCheck=()=>{
 const {sky,sun,top,bottom,strength}=lightRig
 $('hints').checked=false
 dt=1/60;t=cradleAge=17;hush()
 down()
 cameraBeat(true,false,false)
 const startSize=lens.size
 let last=0,previousSize=startSize
 for(let i=0;i<260;i++){
  playScene()
  cameraBeat(true,false,false)
  if(lens.size<previousSize-1e-6)throw Error('Camera narrowed during first grip')
  previousSize=lens.size
  if(cue.kind||warmth<last||sky.color.r<=top.r||sky.groundColor.g<=bottom.g||sun.intensity<=strength)
    throw Error('Invalid lighting during hold')
  last=warmth
 }
 up()
 for(let i=0;i<180;i++){playScene();cameraBeat(true,false,false)}
 if(!reducedMotion.matches && !(previousSize>startSize*1.25 && lens.size>startSize && lens.size<previousSize))
   throw Error('Camera lost the wider nursery framing')
 if(last<.95||warmth>.005||sky.color.r-top.r>.005)throw Error('Invalid release')
 $('hints').checked=true
 return {peak:last,rest:warmth,startSize,peakSize:previousSize,restSize:lens.size}
}
window.continuity=()=>{
 const current=hero
 start()
 return lightRig.sky.parent===world&&lightRig.sun.parent===world&&C===0&&mode==='game'&&hero===current&&save.parentRole===role&&save.generation>0&&cradleAge>9&&menu.hidden
}
window.runStart=(r)=>{
 $('role').value=r;mode='menu';start();menu.hidden=true;mode='game';init(0)
 released.clear();duration=0;paused=0;history=[];records=[];lastId='';stuck=0
}
window.run=(stop,wait=1)=>{
 let seen=new Set(),physical=false
 const cues=stop==='cues'
 if(cues){$('narrate').checked=false;hush();buttonDown=false}
 while(mode==='game'&&duration<2200&&stuck<1350){
 let id=C+'/'+stage
 if(id!==lastId){lastId=id;history.push(id);stuck=0}
 if(id===stop&&u>=wait){render();return [id,t,u]}
 stuck++;duration+=.1;dt=.1;time+=dt
 if(cues){
   if(cue.kind){
     cam.updateMatrixWorld()
     const pt=cuePoint()
     const label=id+'/'+(visitName()||'')+'/'+cue.kind
     if(!seen.has(label) && !(pt.x>8 && pt.y>8 && pt.x<W-8 && pt.y<H-8))throw Error('Offscreen '+label+' '+JSON.stringify(pt))
     seen.add(label)
     if(cue.kind==='release'){up();pointer=null;physical=false}
     if(!physical&&cue.kind==='hold'){pointer=pt;down();physical=true}
     if(!physical&&cue.kind==='touch'){pointer=pt;down();up();pointer=null}
   }else if(physical){up();pointer=null;physical=false}
 }else if([1,4].includes(C)&&stage===1&&progress>.35&&!released.has(C)){
    released.add(C);if($('toggle').checked)down();else up()
 } else if(release&&held){if($('toggle').checked)down();else up()}
 else if(hint&&!held){pointer=null;down()}
 playScene()
 if(recover>0)released.add("safe"+C)
 if(C&&C<8){
  for(const actor of [P,K,...(partner?[partner]:[])]){
   if(actor.arms.some(arm=>arm.scale.y>1.11))throw Error('Arm stretch '+id)
   for(const joint of [...actor.arms,...actor.legs,actor.head,actor.body]){
    if(!Number.isFinite(joint.position.lengthSq()+joint.quaternion.lengthSq()))throw Error("Invalid pose "+id)
   }
  }
  if(C===4&&!recover){
   const [back,front]=bike.userData.wheels
   if(back.rotation.z!==front.rotation.z||Math.abs(back.rotation.z+ride/.432)>1e-5)throw Error("Wheel drift")
   for(let i=0;i<2;i++){
    const sole=K.legs[i].userData.shoe.localToWorld(new V(0,-.083,.034))
    const pedal=bike.userData.pedals[i].getWorldPosition(new V())
    if(sole.distanceTo(pedal)>.065)throw Error("Pedal gap "+sole.distanceTo(pedal))
   }
  }
  if(C===5&&stage>=2&&P.motion.sit<.99)throw Error("Lost seated pose")
 }
 cameraBeat(!C||C===8,C===3||C===4,$('still').checked);if(!C||C===8)cradleMotion()
 if(shot>=0){records.push(shot);if(!cues&&stop!=='skip')render();else shot=-1}
 if(fade){fade+=dt;if(fade>2.05){init(C+1)}}
 }
 return {mode,cues:[...seen],released:[...released],history,duration,records,stuck,progress,held,hint,release}
}
"""
temp=tempfile.TemporaryDirectory(dir='.')
entry=Path(temp.name)/'input.js'
output=Path(temp.name)/'output.js'
entry.write_text(src)
font=next(Path('node_modules/@fontsource/cormorant-garamond/files').glob('*-latin-500-normal.woff2'))

subprocess.run(['node_modules/.bin/esbuild',str(entry),'--bundle','--outfile='+str(output)],check=True)
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox','--enable-unsafe-swiftshader'])
 p=b.new_page(viewport={'width':940,'height':580})
 p.on('console',lambda m:print(m.text[:150],flush=True) if m.type=='error' else None)
 p.on('pageerror',lambda e:print(e,flush=True))
 p.set_content(Path('shell.html').read_text().replace('FONT',base64.b64encode(font.read_bytes()).decode()).replace('CODE',output.read_text().replace('TITLE_WEBP',base64.b64encode(Path('title.webp').read_bytes()).decode())))
 for name in ['Mother','Father']:
  p.evaluate('runStart("'+name+'")')
  if name=='Mother':
   print('Decoded clips',p.evaluate('audioCheck()'),flush=True)
   print('Transfer',p.evaluate('transferCheck()'),flush=True)
   p.evaluate("runStart('Mother')")
   print('Light',p.evaluate('lightCheck()'),flush=True)
   p.evaluate("runStart('Mother')")
  export='export' in sys.argv and name=='Mother'
  result=p.evaluate("run('album')" if export else "run('skip')")
  print(name,result,flush=True)
  assert result['mode']=='loop' and result['records']==list(range(8))
  if export:
   p.evaluate("document.getElementById('photos').click()")
   with p.expect_download(timeout=90000) as f:
    p.click('#booklet')
   f.value.save_as('family.jpg')
   p.click('#closeAlbum')
  assert p.evaluate('continuity()')

  assert 'safe1' in result['released'] and 'safe4' in result['released']
  p.evaluate('toggle.checked=true;narrate.checked=false;soft.checked=true;still.checked=true')
 if 'cues' in sys.argv:
  p.set_viewport_size({'width':375,'height':812})
  p.evaluate("toggle.checked=false;still.checked=false;soft.checked=false;runStart('Mother')")
  result=p.evaluate("run('cues')")
  print(result,flush=True)
  assert result['mode']=='loop' and len(result['cues'])>35
  assert {'touch','hold','release'}=={label.split('/')[-1] for label in result['cues']}
 b.close()
temp.cleanup()

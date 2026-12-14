from playwright.sync_api import sync_playwright
from pathlib import Path
import subprocess,sys,base64,tempfile,shutil
src=Path('game.js').read_text().replace("from './","from '../").replace('requestAnimationFrame(frame)','void 0')
src+="""
let released=new Set(),history=[],duration=0,paused=0,records=[],lastId,stuck=0
window.audioCheck=async()=>{
 await Promise.all(Object.values(loads))
 if(!Object.keys(bank).every(k=>clips[k]?.duration>.1))throw Error('Undecodable audio')
 for(const [id,buffer] of Object.entries(clips)){
  const data=buffer.getChannelData(0)
  let peak=0
  for(const sample of data)peak=Math.max(peak,Math.abs(sample))
  if(!(peak>.01 && peak<1))throw Error('Silent or clipping asset '+id)
 }
 for(const key of pieces.filter(Boolean))if(!(clips[key]?.duration>12))throw Error('Missing score '+key)
 for(const key of ['rain','room','park'])if(!(clips[key]?.duration>8))throw Error('Missing ambience '+key)
 for(const key of [...keysByPitch.map(k=>k[0]),'bells'])if(!clips[key])throw Error('Missing instrument '+key)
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
 if(bells.length!==5)throw Error('Missing window star')
 for(const {star} of bells){
  // Offset from the divider at the front face of the window in this view.
  const x=Math.abs(star.position.x+.068), y=Math.abs(star.position.y-.047)
  if(x<.06||x>.487||y<.06||y>.57)throw Error('Star on window frame')
 }
 let last=0,previousSize=startSize
 for(let i=0;i<260;i++){
  playScene();cradleMotion()
  cameraBeat(true,false,false)
  if(lens.size<previousSize-1e-6)throw Error('Camera narrowed during first grip')
  previousSize=lens.size
  if(cue.kind||warmth<last||sky.color.r<=top.r||sky.groundColor.g<=bottom.g||sun.intensity<=strength)
    throw Error('Invalid lighting during hold')
  last=warmth
 }
 if(reachAmt<.98)throw Error('No reach during hold')
 up()
 for(let i=0;i<180;i++){playScene();cradleMotion();cameraBeat(true,false,false)}
 if(reachAmt>.01)throw Error('Hand did not withdraw')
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
window.packingCheck=rate=>{
 init(6);mode='game';dt=1/rate
 visit={stage:0,age:0,index:2,list:actList()}
 let last,pausedOnce=false,pauseTime=0,seconds=0,peakSpeed=0,maxGap=0
 while(stage!==2 && seconds<40){
  time+=dt;seconds+=dt
  if(stage===10 && props.turn>.4 && !pausedOnce){
   up();pointer=null;pausedOnce=true;pauseTime=.8
  }
  if(release)up()
  else if(pauseTime>0)pauseTime-=dt
  else if(!held){pointer={x:210,y:300};down()}
  if(held&&motion.pack)pointer={x:210,y:motion.pack==='lift'?170:430}
  const m=stage%10?blocks[1]:toy
  playScene()
  if(last?.object===m)peakSpeed=Math.max(peakSpeed,last.position.distanceTo(m.position)*rate)
  last={object:m,position:m.position.clone()}
  if(stage>=10){
    const local=P.root.worldToLocal(m.position.clone())
    if(local.z<.35)throw Error('Keepsake passed through parent')
    for(let i=0;i<2;i++){
      const palm=P.arms[i].userData.fore.localToWorld(new V(0,-.294,0))
      const side=new V((i?1:-1)*(m===toy?.151:.199),m===toy?.246:.052,0)
      maxGap=Math.max(maxGap,palm.distanceTo(side.applyQuaternion(P.root.quaternion).add(m.position)))
    }
  }
 }
 if(stage!==2 || !pausedOnce || peakSpeed>2 || maxGap>.08 ||
    toy.position.distanceTo(props.slots[0])>.001 || blocks[1].position.distanceTo(props.slots[1])>.001)
    throw Error(JSON.stringify({rate,stage,peakSpeed,maxGap}))
 return {seconds,peakSpeed,maxGap}
}
window.runStart=(r)=>{
 $('role').value=r;mode='menu';start();menu.hidden=true;mode='game';init(0)
 released.clear();duration=0;paused=0;history=[];records=[];lastId='';stuck=0
}
window.run=(stop,wait=1)=>{
 let seen=new Set(),physical=false
 const drags=new Set()
 let swayLeft=false, swayRight=false, trainLeft=false,trainReverse=false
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
     if(cue.kind==='drag'){
       const action=dragAction()
       if(!physical||!motion.origin||!action)throw Error('Unexpected drag '+label)
       drags.add(action)
       const q=cue.age
       const x=action==='push'?(q<1.8?-.76:q<2.65?-.18:-1.2):action==='pull'?-Math.min(1,q*2):.92*Math.sin(q*3)
       const span=Math.min(125,Math.min(W,H)*.154)
       const vertical=action==='lift'||action==='lower'
       const y=vertical?(action==='lift'?-1:1)*Math.min(1,q*1.4):action==='push'?x*.2:0
       pointer={x:motion.origin.x+(vertical?0:span*x), y:motion.origin.y+y*span}
     }
     if(cue.kind==='release'){up();pointer=null;physical=false}
     if(!physical&&cue.kind==='hold'){pointer=pt;down();physical=true}
     if(!physical&&cue.kind==='touch'){pointer=pt;down();physical=true}
   }else if(physical){up();pointer=null;physical=false}
 }else if([1,4].includes(C)&&stage===1&&progress>.35&&!released.has(C)){
    released.add(C);if($('toggle').checked)down();else up()
 } else if(release&&held){if($('toggle').checked)down();else up()}
 else if(hint&&!held){pointer=null;down()}
 playScene()
 if(C===7 && (music || room || speaking))throw Error('Unexpected soundtrack in hospital')
 if(t>entrances[C]+2 && pieces[C] && !musicStarted && !fade)throw Error('Missing music in chapter '+C)
 if(recover>0)released.add("safe"+C)
 const action=visitName()
 if(cues){
  if(action==='sway'){swayLeft ||= motion.sway<-.45;swayRight ||= motion.sway>.45}
  if(C===1 && stage===-2 && release && motion.pull<.7)throw Error('Lost ball pull')
  if(action==='train' && visit.running){
   trainLeft ||= props.train.position.x<-.68
   trainReverse ||= trainLeft && props.train.position.x>.02
  }
 }
 if(visit.running && (action==='train'||action==='pushBack')){
  for(let car=0;car<3;car++){
   const center=props.train.localToWorld(new V(.503*car,0,0))
   if(blocks.some(block=>Math.abs(center.z-block.position.z)<.39))throw Error('Train lane obstructed')
  }
 }
 if(visit.running && action==='pin'){
  if(visit.age>5.5 && Math.abs(K.body.rotation.x)+Math.abs(K.body.position.z)>.01)
   throw Error('Walking in drawing pose')
  if(P.root.worldToLocal(drawPad.position.clone()).z<.34)throw Error('Paper crossed torso')
  if(visit.age>4 && visit.age<11.4){
   for(const arm of P.arms){
    const palm=arm.userData.fore.localToWorld(new V(0,-.294,0))
    if(Math.abs(drawPad.worldToLocal(palm).z)>.14)throw Error('Lost grip on drawing')
   }
  }
  if(visit.age>11 && drawPad.position.distanceTo(props.board.localToWorld(new V(0,0,.079)))>.01)
   throw Error('Drawing missed corkboard')
 }
 if(visit.running && action==='pack' && visit.age>4 && P.root.worldToLocal(props.lunch.position.clone()).z<.41)
  throw Error('Lunchbox crossed torso')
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
 if(cues&&(!trainReverse||!swayLeft||!swayRight||drags.size!==6))
  throw Error(JSON.stringify({trainLeft,trainReverse,swayLeft,swayRight,drags:[...drags],history}))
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
  assert {'touch','hold','drag','release'}=={label.split('/')[-1] for label in result['cues']}
  packing=[p.evaluate('packingCheck',hz) for hz in (30,60,120)]
  print('Packing',packing,flush=True)
  assert max(m['seconds'] for m in packing)-min(m['seconds'] for m in packing)<.25
 b.close()
temp.cleanup()

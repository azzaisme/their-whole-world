from playwright.sync_api import sync_playwright
from pathlib import Path
import subprocess,sys,base64,tempfile,shutil
import json, re
# The recording script allows conversational pronouns. Stage directions
# belong in the recording notes and must never appear in subtitles.
dialogue = json.loads(Path('candle.json').read_text())
assert len(dialogue) == 39
lengths = []
for key, line in dialogue.items():
 assert line.strip() and not re.search(r"[\[\]]",line),key
 lengths.extend(len(sentence.split()) for sentence in re.split(r"[.!?]+", line) if sentence.strip())
assert min(lengths) == 1 and max(lengths) >= 16, "Check the rhythm of the candle dialogue"
src=Path('game.js').read_text().replace("from './","from '../").replace('requestAnimationFrame(frame)','void 0')
# Observe actual score calls without changing the shipping audio graph.
src=src.replace('function piano(f, d, amp) {',
 'function piano(f, d, amp) { window.noteTrace?.push([t,f,d,amp]);')
src+="""
let released=new Set(),history=[],duration=0,paused=0,records=[],lastId,stuck=0
window.levelCheck=async()=>{
 const saved=[audio,master,voice,duck,$('vol').value,$('speech').value]
 try {
  const rate=48000
  const lines=Object.keys(script)
  const duration=lines.reduce((t,k)=>t+clips[k].duration+.2,0)
  audio=new OfflineAudioContext(2,Math.ceil((duration+3)*rate),rate)
  master=audio.createGain()
  voice=audio.createGain()
  duck=audio.createGain()
  bindSound()
  $('vol').value=$('speech').value=100
  volume()
  if(voice.gain.value>1 || master.gain.value>1)throw Error("Excess gain at max volume")
  const play=(key,at,gain,bus,loop=false)=>{
   const source=audio.createBufferSource(),env=audio.createGain()
   source.buffer=clips[key];source.loop=loop
   env.gain.value=gain
   source.connect(env).connect(bus)
   source.start(at)
  }
  play('cradle',0,.42,master,true)
  play('room',0,.15,master,true)
  let t=0
  for(const k of lines){
   play(k,t,1,voice)
   play('cloth',t+.1,.15,master)
   duck.gain.setTargetAtTime(.32,t,.075)
   t+=clips[k].duration
   duck.gain.setTargetAtTime(1,t,.22)
   t+=.2
  }
  // Stress the output separately with coincident effects.
  for(let i=0;i<8;i++)play('clack',duration+.6,.6,master)
  const result=await audio.startRendering()
  let peak=0,stress=0
  for(let c=0;c<2;c++){
   const channel=result.getChannelData(c)
   for(let i=0;i<channel.length;i++){
    const amp=Math.abs(channel[i])
    if(i<duration*rate)peak=Math.max(peak,amp)
    else stress=Math.max(stress,amp)
   }
  }
  if(!(peak>.1 && peak<.9 && stress>.5 && stress<.95))throw Error(JSON.stringify({peak,stress}))
  return {lines:lines.length,peak,stress}
 } finally {
  ;[audio,master,voice,duck,$('vol').value,$('speech').value]=saved
  volume()
 }
}
window.audioCheck=async()=>{
 await Promise.all(Object.values(loads))
 if(!Object.keys(bank).every(k=>clips[k]?.duration>.1))throw Error('Undecodable audio')
 for(const [id,buffer] of Object.entries(clips)){
  const data=buffer.getChannelData(0)
  let peak=0
  for(const sample of data)peak=Math.max(peak,Math.abs(sample))
  if(id in script && peak>.68)throw Error('Narration headroom '+id)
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
 const info={samples:0,maxLength:0,maxSlip:0,clothClearance:Infinity,elbowSpeed:0,elbowDrop:Infinity,headClearance:Infinity}, point=new V()
 let previous=null
 const elbows=new Map()
 for(let frame=0;frame<=720;frame++){
  time=t=cradleAge=9+frame/60;dt=1/60;held=t>16.8
  cradleMotion()
  const child=infant.parent
  if(Math.abs(child.scale.x-.91)>.0001)throw Error('Newborn changed size')
  if(t>14.44&&child.position.distanceTo(new V(.281,.811,-1.094))>.001)throw Error('Mattress drift')
  if(Math.abs(child.position.z+.576)<.31&&child.position.y<1.43)throw Error('Baby crossed rail')
  for(const {palm,side,upper,sleeve,cloth,joint,shoulder} of hero.userData.sleeves){
   const elbow=joint.getWorldPosition(new V())
   if(t>=12 && t<=16.5){
    const drop=palm.parent.localToWorld(shoulder.clone()).y-elbow.y
    const clear=elbow.distanceTo(hero.userData.head.getWorldPosition(new V()))
    const speed=elbow.distanceTo(elbows.get(side))/dt
    info.elbowSpeed=Math.max(info.elbowSpeed,speed)
    info.elbowDrop=Math.min(info.elbowDrop,drop)
    info.headClearance=Math.min(info.headClearance,clear)
    if(!(drop>.025 && clear>.44 && speed<1.55))throw Error('Elbow path '+t+' '+JSON.stringify(info))
   }
   elbows.set(side,elbow)
   cloth.updateWorldMatrix(true,false)
   const pos=cloth.geometry.attributes.position
   for(let i=0;i<pos.count;i++){
    point.fromBufferAttribute(pos,i).applyMatrix4(cloth.matrixWorld)
    const gap=Math.max(Math.abs(point.x-.34)-1.09,Math.abs(point.z+.576)-.045,Math.abs(point.y-1.174)-.044)
    if(!(gap>.002))throw Error('Sweater touching crib rail at '+t)
    info.clothClearance=Math.min(info.clothClearance,gap)
   }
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
window.checkRock=()=>{
 dt=1/60
 const report={samples:0,reach:0,flexMin:180,flexMax:0,maxDist:0,step:0,slip:0,speed:0}
 const feet=hero.userData.feet.map(({foot})=>foot.getWorldPosition(new V()))
 let elbows=[]
 stage=2;held=false;t=cradleAge=30;reachAmt=0;u=4
 visit={stage,list:[['listen',8],['sway',14]],age:3.7,index:0,running:true}
 for(let f=0; f<=1116;f++){
   t+=dt;time=t;u+=dt;rock+=dt*1.77
   if(f===258){visit.index++;held=true}
   visit.age=f<258?3.7+f*dt:(f-258)*dt
   cradleMotion()
   const child=infant.parent
   if(f===0)hero.userData.feet.forEach(({foot},i)=>feet[i]=foot.getWorldPosition(new V()))
   hero.userData.feet.forEach(({foot},i)=>report.step=Math.max(report.step,foot.getWorldPosition(new V()).distanceTo(feet[i])))
   for(const {joint,palm,side,shoulder} of hero.userData.sleeves){
    const elbow=joint.getWorldPosition(new V())
    if(elbows[side])report.speed=Math.max(report.speed,elbow.distanceTo(elbows[side])/dt)
    elbows[side]=elbow
    if(rockingPose()<.999)continue
    const a=shoulder.clone().sub(joint.position),b=palm.position.clone().sub(joint.position)
    const angle=a.angleTo(b)*180/Math.PI
    report.flexMin=Math.min(report.flexMin,angle);report.flexMax=Math.max(report.flexMax,angle)
    report.reach=Math.max(report.reach,a.length(),b.length())
    report.maxDist=Math.max(report.maxDist,child.position.distanceTo(hero.localToWorld(new V(0,1.535,0))))
    const anchor=child.localToWorld(new V(side<0?-.401:.153,side<0?-.044:-.127,-.117))
    report.slip=Math.max(report.slip,palm.localToWorld(new V(0,0,.084)).distanceTo(anchor))
    report.samples++
   }
 }
 if(!(report.samples>1100 && report.step<.001 && report.slip<.001 && report.reach<.445 &&
    report.speed<1.55 && report.maxDist<.76 && report.flexMin>45 && report.flexMax<135))
   throw Error('Unstable cradle '+JSON.stringify(report))
 return report
}
// Probe real pixels with a white backlight and white albedo. Thin skin
// should pass more red, thick skin less, and darkness should stay black.
window.skinCheck=()=>{
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.01,4)
 camera.position.z=2
 const target=new T.WebGLRenderTarget(8,8),prior=R.getRenderTarget()
 const lamp=new T.DirectionalLight(0xffffff,3)
 lamp.position.set(0,0,-1)
 const thin=skinMaterial(0xffffff,.34),thick=skinMaterial(0xffffff,2.28)
 const swatch=new T.Mesh(new T.PlaneGeometry(2,2),thin)
 scene.add(swatch,lamp)
 const read=(mat,brightness)=>{
   lamp.intensity=brightness
   swatch.material=mat
   R.setRenderTarget(target)
   R.render(scene,camera)
   const rgba=new Uint8Array(4)
   R.readRenderTargetPixels(target,4,4,1,1,rgba)
   return Array.from(rgba.slice(0,3))
 }
 try{
   const a=read(thin,3),b=read(thick,3),dark=read(thin,0)
   if(!(a[0]>a[1] && a[1]>a[2] && a[0]>b[0]+30 && dark.every(c=>c===0)))
     throw Error('Unexpected skin transmission '+JSON.stringify({a,b,dark}))
   return {thin:a,thick:b,dark}
 }finally{
   R.setRenderTarget(prior)
   for(const o of [swatch.geometry,thin,thick,target])o.dispose()
 }
}
// Read the actual 3D buffer separately from the hint canvas. Blocking
// the two local lights should take every trace of the first beat with it.
window.firstLightCheck=()=>{
 const gl=R.getContext(), pixels=new Uint8Array(gl.drawingBufferWidth*gl.drawingBufferHeight*4)
 const soft=$('soft'), previous=soft.checked
 dt=1/30;time=0;playScene()
 const sample=(at,block=false)=>{
  t=cradleAge=at
  const before=world.onBeforeRender
  if(block)world.onBeforeRender=()=>{L.intensity=F.intensity=0}
  try {render()} finally {world.onBeforeRender=before}
  gl.readPixels(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
  let lit=0,shape=0
  for(let i=0;i<pixels.length;i+=4){
    if(pixels[i]>32)lit++
    if(pixels[i]>5)shape++
  }
  if(at===1 && shape<500)throw Error('No window light during the dark transition')
  if(at<4 && v.getImageData(W/2,H/2,1,1).data[3])throw Error('Screen overlay during first light')
  if(L.distance!==6 || F.distance!==4 || world.backgroundIntensity!==1)throw Error('Lighting leaked between frames')
  return lit
 }
 try {
  soft.checked=false
  const dark=sample(1),beat=sample(1.89),blocked=sample(1.89,true),rest=sample(2.4),lit=sample(3.36)
  if(dark || blocked || rest || !beat || lit<=beat)throw Error('First light lost its source or timing')
  soft.checked=true
  const rise=[1.89,2.4,3.36].map(at=>sample(at))
  if(!(rise[0]<rise[1] && rise[1]<rise[2]))throw Error('Reduced flicker still pulses')
  return {dark,beat,blocked,rest,lit,rise}
 } finally {soft.checked=previous}
}
// Measure the rendered hand geometry, independently of the grip targets.
// Use the straight section of the parent's index and its rounded tip.
window.graspCheck=(hz)=>{
 dt=1/hz;t=cradleAge=17
 const child=infant.parent
 const face=child.userData.head.getObjectByName('Newborn')?.geometry
 if(!face?.index || !face.attributes.faceMask || !face.attributes.tissueDepth ||
    !face.attributes.position.array.every(Number.isFinite) ||
    !face.index.array.every(i=>i<face.attributes.position.count))
   throw Error('Invalid newborn portrait')
 const wrist=infant.userData.wrist, index=hand.userData.digits[0]
 const pads=[...wrist.userData.digits,wrist.userData.thumb].map(d=>d.children[0])
 const finger=index.children[0].geometry.attributes.position
 const length=finger.getZ(16*16), base=finger.getX(0), tip=finger.getX(16*16)
 const point=new V(), transform=new T.Matrix4(), toIndex=new T.Matrix4()
 const separation=mesh=>{
  transform.multiplyMatrices(toIndex,mesh.matrixWorld)
  const pos=mesh.geometry.attributes.position
  let gap=Infinity
  for(let i=0;i<pos.count;i++){
   point.fromBufferAttribute(pos,i).applyMatrix4(transform)
   const q=cl(point.z/length)
   const distance=Math.sqrt(point.x**2+point.y**2+(point.z-q*length)**2)
   gap=Math.min(gap,distance-mix(base,tip,q))
  }
  return gap
 }
 const values={hz,closed:0,soft:0,withdrawn:0,deepest:0,bend:0}
 const start=new V(),end=new V()
 for(let i=0;i<hz*16;i++){
  if(i===0 || i===6*hz)down()
  if(i===5*hz || i===13*hz)up()
  time+=dt;playScene();cradleMotion();shot=-1
  if(i%Math.max(1,hz/30))continue
  // Both shoulders belong beside the collar, with the elbow outside
  // the onesie even when the baby folds the arm back towards the chest.
  child.updateWorldMatrix(true,true)
  for(const {ankle,side} of child.userData.legs){
   const heel=child.worldToLocal(ankle.getWorldPosition(new V()))
   if(heel.z*side<.087 || heel.y<-.045 || heel.x<.26)
     throw Error('Newborn heel outside pose '+[hz,i,side,...heel.toArray()])
  }
  for(const [arm,side] of [[infant,1],[child.userData.other,-1]]){
    const {elbow,wrist:hand}=arm.userData
    const shoulder=arm.position
    const joint=child.worldToLocal(elbow.getWorldPosition(new V()))
    const cuff=child.worldToLocal(hand.getWorldPosition(new V()))
    const out=child.worldToLocal(hand.localToWorld(new V(0,1,0))).sub(cuff)
    const upper=joint.clone().sub(shoulder), fore=cuff.clone().sub(joint)
    const bend=fore.angleTo(out)*180/pi
    values.bend=Math.max(values.bend,bend)
    if(side*shoulder.z<.13 || side*shoulder.z>.18 || Math.abs(shoulder.y)>.065 ||
        Math.abs(shoulder.x+.16)>.04 || side*joint.z<.172 || bend>52 ||
        Math.abs(upper.length()-.12626)>.001 || Math.abs(fore.length()-.1357)>.001)
      throw Error('Newborn shoulder or wrist '+[hz,i,side,...joint.toArray(),bend])
  }
  index.updateWorldMatrix(true,false)
  toIndex.copy(index.matrixWorld).invert()
  const gaps=pads.map(separation), palm=separation(wrist.children[0])
  values.deepest=Math.max(values.deepest,-Math.min(palm,...gaps))
  if(values.deepest>.002)throw Error('Index through baby hand '+[hz,i,palm,...gaps])
  const closed=motion.squeeze>.96,soft=stage===1 && u>.6
  if(closed || soft){
   start.set(0,0,0);end.set(0,0,length)
   wrist.worldToLocal(index.localToWorld(start))
   wrist.worldToLocal(index.localToWorld(end))
   if(start.x>-.064 || end.x<.054 || ![palm,...gaps].every(d=>d<.003))
     throw Error('Lost contact across the palm '+[hz,i,palm,...gaps])
   // Each digit must pass from behind the shaft to its near side.
   for(const mesh of pads.slice(0,4)){
    const pos=mesh.geometry.attributes.position
    transform.copy(wrist.matrixWorld).invert().multiply(mesh.matrixWorld)
    const root=point.set(0,0,0).applyMatrix4(transform).z
    const pad=point.fromBufferAttribute(pos,pos.count-1).applyMatrix4(transform)
    if(root>start.z-.019 || (closed && pad.z<start.z+.023) || (soft && pad.y<start.y+.026))
      throw Error('Incorrect finger wrap '+[hz,i,root,pad.y,pad.z])
   }
   if(closed)values.closed++
   if(soft)values.soft++
  }
  if(stage===2 && t-props.liftTime>1.42 && Math.min(...gaps)>.005)values.withdrawn++
 }
 if(values.closed<12 || values.soft<10 || values.withdrawn<20)throw Error('Incomplete grasp '+JSON.stringify(values))
 return values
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
 for(let i=0;i<580;i++){
  playScene();cradleMotion()
  cameraBeat(true,false,false)
  if(lens.size<previousSize-1e-6)throw Error('Camera narrowed during first grip')
  if(i===300 && (motion.squeeze<.95 || (!reducedMotion.matches && cam.top*2>.5)))throw Error('Missing closed grip close-up')
  previousSize=lens.size
  if(cue.kind||warmth<last||sky.color.r<=top.r||sky.groundColor.g<=bottom.g||sun.intensity<=strength)
    throw Error('Invalid lighting during hold')
  last=warmth
 }
 if(stage!==1||motion.squeeze>.18)throw Error('Grip did not soften before release')
 if(reachAmt<.98)throw Error('No reach during hold')
 $('hints').checked=true
 for(let i=0;i<360;i++){
   playScene();cradleMotion()
   if(i>30 && (cue.kind!=='release'||!held))throw Error('Release prompt lost before lift')
 }
 $('hints').checked=false
 up()
 let grip=motion.squeeze
 for(let i=0;i<180;i++){
   playScene();cradleMotion();cameraBeat(true,false,false)
   if(!reducedMotion.matches && i<80 && lens.gripShot<.999)throw Error('Camera left the open palm too soon')
   if(motion.squeeze>grip+.0001)throw Error('Newborn closed hand again after release')
   grip=motion.squeeze
 }
 if(!reducedMotion.matches && !(lens.gripShot>.6 && lens.gripShot<.8))throw Error('Missing slow return to nursery')
 if(grip>.001)throw Error('Incomplete release')
 if(reachAmt>.01)throw Error('Hand did not withdraw')
 if(!reducedMotion.matches && !(previousSize>startSize*1.25 && lens.size>startSize && lens.size<previousSize))
   throw Error('Camera lost the wider nursery framing')
 illuminateFamily()
 if(lightRig.family.carried.strength<.38)throw Error('Baby lost the warmth of the first grip')
 if(last<.95||warmth>.005||sky.color.r-top.r>.005)throw Error('Invalid release')
 $('hints').checked=true
 return {peak:last,rest:warmth,startSize,peakSize:previousSize,restSize:lens.size}
}
window.continuity=()=>{
 const current=hero
 const past=JSON.stringify([save.colors,save.song,save.keepsake,save.sketch])
 start()
 const legacy=save.inherited
 illuminateFamily()
 if(hero.userData.portrait.name!==role || currentParent()!==role ||
    lightRig.family.carried.strength<.4)throw Error('Lost the new parent or the light in the next generation')
 if(past!==JSON.stringify([legacy.colors,legacy.song,legacy.keepsake,legacy.sketch]))throw Error('Lost inherited keepsake')
 return lightRig.sky.parent===world&&lightRig.sun.parent===world&&C===0&&mode==='game'&&hero===current&&save.parentRole===role&&save.generation>0&&cradleAge>9&&menu.hidden
}
// Measure final hand meshes after pose blending, independently of the IK targets.
window.contactCheck=()=>{
 const palm=(o,i)=>o.arms[i].userData.fore.localToWorld(new V(0,-.294,0))
 const stats={passes:0,penFrames:0,bedFrames:0,penGap:0,bedGap:0,turn:0}
 $('toggle').checked=false;$('hints').checked=true;$('narrate').checked=false
 for(const chapter of [0,1,2,5,7,7]){
  $('role').value=stats.bedFrames?'Father':'Mother'
  mode='game';init(chapter);dt=1/30
  if(chapter===7){
   const visitors=[P,K,partner].filter(person=>person.legs[0].visible)
   if(visitors.length!==2||visitors.some(person=>!person.head.userData.bedsideMan))
    throw Error('Unexpected bedside casting on '+role+' route')
  }
  let prev,pausedOnce=false,lastPalm
  for(let frame=0;frame<5000&&!fade;frame++){
   if(chapter===0&&hint){down();up()}
   else if(chapter===5){
    // The parent raises both hands before the invitation.
    if(cue.kind==='touch'){
      if(!visit.eyeStroke || P.eyes[1].scale.y>.006 ||
         palm(P,1).distanceTo(P.eyes[1].getWorldPosition(new V()))>.11*P.s)
        throw Error('Rain invitation before eyelid contact')
      break
    }
    if(t>6.1)throw Error('Rain cue missing')
   }else if(release&&held)up()
   else if(hint&&!held)down()
   time+=dt;playScene();cameraBeat(!C,false,false)
   if(!C){
    cradleMotion()
    if(props.tapEcho>0&&warmth>0)break
    if(t>19)throw Error('Tap had no response')
   }
   if(C===1){
    const action=visitName()
    if((action==='roll'||action==='returnBall')&&prev?.action===action&&
       !prev.moving&&prev.pt.distanceTo(marble.position)>.0006){
      const actor=action==='roll'?P:K
      const gap=Math.min(...[0,1].map(i=>palm(actor,i).distanceTo(marble.position)))-.193
      if(Math.abs(gap)>.07)throw Error('Ball contact '+gap)
      stats.passes++;prev.moving=true
    }
    prev={pt:marble.position.clone(),action,moving:prev?.action===action&&prev.moving}
    if(stats.passes===2)break
   }
   if(C===2){
    const hand=palm(P,0)
    if(visitName()==='petals'&&lastPalm)stats.turn=Math.max(stats.turn,lastPalm.distanceTo(hand))
    lastPalm=hand
    if(stage===5&&crayon.visible){
      const pt=crayon.worldToLocal(palm(P,1))
      const gap=Math.hypot(Math.max(0,Math.hypot(pt.x,pt.z)-.034),Math.max(0,Math.abs(pt.y)-.195))
      stats.penGap=Math.max(stats.penGap,gap);stats.penFrames++
    }
    if(stage===6)break
   }
   if(C===7&&stage===1){
    const patient=role==='Father'?partner:K
    if(Math.abs(patient.head.rotation.x)>.76)throw Error('Patient head over-rotated')
    stats.bedFrames++
    stats.bedGap=Math.max(stats.bedGap,palm(K,1).distanceTo(palm(partner,0)))
    if(!pausedOnce&&u>2){
      up();const before=u
      for(let j=0;j<90;j++){time+=dt;playScene()}
      if(u!==before||joined||!hint||fade)throw Error('Early release was ignored')
      pausedOnce=true
    }
   }
   shot=-1
  }
  if(chapter===7&&(!pausedOnce||!fade))throw Error('Hospital failed to resume')
 }
 if(stats.passes!==2||stats.penFrames<650||stats.penGap>.11||stats.bedFrames<1500||
    stats.bedGap>.08||stats.turn>.25)throw Error(JSON.stringify(stats))
 return stats
}
window.interruptCheck=()=>{
 init(4);mode='game';$('toggle').checked=false
 const event={isPrimary:true,button:0,pointerId:71,pointerType:'touch',clientX:100,clientY:100}
 veil.onpointerdown(event)
 if(!held||!buttonDown)throw Error('No active gesture')
 window.onpointercancel({...event,pointerId:72})
 if(!held)throw Error('Secondary touch cancelled primary')
 veil.onlostpointercapture(event)
 if(held||buttonDown||pointer||motion.origin)throw Error('Capture loss left a gesture active')
 veil.onpointerdown(event)
 window.onpointercancel(event)
 if(held||buttonDown||pointer)throw Error('Touch cancelled but still holding')
 const pads=Object.getOwnPropertyDescriptor(navigator,'getGamepads')
 try{
   Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[null,{buttons:[{pressed:true}],axes:[.6,0]}]})
   poll()
   if(!held||!buttonDown||!axis[0])throw Error('No pad movement')
   Object.defineProperty(navigator,'getGamepads',{value:()=>[]})
   poll()
   if(held||buttonDown||axis[0])throw Error('Pad stuck on disconnect')
 }finally{
   if(pads)Object.defineProperty(navigator,'getGamepads',pads)
   else delete navigator.getGamepads
 }
 return true
}
window.sceneCheck=()=>{
  let steps=0
  for(const chapter of [1,2,5,6,7]){
    init(chapter)
    mode='game'
    if(chapter===5)stage=0
    visit={stage,index:100,age:0,list:actList()}
    held=false
    dt=1/60
    if(chapter===6 && blocks[1].position.distanceTo(blocks[2].position)<.4)
      throw Error('Packing blocks overlap')
    function walk(x,z,dir,n,limit){
      P.pos.set(x,0,z)
      keys={}
      for(const ch of dir)keys['Key'+ch]=true
      for(let i=0;i<n;i++){
        const before=P.pos.clone()
        time+=dt
        playScene()
        if(P.pos.distanceTo(before)>(chapter>=6?1.28:1.87)*dt+.00001)
          throw Error('Movement jump in chapter '+chapter)
        steps++
      }
      keys={}
      if(!limit(P.pos)||P.pos.distanceTo(new V(x,0,z))<.05)
        throw Error('Blocked path check failed in '+chapter+' at '+P.pos.toArray())
    }
    if(chapter===1)walk(-1.88,1,'AS',50,p=>p.z<1.9)
    if(chapter===2)walk(.55,1,'AS',55,p=>p.z<2.1)
    if(chapter===5||chapter===6){
      walk(-2.55,1,'AS',50,p=>p.z<1.5)
      walk(-.8,1.9,'AW',50,p=>p.x> -1.5)
    }
    if(chapter===7){
      walk(-2.17,.53,'AS',65,p=>Math.abs(p.z-1.29)<.01)
      walk(-.44,2.06,'AW',65,p=>Math.abs(p.x+.62)<.01)
      walk(1.55,1.5,'DW',60,p=>p.z>=1)
      walk(2.61,1.5,'DW',60,p=>p.x>2.6 && p.z<.5)
      walk(-1,.5,'DS',65,p=>p.x<-.2)
    }
  }
  return steps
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
// Sample final meshes rather than animation targets. A one-frame pop gets
// faster at a higher refresh rate. Check the same limits at 30 and 60 Hz.
// A layer can start from any of the three floor positions. Exercise
// the selector, pickups, transfers and placements in every order.
window.towerCheck=()=>{
  const result=[]
  $('narrate').checked=$('toggle').checked=$('hints').checked=false
  for(const order of ['012','021','102','120','201','210']){
    mode='game';init(2);dt=1/30
    const row=blocks.slice()
    let elbow=0,miss=0,lifts=0
    for(let frame=0;frame<1500 && stage<3;frame++){
      if(release&&held)up()
      else if(hint&&!held){
        if(!visitName())choice=blocks.indexOf(row[+order[stage]])-stage
        down()
      }
      time+=dt;playScene();shot=-1
      if(stage>=3 || visitName() || progress<=0)continue
      const block=blocks[stage]
      if(block!==row[+order[stage]])throw Error('Unexpected block order '+order)
      // Project the turning block onto each axis of the stationary cubes.
      const extent=.19*(1+Math.abs(sin(block.rotation.y))+Math.abs(cos(block.rotation.y)))
      for(const other of blocks){
        if(other===block)continue
        const d=block.position.clone().sub(other.position)
        const overlap=Math.min(.38-Math.abs(d.y),extent-Math.abs(d.x),extent-Math.abs(d.z))
        if(overlap>1e-5)throw Error('Block collision '+[order,stage,progress,overlap])
      }
      let nearest=Infinity
      for(const arm of P.arms){
        const fore=arm.userData.fore,joint=fore.getWorldPosition(new V())
        const palm=fore.localToWorld(new V(0,-.294,0))
        const angle=joint.clone().sub(arm.getWorldPosition(new V())).angleTo(palm.clone().sub(joint))
        elbow=Math.max(elbow,angle*180/pi)
        const local=block.worldToLocal(palm)
        nearest=Math.min(nearest,local.distanceTo(local.clone().clampScalar(-.19,.19)))
      }
      if(progress>.19){lifts++;miss=Math.max(miss,nearest)}
    }
    if(stage!==3 || lifts<230 || !(elbow<146 && miss<.042))
      throw Error('Failed tower '+[order,stage,lifts,elbow,miss])
    result.push({order,lifts,elbow,miss})
  }
  return result
}
window.motionCheck=hz=>{
 const peak={},counts={}
 const seams=new WeakMap()
 // Measure both ends of real triangles along the lap and seat. A working
 // skeleton can still tear the fabric where skin weights change sides.
 const garments=new WeakMap()
 function checkGarment(mesh){
   const geo=mesh.geometry
   let cloth=garments.get(geo)
   if(!cloth){
     const {position}=geo.attributes,index=geo.index.array
     const edges=[],points=new Map(),a=new V(),b=new V()
     for(let i=0;i<index.length;i++){
       const j=index[i],k=index[i%3===2?i-2:i+1]
       if(j>=k || position.getY(j)<.49 || position.getY(j)>.91)continue
       a.fromBufferAttribute(position,j);b.fromBufferAttribute(position,k)
       const rest=a.distanceTo(b)
       if(rest<.002)continue
       for(const n of [j,k])if(!points.has(n))points.set(n,new V())
       edges.push([points.get(j),points.get(k),rest])
     }
     garments.set(geo,cloth={edges,points})
   }
   if(!cloth.edges.length)return // Hidden beneath the hospital quilt.
   for(const [j,v] of cloth.points)mesh.getVertexPosition(j,v)
   const scale=new V().setFromMatrixColumn(mesh.skeleton.bones[0].matrixWorld,0).length()
   let worst=0
   for(const [a,b,rest] of cloth.edges)worst=Math.max(worst,a.distanceTo(b)/rest)
   check('fabric',worst/scale,3)
 }
 // Follow real vertices on both sides of each elbow. Angles alone
 // cannot catch a detached sleeve or a broken bind matrix.
 function checkFit(actor){
   const mesh=actor.root.userData.portrait
   if(!mesh)return
   actor.root.userData.fit()
   if(C===2 || C===5 || C===6)checkGarment(mesh)
   if(!seams.has(mesh)){
     const {skinIndex,skinWeight}=mesh.geometry.attributes
     const edge=[[],[]]
     for(let j=0;j<skinIndex.count;j++){
       const arm=skinIndex.getZ(j)-17
       if(arm>=0 && arm<2 && skinWeight.getZ(j)>.47)edge[arm].push(j)
     }
     if(edge.some(row=>row.length<3))throw Error('Unbound elbow '+mesh.name)
     seams.set(mesh,edge)
   }
   const point=new V()
   for(const [j,row] of seams.get(mesh).entries()){
     const elbow=actor.arms[j].userData.fore.getWorldPosition(new V())
     for(let k=0;k<row.length;k+=Math.max(1,Math.floor(row.length/12))){
       mesh.getVertexPosition(row[k],point).applyMatrix4(mesh.matrixWorld)
       check('sleeve',point.distanceTo(elbow)/actor.s,.17)
     }
   }
 }
 $('narrate').checked=$('toggle').checked=$('hints').checked=false
 $('role').value=hz===60?'Father':'Mother'
 $('firstParent').value=hz===60?'Mother':'Father'
 const palm=(actor,i)=>actor.arms[i].userData.fore.localToWorld(new V(0,-.294,0))
 // Measure world-space constraints, including the intervals in which
 // nothing should move. A continuous but sliding foot can pass a speed test.
 const check=(key,value,limit)=>{
   if(!Number.isFinite(value) || value>limit)
     throw Error('Pose outside bounds '+[hz,C,stage,visitName(),t,key,value,limit])
   peak[key]=Math.max(peak[key]||0,value)
   counts[key]=(counts[key]||0)+1
 }
 for(let chapter=0;chapter<9;chapter++){
  mode='game';init(chapter);dt=1/hz
  if(C===6)save.keepsake=hz===60?'block':'bear'
  let claps=0, closed=false, highFive=0, departed=false
  const pending=new Set(),seen=new Set()
  const old={}
  const track=(key,point,limit)=>{
    if(old[key]){
      const speed=old[key].distanceTo(point)*hz
      if(!Number.isFinite(speed)||speed>limit)
        throw Error('Motion discontinuity '+[hz,chapter,stage,visitName(),t,key,speed])
      peak[key]=Math.max(peak[key]||0,speed)
      counts[key]=(counts[key]||0)+1
    }
    old[key]=point.clone()
  }
  for(let i=0;i<hz*200 && !fade && mode==='game';i++){
    if(release&&held)up()
    else if(hint&&!held)down()
    time+=dt
    playScene()
    shot=-1
    const action=visitName()
    if(C===6 && (action==='picture'||action==='carry') ||
       C===1 && action==='measure' || C===5 && action==='arrive'){
      const actor=C===5?K:P
      for(const obj of [actor.body,...actor.legs.flatMap(l=>[l,l.userData.knee,l.userData.shoe])]){
        const {x,z}=obj.getWorldPosition(new V())
        check('sofaAisle',Math.min(x+1.625,1.405-x,z+2.34,-1.10-z),0)
      }
    }
    // A foot can swing through scenery even when every stance is clean.
    // Test the entire stride, including toe-off, between consecutive frames.
    if(C===6){
      for(const [j,leg] of P.legs.entries()){
        const toe=leg.userData.shoe.localToWorld(new V(0,-.093,.04))
        track('movingFoot'+j,toe,4.95)
      }
    }
    if(C===5 && action==='share'){
      const pot=props.pot.worldToLocal(palm(P,1))
      check('potClearance',.178-Math.hypot(pot.x,pot.z,Math.max(0,Math.abs(pot.y-.164)-.11)),0)
    }
    if(C===3 && K.root.visible){
      const post=schoolPost
      const dx=Math.max(0,Math.abs(K.pos.x-post.x)-.19)
      const dz=Math.max(0,Math.abs(K.pos.z-post.z)-.195)
      check('postClearance',.259-Math.hypot(dx,dz),0)
    }
    if(C===3 && (stage===2 || stage===4) && K.root.visible){
      const mate=props['friend-1'].position
      check('gate',.41-Math.hypot(mate.x-K.pos.x,mate.z-K.pos.z),0)
    }
    if(C===6 && stage===4 && K.root.visible){
      const angle=props.exitPanel.rotation.y
      for(const obj of [K.head,K.body,save.keepsake==='bear'?toy:blocks[1]]){
        const point=obj.getWorldPosition(new V())
        const dx=point.x-3.685,dz=point.z+2.73
        const along=T.MathUtils.clamp(-dx*cos(angle)+dz*sin(angle),0,1.25)
        check('doorClearance',.132-Math.hypot(dx+along*cos(angle),dz-along*sin(angle)),0)
      }
    }
    if(action==='highFive' && visit.age>.3)
      check('bikeSupport',palm(P,1).distanceTo(K.body.localToWorld(new V(-.21,1.26,-.167))),.08)
    if(!seen.has(stage)){
      seen.add(stage)
      for(const [name] of actList()||[])pending.add(name)
    }
    if(action)pending.delete(action)
    if(C===2 && stage===3 && !action){
      const gap=palm(K,0).distanceTo(palm(K,1))
      if(gap<.067 && !closed){claps++;closed=true}
      if(gap>.135)closed=false
    }
    if(action==='highFive' && palm(P,0).distanceTo(palm(K,0))<.09)highFive++
    // Check the reversal as the parent turns away from the empty chair.
    // A mid-stride support test misses the first push after a long pause.
    if(C===6 && action==='chair')departed=true
    if(departed && stage===5 && !action){
      for(const [j,leg] of P.legs.entries())
        track('returnShoe'+j,leg.userData.shoe.getWorldPosition(new V()),3.85)
    }
    if(!C || C===8){
      cradleMotion()
      track('baby',infant.parent.userData.head.getWorldPosition(new V()),1.15)
      track('wrist',infant.userData.wrist.getWorldPosition(new V()),1.15)
      if(!C && visitName()==='sway' && visit.age<1.3){
        const center=infant.parent.position.clone()
        if(old.swaddle){
          const velocity=center.clone().sub(old.swaddle).multiplyScalar(hz)
          if(old.rockSpeed)check('rockAcceleration',velocity.distanceTo(old.rockSpeed)*hz,5)
          old.rockSpeed=velocity
        }
        old.swaddle=center
      }
      const joint=infant.userData.elbow
      const at=joint.getWorldPosition(new V())
      const arm=infant.getWorldPosition(new V()).distanceTo(at)
      const fore=infant.userData.wrist.getWorldPosition(new V()).distanceTo(at)
      check('newbornLinks',Math.abs(arm/fore-.107/.115),1e-4)
      if(!C && stage===3){
        const rig=hero.userData, age=rig.exitTime||0
        if(u>1 && age<2.1){
          for(const {palm} of rig.sleeves)
            check('rail',Math.abs(palm.getWorldPosition(new V()).y-1.277),.025)
        }
        if(age>0){
          for(const [j,{joint,shoulder,palm}] of rig.sleeves.entries()){
            track('quietElbow'+j,joint.getWorldPosition(new V()),1.65)
            check('quietForearm',Math.abs(palm.position.distanceTo(joint.position)-.403),.001)
            const angle=joint.position.clone().sub(shoulder).angleTo(palm.position.clone().sub(joint.position))
            check('elbowLock',Math.abs(angle-1.36),1.19)
          }
          if(age>4 && age<14){
            rig.fit()
            // Test the fitted shoe soles, including the heel of the trailing
            // foot. A clear ankle does not guarantee a clear toe.
            const model=rig.portrait, point=new V()
            if(!old.soles){
              const {position,skinIndex,skinWeight}=model.geometry.attributes
              old.soles=[[],[]]
              for(let n=0;n<position.count;n++){
                if(position.getY(n)>.04)continue
                const id=skinWeight.getY(n)>.5 ? skinIndex.getY(n) : skinIndex.getX(n)
                if(id===6 || id===11)old.soles[id===6?0:1].push(n)
              }
              if(old.soles.some(row=>row.length<20))throw Error('No fitted shoe sole')
            }
            const {left,right,back,front,rise}=looseBoard
            let support=Infinity
            for(let j=0;j<2;j++){
              let gap=Infinity
              const foot=rig.feet[j].foot.getWorldPosition(new V())
              track('quietFoot'+j,foot,1.52)
              for(const n of old.soles[j]){
                model.getVertexPosition(n,point).applyMatrix4(model.matrixWorld)
                const {x,y,z}=point
                if(x>left && x<right && z>back && z<front){
                  gap=Math.min(gap,y-(.006+rise*(right-x)/(right-left)))
                }
                support=Math.min(support,y)
              }
              if(gap<.008)throw Error('Shoe struck floorboard '+[hz,age,j,gap])
              if(Number.isFinite(gap))check('clearFoot'+j,1/gap,125)
              if(j===1 && age>warning+.38 && age<warning+.69)check('nearMiss',gap,.06)
              if(j===1 && age>10.5 && age<10.85){
                if(foot.z>=back-.26 || foot.y<.24)throw Error('Missing withdrawal')
                check('drawBack',foot.z,back-.26)
              }
              if(age>13.8 && foot.z<front+.14)throw Error('Short step over floorboard')
            }
            // The rug is .024 above the wood.
            check('support',support,.031)
          }
          if(age>17.3){
            const head=rig.head.getWorldPosition(new V())
            const direction=infant.parent.userData.head.getWorldPosition(new V()).sub(head)
            const face=new V(0,0,1).applyQuaternion(rig.head.getWorldQuaternion(new T.Quaternion()))
            check('lookBack',face.angleTo(direction),.17)
            track('quietEnd',head,.005)
          }
        }
      }
      if(C===8 && grand?.root.visible && i%6===0)checkFit(grand)
      if(C===8 && t>=43)break
      continue
    }
    // The second school morning starts behind a full-screen dissolve.
    if(C===3 && stage===4 && u===0){for(const key in old)delete old[key]}
    for(const [key,actor] of [['parent',P],['child',K]]){
      if(!actor.root.visible)continue
      // Check the actual hip height and trunk angle over every stride.
      // Exclude the toddler, the cyclist, seated poses and scene cuts.
      const prev=old[key+'Position']
      old[key+'Position']=actor.pos.clone()
      const speed=prev ? Math.hypot(prev.x-actor.pos.x,prev.z-actor.pos.z)*hz : 0
      if(C>0 && C<8 && !(actor===K && (C===1 || C===4)) &&
         actor.motion.sit<.005 && speed>.008 && speed<4){
        const hips=actor.legs.reduce((y,l)=>y+l.getWorldPosition(new V()).y,0)/(2*actor.s)
        check('walkDrop',Math.max(0,.82-hips),.05)
        check('walkTilt',Math.abs(actor.body.rotation.x),.28)
        // The swing leg may fold freely. One leg must support the hips.
        check('walkKnee',Math.min(...actor.legs.map(l=>
          l.userData.knee.quaternion.angleTo(new T.Quaternion()))),.93)
      }
      track(key+'Face',actor.head.localToWorld(new V(0,0,.2)),key==='parent'?5:3.5)
      for(const j of [0,1])track(key+j,palm(actor,j),5.4)
    }
    if(C===1 && !action && stage===0 && progress>0)
      check('turnGrip',palm(P,1).distanceTo(palm(K,0)),.075)
    // Watch the actual joint centers, including frames between holds.
    for(const actor of [P,K,...(C===7?[partner]:[])]){
      if(!actor.root.visible)continue
      for(const [j,arm] of actor.arms.entries()){
        const e=arm.userData.fore.getWorldPosition(new V())
        const upper=e.clone().sub(arm.getWorldPosition(new V()))
        const fore=palm(actor,j).sub(e)
        check('elbow',upper.angleTo(fore)*180/pi,146)
        // A legal bend can still put the whole forearm through the
        // chest. Test against an inner torso in the actor's own frame.
        const end=actor.body.worldToLocal(palm(actor,j))
        const mid=actor.body.worldToLocal(e.clone())
        const direction=mid.clone().sub(arm.position).normalize()
        check('behind',-direction.z,.825)
        check('across',direction.x*(j?-1:1),.85)
        const id=(actor===P?'parent':actor===K?'child':'partner')+j
        track(id+'Elbow',e,4.25)
        for(const f of [0,.25,.5,.75,1]){
          const pt=mid.clone().lerp(end,f)
          const dy=Math.max(.84-pt.y,pt.y-1.30,0)
          check('torso',.22-Math.hypot(.86*pt.x,pt.z,dy),.068)
          if(actor===P && C===1 && action==='surprise')check('eyeSweep',.22-Math.hypot(.86*pt.x,pt.z,dy),.022)
        }
        if(C===6){
          const leg=actor.legs[j]
          for(const node of [leg.userData.knee,leg.userData.shoe]){
            const p=node.getWorldPosition(new V())
            const d=Math.hypot(Math.max(0,Math.abs(p.x-.149)-.344),
              Math.max(0,Math.abs(p.z-.77)-.435),Math.max(0,p.y-.63))
            check('carton',.11-d,.012)
          }
        }
      }
      if(i%6===0)checkFit(actor)
    }
    if(C===1 && stage<=1 && stage>=0 && !action && joined && !release){
      const hand=K.head.worldToLocal(palm(P,1))
      check('temple',.315-hand.length(),.047)
    }
    if(C===5 && action==='brew' && visit.age>3.4 && visit.age<12.8){
      const handle=props.pot.localToWorld(new V(-.276,.164,0))
      check('teapot',palm(P,1).distanceTo(handle),.036)
    }
    // Mid-stance, on straight sections only. Check each supporting
    // shoe through an actual stride, excluding toe-off and turns.
    const segment=C===2 && ['train','pushBack'].includes(action) ? 'trainFoot'
      : C===3 && stage===1 && !action ? 'schoolFoot'
      : C===4 && stage===1 && !action ? 'bikeFoot'
      : C===6 && action==='picture' ? 'pictureFoot' : ''
    if(segment){
      const actor=C===2 || C===3 ? K : P
      for(const [j,leg] of actor.legs.entries()){
        const step=actor.motion.phase+j*.5,phase=step%1
        const shoe=leg.userData.shoe.getWorldPosition(new V()),yaw=actor.root.rotation.y
        const last=old[segment+j]
        if(phase>.08 && phase<.37 && actor.motion.lift>.996 && last?.plant &&
            last.i===i-1 && last.step===Math.floor(step) && Math.abs(last.yaw-yaw)<.006)
          check(segment,shoe.distanceTo(last.shoe)*hz,.016)
        old[segment+j]={i,shoe,yaw,step:Math.floor(step),plant:actor.motion.lift>.996}
      }
    }
    if(C===4){
      for(const [j,leg] of K.legs.entries()){
        const sole=leg.userData.shoe.localToWorld(new V(0,-.083,.034))
        check('pedal',sole.distanceTo(bike.userData.pedals[j].getWorldPosition(new V())),.012)
      }
    }
    if(C===5 && ((action==='shoulder' && visit.age>9) || (stage>=2 && !action && K.body.rotation.z>.25))){
      check('lap',palm(P,1).distanceTo(palm(K,0)),.017)
    }
    if(C===1 && stage===0 && visit.stage===-1 && K.legs[0].getWorldPosition(new V()).y>.29)
      throw Error('Standing frame before the ball pass')
    if(C===1 && stage===2 && u>2.75 && u<4.12 && !action){
      const foot=K.legs[1].userData.shoe.getWorldPosition(new V())
      old.plant ??= foot.clone()
      check('plant',foot.distanceTo(old.plant),.003)
    }
    if(C===1 && action==='nestle' && visit.age>2){
      for(const j of [0,1]){
        const shoulder=K.body.localToWorld(new V(j?-.224:.224,1.238,-.035))
        check('embrace',palm(P,j).distanceTo(shoulder),.036)
      }
    }
    if(C===2 && stage===5 && !action && props.pencil && u>1.4){
      const edge=drawPad.localToWorld(new V(-.038,.444,.047))
      check('paper',palm(K,0).distanceTo(edge),.024)
    }
    if(C===3 && stage===3 && u>.6 && u<3.8 && !action){
      check('wave',Math.max(0,.05+K.arms[0].getWorldPosition(new V()).y-palm(K,0).y),.03)
      check('carrying',Math.max(0,palm(K,1).y-K.arms[1].getWorldPosition(new V()).y+.15),.02)
    }
    if(C===4 && stage===2 && !action && u>.48 && u<.88){
      check('hover',palm(P,1).distanceTo(props.releasedAt),.14)
    }
    if(C===3 && stage<4)track('lunch',props.lunch.position,2.8)
    if(C===5){
      const cup=props.cup0
      track('cup',cup.position,3)
      if(stage>0){
        track('seatedCup',cup.position,.24)
        const handle=cup.localToWorld(new V(.108,0,0))
        if(palm(K,1).distanceTo(handle)>.046)throw Error('Tea handle slipped '+[hz,t,stage])
      }
    }
    // Resolve against each individual upholstered seat, including its
    // rotation and compression. Checking the wooden base misses the lap.
    if(props.cushions && (C===1 || C===5 || C===6)){
      const pads=props.cushions.map(o=>{
        o.updateWorldMatrix(true,false)
        if(!o.geometry.boundingBox)o.geometry.computeBoundingBox()
        const half=o.geometry.boundingBox.getSize(new V()).multiplyScalar(.5)
        return {inverse:o.matrixWorld.clone().invert(),half}
      })
      const v=new V(),probe=new V()
      function testSeat(point){
        if(point.z>-.97 || point.z< -2.14 || point.y>.59 || point.x>1.31 || point.x< -1.46)return
        for(const {inverse,half} of pads){
          const q=probe.copy(point).applyMatrix4(inverse),r=.082
          const x=Math.abs(q.x)-half.x+r,y=Math.abs(q.y)-half.y+r,z=Math.abs(q.z)-half.z+r
          const depth=r-Math.hypot(Math.max(0,x),Math.max(0,y),Math.max(0,z))-Math.min(0,Math.max(x,y,z))
          check('cushionMesh',depth,.006)
        }
      }
      for(const actor of [P,K]){
        if(!actor.root.visible || actor.pos.z>-.49 || actor.pos.x>1.92 || actor.pos.x< -2)continue
        const mesh=actor.root.userData.portrait
        if(mesh){
          actor.root.userData.fit()
          for(let j=0;j<mesh.geometry.attributes.position.count;j++)
            testSeat(mesh.getVertexPosition(j,v).applyMatrix4(mesh.matrixWorld))
        }else if(C===5){
          for(const leg of actor.legs){
            const hip=leg.getWorldPosition(new V()),knee=leg.userData.knee.getWorldPosition(new V())
            const foot=leg.userData.shoe.getWorldPosition(new V())
            for(let j=0;j<=10;j++){
              v.lerpVectors(hip,knee,j/10)
              v.y-=actor.s*(.116-.0023*j)
              testSeat(v)
              v.lerpVectors(knee,foot,j/10)
              v.z-=actor.s*(.093-.002*j)
              testSeat(v)
            }
          }
        }
        for(const arm of actor.arms){
          const wrist=arm.userData.fore.localToWorld(v.set(0,-.294,-.02))
          wrist.y-=.065*actor.s
          testSeat(wrist)
        }
      }
    }
    if(C===5 && stage===-1 && K.motion.sit>.275 && K.motion.sit<.712){
      // Weight moves towards the toes before the hips land.
      const crown=K.root.worldToLocal(K.head.getWorldPosition(new V()))
      const mid=K.motion.sit>.38 && K.motion.sit<.58
      check('sitLean',Math.abs(crown.z/K.s-(mid?.26:.197)),.11)
    }
    if(C===5)for(const actor of [P,K]){
      if(actor.motion.sit<.975)continue
      const pad=props.cushions[actor===K?2:1]
      pad.geometry.computeBoundingBox()
      const surface=pad.localToWorld(new V(0,pad.geometry.boundingBox.max.y,0))
      const hips=actor.legs.map(l=>l.getWorldPosition(new V()))
      const clearance=.5*(hips[0].y+hips[1].y)-surface.y
      check('lapClearance',Math.abs(clearance/actor.s-.151),.037)
      for(const leg of actor.legs){
        const heel=leg.userData.shoe.getWorldPosition(new V())
        check('sofaFeet',Math.abs(heel.y-.093*actor.s),.008)
      }
    }
    if(C===5 && stage===3 && u>.8){
      const head=K.head.getWorldPosition(new V()),shoulder=P.arms[1].getWorldPosition(new V())
      check('shoulder',Math.abs(head.distanceTo(shoulder)-.306),.056)
      for(const actor of [P,K]){
        const hips=actor.legs.map(j=>j.getWorldPosition(new V()).y)
        check('seat',Math.abs((hips[0]+hips[1])/2-.58),.037)
      }
    }
    if(C===6 && ((action==='album' && visit.age>3.1) || (action==='wrap' && visit.age<9.8))){
      for(const j of [0,1]){
        const edge=props.frame.localToWorld(new V(j?-.213:.213,-.043,.022))
        check('photo',palm(P,j).distanceTo(edge),.04)
      }
    }
    if(C===7 && stage && u>2 && u<23 && held && props.bedReach>.99){
      const dad=role==='Father', side=dad?0:1
      const gap=dad ? palm(P,side).distanceTo(joined) : palm(K,0).distanceTo(palm(P,side))
      check('visitor',gap,.025)
      const arm=dad ? P : K
      const span=arm.arms[0].getWorldPosition(new V()).distanceTo(palm(arm,0))
      check('extension',span/arm.s,.556)
    }
    if(C===6 && props.taken && K.root.visible){
      const item=save.keepsake==='bear'?toy:blocks[1]
      track('keepsake',item.position,3.2)
    }
    if(C===7&&stage)track('bedside',palm(P,role==='Father'?0:1),2.8)
  }
  if(pending.size)throw Error('Missing actions '+[chapter,...pending])
  if(C===2 && claps!==3)throw Error('Missed clap '+claps)
  if(C===4 && highFive<hz*.13)throw Error('High five missed '+highFive)
  if(C<8 && !fade)throw Error('Incomplete chapter '+[chapter,stage,visitName()])
 }
 for(const key of ['baby','wrist','lunch','seatedCup','keepsake','bedside'])
   if(!(counts[key]>hz*10))throw Error('Missing motion samples '+key)
 for(const key of ['postClearance','potClearance','movingFoot0','movingFoot1','sitLean','eyeSweep','cushionMesh','lapClearance','sofaFeet','doorClearance','gate','bikeSupport','sofaAisle','fabric','returnShoe0','returnShoe1','sleeve','behind','across','torso','carton','temple','teapot','walkDrop','walkTilt','walkKnee','turnGrip','rockAcceleration','elbow','trainFoot','schoolFoot','bikeFoot','pictureFoot','pedal','lap','newbornLinks','rail','nearMiss','drawBack','clearFoot0','clearFoot1','lookBack','quietEnd','plant','embrace','paper','wave','carrying','hover','shoulder','seat','photo','visitor','extension'])
   if(!(counts[key]>=hz*.25))throw Error('Missing pose samples '+key)
 return peak
}
// Include early releases, long waits and the end of the height-mark
// scene. Sample the actual shoe meshes and joined palms after IK.
window.physicsCheck=()=>{
  $('narrate').checked=$('toggle').checked=$('hints').checked=false
  const results=[]
  let reference
  for(const hz of [30,60,120]){
    mode='game';init(2);dt=1/hz
    visit={stage,index:2,list:actList(),age:0}
    let speed=0,prev,miss=0,stopAt=null,atRest=null
    const paused=new Set()
    for(let i=0;i<hz*28 && stage<4;i++){
      if(stage<3){
        if(progress>.53 && !paused.has(stage)){
          up();paused.add(stage);stopAt=i
        }else if(!held && (stopAt==null || i-stopAt>hz*.72))down()
      }
      const j=stage
      time+=dt;playScene();shot=-1
      if(j<3 && j===stage){
        const block=blocks[j]
        if(prev)speed=Math.max(speed,block.position.distanceTo(prev)*hz)
        if(!held && progress>.2){
          const distances=P.arms.map(a=>{
            const palm=block.worldToLocal(a.userData.fore.localToWorld(new V(0,-.294,0)))
            return palm.distanceTo(palm.clone().clampScalar(-.19,.19))
          })
          miss=Math.max(miss,Math.min(...distances))
        }
        prev=block.position.clone()
      }else prev=null
      if(stage===3 && props.atRest){
        const coords=blocks.map(b=>b.position.clone())
        if(!atRest){
          // On the isometric view, x-z measures horizontal separation.
          const spread=coords.map(p=>p.x-p.z).sort((a,b)=>a-b)
          if(spread[2]-spread[0]<.88 || Math.min(spread[2]-spread[1],spread[1]-spread[0])<.25)
            throw Error('Fall obscured by perspective '+[hz,...spread])
          atRest=coords
        }
        for(const [j,pt] of coords.entries()){
          if(Math.abs(pt.y-.22)>.004 || pt.z>.35 || pt.distanceTo(atRest[j])>1e-6)
            throw Error('Unstable block '+[hz,j,pt.toArray()])
          if(reference && pt.distanceTo(reference[j])>.001)throw Error('Frame-dependent fall')
        }
      }
    }
    if(!atRest || paused.size!==3 || stage!==4 || speed>2.3 || miss>.047)
      throw Error('Interrupted lift '+[hz,paused.size,stage,speed,miss])
    reference??=atRest
    results.push({hz,speed,miss})
  }
  for(const hz of [30,60]){
    mode='game';init(1);dt=1/hz
    let stopped=false,steps=0,slip=0,air=0,grip=0,ball=0,last
    const roll={},feet=[null,null]
    for(let i=0;i<hz*150 && !fade;i++){
      if(stage===1 && progress>.36 && !stopped){up();stopped=true}
      else if(release && held)up()
      else if(hint && !held)down()
      time+=dt;playScene();shot=-1
      if(last){
        const travel=marble.position.distanceTo(last.p)
        const distance=marble.quaternion.angleTo(last.q)*.193
        if(Math.abs(travel-distance)>1e-5 || Math.abs(marble.position.y-.22)>.001)
          throw Error('Ball slipped '+[hz,travel,distance])
        ball+=travel
      }
      last={p:marble.position.clone(),q:marble.quaternion.clone()}
      if(!K.motion.balance || visitName()==='stand')continue
      const key=visitName() || 'stage'+stage
      const span=roll[key]??=[1,-1]
      span[0]=Math.min(span[0],K.body.rotation.z)
      span[1]=Math.max(span[1],K.body.rotation.z)
      let ground=Infinity
      for(const [j,leg] of K.legs.entries()){
        const pt=leg.userData.shoe.getWorldPosition(new V())
        const gap=pt.y-.076*K.s-props.rugHeight(pt)
        ground=Math.min(ground,gap)
        if(gap<-.005)throw Error('Buried foot '+[hz,key,t,gap])
        if(Math.abs(gap)<.001){
          if(feet[j])slip=Math.max(slip,pt.distanceTo(feet[j]))
          else steps++
          feet[j]=pt
        }else feet[j]=null
      }
      air=Math.max(air,ground)
      if(recover>0 && stage===1){
        const hand=(o,j)=>o.arms[j].userData.fore.localToWorld(new V(0,-.294,0))
        grip=Math.max(grip,hand(K,0).distanceTo(hand(P,1)))
      }
    }
    for(const key of ['stage0','stage1','stage2','surprise','beckon','nestle','measure']){
      if(!roll[key] || roll[key][1]-roll[key][0]<.018)throw Error('Frozen stance '+key)
    }
    if(!stopped || !fade || steps<20 || ball<5 || air>.008 || grip>.075 || slip>.014)
      throw Error('Toddler footing '+[hz,steps,air,grip,slip,ball])
    results.push({hz,steps,air,grip,slip,ball})
  }
  return results
}

window.initiative=()=>{
 $('narrate').checked=$('toggle').checked=false
 const report={}
 for(const chapter of [1,4,5,6]){
  mode='game';init(chapter);dt=1/30
  const palm=(o,j)=>o.arms[j].userData.fore.localToWorld(new V(0,-.294,0))
  for(let i=0;i<30*210&&!fade;i++){
   let name=visitName()
   if(release&&held)up()
   else if(hint&&!held && !(C===1 && stage===3 && !name) && !(name==='highFive'&&visit.wait<2.2))down()
   time+=dt;playScene();shot=-1
   if(name==='beckon' && name===visitName()){
    report.start??=K.pos.distanceTo(P.pos)
    report.return=K.pos.distanceTo(P.pos)
   }
   if(name==='nestle' && visit.age>1)report.hug=true
   if(name==='highFive'&&visit.wait>1.4&&!visit.running)report.raised=palm(K,0).y-K.arms[0].getWorldPosition(new V()).y
   if(name==='shoulder' && visit.age>2.8 && visit.age<5.05){
     const target=P.arms[1].getWorldPosition(new V()).lerp(K.arms[0].getWorldPosition(new V()),.53)
     target.y-=.253;target.z+=.238
     const gap=palm(K,0).distanceTo(target)
     report.adultGap=palm(P,1).distanceTo(target)
     report.teenStart??=gap
     report.offer=gap
   }
   if(name==='lastLook'&&Math.abs(visit.age-8)<.02){
     report.goodbye=palm(K,1).distanceTo(P.body.localToWorld(new V(-.179,1.292,-.115)))
     report.returned=palm(P,0).distanceTo(K.body.localToWorld(new V(.202,1.147,-.081)))
     const cheeks=K.head.getWorldPosition(new V()).distanceTo(P.head.getWorldPosition(new V()))
     if(cheeks<.33 || cheeks>.443 || palm(K,1).y-palm(P,0).y<.13 ||
        Math.max(K.eyes[0].scale.y,P.eyes[0].scale.y)>.006)
       throw Error('Unsettled embrace '+cheeks)
   }
  }
 }
 if(!report.hug || !(report.start-report.return>.16 && report.raised>.12 &&
    report.teenStart-report.offer>.08 && report.adultGap>.14 && report.goodbye<.03 && report.returned<.03))throw Error('Child initiative '+JSON.stringify(report))
 return report
}
// Gesture follow-through under uneven draws, using actual wrist and
// foot positions. The standalone browser checks supply the input events.
window.feelCheck=()=>{
 mode='game'
 $('toggle').checked=$('narrate').checked=$('still').checked=false
 const result={sway:[],retry:[],spacing:Infinity}
 const tick=h=>{dt=h;time+=dt;playScene();shot=-1}
 for(const hz of [30,60,144]){
   resumeNursery('sway')
   for(let i=0;i<hz;i++){tick(1/hz);cradleMotion()}
   pointer={x:100,y:100}
   down()
   let speed=0,drift=0,slip=0
   const span=Math.max(48,Math.min(125,Math.min(W,H)*.154))
   for(let i=0;i<4*hz;i++){
     const x=i<2*hz?1:-1
     pointer={x:100+span*x,y:100}
     tick(i===hz?.1:1/hz)
     cradleMotion()
     speed=Math.max(speed,Math.abs(motion.swaySpeed))
     if(i% (2*hz)>hz)drift=Math.max(drift,Math.abs(motion.sway-x*Math.tanh(1.5)))
     for(const {palm,side} of hero.userData.sleeves){
       const seat=infant.parent.localToWorld(new V(side<0?-.401:.153,side<0?-.044:-.127,-.117))
       slip=Math.max(slip,seat.distanceTo(palm.localToWorld(new V(0,0,.084))))
     }
   }
   if(drift>.025 || speed>3.2 || slip>.001)throw Error('Sway '+[hz,drift,speed,slip])
   result.sway.push({hz,drift,speed,slip})
   up();pointer=null
 }
 for(const chapter of [1,4]){
   init(chapter)
   for(let i=0;i<5000 && !(stage===1&&progress>.35);i++){
     if(release&&held)up()
     else if(hint&&!held)down()
     tick(1/30)
   }
   if(stage!==1 || !held)throw Error('No support phase')
   let gap=0
   for(const rest of [3,10,26]){
     up()
     for(let i=0;i<rest;i++)tick(1/30)
     if(!hint || !recover)throw Error('No prompt after early lift')
     const retry=guidePlacement('touch',W/2,H/2,1)
     if(!retry.offset || Math.hypot(retry.x-W/2,retry.y-H/2)<85)throw Error('Prompt over child')
     down()
     const start=progress
     tick(1/30)
     if(!sustaining || progress<=start)throw Error('Unresponsive retry '+chapter)
     for(let i=0;i<40;i++){
       tick(1/30)
       const point=(o,j)=>o.arms[j].userData.fore.localToWorld(new V(0,-.294,0))
       gap=Math.max(gap,point(P,1).distanceTo(chapter===1?point(K,0):saddlePoint()))
     }
   }
   if(gap>.08)throw Error('Detached hand during recovery '+[chapter,gap])
   result.retry.push({chapter,gap})
   up()
 }
 // A brief tap just before the eyes are covered belongs to the rub.
 init(5)
 for(let i=0;i<169;i++)tick(1/30)
 down();up()
 for(let i=0;i<9;i++)tick(1/30)
 if(!visit.eyeStroke?.started)throw Error('Missed early eye stroke')
 // Preserve playable spacing in the static window and check each beat
 // of an inherited tune even when two consecutive notes are identical.
 $('still').checked=true
 const original=save.inherited
 const song=[0,0,1,2,2,1,3,4]
 save.inherited={song}
 save.song=[]
 save.nursery='window'
 resumeNursery('window')
 tick(1/30)
 cameraBeat(true,false,true)
 cam.updateMatrixWorld()
 const points=bells.map((b,i)=>windowPoint(i))
 for(const [i,a] of points.entries())for(const b of points.slice(i+1))
   result.spacing=Math.min(result.spacing,Math.hypot(a.x-b.x,a.y-b.y))
 if(result.spacing<44)throw Error('Crowded panes '+result.spacing)
 for(let i=0;i<8;i++){
   pointer=points[song[i]]
   down(i*130);up()
   tick(1/30)
   if(props.struck!==i)throw Error('Lost note '+i)
 }
 if(save.nursery!=='settle'||String(save.song)!==String(song))throw Error('Incomplete song')
 pointer=null
 save.inherited=original
 $('still').checked=false
 // Return to the cot without a single large change in magnification.
 save.song=[]
 save.nursery='window'
 resumeNursery('window')
 const draw=()=>{tick(1/30);cameraBeat(true,false,false);cam.updateMatrixWorld()}
 for(let i=0;i<96;i++)draw()
 for(let i=0;i<8;i++){
   pointer=windowPoint(songNote(i))
   down(i*130);up();draw()
 }
 pointer=null
 let previous=lens.size
 result.zoomStep=0
 for(let i=0;i<90;i++){
   draw()
   result.zoomStep=Math.max(result.zoomStep,Math.abs(lens.size/previous-1))
   previous=lens.size
 }
 if(stage!==3 || result.zoomStep>.065 || result.zoomStep<.005)
   throw Error('Return to cot '+[stage,result.zoomStep])
 return result
}

window.cueTrial=()=>{
 const out=[]
 $('narrate').checked=false
 $('hints').checked=true
 $('still').checked=false
 for(const [confidence,instant] of [[0,false],[1,false],[-1,false],[0,true]]){
   $('instant').checked=instant
   mode='game';init(0);dt=1/30;guidance.confidence=confidence
   let ready,light,full,reply,releaseAt
   for(let i=0;i<40*30;i++){
     time+=dt;playScene();shot=-1
     if(hint)ready??=t
     if(guidance.gleam)light??=t
     if(cue.kind==='touch' && !full){full=t;down()}
     if(cue.kind==='hold')reply??=t
     if(release){if(cue.kind!=='release')throw Error('Missing release');releaseAt=t;up();break}
   }
   if(!releaseAt||reply-full>.04||!instant&&!(ready<light&&light<full))throw Error('Hint sequence '+[ready,light,full,reply])
   out.push([confidence,instant,full-ready,reply-full,guidance.confidence])
 }
 $('instant').checked=false
 if(!(out[1][2]>out[0][2] && out[0][2]>out[2][2] && !out[3][2]))throw Error('Adaptive hint timing '+out)
 return out
}
window.rebuildCheck=({hz,colors})=>{
 $('narrate').checked=$('toggle').checked=false
 pointer=null;mode='game';init(2);dt=1/hz
 const row=blocks.slice()
 let order,prev,speed=0,miss=0,heldAt,frames=0
 for(let i=0;i<hz*180;i++){
  if(visitName()!=='rebuild'){
    if(release&&held)up()
    else if(hint&&!held){
      if(!visitName()&&stage<3)choice=blocks.indexOf(row[+colors[stage]])-stage
      down()
    }
  }
  time+=dt;playScene();shot=-1
  if(visitName()==='mess')order=blocks.slice()
  if(visitName()==='garden')break
  if(visitName()!=='rebuild'||!visit.pieces)continue
  if(held||hint)throw Error('Rebuild needs input')
  frames++
  let j=Math.min(2,Math.floor(visit.age/10)),beat=visit.age-j*10
  if(prev)for(let n=0;n<3;n++)speed=Math.max(speed,prev[n].distanceTo(blocks[n].position)*hz)
  prev=blocks.map(b=>b.position.clone())
  if(beat>=3.45 && beat<8.66){
    const block=blocks[j]
    for(let n=0;n<j;n++) {
      const d=block.position.clone().sub(blocks[n].position)
      if(Math.max(Math.abs(d.x),Math.abs(d.y),Math.abs(d.z))<.379)throw Error('Overlap '+visit.age)
    }
    for(const arm of K.arms){
      const local=block.worldToLocal(arm.userData.fore.localToWorld(new V(0,-.294,0)))
      let gap=Math.abs(Math.max(...local.toArray().map(Math.abs))-.19)
      if(gap>miss){miss=gap;heldAt=[visit.age,local.toArray()]}
    }
  }
 }
 for(let j=0;j<3;j++)if(blocks[j]!==row[+colors[j]]||blocks[j]!==order[j]||blocks[j].position.distanceTo(new V(-.7,.22+j*.38,.26))>.001)throw Error('Tower incomplete')
 if(speed>1.32 || miss>.047 || frames<hz*33)throw Error('Pickup '+[hz,speed,miss,heldAt,frames])
 return {hz,colors,speed,miss,frames}
}
window.bedCheck=(route,wait)=>{
 $('role').value=route
 $('narrate').checked=$('toggle').checked=false
 $('hints').checked=true
 mode='game';init(7);dt=1/30
 let pauseAt,credit,offer,part,contacts=0,detour=false
 const father=route==='Father'
 const point=new V()
 // The hands can pass over the bed, never through the rail or mattress.
 const bed=new T.Box3(new V(-.115,.6,-1.4),new V(1.835,1.181,.8))
 const clearance=(bone,offset,radius)=>{
   bone.localToWorld(point.set(0,-offset,0))
   // Use the distance to the corner when a round elbow clears the lip.
   if(bed.distanceToPoint(point)<radius+.002)
     throw Error('Rail contact '+[route,t,point.toArray()])
 }
 for(let i=0;i<30*210&&!fade&&C===7;i++){
   // Repeat with the visitor on the far side of the footboard.
   if(wait && !detour && !stage && visit.index===2 && !visitName()){
     P.pos.set(3,0,-.32)
     P.motion.x=3
     P.motion.z=-.32
     detour=true
   }
   if(!pauseAt && stage===1 && u>7){pauseAt=t;credit=u;up()}
   else if(pauseAt && t-pauseAt<1.6){
     if(u!==credit)throw Error('Lost contact credit')
   }else if(release&&held){
      if(stage===1)offer??=t
      if(!wait||!stage)up()
   }else if(hint&&!held)down()
   if(props.restAt && !part){part=t;down();if(held)throw Error('Hand reclaimed')}
   time+=dt;playScene();shot=-1
   if(t<18 || fade)continue
   if(P.pos.x>-.35 && P.pos.x<2.08 && P.pos.z<1.03)
     throw Error('Crossed the bed on approach '+[route,t,P.pos.toArray()])
   for(const actor of [P,father?K:partner]){
     for(const arm of actor.arms){
       const fore=arm.userData.fore
       for(let j=0;j<=4;j++){
         clearance(arm,.265*j/4,.09-.01*j/4)
         clearance(fore,.294*j/4,.08-.026*j/4)
       }
       clearance(fore,.342,.05)
     }
   }
   if(stage && held && u<24 && props.bedReach>.99){
     contacts++
     const hand=actor=>actor.arms[actor===P&&!father?1:0].userData.fore.localToWorld(new V(0,-.294,0))
     if(father){
       const back=K.body.worldToLocal(hand(P))
       const tips=K.body.worldToLocal(P.arms[0].userData.fingers[1].getWorldPosition(new V()))
       if(Math.abs(back.x+.096)>.033 || back.y<1.12 || back.y>1.32 || Math.abs(back.z+.223)>.024 ||
          tips.y<back.y+.025 || tips.z>-.169 || hand(K).y>1.02)throw Error('Lost back contact '+[t,back.toArray(),tips.toArray()])
     }else if(hand(P).distanceTo(hand(K))>.025)throw Error('Lost bedside hand '+t)
   }
 }
 if(wait&&!detour)throw Error("Missing approach from footboard")
 if(contacts<590)throw Error('Too few bedside samples '+contacts)
 if(!fade || !offer || !part || t-part<11.95 || wait && part-offer<4.7 || !wait && part-offer>.1)
   throw Error('Failed bedside '+[offer,part,fade,t])
 return [route,wait,part-offer,t-part]
}
window.finalCheck=()=>{
 mode='game';init(8);dt=1/30
 $('narrate').checked=false
 for(let i=0;i<30*50&&mode==='game';i++){
  time+=dt;playScene();cameraBeat(true,false,false);cradleMotion()
  if(t<28&&lens.vista>.01)throw Error('Early wide shot')
 }
 if(t<43||t>43.1||mode!=='loop'||!save.done)throw Error('Finale '+[mode,t])
 return [mode,t]
}

window.nurseryCheck=()=>{
 const family=[4,3,2,1,0,4,2,0]
 const takes=[]
 for(const chapter of [0,8]){
   mode='game';init(chapter);dt=1/30
   save.song=family.slice()
   window.noteTrace=[]
   let start
   for(let i=0;i<19*30;i++){
     time+=dt;playScene();shot=-1
     if(musicStarted)start??=t
   }
   takes.push({notes:window.noteTrace,start})
   delete window.noteTrace
 }
 const [first,last]=takes
 if(first.notes.length!==4 || last.notes.length!==12 ||
    JSON.stringify(first.notes)!==JSON.stringify(last.notes.slice(0,4)) ||
    !(first.start>first.notes[3][0] && last.start>last.notes[11][0]))
   throw Error('Unmatched nursery music '+JSON.stringify(takes))
 for(let i=0;i<8;i++){
   if(Math.abs(last.notes[i+4][1]-523.25*2**(pentatonic[family[i]]/12))>.01)
      throw Error('Lost family note '+i)
 }
 return takes.map(({notes,start})=>[notes.length,start])
}
window.runStart=(r)=>{
 save.generation=0;save.done=false;save.parentRole=null
 $('firstParent').value=r==='Mother'?'Father':'Mother'
 $('role').value=r;mode='menu';start();menu.hidden=true;mode='game';init(0)
 released.clear();duration=0;paused=0;history=[];records=[];lastId='';stuck=0
}
window.run=(stop,wait=1)=>{
 const cycling={bar:0,saddle:0,pedal:0,highFive:10,contacts:0,samples:0}
 let seen=new Set(),physical=false,walkGap=0,walkSamples=0
 const drags=new Set()
 let pourFrames=0,litNotes=0
 const spans=Array(9).fill(0)
 const lit=new Set(),fitted=new Set()
 let lastRadius=0
 let left=Infinity,right=-Infinity,swayLeft=false, swayRight=false, trainLeft=false,trainReverse=false
 const rubRange=new Map()
 let rose=false,walked=false,notes=new Set()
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
     cue.touch=true
     const guide=guidePlacement(cue.kind,pt.x,pt.y,.84)
     if((C===1 || C===4) && stage===1 && !visitName() && cue.kind==='touch' &&
         Math.hypot(guide.x-pt.x,guide.y-pt.y)<85)throw Error('Covered recovery '+id)
     if(guide.raised){
       const margin=guide.size*88
       if(guide.x<margin||guide.x>W-margin||guide.y<margin||guide.y>H-margin)
         throw Error('Clipped touch guide '+id)
       if(Math.hypot(guide.x-pointer.x,guide.y-pointer.y)<83)
         throw Error('Finger over guide '+id)
     }
     const label=id+'/'+(visitName()||'')+'/'+cue.kind
     if(!seen.has(label) && !(pt.x>8 && pt.y>8 && pt.x<W-8 && pt.y<H-8))throw Error('Offscreen '+label+' '+JSON.stringify(pt))
     seen.add(label)
     if(cue.kind==='drag'){
       const action=dragAction()
       if(!physical||!motion.origin||!action)throw Error('Unexpected drag '+label)
       drags.add(action)
       const q=cue.age
       const x=action==='pedal'?Math.min(1,q*1.2):action==='push'?(q<1.8?-.76:q<2.65?-.18:-1.2):action==='pull'?-Math.min(1,q*2):.92*Math.sin(q*3)
       const span=Math.min(125,Math.min(W,H)*.154)
       const vertical=action==='lift'||action==='lower'
       const y=vertical?(action==='lift'?-1:1)*Math.min(1,q*1.4):action==='push'?x*.2:0
       if(inSong() && !notes.has(Math.floor(progress*8))){drawMelody();notes.add(Math.floor(progress*8))}
       pointer=inSong() ? pt : action==='rub'
         ? {x:motion.origin.x+guideArc(x),y:motion.origin.y+rubRadius()*x}
         : {x:motion.origin.x+(vertical?0:span*x), y:motion.origin.y+y*span}
     }
     if(cue.kind==='release'){up();pointer=null;physical=false}
     if(!physical&&cue.kind==='hold'){pointer=pt;down();physical=true}
     if(!physical&&cue.kind==='touch'){pointer=guide;down();physical=true}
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
 if(C===1 && action==='stand' && visit.age>6.7){
   if(K.legs[0].getWorldPosition(new V()).y<.35) throw Error('Child did not stand')
   rose=true
 }
 if(C===1 && stage===2 && u>4.2 && K.pos.x>2.2) walked=true
 if(C===1 && action==='surprise' && (!rose||!walked))throw Error('Early reaction')
 if(C===1 && (stage<0 || action==='roll' || action==='returnBall')){
   for(const leg of K.legs)if(leg.getWorldPosition(new V()).y>.29)
     throw Error('Child stood before the first stand '+action+' '+stage)
 }
 if(cues){
  for(const update of scenery)update(breezeTime,lightTime)
  if(action && visit.eyeStroke?.manual && cue.kind==='drag'){
    for(const j of [0,1]){
      const hand=P.head.worldToLocal(P.arms[j].userData.fore.localToWorld(new V(0,-.289,0)))
      if(K.arms[j].userData.aim || !['rain','surprise'].includes(action))throw Error('Child mimicked the eye rub')
      const key=action+j, range=rubRange.get(key)||[Infinity,-Infinity]
      const eye=P.eyes[j]
      if(eye.scale.y>.006 || hand.distanceTo(eye.position)>.125)
        throw Error('Eye rub lost contact '+key+' '+JSON.stringify(hand))
      rubRange.set(key,[Math.min(range[0],hand.y),Math.max(range[1],hand.y)])
    }
  }
  if(C===5 && action==='brew'){
    if(props.cup0.position.distanceTo(new V(-2.32,.927,2.08))>.001)throw Error('Cup left before pour')
    if(props.stream.visible){
      pourFrames++
      const spout=props.pot.localToWorld(new V(.32,.31,0))
      const parts=props.stream.children
      const top=parts[0].localToWorld(new V(0,-.5,0))
      const bottom=parts.at(-1).localToWorld(new V(0,.5,0))
      const cup=props.tea.getWorldPosition(new V())
      if(visit.age<9.07 && spout.distanceTo(top)>.001)throw Error('Detached pour')
      if(visit.age>7.19 && Math.abs(bottom.y-cup.y)>.002)throw Error('Missed tea surface')
      if(bottom.y<cup.y-.002 || Math.hypot(bottom.x-cup.x,bottom.z-cup.z)>.1 || top.y<=bottom.y)
        throw Error('Tea left cup '+[visit.age,bottom.toArray()])
      for(const part of parts){
        const tip=part.localToWorld(new V(0,.5,0))
        const sec=(spout.x-tip.x)/.41
        if(Math.abs(spout.y-.42*sec-5.45*sec*sec-tip.y)>.001)throw Error('Tea failed gravity check')
      }
    }
  }
  if(C===8 && bells.some(b=>b.life>.75))litNotes++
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
  if((C===1||C===3)&&stage===1&&joined&&!release&&!recover){
   const left=P.arms[1].userData.fore.localToWorld(new V(0,-.294,0))
   const right=K.arms[0].userData.fore.localToWorld(new V(0,-.294,0))
   walkGap=Math.max(walkGap,left.distanceTo(right))
   walkSamples++
   if(!(walkGap<.08))throw Error('Shared stride contact '+C+' '+progress+' '+walkGap)
  }
  if(C===4){
   const palm=(o,i)=>o.arms[i].userData.fore.localToWorld(new V(0,-.294,0))
   if(stage===1&&!release&&progress>.02&&progress<1){
    cycling.saddle=Math.max(cycling.saddle,palm(P,1).distanceTo(saddlePoint()))
    cycling.samples++
   }
   if(action==='highFive' && visit.age>=2 && visit.age<=6){
    const gap=palm(P,0).distanceTo(palm(K,0))
    cycling.highFive=Math.min(gap,cycling.highFive)
    if(gap<.105)cycling.contacts++
   }
   if(stage===1 || (stage===2 && !action && u<7.75)){
    for(const i of [0,1]){
     const handle=bike.localToWorld(new V(.391,1.26,i?-.211:.211))
     cycling.bar=Math.max(cycling.bar,palm(K,i).distanceTo(handle))
    }
   }
   const [back,front]=bike.userData.wheels
   if(back.rotation.z!==front.rotation.z||Math.abs(back.rotation.z+ride/.432)>1e-5)throw Error("Wheel drift")
   for(let i=0;i<2;i++){
    const sole=K.legs[i].userData.shoe.localToWorld(new V(0,-.083,.034))
    const pedal=bike.userData.pedals[i].getWorldPosition(new V())
    cycling.pedal=Math.max(cycling.pedal,sole.distanceTo(pedal))
    if(sole.distanceTo(pedal)>.065)throw Error("Pedal gap "+sole.distanceTo(pedal))
   }
  }
  if(C===5&&stage>=2&&P.motion.sit<.99)throw Error("Lost seated pose")
 }
 cameraBeat(!C||C===8,C===3||C===4,$('still').checked);if(!C||C===8)cradleMotion()
 if(!fitted.has(C)){
   const check=(root,expected)=>{
     const rig=root.userData
     rig.fit()
     const mesh=rig.portrait
     if(!mesh.isSkinnedMesh || mesh.name!==expected || !mesh.visible ||
       mesh.skeleton.bones.some(b=>!b.matrixWorld.elements.every(Number.isFinite)))
       throw Error('Missing parent or invalid pose '+[C,expected])
     if(root.userData.portrait.parent!==root)throw Error('Detached parent model')
     const {skinIndex,skinWeight,position,faceMask,tissueDepth}=mesh.geometry.attributes
     if(!tissueDepth || !tissueDepth.array.some(d=>d===0) || faceMask.array.some((m,i)=>m && !(tissueDepth.array[i]>0)))
       throw Error('Invalid face or clothing skin mask '+expected)
     if(!faceMask.array.some(v=>v===1))throw Error('Missing face surface')
     const point=new V()
     for(let i=0;i<position.count;i++){
       let sum=0
       for(let j=0;j<4;j++){
         if(skinIndex.array[4*i+j]>=mesh.skeleton.bones.length)throw Error('Unknown parent joint')
         sum+=skinWeight.array[4*i+j]
       }
       if(Math.abs(sum-1)>1e-5 || !Number.isFinite(mesh.getVertexPosition(i,point).lengthSq()))
         throw Error('Invalid parent vertex '+[expected,C,i])
     }
   }
   if(C===0 || C===8)check(hero,C===0?$('firstParent').value:role)
   else check(P.root,currentParent())
   if(C===6 || C===7)check(K.root,role)
   if(C===7){
     check(partner.root,role==='Father'?'Mother':'Father')
     const standing=role==='Father'?K:partner
     if(standing.root.userData.portrait.name!=='Father' || !standing.legs[0].visible)throw Error('Missing bedside father')
   }
   if(C===8)check(grand.root,currentParent())
   const original=C===8?grand.root:C===0?hero:P.root
   if(original.userData.years!==[25,26,28,30,32,39,46,55,55][C])throw Error('Parent age '+C)
   if(C===8 && hero.userData.years!==25)throw Error('New parent age')
   if(C>0 && C<8 && !(P.motion.curve>0 && P.motion.curve<=1))throw Error('Spine curve '+C)
   if(world.getObjectByName('Family light'))throw Error('Unexpected connecting strand')
   fitted.add(C)
 }
 illuminateFamily()
 const {carried,reflected,detail,steps,play}=lightRig.family
 for(const source of [carried,reflected,detail]){
   if(!Number.isFinite(source.strength+source.centre.length()+source.scale.length()))
     throw Error('Invalid family light '+[C,stage,t])
 }
 if(C===0 && motion.squeeze>.95 && detail.strength>.5)lit.add(C)
 if(C===1 && steps){
   const radius=1/reflected.scale.x
   if(radius<lastRadius-.0001 || steps>4)throw Error('Incorrect footfall lighting')
   lastRadius=radius
   if(steps===4 && radius>3.35)lit.add(C)
 }
 if(C===2 && play===1 && reflected.scale.x<.3)lit.add(C)
 if((C===3||C===4) && stage===2 && !held && u>1 && !fade){
   const centre=K.body.localToWorld(new V(0,1.22,.018))
   if(carried.strength<.45 || carried.centre.distanceTo(centre)>.001 ||
     Math.hypot(reflected.centre.x-K.pos.x,reflected.centre.z-K.pos.z)>.001)
     throw Error('Lost light after release '+[C,u,carried.strength])
   lit.add(C)
 }
 if(C===5 && visitName()==='shoulder' && visit.age>10 && reflected.centre.distanceTo(carried.centre)<.01)lit.add(C)
 if(C===6 && visitName()==='empty' && !K.root.visible && reflected.strength>.45 && detail.strength>.4)lit.add(C)
 if(C===7 && detail.strength>.4)lit.add(C)
 if(C===8 && t>18 && carried.strength>.4 && detail.strength>.3)lit.add(C)
 if(cues && C>=3 && C!==7 && !spans[C]){
   cam.updateMatrixWorld()
   const bounds=new T.Box3().setFromObject(world.userData.district)
   const corners=[bounds.min,bounds.max]
   for(const x of corners)for(const y of corners)for(const z of corners){
     const distance=-new V(x.x,y.y,z.z).applyMatrix4(cam.matrixWorldInverse).z
     if(distance<=cam.near || distance>=cam.far)throw Error('Town outside camera depth '+[C,distance])
   }
   const trail=world.getObjectByName('Garden circuit')
   if(!trail)throw Error('Missing garden circuit '+C)
   const points=trail.geometry.attributes.position
   const at=i=>new V().fromBufferAttribute(points,i)
   for(let i=0;i<2;i++){
     if(at(i).distanceTo(at(points.count-2+i))>.0001)throw Error('Open footpath '+C)
   }
   for(let i=2;i<points.count;i+=2){
     if(at(i).distanceTo(at(i+1))<.85 || at(i).distanceTo(at(i-2))>.35 ||
        at(i+1).distanceTo(at(i-1))>.35)throw Error('Broken bend '+[C,i])
   }
   const house=world.getObjectByName('Family home')
   if(!house || house.position.distanceTo(new V(-6.21,0,-6.36))>.001 ||
      house.scale.distanceTo(new V(1,1,1))>.001)throw Error('Moved house '+C)
   if(C>=5 && house.localToWorld(new V(0,C===8?2.01:.1,0)).length()>.001)throw Error('Detached interior')
 }
 if(C===7 && (lens.vista || world.children.some(o=>o.userData.homes!=null)))
   throw Error('Hospital must stay isolated')
 if(C===8 && !world.children.some(o=>o.userData.homes===17))
   throw Error('Missing neighbourhood in the final nursery')
 // Measure the opening on the short screen axis, independent of aspect ratio.
 if(mode==='game' && !$('still').checked && (t>2 && t<2.8 || C===8&&t>29 || lens.vista>.98)){
   const span=lens.size*Math.min(1,W/H)
   spans[C]=Math.max(spans[C],span)
   if(span>9)throw Error('Family too small '+[C,t,span])
   if(C>0 && C<7){
     cam.updateMatrixWorld()
     for(const actor of [P,K]){
       if(!actor.root.visible)continue
       const point=actor.pos.clone().add(new V(0,.8,0)).project(cam)
       if(Math.max(Math.abs(point.x),Math.abs(point.y))>.9)throw Error('Cropped family '+[C,t,point.x,point.y])
     }
   }
 }
 // Check the actual crop through the four late close-ups on both layouts.
 if(!$('still').checked && !fade &&
    (action==='highFive' || action==='share' && visit.age>9 ||
     C===5 && stage>0 || C===6 && (action==='lastLook'||stage===3) || C===7 && stage)){
   cam.updateMatrixWorld()
   const subjects=[P.head,K.head]
   if(C===7)subjects.push(partner.head)
   if(C===5)subjects.push(props.cup0)
   for(const subject of subjects){
     const pt=subject.getWorldPosition(new V()).project(cam)
     if(Math.max(Math.abs(pt.x),Math.abs(pt.y))>.91)
       throw Error('Lost subject during close-up '+[W,H,C,stage,action,t,pt.x,pt.y])
   }
 }
 if(cues && visitName()==='sway' && rockingPose()>.999){
   const child=infant.parent
   left=Math.min(left,child.position.x)
   right=Math.max(right,child.position.x)
   for(const {side,palm} of hero.userData.sleeves){
     const anchor=child.localToWorld(new V(side<0?-.401:.153,side<0?-.044:-.127,-.117))
     if(palm.localToWorld(new V(0,0,.084)).distanceTo(anchor)>.001)throw Error('Baby lost support')
   }
 }
 if(shot>=0){records.push(shot);if(!cues&&stop!=='skip')render();else shot=-1}
 if(fade){fade+=dt;if(fade>2.05){init(C+1)}}
 }
 if(lit.size!==9 || fitted.size!==9)throw Error('Missing chapter coverage '+JSON.stringify({lit:[...lit],fitted:[...fitted]}))
 if(cues && spans.some(span=>!span))throw Error('Missing chapter framing sample')
 for(const i of [1,2,3,4,5,6,8]){
   if(reachOfWorld[i][0]<=reachOfWorld[i===8?6:i-1][0])throw Error('World did not grow '+i)
 }
 if(cues && (pourFrames<10 || litNotes<6))throw Error('Missing story detail '+JSON.stringify({pourFrames,litNotes}))
 if(cues && !(right-left>.25))throw Error('Insufficient rocking '+(right-left))
 if(cues && notes.size!==8)throw Error('Missing guided stars '+[...notes])
 if(cues && (rubRange.size!==4 || [...rubRange.values()].some(([lo,hi])=>hi-lo<.045)))
   throw Error('Missing eye stroke '+JSON.stringify([...rubRange]))
 if(cues&&(!trainReverse||!swayLeft||!swayRight||['sweep','pull','push','lift','sketch','pedal','lower'].some(action=>!drags.has(action))))
  throw Error(JSON.stringify({trainLeft,trainReverse,swayLeft,swayRight,drags:[...drags],history}))
 if(walkSamples<200)throw Error('Incomplete shared stride check')
 if(cycling.samples<85||cycling.saddle>.047||cycling.bar>.028||cycling.highFive>.092||
    cycling.contacts<1||cycling.contacts>7)throw Error('Bike contact '+JSON.stringify(cycling))
 return {mode,lit:[...lit],fitted:[...fitted],spans,cycling,walkGap,walkSamples,cues:[...seen],released:[...released],history,duration,records,stuck,progress,held,hint,release}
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
   print('Full volume',p.evaluate('levelCheck()'),flush=True)
   print('Transfer',p.evaluate('transferCheck()'),flush=True)
   # Synchronous physics steps cannot wait for the audio clock.
   p.evaluate("document.getElementById('narrate').checked=false")
   p.evaluate("runStart('Mother')")
   print('Cradle',p.evaluate('checkRock()'),flush=True)
   p.evaluate("runStart('Mother')")
   print('Skin',p.evaluate('skinCheck()'),flush=True)
   print('First light',p.evaluate('firstLightCheck()'),flush=True)
   p.evaluate("runStart('Mother')")
   print('Light',p.evaluate('lightCheck()'),flush=True)
   for hz in (30,60,120):
    p.evaluate("runStart('Father')" if hz==60 else "runStart('Mother')")
    print('Grasp',p.evaluate('graspCheck',hz),flush=True)
   p.evaluate("runStart('Mother')")
  else:
   print('Mother transfer',p.evaluate('transferCheck()'),flush=True)
   p.evaluate("runStart('Father')")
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
  assert {'touch','tap','hold','drag','release'}=={label.split('/')[-1] for label in result['cues']}
  assert {'0/2/sway/release','2/0/train/release','2/1//release','2/2//release','2/3//release','7/1//release'} <= set(result['cues'])
  print('Game feel',p.evaluate('feelCheck()'),flush=True)
  packing=[p.evaluate('packingCheck',hz) for hz in (30,60,120)]
  print('Packing',packing,flush=True)
  assert max(m['seconds'] for m in packing)-min(m['seconds'] for m in packing)<.25
 assert p.evaluate('interruptCheck()')
 print('Movement steps',p.evaluate('sceneCheck()'),flush=True)
 print('Contact',p.evaluate('contactCheck()'),flush=True)
 if 'cues' in sys.argv:
  print('Physics',p.evaluate('physicsCheck()'),flush=True)
  print('Tower',p.evaluate('towerCheck()'),flush=True)
  for hz in (30,60):print('Motion',hz,p.evaluate('motionCheck',hz),flush=True)
  print('Initiative',p.evaluate('initiative()'),flush=True)
  print('Hint delay',p.evaluate('cueTrial()'),flush=True)
  for i,colors in enumerate(['012','021','102','120','201','210']):
   print('Rebuild',p.evaluate('rebuildCheck',dict(hz=(30,60,120)[i%3],colors=colors)),flush=True)
  for route in ('Mother','Father'):
   for wait in ('true','false'):
    print('Bedside',p.evaluate(f"bedCheck('{route}',{wait})"),flush=True)
  print('Music',p.evaluate('nurseryCheck()'),flush=True)
  print('Ending',p.evaluate('finalCheck()'),flush=True)
 b.close()
temp.cleanup()

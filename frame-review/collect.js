window.beginCapture=([chapter,father])=>{
  window.dumpMode=true
  $('narrate').checked=$('toggle').checked=$('hints').checked=false
  $('firstParent').value=father?'Father':'Mother';$('role').value=father?'Mother':'Father'
  save.generation=0;save.parentRole=null;mode='game';time=clock=0;dt=1/30;menu.hidden=true
  init(chapter);save.keepsake=father?'bear':'block'
  const birth=chapter===0||chapter===8,actors=birth?[hero,infant.parent,grand?.root]:[P.root,K.root,partner?.root]
  let frame=0
  const attr=new Map(),nodes=[],geo=new Map(),known=new Map(),meta=[],mat=new T.Matrix4(),l=new T.Matrix4()
  const label=(o,name)=>{if(o?.isObject3D&&!attr.has(o))attr.set(o,name)}
  for(const [i,o]of actors.entries())label(o,['parent','child','third'][i])
  for(const [s,o]of Object.entries({bike,marble,toy,drawPad,crayon}))label(o,s)
  for(const [k,v]of Object.entries(props)){if(Array.isArray(v))v.forEach((o,i)=>label(o,k+i));else label(v,k)}
  for(const [j,row]of doorParts.entries())label(row[0],'door'+j)
  blocks?.forEach((o,i)=>label(o,'block'+i))
  let N=0,buf=new Float32Array(4194304)
  const ensure=k=>{if(N+k>=buf.length){let old=buf;buf=new Float32Array(Math.max(N+k+20,buf.length*2));buf.set(old)}}
  const put=arr=>{ensure(arr.length);buf.set(arr,N);N+=arr.length}
  const geom=o=>{
   const g=o.geometry,p=g.attributes.position
   if(!geo.has(g)){
    const id=geo.size,idx=g.index?.array,col=g.attributes.color,sk=g.attributes.skinIndex
    geo.set(g,[id,p.version])
    put([-1,id,p.count,idx?.length||0,col?1:0,sk?1:0])
    put(p.array);if(idx)put(idx)
    if(col)put(col.array)
    if(sk){put(sk.array);put(g.attributes.skinWeight.array)}
   }else if(geo.get(g)[1]!==p.version){
    const d=geo.get(g);d[1]=p.version;put([-2,d[0]]);put(p.array)
   }
   return geo.get(g)[0]
  }
  function traverse(o,id=0,name='room'){
   if(!o.visible||o===world.userData.district)return
   if(attr.has(o)){
    const k=actors.indexOf(o)
    if(k>=0)id=k+1
    name=attr.get(o)
   }
   if(o.isMesh&&o.material?.color&&!o.material.transparent&&o.layers.test(cam.layers)&&o.geometry.attributes.position){
    let d=known.get(o)
    if(!d){d={indices:[]};known.set(o,d)}
    if(o.isInstancedMesh&&!id&&o.count>400)return
    if(o.isInstancedMesh&&!id&&d.done&&!o.userData.moving&&o.parent===world)return
    d.done=true
    const count=o.isInstancedMesh?o.count:1
    if(o.isSkinnedMesh)o.skeleton.update()
    const g=geom(o)
    for(let j=0;j<count;j++){
     let q=d.indices[j]
     if(!q){
      q=d.indices[j]={i:meta.length,g,prev:new Float32Array(16),last:-1}
      meta.push([name,o.name||o.geometry.type,id,g,o.geometry.attributes.position.count,o.isSkinnedMesh?1:0])
     }
     if(o.isInstancedMesh){o.getMatrixAt(j,l);mat.multiplyMatrices(o.matrixWorld,l)}
     else mat.copy(o.matrixWorld)
     const a=mat.elements
     let dirty=q.last<0||o.isSkinnedMesh||g!==q.g||q.last!==frame-1
     q.last=frame
     if(!dirty)for(let k=0;k<16;k++){if(Math.abs(a[k]-q.prev[k])>0.00001){dirty=true;break}}
     if(!dirty)continue
     q.g=g;q.prev.set(a)
     let color=o.material.color
     if(o.instanceColor){color=new T.Color();o.getColorAt(j,color)}
     put([-3,q.i,g,id,color.r,color.g,color.b,o.isSkinnedMesh?o.skeleton.bones.length:0]);put(a)
     if(o.isSkinnedMesh)put(o.skeleton.boneMatrices)
    }
   }
   for(const child of o.children)traverse(child,id,name)
  }
  function record(){
   traverse(world)
   for(const [o,d] of known)if(!(o.isInstancedMesh&&o.parent===world&&!actors.includes(o)))for(const q of d.indices)if(q&&q.last===frame-1&&frame>0)put([-4,q.i])
   put([-5,frame]);put(cam.matrixWorldInverse.elements);put(cam.projectionMatrix.elements)
   const row={i:frame,s:stage,actionId:visitName()||'s'+stage,t:+t.toFixed(4),pr:+progress.toFixed(4),held:+held,rel:+release}
   const pt=(key,o,p)=>{if(o?.isObject3D)row[key]=(p?o.localToWorld(p):o.getWorldPosition(new V())).toArray().map(x=>Math.round(x*10000))}
   const actor=(id,a)=>{
    if(!a?.root?.visible)return
    pt(id,a.root);pt(id+'head',a.head)
    for(let j=0;j<2;j++){
     const arm=a.arms[j],leg=a.legs[j]
     pt(id+'w'+j,arm.userData.fore,new V(0,-.294,0));pt(id+'e'+j,arm.userData.fore);pt(id+'s'+j,arm)
     pt(id+'hip'+j,leg);pt(id+'k'+j,leg.userData.knee);pt(id+'f'+j,leg.userData.shoe,new V(0,-.093,.04))
    }
   }
   if(!birth){actor('p',P);actor('k',K);if(C===7)actor('b',partner)}
   else{
    pt('phead',hero.userData.head);pt('khead',infant);pt('kw0',infant.userData.wrist);pt('k',infant.parent)
    for(const [j,a] of hero.userData.sleeves.entries()){pt('pw'+j,a.palm);pt('pe'+j,a.joint);pt('pf'+j,hero.userData.feet[j].foot)}
    if(C===8)actor('b',grand)
   }
   for(const [o,s]of attr)if(o.visible&&o.parent&&s!=='room'&&!actors.includes(o))pt('_'+s,o)
   frame++
   return row
  }
  window.getMeta=()=>meta
  window.capture=async limit=>{
   N=0
   const data=[]
   let stop=false
   for(let i=0;i<limit;i++){
    if(release&&held)up();else if(hint&&!held)down()
    time+=dt;clock+=dt;playScene();shot=-1
    cameraBeat(birth,C===3||C===4,false)
    for(const update of scenery)update(breezeTime,lightTime)
    if(birth)cradleMotion()
    film(birth?ease((t-4.25)/3.75):1)
    data.push(record())
    if(fade||mode!=='game'||(C===8&&t>=43)){stop=true;break}
    if(N>3000000)break
   }
   const s=await new Promise(ok=>{const r=new FileReader();r.onload=()=>ok(r.result.split(',')[1]);r.readAsDataURL(new Blob([buf.subarray(0,N)]))})
   return [s,data,stop]
  }
}

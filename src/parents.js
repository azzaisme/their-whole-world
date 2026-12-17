// The source T-poses and garments were separate, unrigged meshes. The
// offline fit uses a common bind pose for both actors. Keep the existing
// solved palms, eye motion, foot contacts and nursery cloth simulation.
import * as T from 'three'
import models from './parents.json'
import { skinShader,skinMaterial } from './skin.js'
const V=T.Vector3, M=T.Matrix4
// Packed bind mesh per role, little endian, base64. Positions are signed
// 16-bit XYZ in 1/12500 world units. Faces are uint16 triangle indices.
// Each skin record is seven bytes: sRGB, joint pair, blend, part ID
// (base, hair, lower body, dress, face). The runtime adds the hem weights.
function unpack(str,type){
  const raw=atob(str), bytes=new Uint8Array(raw.length)
  for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i)
  return new type(bytes.buffer)
}
// Years of the parent we follow. The grown child begins the next
// generation at 25. The hospital and final nursery share a birthday.
export const parentYears=[25,26,28,30,32,39,46,55,55]

function backCurve(age){
  // A gently rounded upper spine, independent of the pelvis and knees.
  const amount=age**1.68, angle=.205*amount
  const sn=Math.sin(angle), cs=Math.cos(angle), pivot=1.058
  const bend=point=>{
    const y=point.y-pivot,z=point.z
    point.y=pivot+y*cs-z*sn-.017*amount
    point.z=y*sn+z*cs
  }
  return {amount,angle,bend}
}

function spectacles(head){
  const metal=new T.MeshStandardMaterial({color:0x665044,roughness:.39,metalness:.44})
  const ring=new T.TorusGeometry(.058,.0048,7,36)
  const bar=(a,b)=>{
    const span=b.clone().sub(a)
    const part=new T.Mesh(new T.CylinderGeometry(.004,.004,span.length(),8),metal)
    part.position.lerpVectors(a,b,.5)
    part.quaternion.setFromUnitVectors(new V(0,1,0),span.normalize())
    head.add(part)
  }
  for(const side of [-1,1]){
    const lens=new T.Mesh(ring,metal)
    lens.scale.y=.82
    lens.position.set(side*.082,-.036,.202)
    lens.rotation.y=side*.21
    head.add(lens)
    bar(new V(.139*side,-.031,.191),new V(.217*side,-.026,.003))
  }
  bar(new V(-.025,-.034,.215),new V(.025,-.034,.215))
}

function form(role,age,bed,cradle,spine){
  const data=models[role], dress=role==='Mother'
  const pos=Float32Array.from(unpack(data.position,Int16Array),x=>x/12500)
  const attributes=unpack(data.skin,Uint8Array), faces=unpack(data.faces,Uint16Array)
  const count=pos.length/3, indices=new Uint16Array(4*count), weights=new Float32Array(4*count)
  const colors=new Float32Array(3*count), color=new T.Color()
  const hide=new Uint8Array(count), faceMask=new Float32Array(count)
  const tissueDepth=new Float32Array(count)
  const vertex=new V()
  const gown=new T.Color(0x86aab0)
  const grey=new T.Color(dress?0xb8a59a:0xb8ada0)
  for(let i=0;i<count;i++){
    const a=7*i,x=pos[3*i],y=pos[3*i+1],part=attributes[a+6]
    const from=attributes[a+3],to=attributes[a+4],w=attributes[a+5]/255
    color.setRGB(attributes[a]/255,attributes[a+1]/255,attributes[a+2]/255,T.SRGBColorSpace)
    const z=pos[3*i+2]
    if(part===1){
      // Grey begins at the temples. Vary adjacent locks less at the
      // crown and leave some of the original colour even at 55.
      const temple=T.MathUtils.smoothstep(Math.abs(x),.083,.195)
      const lock=.5+.5*Math.cos(54*x+18*z-4*y)
      const silver=T.MathUtils.clamp(age**1.78*(.258+.383*temple+.24*lock)+age*(1-age)*temple*.30,0,1)
      color.lerp(grey,silver)
    }
    if(part===4){
      tissueDepth[i]=2.28-1.34*T.MathUtils.smoothstep(z,.179,.236)
      color.multiplyScalar(1-.069*age)
    }else if(!part && to===1)tissueDepth[i]=.34
    else if(dress && !part && (from===2 || from===7))tissueDepth[i]=1.52
    else if(dress && part===2 && (from===4 || from===9))tissueDepth[i]=1.87
    // Curve the garment and shoulder attachments before IK. Taper the
    // rotation through the waist, leaving the hip and leg bind pose alone.
    if(age && from===0 && to!==1 && y>1.029){
      vertex.set(x,y,z)
      spine.bend(vertex)
      const bend=T.MathUtils.smoothstep(y,1.029,1.32)*(1-w)
      pos[3*i+1]=T.MathUtils.lerp(y,vertex.y,bend)
      pos[3*i+2]=T.MathUtils.lerp(z,vertex.z,bend)
    }
    if(dress && (from===2 || from===7) && Math.abs(x)<.272){
      color.setHex(bed?0x8a96a1:0x996080)
      tissueDepth[i]=0
    }
    faceMask[i]=part===4 ? 1 : 0
    // Taper the cut ends of the forearms into the animated wrists.
    if(dress && cradle && (from===2 || from===7) && Math.abs(x)>.715){
      pos[3*i]=Math.sign(x)*.721
      pos[3*i+1]=1.358+(y-1.364)*.81
      pos[3*i+2]*=.74
    }
    if(bed && part===3)color.lerp(gown,.72)
    color.toArray(colors,3*i)
    indices[i*4]=from
    indices[i*4+1]=to
    weights[i*4]=1-w
    weights[i*4+1]=w
    if(dress && part===1 && y<1.64){
      // Release the locks below the ears from the rigid head rotation.
      indices[4*i]=16
      indices[4*i+1]=1
      weights[4*i+1]=T.MathUtils.smoothstep(y,1.20,1.64)
      weights[4*i]=1-weights[4*i+1]
    }
    if((from===2 || from===7) && to===from+1 && w>0 && w<1){
      // Linear blends flatten a bent elbow. Preserve the cross section
      // at the crease with a frame halfway around the bend.
      const mid=(dress?3.4:3.06)*w*(1-w)
      indices[4*i+2]=from===2 ? 17 : 18
      weights[4*i]*=1-mid
      weights[4*i+1]*=1-mid
      weights[4*i+2]=mid
    }
    // The two sides of the trouser seat share triangles. A hard left
    // or right assignment stretches their seam as the legs separate.
    // Blend across the seat only, leaving each trouser leg independent.
    if(!dress && part===2 && from===0 && (to===4 || to===9)){
      const side=T.MathUtils.smoothstep(x,-.084,.084)
      const right=T.MathUtils.lerp(to===9?1:0,side,T.MathUtils.smoothstep(y,.577,.686))
      indices[4*i+1]=4
      indices[4*i+2]=9
      weights[4*i+1]=(1-right)*w
      weights[4*i+2]=right*w
    }
    if(part===3){
      const side=T.MathUtils.smoothstep(x,-.21,.21)
      indices[i*4+1]=12
      indices[i*4+2]=13
      // Finish the waist-to-lap blend before introducing the free hem.
      // Switching palettes while still weighted to the waist pulled
      // the back of the skirt into a sharp shelf on a deep knee bend.
      const lap=1-T.MathUtils.smoothstep(y,.662,.94)
      weights[4*i]=1-lap
      weights[4*i+1]=(1-side)*lap
      weights[4*i+2]=side*lap
      if(y<.662){
        const drape=1-T.MathUtils.smoothstep(y,.369,.662-.012*T.MathUtils.smoothstep(z,-.13,.15))
        indices.set([12,13,14,15],4*i)
        weights.set([(1-side)*(1-drape),side*(1-drape),(1-side)*drape,side*drape],4*i)
      }
    }
    if(bed && (part===2 || y<.82))hide[i]=1
    if(cradle && !dress && y>1.16 && y<1.48 && Math.abs(x)>.272 && !part)hide[i]=1
  }
  const visible=[]
  for(let i=0;i<faces.length;i+=3){
    const a=faces[i],b=faces[i+1],c=faces[i+2]
    if(!(hide[a]&&hide[b]&&hide[c]))visible.push(a,b,c)
  }
  const g=new T.BufferGeometry()
  g.setIndex(visible)
  g.setAttribute('tissueDepth',new T.BufferAttribute(tissueDepth,1))
  g.setAttribute('faceMask',new T.BufferAttribute(faceMask,1))
  g.setAttribute('position',new T.BufferAttribute(pos,3))
  g.setAttribute('color',new T.BufferAttribute(colors,3))
  g.setAttribute('skinIndex',new T.BufferAttribute(indices,4))
  g.setAttribute('skinWeight',new T.BufferAttribute(weights,4))
  g.computeVertexNormals()
  return g
}
const skin=0xe1b695
function patch(owner,x,y,z,w,h,d,tint){
  const o=new T.Mesh(new T.SphereGeometry(1,12,8),tint===skin ? skinMaterial(tint,1.2,true) : new T.MeshStandardMaterial({color:tint,roughness:.93,flatShading:true}))
  o.position.set(x,y,z)
  o.scale.set(w,h,d)
  o.castShadow=o.receiveShadow=true
  owner.add(o)
  return o
}
// Paint the expression in the skin's bind coordinates, so an eyelid or
// a brow can never detach from a turning cheek. Only the
// resurfaced head has this mask. Hair and glasses keep their own depth.
const portraitInk=`
varying vec3 vFace;
uniform vec4 gaze;
uniform vec3 mood;
uniform vec3 portraitStyle;
float ink(float d,float aa){return 1.-smoothstep(-aa,aa,d);}
vec3 portrait(vec3 base,vec2 pt,inout float inkMask){
  float m=portraitStyle.x;
  float side=sign(pt.x);
  float x=abs(pt.x);
  float aa=clamp(.5*length(fwidth(pt)),.00045,.036);
  float lift=mix(mood.x,mood.y,step(0.,pt.x));
  vec3 brown=vec3(.045,.018,.014);
  vec3 dark=vec3(.048,.023,.014);
  vec3 brows=mix(brown,vec3(.212,.14,.094),portraitStyle.y);
  // The father's broad, low brow and the mother's fine arch follow
  // the landmarks of the two different source heads.
  brows=mix(brows,vec3(.17,.077,.038),.65*portraitStyle.z);
  float bx=(x-mix(.084,.095,m))/(.054-.009*portraitStyle.z);
  float taper=sqrt(max(0.,1.-bx*bx));
  float arch=lift*.67+mix(.001,.002,m)+mix(.004,.010,m)*(1.-bx*bx)
             +(mood.z-.037-m*.012)*bx*.042;
  float weight=mix(.009,.006,m)*taper*(1.-.13*bx)*(1.-.31*portraitStyle.z);
  float brow=ink(max(abs(pt.y-arch)-weight,(abs(bx)-1.)*.054),aa);
  base=mix(base,brows,brow);
  // A fine crease below the eye and two at the outer corner. These
  // fade away at small screen sizes before they turn into dark pixels.
  float aged=smoothstep(.26,1.,portraitStyle.y)*(1.-smoothstep(.007,.021,aa));
  float under=pt.y+.071-.17*(x-.08)-3.8*(x-.08)*(x-.08);
  float crease=ink(abs(under)-.0021,aa)*(1.-smoothstep(.014,.04,abs(x-.083)));
  float corner=pt.y+.044-.24*(x-.105);
  float fold=ink(min(abs(corner),abs(corner+.61*(x-.104)))-.00185,aa);
  fold*=smoothstep(.10,.112,x)*(1.-smoothstep(.119,.14,x));
  base*=1.-aged*(crease*.21+fold*.26);
  // Both parents share this one eye shape, including spacing, eyelid
  // curvature, catchlight, gaze and the transition into a blink.
  vec2 q=pt-vec2(side*.079,-.039);
  vec2 pupil=q-vec2(gaze.x,gaze.y*.43);
  float open=clamp((gaze.z-.09)/.88,0.,1.18);
  float ex=q.x/.028;
  float seam=.0035*ex*ex-.006+.004*open+side*q.x*.055;
  float cutoff=max(abs(q.y-seam)-open*.024,abs(q.x)-.027);
  float edge=length(pupil)-.015;
  float eye=ink(max(edge,cutoff),aa)*smoothstep(.04,.33,open);
  float rim=smoothstep(-.008,-.0024,edge)*smoothstep(-.004,.014,-pupil.y);
  base=mix(base,mix(dark,vec3(.115,.048,.02),rim),eye);
  float highlight=ink(length(pupil-vec2(-.005,.007))-.0048,aa);
  base=mix(base,vec3(.99,.92,.814),highlight*eye*gaze.w*.05);
  float stroke=.004*(1.-.46*abs(ex));
  float lid=ink(max(abs(q.x)-.028,abs(q.y-seam)-stroke),aa)*(1.-smoothstep(.16,.42,open));
  base=mix(base,brown,lid);
  inkMask=max(brow,max(eye,lid));
  return base;
}
`
function portraitUniforms(material,mother,age,newborn=false){
  const gaze=new T.Vector4(),mood=new T.Vector3()
  const portraitStyle=new T.Vector3(+mother,age,+newborn)
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{gaze:{value:gaze},mood:{value:mood},portraitStyle:{value:portraitStyle}})
    const coords = newborn ? 'position.x*1.13,position.y*1.24' : 'position.x,position.y-1.708'
    shader.vertexShader='attribute float faceMask; varying vec3 vFace;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n vFace=vec3('+coords+',position.z*faceMask);')
    shader.fragmentShader=portraitInk+shader.fragmentShader.replace(
      '#include <color_fragment>',
      '#include <color_fragment>\n float inkMask=0.; if(vFace.z>.071)diffuseColor.rgb=portrait(diffuseColor.rgb,vFace.xy,inkMask);')
      .replace('#include <normal_fragment_begin>',`
        #include <normal_fragment_begin>
        vec3 planeNormal=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));
        normal=normalize(mix(normal,planeNormal,.79*(1.-inkMask)));
      `)
  }
  return {gaze,mood}
}

function animatePortrait(material,features,mother,age){
  const {gaze,mood}=portraitUniforms(material,mother,age)
  const [left,right]=features.eyes
  const [a,b]=features.brows
  return ()=>{
    gaze.set((left.position.x+right.position.x)*.5,left.position.y+.045,
      left.scale.y/.022,+left.userData.glint.visible)
    mood.set(a.position.y,b.position.y,b.rotation.z)
  }
}

// Both baked faces use the same ordered landmarks. Keep a small copy
// of just those vertices. The full adult rig never follows the baby.
let familyFace
function familyLandmarks(){
  if(familyFace)return familyFace
  function extract(data){
    const xyz=unpack(data.position,Int16Array), attrs=unpack(data.skin,Uint8Array)
    const triangles=unpack(data.faces,Uint16Array), remap=new Map(), points=[], indices=[]
    for(let i=0;i<xyz.length/3;i++)if(attrs[7*i+6]===4){
      remap.set(i,points.length)
      points.push(new V(xyz[3*i]/12500,xyz[3*i+1]/12500-1.708,xyz[3*i+2]/12500))
    }
    for(let i=0;i<triangles.length;i+=3)if(remap.has(triangles[i])){
      for(let j=0;j<3;j++)indices.push(remap.get(triangles[i+j]))
    }
    return {points,indices}
  }
  const mother=extract(models.Mother), father=extract(models.Father)
  const points=mother.points.map((point,i)=>{
    const p=point.lerp(father.points[i],.5)
    // Shorten the jaw and bridge, keeping a high forehead and full cheeks.
    p.x*=.93+.11*T.MathUtils.smoothstep(-p.y,.065,.16)
    p.y*=p.y>0 ? .91 : .69
    p.z*=.84
    const round=p.clone().multiplyScalar(1/Math.hypot(p.x/.177,p.y/(p.y>0?.2:.159),p.z/.179))
    p.lerp(round,.88-.49*T.MathUtils.smoothstep(p.z,.075,.15))
    const cheek=Math.exp(-(((Math.abs(p.x)-.092)/.048)**2+((p.y+.064)/.046)**2))
    p.z+=.018*cheek*T.MathUtils.smoothstep(p.z,.06,.12)
    return p
  })
  return familyFace={points,indices:mother.indices}
}

export const infantSkin=0xedb592
export function newbornPortrait(parent){
  const {points,indices}=familyLandmarks()
  const position=[],colour=[],depth=[],mask=[]
  for(const p of points){
    const cheek=Math.exp(-(((Math.abs(p.x)-.1)/.043)**2+((p.y+.062)/.034)**2))
    const tint=new T.Color(infantSkin).lerp(new T.Color(0xe68172),.61*cheek*T.MathUtils.smoothstep(p.z,.06,.12))
    colour.push(tint.r,tint.g,tint.b)
    position.push(p.x,p.y,p.z)
    depth.push(1.91-.96*T.MathUtils.smoothstep(p.z,.148,.192))
    mask.push(1)
  }
  const geometry=new T.BufferGeometry()
  geometry.setIndex(indices)
  geometry.setAttribute('position',new T.Float32BufferAttribute(position,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colour,3))
  geometry.setAttribute('faceMask',new T.Float32BufferAttribute(mask,1))
  geometry.setAttribute('tissueDepth',new T.Float32BufferAttribute(depth,1))
  geometry.computeVertexNormals()
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.87,side:T.DoubleSide})
  const {gaze,mood}=portraitUniforms(material,.54,0,true)
  skinShader(material,null,0)
  material.customProgramCacheKey=()=>'newborn-skin-v1'
  const face=new T.Mesh(geometry,material)
  face.castShadow=face.receiveShadow=true
  face.name='Newborn'
  parent.add(face)
  function expression(blink,look,lift){
    gaze.set(look*.006,.003+.006*lift,1-.95*blink,1-blink)
    mood.set(.004+.007*lift,.004+.005*lift,.015-.024*lift)
  }
  expression(0,0,0)
  return expression
}

export function fitParent(actor,role,{years=25,bed=false,cradle=false}={}){
  const {root,head}=actor, rig=root.userData, mother=role==='Mother'
  const age=T.MathUtils.clamp((years-25)/30,0,1)
  const spine=backCurve(age)
  rig.years=years
  const scale=cradle?1.28:1
  if(!cradle){
    head.scale.multiplyScalar(.935)
    if(!mother){head.position.y+=.012;head.position.z+=.026}
    actor.motion.curve=spine.amount
    spine.bend(head.position)
    for(const arm of actor.arms)spine.bend(arm.position)
  }
  const face=head.userData
  // Centre and slope of each fitted cheekbone at the eyelid in head space.
  face.lidDepth=mother ? x=>.177-.5*(Math.abs(x)-.079) : x=>.162-.33*(Math.abs(x)-.079)
  // Keep the rig's expression tracks and touch targets as controls.
  for(const eye of face.eyes)eye.userData.glint.layers.disable(0)
  const hands=new Set()
  if(cradle){
    head.scale.setScalar(1.16)
    for(const {palm,cloth} of rig.sleeves){
      palm.traverse(node=>hands.add(node))
      if(!mother) {
        hands.add(cloth)
        cloth.material.color.setHex(0xcdaf8a)
        cloth.material.flatShading=true
      }
    }
  }else{
    for(const arm of actor.arms){
      for(const part of arm.userData.fore.children)
        if(part.position.y<-.26)hands.add(part)
    }
  }
  // Use the skin colour on the solved hand meshes too. Only change the
  // material here so their local finger coordinates still match the IK.
  const handSkin=skinMaterial(skin,.64,!cradle,years)
  for(const o of hands){
    if(!o.isMesh || o===rig.sleeves?.[0]?.cloth || o===rig.sleeves?.[1]?.cloth)continue
    o.material=cradle && o.parent.userData.bend ? skinMaterial(skin,.42) : handSkin
  }
  root.traverse(o=>{
    if(!o.isMesh || o.material.transparent)return
    if(hands.has(o))return
    o.visible=false
  })
  if(years>=50)spectacles(head)
  const geometry=form(role,age,bed,cradle,spine)
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.94,side:T.DoubleSide})
  const model=new T.SkinnedMesh(geometry,material)
  model.name=role
  model.castShadow=model.receiveShadow=true
  model.frustumCulled=false
  root.add(model)
  const bones=Array.from({length:19},()=>new T.Bone())
  const skeleton=new T.Skeleton(bones)
  model.bindMode=T.DetachedBindMode
  model.bind(skeleton,new M())
  rig.portrait=model
  const matrices=bones.map(b=>b.matrixWorld)
  let torso=cradle ? rig.sleeves[0].palm.parent : actor.body
  if(age){
    const chest=new T.Group()
    chest.rotation.x=spine.angle
    spine.bend(chest.position)
    torso.add(chest)
    torso=chest
  }
  patch(torso,0,cradle?1.96:1.456,cradle?.151:.015,.079*scale,.16*scale,.082*scale,skin)
  if(mother){
    // Cover the open armholes with a fitted yoke and cap sleeves. The
    // elbow and wrist pieces move with the existing solved joints.
    const plum=bed?0x8a96a1:0x996080
    const bodice=new T.LatheGeometry([[0,1.065],[.173,1.065],[.21,1.23],[.224,1.32],[.225,1.366],[.202,1.398],[.104,1.439],[.098,1.441],[0,1.435]].map(([x,y])=>new T.Vector2(x,y)),28)
    const cloth=new T.Mesh(bodice,new T.MeshStandardMaterial({color:plum,roughness:.91,flatShading:true}))
    cloth.scale.set(scale,scale,.85*scale)
    if(cradle){cloth.rotation.x=.195;cloth.position.set(0,.11,-.235)}
    cloth.castShadow=cloth.receiveShadow=true
    torso.add(cloth)
    for(let j=0;j<2;j++){
      const arm=cradle ? rig.sleeves[j] : actor.arms[j]
      const shoulder=cradle ? arm.shoulder : new V()
      const owner=cradle ? torso : arm
      const capShape=new T.LatheGeometry([[0,-.092],[.088,-.092],[.097,-.056],[.099,-.003],[.085,.046],[.054,.076],[0,.094]]
        .map(([x,y])=>new T.Vector2(x,y)),12)
      const cap=new T.Mesh(capShape,cloth.material)
      cap.scale.setScalar(scale)
      cap.position.copy(shoulder)
      cap.castShadow=cap.receiveShadow=true
      owner.add(cap)
      if(cradle)arm.cap=cap
      if(cradle){
        const joint=patch(torso,0,0,0,.063,.063,.063,skin)
        arm.bridge=joint
        patch(arm.palm,0,0,-.022,.05,.042,.052,skin)
      }else{
        patch(arm.userData.fore,0,0,0,.053,.056,.055,skin)
        patch(arm.userData.fore,0,-.233,0,.044,.046,.046,skin)
      }
    }
    // The dress has an open yoke and a tied collar.
    patch(torso,0,cradle?1.894:1.417,cradle?.135:0,.113*scale,.043*scale,.113*scale,0xeb9d7a)
    for(const sign of [-1,1]){
      const tip=patch(torso,.037*scale*sign,cradle?1.846:1.362,cradle?.353:.19,.027*scale,.066*scale,.013*scale,0xf6b18b)
      tip.rotation.z=sign*.61
      tip.rotation.x=cradle?-.38:-.45
    }
  }
  // The low-poly hair has narrow openings along the parted locks.
  if(!mother){
    const cap=patch(head,0,.115,-.026,.185,.134,.169,0x443127)
    if(age)cap.material.color.lerp(new T.Color(0xb8ada0),.47*age**1.78)
  }
  const updatePortrait=animatePortrait(material,face,mother,age)
  skinShader(material,null,years)
  // Root-relative palette. Normal poses have articulated joints. The
  // close-up has independent world targets for its knees and elbows.
  const inverse=new M(),offset=new M(),local=new M()
  const a=new V(),b=new V(),c=new V(),dir=new V(),down=new V(0,-1,0),q=new T.Quaternion(),s=new V()
  const place=(index,node,x,y,z,turn=0)=>{
    const m=matrices[index].multiplyMatrices(inverse,node.matrixWorld)
    if(turn)m.multiply(local.makeRotationZ(turn))
    return m.multiply(offset.makeTranslation(-x,-y,-z))
  }
  const link=(index,start,end,x,y,z,length,side)=>{
    dir.subVectors(end,start)
    const ratio=dir.length()/length
    q.setFromUnitVectors(down,dir.normalize())
    const m=matrices[index].compose(start,q,side?s.set(1.23,ratio,1.23):s.set(1.27,ratio,1.27))
    if(side)m.multiply(local.makeRotationZ(-side*Math.PI/2))
    return m.multiply(offset.makeTranslation(-x,-y,-z))
  }
  const qa=new T.Quaternion(),qb=new T.Quaternion(),sc=new V(),v=new V()
  const hinge=new V(),vert=new V(0,1,0)
  function crease(j,i,side){
    const upper=matrices[j],lower=matrices[j+1]
    upper.decompose(a,qa,s)
    lower.decompose(b,qb,sc)
    hinge.set(side*.48,1.358,0)
    a.copy(hinge).applyMatrix4(upper)
    b.copy(hinge).applyMatrix4(lower)
    matrices[17+i].compose(a.lerp(b,.5),qa.slerp(qb,.5),s.lerp(sc,.5))
      .multiply(offset.makeTranslation(-hinge.x,-hinge.y,0))
  }
  rig.fit=()=>{
    updatePortrait()
    root.updateWorldMatrix(true,true)
    inverse.copy(root.matrixWorld).invert()
    place(1,head,0,1.708,0)
    if(mother){
      // Bend around the nape. Gravity keeps the ends hanging when
      // looking down at the baby, or tipping forward to pick up a toy.
      const hair=matrices[16]
      matrices[1].decompose(a,qa,s)
      a.set(0,1.642,-.154).applyMatrix4(matrices[1])
      v.copy(vert).applyQuaternion(qa)
      qb.setFromUnitVectors(v,vert)
      q.identity().slerp(qb,.72).multiply(qa)
      hair.compose(a,q,s).multiply(offset.makeTranslation(0,-1.642,.154))
    }
    if(cradle){
      matrices[0].multiplyMatrices(inverse,rig.pivot.matrixWorld)
        .multiply(offset.makeTranslation(0,0,-.032)).multiply(local.makeRotationX(.195))
        .scale(s.setScalar(1.28)).multiply(offset.makeTranslation(0,-.82,0))
    }else place(0,actor.body,0,0,0)
    for(let i=0;i<2;i++){
      const side=i*2-1, j=2+5*i
      if(cradle){
        const {shoulder,joint,palm,bridge,cap}=rig.sleeves[i]
        if(cap)cap.quaternion.setFromUnitVectors(down,dir.subVectors(joint.position,shoulder).normalize())
        if(bridge)bridge.position.copy(joint.position)
        local.multiplyMatrices(inverse,palm.parent.matrixWorld)
        a.copy(shoulder).applyMatrix4(local)
        b.copy(joint.position).applyMatrix4(local)
        c.copy(palm.position).applyMatrix4(local)
        link(j,a,b,side*.215,1.358,0,.265,side)
        link(j+1,b,c,side*.48,1.358,0,.248,side)
        const {knee,foot}=rig.feet[i]
        a.set(side*.134,rig.pivot.position.y+.026,-.042)
        c.copy(foot.position);c.y+=.104
        link(j+2,a,knee.position,side*.106,.82,0,.365)
        link(j+3,knee.position,c,side*.106,.455,0,.396)
        matrices[j+4].multiplyMatrices(inverse,foot.matrixWorld).scale(s.setScalar(1.23))
          .multiply(offset.makeTranslation(-side*.106,.019,0))
      }else{
        const arm=actor.arms[i],leg=actor.legs[i]
        place(j,arm,side*.215,1.358,0,-side*Math.PI/2)
        place(j+1,arm.userData.fore,side*.48,1.358,0,-side*Math.PI/2)
        place(j+2,leg,side*.106,.82,0)
        place(j+3,leg.userData.knee,side*.106,.455,0)
        place(j+4,leg.userData.shoe,side*.106,.059,0)
      }
      crease(j,i,side)
      if(mother){
        matrices[12+i].copy(matrices[j+2])
        const hem=matrices[14+i].copy(matrices[12+i])
        // As she sits the fabric falls over the knees instead of
        // rotating out like a rigid extension of the upper legs.
        if(cradle){
          // Let the hem hang under the hips as the knees bend over the cot.
          local.makeScale(1.27,1.28,1.28)
          local.setPosition(0,rig.pivot.position.y-1.05,.029)
          for(let n=0;n<16;n++)hem.elements[n]=T.MathUtils.lerp(hem.elements[n],local.elements[n],.42)
        }else if(actor.motion.sit>.001){
          if(!bed){
            // A seated skirt rests on the cushion. Flatten the back of the
            // fold as the thigh rotates up, keeping the front over the knees.
            const load=T.MathUtils.smoothstep(actor.motion.sit,.41,.96)
            matrices[12+i].multiply(offset.makeTranslation(0,0,.043*load))
              .multiply(offset.makeScale(1,1,1-.361*load))
            // Compress the hidden back of the thigh against the seat. Leave
            // the knee pivot intact so the shin and shoe stay planted.
            matrices[j+2].multiply(offset.makeScale(1,1,1-.23*load))
          }
          local.copy(matrices[0]).multiply(offset.makeTranslation(0,.716,.374))
            .multiply(offset.makeScale(1.02,.77,.73)).multiply(offset.makeTranslation(0,-.409,0))
          for(let n=0;n<16;n++)hem.elements[n]=T.MathUtils.lerp(hem.elements[n],local.elements[n],actor.motion.sit)
        }else{
          // When squatting, drop the hem around the knees. Rotating
          // it with the thigh lifts the front and exposes the legs.
          const leg=actor.legs[i]
          a.set(0,0,0).applyMatrix4(leg.matrixWorld).applyMatrix4(inverse)
          b.set(0,0,0).applyMatrix4(leg.userData.knee.matrixWorld).applyMatrix4(inverse)
          const bend=T.MathUtils.smoothstep((b.z-a.z)/actor.s,.21,.338)
          if(bend){
            const size=actor.s
            local.makeScale(1.04*size,.83*size,1.18*size)
            local.setPosition(a.x-side*.106*size,a.y-.578*size,a.z+.50*(b.z-a.z))
            for(let n=0;n<16;n++)hem.elements[n]=T.MathUtils.lerp(hem.elements[n],local.elements[n],bend)
          }
        }
      }
    }
  }
}

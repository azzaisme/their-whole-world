// The opening has its own camera and focus plane. The character, sleeping
// baby and moving part of the glider all share the same physical pivot.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import infant from './vigil-infant.json'
import { fitParent } from './parents.js'

const V = T.Vector3, {sin, cos, PI} = Math
function bundle(){
  const bytes = str=>Uint8Array.from(atob(str),c=>c.charCodeAt(0))
  const p=new Int16Array(bytes(infant.positions).buffer)
  const indices=new Uint16Array(bytes(infant.faces).buffer)
  const color=bytes(infant.colors)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(Float32Array.from(p,x=>x/32768),3))
  g.setAttribute('color',new T.BufferAttribute(Float32Array.from(color,x=>(x/255)**2.2),3))
  g.setIndex(new T.BufferAttribute(indices,1))
  g.computeVertexNormals()
  const baby=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.94}))
  baby.castShadow=baby.receiveShadow=true
  baby.name='Sleeping baby'
  return baby
}

// A rounded back, two padded arms, a loose lumbar pillow and a piped seat.
// Round out the straight panels a little to give the stuffing a crown.
function upholstery(frame,chair,role){
  const linen=new T.MeshStandardMaterial({color:0xd2b79b,roughness:1})
  const welting=new T.MeshStandardMaterial({color:0x997860,roughness:1})
  const pillow=new T.MeshStandardMaterial({color:0xe7cbae,roughness:1})
  const wood=new T.MeshStandardMaterial({color:0x986540,roughness:.82})
  function pad(x,y,z,w,h,d,r,m=linen,pitch=0){
    const g=new RoundedBoxGeometry(w,h,d,4,r)
    const p=g.attributes.position
    for(let i=0;i<p.count;i++){
      const a=p.getX(i), b=p.getY(i), c=p.getZ(i)
      const q=Math.max(0,1-4*a*a/w/w)*Math.max(0,1-4*b*b/h/h)
      p.setZ(i,c+Math.sign(c)*q*.034)
    }
    g.computeVertexNormals()
    const o=new T.Mesh(g,m)
    o.position.set(x,y,z)
    o.rotation.x=pitch
    o.castShadow=o.receiveShadow=true
    frame.add(o)
    return o
  }
  function seam(parent,w,h,z,r){
    const points=[]
    for(let i=0;i<4;i++){
      const x=(w/2-r)*(i===0||i===3?1:-1)
      const y=(h/2-r)*(i<2?1:-1)
      for(let j=0;j<=8;j++){
        const a=(i+j/8)*PI/2
        points.push(new V(x+r*cos(a),y+r*sin(a),z))
      }
    }
    const line=new T.CatmullRomCurve3(points,true)
    parent.add(new T.Mesh(new T.TubeGeometry(line,104,.006,6,true),welting))
  }
  const shadow=linen.clone()
  shadow.color.setHex(0x99867a)
  const back=pad(0,1.12,-.303,.976,1.239,.214,.105,shadow,-.139)
  seam(back,.907,1.166,.071,.082)
  pad(0,.267,-.072,1.065,.341,.732,.092)
  const seat=pad(0,.434,.002,.822,.178,.587,.079)
  seat.name='Seat cushion'
  seam(seat,.748,.122,.266,.051)
  const cushion=pad(-.021,.817,-.126,.759,.435,.154,.073,pillow,-.187)
  cushion.rotation.z=.061
  seam(cushion,.712,.393,.061,.067)
  for(const side of [-1,1]){
    const arm=pad(side*.474,.59,-.05,.219,.697,.878,.109,linen,-.027)
    arm.rotation.z=-side*.026
    seam(arm,.176,.641,.401,.084)
    pad(side*.576,.469,.117,.035,.339,.469,.016,linen).rotation.x=.024
  }
  // The two pairs of shoes have different sole thicknesses.
  pad(0,role==='Father' ? .111 : .103,.549,.62,.092,.382,.045,shadow,.128).name='Footrest'
  const base=new T.Mesh(new T.CylinderGeometry(.437,.426,.114,36),wood)
  base.position.set(0,.079,0)
  chair.add(base)
}

// Downsample and integrate a soft disc in linear light. Blur the coverage
// along with the colour to keep a dark outline off the window.
function focusPass(map){
  const material=new T.ShaderMaterial({
    uniforms:{picture:{value:map},radius:{value:.0094}},
    vertexShader:`varying vec2 v;
      void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`uniform sampler2D picture;
      uniform float radius;
      varying vec2 v;
      void main(){
        vec4 total=vec4(0.);
        for(int i=0;i<19;i++){
          float a=float(i)*2.399963;
          vec2 offset=radius*sqrt(float(i)/18.)*vec2(cos(a),sin(a));
          total+=texture2DLodEXT(picture,v+offset,1.28);
        }
        total/=19.;
        // The sill catches cool light above the chair. Lower down,
        // the tabletop screens the parent’s knees from the flame.
        float spill=smoothstep(.11,.58,v.y)*smoothstep(.02,.74,v.x);
        vec3 light=mix(vec3(.24,.27,.35),vec3(1.38,1.28,1.18),spill);
        gl_FragColor=vec4(light*total.rgb/max(.0001,total.a),total.a);
        #include <colorspace_fragment>
        gl_FragColor.rgb*=total.a;
      }`,
    depthWrite:false,depthTest:false
  })
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),material)
  quad.frustumCulled=false
  return quad
}

export function makeVigil(role,adult,touch,expression){
  const scene=new T.Scene()
  const chair=new T.Group(), swing=new T.Group(), rest=new T.Group()
  scene.add(chair)
  chair.add(swing)
  swing.add(rest)
  swing.position.set(0,.31,0)
  rest.position.y=-.31
  chair.rotation.y=.66
  upholstery(rest,chair,role)
  const {root,body,legs,head}=adult
  root.rotation.set(0,0,0)
  rest.add(root)
  const shared=new Set()
  root.traverse(o=>{if(o.isMesh)shared.add(o.geometry)})
  fitParent(adult,role)
  adult.motion.sit=1
  const baby=bundle()
  root.add(baby)
  baby.scale.setScalar(.568)
  const cam=new T.OrthographicCamera(-.97,.97,.97,-.97,.1,9)
  cam.position.set(0,1.25,4.8)
  cam.lookAt(0,.99,0)
  const key=new T.PointLight(0xffb066,0,5)
  key.position.set(1.63,1.23,1.72)
  const rim=new T.DirectionalLight(0xa3c8fc,1.74)
  rim.position.set(2.3,1.4,-2.4)
  scene.add(key,rim,new T.HemisphereLight(0x8595c1,0x63302a,.37))
  const resolution=288
  const target=new T.WebGLRenderTarget(resolution,resolution,{minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true})
  const quad=focusPass(target.texture)
  const image=document.createElement('canvas')
  const ctx=image.getContext('2d')
  image.width=image.height=resolution
  let last=-Infinity,lastLight,frozen=false
  function animate(t,soften,light){
    // Load the cushion at the pelvis. The knees bend over its front edge.
    const phase=1.48*t+.162*sin(.59*t)
    const breath=sin(1.13*t)
    const roll=sin(phase)
    swing.rotation.x=.037*roll
    swing.position.z=.037*sin(phase-.23)
    swing.position.y=.31+.0027*roll*roll
    const bend=.054+.012*breath+.044*soften
    body.rotation.set(bend,-.043,.008*sin(phase-.48))
    const pelvis=new V(0,.629,.079)
    body.position.copy(pelvis).sub(new V(0,.82,0).applyQuaternion(body.quaternion))
    for(let i=0;i<2;i++){
      const leg=legs[i]
      leg.rotation.x=-1.534-bend
      leg.userData.knee.rotation.x=1.524
      leg.userData.shoe.rotation.x=.01
    }
    const tilt=.50+.038*sin(.71*t-.42)+.125*soften
    head.rotation.set(tilt,-.252+.041*cos(.53*t),.089+.036*sin(phase-.58),'YXZ')
    expression(head,.95,.55,.16,-.009,-.012)
    // The baby's head sits in the near elbow. Both hand targets follow
    // the blanket, so a slow breath cannot pull the wrists away.
    const sway=.018*sin(phase-.36)
    const lift=.006*breath+.007*sin(2*phase-.47)+.029*soften
    baby.rotation.set(.245,-.192,.04+.028*sin(phase-.18),'YXZ')
    baby.position.set(-.029+sway,.864+lift,.398-.012*soften)
    const cradled=(x,y,z)=>baby.localToWorld(new V(x,y,z))
    touch(adult,0,cradled(-.153,.172,.213),new V(-1,-1,-.17))
    touch(adult,1,cradled(.273,.022,.172),new V(.96,-.62,.21))
    root.userData.fit()
    key.intensity=light
  }
  function draw(R,t,settle,light,still){
    // This scene uses the existing WebGL context. Only redraw the small
    // defocused layer at film cadence. Keep the live wick at display rate.
    if(t>=last && t-last<1/30-.0001)return image
    if(still && light===lastLight && frozen)return image
    lastLight=light
    frozen=still
    last=t
    animate(still?0:t,still?0:settle,light)
    const viewport=R.getViewport(new T.Vector4())
    const clear=R.getClearColor(new T.Color()),alpha=R.getClearAlpha()
    const size=Math.min(image.width,R.domElement.width,R.domElement.height)
    R.setClearColor(0,0)
    R.setRenderTarget(target)
    R.render(scene,cam)
    R.setRenderTarget(null)
    R.setViewport(0,0,size/R.getPixelRatio(),size/R.getPixelRatio())
    R.render(quad,cam)
    ctx.clearRect(0,0,image.width,image.height)
    ctx.drawImage(R.domElement,0,R.domElement.height-size,size,size,0,0,image.width,image.height)
    R.setViewport(viewport)
    R.setClearColor(clear,alpha)
    // The menu itself fades to reveal the nursery. Never leave the
    // focus pass in the bottom corner of the gameplay canvas.
    R.clear()
    return image
  }
  function dispose(){
    const materials=new Set(),geometries=new Set()
    scene.traverseVisible(o=>{
      if(o.isMesh){
        if(!shared.has(o.geometry))geometries.add(o.geometry)
        materials.add(o.material)
        o.skeleton?.dispose()
      }
    })
    for(const m of materials)m.dispose()
    for(const g of geometries)g.dispose()
    quad.material.dispose()
    quad.geometry.dispose()
    target.dispose()
  }
  return {role,draw,dispose}
}

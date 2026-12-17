// The nursery and the next generation use the same face, cap and sleepsuit.
import * as T from 'three'
import { infantSkin, newbornPortrait } from './parents.js'
import { skinMaterial } from './skin.js'

const ivory=0xffe8c5, jade=0x91b9b1, trim=0x79a7a2
const {sin,cos,PI}=Math
function attach(owner,geometry,material,x=0,y=0,z=0){
  const part=new T.Mesh(geometry,material)
  part.position.set(x,y,z)
  part.receiveShadow=part.castShadow=true
  owner.add(part)
  return part
}

function cloth(colour){
  return new T.MeshStandardMaterial({color:colour,roughness:.93,flatShading:true})
}
function oval(owner,material,x,y,z,rx,ry,rz){
  const part=attach(owner,new T.SphereGeometry(1,12,8),material,x,y,z)
  part.scale.set(rx,ry,rz)
  return part
}

// Sections from hem to crown. Offset the centres to shape the heel,
// padded knees and the soft lean at the top of the hat.
function garment(owner,rows,colour,sides=16){
  const points=[],indices=[]
  for(let i=0;i<rows.length;i++){
    const [y,w,d,x=0,z=0]=rows[i]
    for(let j=0;j<sides;j++){
      const theta=2*PI*j/sides
      points.push(x+w*sin(theta),y,z+d*cos(theta))
      if(i){
        const a=(i-1)*sides+j,b=(i-1)*sides+(j+1)%sides
        indices.push(a,b,a+sides,b,b+sides,a+sides)
      }
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.setIndex(indices)
  g.computeVertexNormals()
  return attach(owner,g,cloth(colour))
}

export function babyPortrait(head){
  const expression=newbornPortrait(head)
  for(const side of [-1,1]){
    oval(head,skinMaterial(infantSkin,.59,true),.165*side,-.037,.012,.028,.038,.028)
    oval(head,skinMaterial(0xde8a77,.42,true),.181*side,-.037,.028,.011,.02,.011)
  }
  const cap=garment(head,[
    [.046,.148,.148],[.054,.18,.19],[.079,.183,.189],[.13,.164,.166,-.004],
    [.17,.131,.127,-.014],[.198,.09,.086,-.027,-.008],
    [.211,.046,.05,-.05,-.012],[.219,0,0,-.064,-.018],
  ],ivory,20)
  cap.rotation.z=-.055
  const edge=garment(head,[
    [.038,.166,.176],[.041,.183,.19],[.049,.189,.196],
    [.079,.187,.194],[.087,.182,.19],[.09,.168,.183],
  ],0xf4d6ac,28)
  edge.rotation.z=cap.rotation.z
  // Keep both wisps between the moving brows. Their roots tuck into
  // the cap, while the tips sit just proud of the curved forehead.
  garment(head,[
    [.014,0,0,-.033,.18],[.021,.009,.005,-.022,.18],
    [.031,.015,.006,-.012,.18],[.044,.016,.007,-.007,.177],
    [.054,.014,.006,0,.172],
  ],0x80503b,12)
  garment(head,[
    [.024,0,0,.009,.182],[.031,.007,.004,.015,.181],
    [.043,.011,.006,.02,.177],[.054,.011,.005,.021,.172],
  ],0x80503b,12)
  return expression
}

export function sleepsuit(child){
  const body=new T.Group()
  child.add(body)
  const seams=[
    [-.309,.048,.065],[-.269,.102,.115],[-.208,.136,.156],
    [-.15,.155,.186],[-.08,.171,.193],[0,.18,.198],[.074,.177,.199],
    [.134,.159,.19],[.17,.162,.181],[.222,.135,.155],[.277,.077,.112],[.296,0,0],
  ]
  const chest=garment(body,seams,jade,20)
  chest.rotation.z=-PI/2
  const collar=garment(body,[
    [-.305,.094,.097],[-.274,.112,.121],[-.257,.119,.13],[-.252,.115,.129],
  ],ivory)
  collar.rotation.z=-PI/2
  // Fit the placket and snaps to the same breathing surface as the fabric.
  const band=garment(body,seams.slice(2,9).map(([x,h])=>[x,.006,.019,-h]),trim,8)
  band.rotation.z=-PI/2
  const snap=cloth(ivory)
  for(const [x,h] of seams.slice(3,7)){
    oval(body,snap,x,h+.008,0,.012,.005,.012)
  }
  child.userData.blanket=body
  child.userData.legs=[]
  for(const side of [-1,1]){
    const leg=new T.Group()
    child.add(leg)
    leg.position.set(.162,0,side*.088)
    const thigh=garment(leg,[
      [-.075,.066,.059],[.01,.114,.095],[.077,.115,.1],
      [.116,.099,.091],[.154,.061,.057],[.17,0,0],
    ],jade,14)
    thigh.rotation.z=-PI/2
    const knee=new T.Group()
    leg.add(knee)
    knee.position.x=.085
    const shin=garment(knee,[
      [-.065,0,0],[-.034,.086,.082],[0,.107,.098],[.045,.105,.096],
      [.086,.088,.083],[.118,.076,.078],[.139,.06,.069],
    ],jade,14)
    shin.rotation.z=-PI/2
    const ankle=new T.Group()
    knee.add(ankle)
    ankle.position.x=.13
    const cuff=garment(knee,[
      [.095,.087,.086],[.103,.088,.088],[.137,.081,.085],[.15,.065,.076],
    ],ivory)
    cuff.rotation.z=-PI/2
    garment(ankle,[
      [-.119,0,0,.04],[-.11,.035,.053,.036],[-.075,.061,.079,.042],
      [-.01,.065,.087,.05],[.051,.055,.084,.056],[.093,.038,.067,.066],[.113,0,0,.066],
    ],jade,14)
    child.userData.legs.push({leg,knee,ankle,side})
  }
}

export function babySleeve(upper,elbow,length,fore){
  const fabric=cloth(jade)
  oval(upper,fabric,0,0,0,.065,.067,.062)
  garment(upper,[
    [0,.062,.061],[.035,.063,.06],[.075,.059,.055],[length,.051,.051],
  ],jade,14)
  oval(elbow,fabric,0,0,0,.052,.052,.052)
  garment(elbow,[
    [0,.051,.051],[.034,.053,.052],[.089,.048,.047],[.099,.05,.05],[fore,.043,.043],
  ],jade,14)
  garment(elbow,[
    [fore-.036,.047,.047],[fore-.032,.051,.051],[fore-.005,.05,.05],
    [fore+.002,.046,.046],[fore+.002,.025,.025],
  ],ivory,20)
}

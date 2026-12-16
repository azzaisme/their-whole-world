// The loose board lies between two seams of the nursery floor.
// All marks are in the room's coordinates, including the planted shoes.
import * as T from 'three'
const V=T.Vector3, up=new V(0,1,0)
export const looseBoard={left:-.775,right:.27,back:1,front:1.25,rise:.057}
export const warning=8.7, settleTime=12
const between=(t,a,b)=>T.MathUtils.smoothstep(t,a,b)
const arc=x=>Math.sin(Math.PI*x)

// A monotone cubic through the hip marks carries momentum through the
// planted foot, but comes to rest at the hesitation and the final look.
const hips=[
  // time, x, z, facing
  [3.25,-.217,-.184,2.67],
  [4.42,-.31,-.199,2.31],
  [5.09,-.372,-.031,1.58],
  [5.57,-.353,.095,1.03],
  [6.31,-.196,.269,.29],
  [6.8,-.207,.369,.022],
  [7.67,-.396,.581,.012],
  [8.94,-.431,.712,.095],
  [9.51,-.433,.708,.097],
  [10.46,-.46,.637,.008],
  [10.88,-.459,.64,.008],
  [11.56,-.369,.887,.053],
  [12.21,-.267,1.202,.105],
  [12.86,-.202,1.403,.154],
  [13.68,-.3,1.484,.285],
  [14.7,-.326,1.483,.828],
]
function slope(i,k){
  if(!i || i===hips.length-1)return 0
  const a=hips[i-1],b=hips[i],c=hips[i+1]
  const l=(b[k]-a[k])/(b[0]-a[0]),r=(c[k]-b[k])/(c[0]-b[0])
  return l*r>0 ? 2*l*r/(l+r) : 0
}
function weight(t){
  const i=hips.findIndex(p=>p[0]>=t)
  if(i<1)return (i===0?hips[0]:hips[hips.length-1]).slice(1)
  const a=hips[i-1],b=hips[i],d=b[0]-a[0],v=(t-a[0])/d
  return [1,2,3].map(k=>T.MathUtils.lerp(a[k],b[k],v*v*(3-2*v))+
    v*(1-v)*d*((1-v)*slope(i-1,k)-v*slope(i,k)))
}

// The first toe almost lands. Draw it back, fold the knee, then
// reach past the board. The other heel can lift only as weight moves.
function shoe(side,t,toe){
  const f=(a,b)=>between(t,a,b)
  let x=-.217-side*.154,z=-.167-side*.073,y=0,yaw=2.67-side*.09,pitch=0
  function stride(from,to,tx,tz,heading,lift,bow=0){
    const q=f(from,to),s=arc(q)
    x+=(tx-x)*q+bow*s
    z+=(tz-z)*q
    yaw+=(heading-yaw)*q
    y+=lift*s
    pitch+=s*(.18-.33*q)
  }
  if(side<0){
    stride(4.33,5.36,-.441,.144,.58,.119,.058)
    stride(6.44,7.57,-.477,.655,-.08,.107,-.045)
    const heel=.48*f(11.42,12.19)*(1-f(12.19,12.82))
    stride(12.2,13.61,-.47,1.542,.584,.25,-.042)
    // Rotate up around the ball of the foot before the toe comes off.
    pitch+=heel
    y+=toe*Math.sin(heel)
    const roll=toe*(1-Math.cos(heel))
    x+=roll*Math.sin(yaw)
    z+=roll*Math.cos(yaw)
  }else{
    stride(5.45,6.37,-.123,.328,.044,.115,.129)
    const approach=f(8.01,9.06),catchFoot=f(9.41,10.56),over=f(10.88,12.17)
    const hover=approach*(1-over),tuck=catchFoot*(1-over)
    x+=-.048*approach+.007*tuck+.011*over
    const stop=looseBoard.back-.194
    z+=(stop-z)*approach-.143*tuck+(looseBoard.front+.165-stop)*over
    y+=.099*hover+.102*arc(approach)+.216*tuck+.094*arc(over)
    pitch+=.173*hover-.38*tuck-.104*arc(over)
    yaw+=.14*approach+.15*tuck+.503*over
  }
  // Step off the woven rug onto the lower bare floor, one foot at a time.
  y+=.023*(1-(side<0?f(6.44,7.57):f(8.01,9.06)))
  return {x,y,z,yaw,pitch}
}
export function departure(t,toe){
  const f=(a,b)=>between(t,a,b)
  const [x,z,yaw]=weight(t)
  const leave=f(2.72,4.54),watch=f(8.62,9.58)*(1-f(12.66,13.98))
  const listen=f(12.95,14.85),relief=f(15.53,16.95)
  const balance=f(8.24,10.38)*(1-f(11.37,12.71))
  const arms=arc(f(4.5,6.22))-.73*arc(f(6.22,7.66))+.57*arc(f(7.66,9.3))
  const feet=[shoe(-1,t,toe),shoe(1,t,toe)]
  let height=1.14-.026*arc(f(4.21,5.6))-.029*arc(f(5.61,6.46))-.024*arc(f(6.49,7.64))
    -.023*watch-.052*arc(f(11.09,12.87))-.016*relief
  // Respect each leg's reach, including the long step over the plank.
  for(const [i,p] of feet.entries()){
    const hip=new V((2*i-1)*.134,0,-.042).applyAxisAngle(up,yaw)
    const span=(x+hip.x-p.x)**2+(z+hip.z-p.z)**2
    height=Math.min(height,.104+p.y-.026+Math.sqrt(Math.max(0,1.074**2-span)))
  }
  return {t,x,z,yaw,height,feet,leave,watch,listen,relief,balance,arms}
}

export function placeShoe(root,leg,step){
  const {foot,side,shadow}=leg
  if(shadow.parent!==root)root.add(shadow)
  const p=step.feet[side<0?0:1]
  foot.position.copy(root.worldToLocal(new V(p.x,p.y,p.z)))
  foot.rotation.set(p.pitch,p.yaw-step.yaw,0,'YXZ')
  // The contact shadow stays on the wood as the shoe lifts.
  shadow.position.copy(foot.position)
  shadow.position.y=.032
  shadow.position.z+=.062*Math.cos(p.yaw-step.yaw)
  shadow.position.x+=.062*Math.sin(p.yaw-step.yaw)
  shadow.rotation.set(-Math.PI/2,p.yaw-step.yaw,0,'YXZ')
  shadow.material.opacity=.81/(1+10*Math.max(0,p.y-.023))
}

export function releaseRail(arm,step){
  const {palm,side}=arm
  const {t,balance,arms,listen,watch,relief}=step
  const release=between(t-(side<0?.45:0),2.1,3.92)
  if(!release)return 0
  const float=arc(release)
  // Lift the fingers clear of the lip before the elbows drop. Keep the
  // arms soft at the sides, opening for balance as the knee comes up.
  const wrist=new V(
    side*(.39+.1*float+(.19+.047*side)*balance+.049*watch),
    1.074+.034*arms*side+.232*balance+(.048-.026*side)*listen-.047*relief,
    .208+.158*arms*side+.121*watch-.112*balance*side+.062*listen)
  palm.position.lerp(wrist,release)
  palm.position.y+=.258*float
  palm.position.z-=.102*float
  const rest=new T.Quaternion().setFromEuler(new T.Euler(1.42-.27*watch,.05*side,side*1.31,'XYZ'))
  palm.quaternion.slerp(rest,release)
  palm.userData.digits.forEach((finger,j)=>{
    finger.userData.bend(T.MathUtils.lerp(j?.24+.056*j:.19,.39+.083*j-.22*balance,release))
  })
  return release
}

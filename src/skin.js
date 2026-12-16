// A single-pass skin model for WebGL 2. The physical material keeps its
// GGX surface response. Within each light's shadow, distance and cone
// attenuation, redistribute some diffuse energy below the terminator and
// transmit backlight according to local optical thickness.
import * as T from 'three'

const diffusion = `
vec3 tissue(vec3 n, vec3 l, vec3 v, float thickness) {
  float nl=dot(n,l);
  // Longer mean free path for red. Normalize the wrapped lobes so the
  // integrated energy stays constant as the light moves across a face.
  vec3 spread=vec3(.46,.235,.134);
  vec3 wrap=max(vec3(0.),nl+spread)/((1.+spread)*(1.+spread));
  vec3 diffusion=.55*(wrap-max(nl,0.));
  // Approximate the longer path at grazing angles with the local normal.
  float path=thickness/(.37+.63*abs(nl));
  vec3 transmission=exp(-path*vec3(1.31,2.87,4.22));
  float forward=pow(max(dot(-l,v),0.),3.);
  return diffusion+transmission*max(-nl,0.)*(.21+.65*forward);
}
`
const call='RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );'
const lights=T.ShaderChunk.lights_fragment_begin.replaceAll(call,call+`
  if (skinFactor>0. && directLight.visible) {
    reflectedLight.directDiffuse += skinFactor * directLight.color *
      BRDF_Lambert(material.diffuseColor) *
      tissue(geometryNormal,directLight.direction,geometryViewDir,opticalDepth);
  }`)

// The rig mixes fabrics and skin on one surface. Separate body parts
// (e.g. fingertips) use their own uniform thickness rather than a mask.
export function skinShader(material,thickness,years=25){
  const mixed=thickness===null
  const previous=material.onBeforeCompile
  material.customProgramCacheKey=()=>mixed?'portrait-skin-v1':'skin-v1'
  material.onBeforeCompile=function(shader,renderer){
    previous.call(this,shader,renderer)
    shader.uniforms.skinDepth={value:thickness??0}
    shader.uniforms.skinAge={value:T.MathUtils.clamp((years-25)/30,0,1)}
    if(mixed){
      shader.vertexShader='attribute float tissueDepth; varying float vDepth;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>','#include <begin_vertex>\n vDepth=tissueDepth;')
    }
    const mask=mixed?'step(.01,vDepth)*(1.-inkMask)':'1.'
    shader.fragmentShader=diffusion+'\nuniform float skinDepth,skinAge;\n'+
      (mixed?'varying float vDepth;\n':'')+shader.fragmentShader
        .replace('#include <roughnessmap_fragment>',`
          #include <roughnessmap_fragment>
          float opticalDepth=${mixed?'vDepth':'skinDepth'};
          float skinFactor=${mask};
          float sheen=smoothstep(.2,2.,opticalDepth);
          roughnessFactor=mix(roughnessFactor,.57+.089*skinAge+.064*sheen,skinFactor);`)
        .replace('#include <lights_fragment_begin>',lights)
  }
  return material
}
export function skinMaterial(color,depth,flat=false,years=25){
  return skinShader(new T.MeshStandardMaterial({color,roughness:.86,flatShading:flat}),depth,years)
}

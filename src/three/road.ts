import * as T from 'three';
import { wet, time } from './profile';
export function pavement(s: T.WebGLProgramParametersWithUniforms) {
  s.uniforms.wetness = wet;
  s.uniforms.tick = time;
  s.vertexShader =
    'varying vec2 siteXZ;\n' +
    s.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
 siteXZ=(modelMatrix*vec4(position,1.)).xz;`,
    );
  s.fragmentShader =
    'varying vec2 siteXZ;uniform float wetness,tick;\n' +
    s.fragmentShader
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
 vec2 p=mat2(.984,.178,-.178,.984)*siteXZ;
 float patches=sin(p.x*2.3+p.y*.67)+sin(p.y*3.1+p.x*1.6)*.4+sin(p.x*7.9-p.y*.48)*.28;
 float water=wetness*smoothstep(-.33,1.23,patches);
 float tire=1.-smoothstep(.07,.28,abs(abs(abs(p.x)-1.4)-.76));
 diffuseColor.rgb*=1.-.33*wetness-.14*tire-.09*water;
 roughnessFactor=mix(clamp(roughnessFactor+.18-.11*tire,.53,.95),.115,clamp(.36*wetness+.7*water,0.,1.));`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
 float radius=length(fract(p*2.5)-.5);
 vec3 upView=normalize(mat3(viewMatrix)*vec3(0.,1.,0.));
 normal=normalize(mix(normal,upView,.48+.5*water)+vec3(.021*water*sin(48.*radius-tick*10.),0.,0.));`,
      );
}
export interface Motion {
  velocity: number;
  accel: number;
  distance: number;
  steer: number;
}

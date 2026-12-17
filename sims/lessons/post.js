// Post chain shared by the lesson films (from oak-film): mix + ACES grade, then painterly Kuwahara.
export const POST_VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
// 1: mix the two shots, tone map (ACES), grade, to sRGB
export const MIX_FRAG = /* glsl */ `
uniform sampler2D tA, tB; uniform float uMix, uExpA, uExpB, uFade; uniform vec3 uTintA, uTintB;
varying vec2 vUv;
vec3 aces(vec3 x){ return clamp((x*(2.51*x + 0.03))/(x*(2.43*x + 0.59) + 0.14), 0.0, 1.0); }
vec3 srgb(vec3 c){ return mix(c*12.92, 1.055*pow(c, vec3(1.0/2.4)) - 0.055, step(0.0031308, c)); }
void main(){
  vec3 a = aces(texture2D(tA, vUv).rgb*uExpA)*uTintA;
  vec3 b = uMix > 0.0 ? aces(texture2D(tB, vUv).rgb*uExpB)*uTintB : a;
  vec3 c = mix(a, b, uMix);
  gl_FragColor = vec4(srgb(c)*uFade, 1.0);
}`;
// 2: painterly Kuwahara (4 sectors), paper grain, vignette
export const PAINT_FRAG = /* glsl */ `
uniform sampler2D tDiffuse; uniform vec2 uRes; uniform float uT;
varying vec2 vUv;
float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)))*43758.5453); }
void main(){
  vec2 px = 1.0/uRes;
  vec3 m0 = vec3(0.0), m1 = vec3(0.0), m2 = vec3(0.0), m3 = vec3(0.0);
  vec3 s0 = vec3(0.0), s1 = vec3(0.0), s2 = vec3(0.0), s3 = vec3(0.0);
  for (int j = 0; j <= 2; j++) for (int i = 0; i <= 2; i++){
    vec3 a = texture2D(tDiffuse, vUv + vec2(-i, -j)*px).rgb; m0 += a; s0 += a*a;
    vec3 b = texture2D(tDiffuse, vUv + vec2( i, -j)*px).rgb; m1 += b; s1 += b*b;
    vec3 c = texture2D(tDiffuse, vUv + vec2(-i,  j)*px).rgb; m2 += c; s2 += c*c;
    vec3 e = texture2D(tDiffuse, vUv + vec2( i,  j)*px).rgb; m3 += e; s3 += e*e;
  }
  m0 /= 9.0; m1 /= 9.0; m2 /= 9.0; m3 /= 9.0;
  vec3 v0 = abs(s0/9.0 - m0*m0), v1 = abs(s1/9.0 - m1*m1), v2 = abs(s2/9.0 - m2*m2), v3 = abs(s3/9.0 - m3*m3);
  float a0 = v0.r + v0.g + v0.b, a1 = v1.r + v1.g + v1.b, a2 = v2.r + v2.g + v2.b, a3 = v3.r + v3.g + v3.b;
  vec3 col = m0; float best = a0;
  if (a1 < best){ best = a1; col = m1; }
  if (a2 < best){ best = a2; col = m2; }
  if (a3 < best){ best = a3; col = m3; }
  // canvas tooth: a static paper grain, not animated noise
  float g = h(floor(vUv*uRes*0.5)) - 0.5;
  col += g*0.018;
  vec2 q = vUv - 0.5; col *= 1.0 - dot(q, q)*0.85;
  gl_FragColor = vec4(col, 1.0);
}`;


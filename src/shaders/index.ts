/** Shader sources, kept as strings so there is no extra file-loading step. */

/**
 * Ground for the merge board and arsenal pedestal: a soft radial vignette
 * over a warm parchment tint, with a subtle dither against banding.
 */
export const groundVert = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const groundFrag = /* glsl */ `
  uniform vec3 uInner;
  uniform vec3 uOuter;
  uniform float uRadius;
  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }

  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float d = length(p);
    float ring = smoothstep(uRadius, uRadius * 0.2, d);
    vec3 col = mix(uOuter, uInner, ring);
    // soft concentric rune rings
    float r1 = abs(sin(d * 22.0)) * 0.04 * smoothstep(0.95, 0.55, d);
    col += r1;
    // dither to kill banding on gradients
    col += (hash(gl_FragCoord.xy) - 0.5) / 255.0;
    gl_FragColor = vec4(col, 1.0);
  }
`;

/**
 * Sky dome for the opening shot: a vertical gradient with a drifting
 * cloud band, no neon, just a pale morning over the kingdom.
 */
export const skyVert = /* glsl */ `
  varying vec3 vPos;
  void main() {
    vPos = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const skyFrag = /* glsl */ `
  uniform vec3 uTop;
  uniform vec3 uBottom;
  uniform float uTime;
  varying vec3 vPos;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
               mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
  }

  void main() {
    vec3 dir = normalize(vPos);
    float h = clamp(dir.y * 0.5 + 0.5, 0.0, 1.0);
    vec3 col = mix(uBottom, uTop, smoothstep(0.35, 0.85, h));
    // slow cloud band
    vec2 cp = vec2(atan(dir.z, dir.x) * 2.2, dir.y * 3.0) + uTime * 0.01;
    float n = noise(cp * 2.0) * 0.5 + noise(cp * 5.0) * 0.25;
    float band = smoothstep(0.45, 0.75, h) * smoothstep(0.95, 0.7, h);
    col = mix(col, vec3(0.98, 0.96, 0.92), n * band * 0.5);
    gl_FragColor = vec4(col, 1.0);
  }
`;

/**
 * Water for the four worlds: simple sine ripples with a mist blend.
 */
export const waterVert = /* glsl */ `
  uniform float uTime;
  varying vec2 vUv;
  varying float vWave;
  void main() {
    vUv = uv;
    vec3 p = position;
    float w = sin(p.x * 1.4 + uTime * 1.2) * 0.05 + cos(p.y * 1.9 + uTime * 0.9) * 0.04;
    p.z += w;
    vWave = w;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

export const waterFrag = /* glsl */ `
  uniform vec3 uShallow;
  uniform vec3 uDeep;
  uniform float uOpacity;
  varying vec2 vUv;
  varying float vWave;
  void main() {
    float k = clamp(vUv.y + vWave * 2.0, 0.0, 1.0);
    vec3 col = mix(uDeep, uShallow, k);
    float edge = smoothstep(0.0, 0.12, vUv.x) * smoothstep(1.0, 0.88, vUv.x);
    gl_FragColor = vec4(col, uOpacity * edge);
  }
`;

/**
 * Ember glow for the Emberlands: rising sparks, deterministic from uTime.
 */
export const emberVert = /* glsl */ `
  uniform float uTime;
  uniform float uSize;
  attribute float aSeed;
  varying float vLife;
  void main() {
    vec3 p = position;
    float life = fract(uTime * 0.18 + aSeed);
    vLife = life;
    p.y += life * 3.2;
    p.x += sin(aSeed * 40.0 + uTime * 0.8) * 0.25 * life;
    p.z += cos(aSeed * 31.0 + uTime * 0.6) * 0.25 * life;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = uSize * (1.0 - life) * (18.0 / -mv.z);
    gl_Position = projectionMatrix * mv;
  }
`;

export const emberFrag = /* glsl */ `
  uniform vec3 uColor;
  varying float vLife;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c);
    if (d > 0.5) discard;
    float a = smoothstep(0.5, 0.0, d) * (1.0 - vLife) * 0.9;
    gl_FragColor = vec4(uColor, a);
  }
`;

/** Rising motes used in the forest and shadow regions. */
export const moteVert = /* glsl */ `
  uniform float uTime;
  uniform float uSize;
  attribute float aSeed;
  varying float vFade;
  void main() {
    vec3 p = position;
    float life = fract(uTime * 0.08 + aSeed);
    vFade = sin(life * 3.14159);
    p.y += life * 4.0;
    p.x += sin(aSeed * 17.0 + uTime * 0.3) * 0.5;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = uSize * vFade * (16.0 / -mv.z);
    gl_Position = projectionMatrix * mv;
  }
`;

export const moteFrag = /* glsl */ `
  uniform vec3 uColor;
  varying float vFade;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c);
    if (d > 0.5) discard;
    gl_FragColor = vec4(uColor, smoothstep(0.5, 0.0, d) * vFade * 0.8);
  }
`;

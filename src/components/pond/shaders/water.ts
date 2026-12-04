import { STONES } from "../scene";

export const GLSL_HEADER = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
`;

export const VERT_FULLSCREEN = `#version 300 es
out vec2 v_uv;
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  v_uv = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

export const GLSL_NOISE = `
float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + vec3(33.33));
  return fract((p3.x + p3.y) * p3.z);
}
vec2 hash22(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  p3 += dot(p3, p3.yzx + vec3(33.33));
  return fract((p3.xx + p3.yz) * p3.zy);
}
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 w = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash12(i), hash12(i + vec2(1, 0)), w.x),
             mix(hash12(i + vec2(0, 1)), hash12(i + vec2(1, 1)), w.x), w.y);
}
vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute(vec4 x) { return mod289(((x * 34.0) + 10.0) * x); }
vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }
float snoiseGrad(vec3 v, out vec3 grad) {
  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;
  i = mod289(i);
  vec4 p = permute(permute(permute(i.z + vec4(0.0, i1.z, i2.z, 1.0)) + i.y + vec4(0.0, i1.y, i2.y, 1.0)) + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 0.142857142857;
  vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);
  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0) * 2.0 + 1.0;
  vec4 s1 = floor(b1) * 2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(vec4(0.5) - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
  vec4 m2 = m * m;
  vec4 m4 = m2 * m2;
  vec4 pdotx = vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3));
  vec4 temp = m2 * m * pdotx;
  grad = -8.0 * (temp.x * x0 + temp.y * x1 + temp.z * x2 + temp.w * x3);
  grad += m4.x * p0 + m4.y * p1 + m4.z * p2 + m4.w * p3;
  grad *= 105.0;
  return 105.0 * dot(m4, pdotx);
}
float snoise(vec3 v) { vec3 g; return snoiseGrad(v, g); }
`;

export const FRAG_RIPPLE = `${GLSL_HEADER}
in vec2 v_uv;
uniform sampler2D u_state;
uniform vec2 u_size;
uniform float u_dt;
uniform float u_stiffness;
uniform vec2 u_damping;
uniform float u_smoothing;
uniform int u_dropCount;
uniform vec4 u_drops[32];
uniform int u_splashCount;
uniform vec4 u_splashes[32];
uniform int u_pushCount;
uniform vec4 u_pushes[16];
out vec4 o;
vec4 at(ivec2 c, ivec2 mx) { return texelFetch(u_state, clamp(c, ivec2(0), mx), 0); }
void main() {
  ivec2 c = ivec2(gl_FragCoord.xy);
  ivec2 mx = textureSize(u_state, 0) - 1;
  vec4 st = texelFetch(u_state, c, 0);
  vec4 sum4 = at(c + ivec2(0, 1), mx) + at(c - ivec2(0, 1), mx) + at(c + ivec2(1, 0), mx) + at(c - ivec2(1, 0), mx);
  vec4 sumD = at(c + ivec2(1, 1), mx) + at(c + ivec2(-1, 1), mx) + at(c + ivec2(1, -1), mx) + at(c + ivec2(-1, -1), mx);
  vec2 lap = (4.0 * sum4.rb + sumD.rb - 20.0 * st.rb) / 6.0;
  vec2 p = vec2(v_uv.x, 1.0 - v_uv.y) * u_size;
  vec2 vel = (st.ga + u_stiffness * u_dt * lap) * u_damping;
  for (int i = 0; i < u_pushCount; i++) {
    float r = length(p - u_pushes[i].xy) / u_pushes[i].z;
    if (r < 1.0) vel.y += u_pushes[i].w * u_dt * (0.5 + 0.5 * cos(3.14159265 * r));
  }
  vec2 h = st.rb + u_dt * vel + u_smoothing * lap;
  float edge = min(min(p.x, u_size.x - p.x), min(p.y, u_size.y - p.y));
  float absorb = mix(0.94, 1.0, smoothstep(0.0, 36.0, edge));
  h *= absorb;
  vel *= absorb;
  for (int i = 0; i < u_dropCount; i++) {
    float r = length(p - u_drops[i].xy) / u_drops[i].z;
    if (r < 1.0) h.x += u_drops[i].w * (0.5 + 0.5 * cos(3.14159265 * r));
  }
  for (int i = 0; i < u_splashCount; i++) {
    float r = length(p - u_splashes[i].xy) / u_splashes[i].z;
    if (r < 1.0) h.y += u_splashes[i].w * (0.5 + 0.5 * cos(3.14159265 * r));
  }
  o = vec4(clamp(h.x, -4.0, 4.0), vel.x, clamp(h.y, -6.0, 6.0), vel.y);
}`;

export const FRAG_SURFACE = `${GLSL_HEADER}${GLSL_NOISE}
in vec2 v_uv;
uniform sampler2D u_state;
uniform vec2 u_size;
uniform float u_time;
uniform float u_scale;
uniform vec2 u_fine;
uniform vec2 u_big;
out vec4 o;
void main() {
  ivec2 c = ivec2(gl_FragCoord.xy);
  ivec2 ts = textureSize(u_state, 0);
  ivec2 mx = ts - 1;
  vec2 texel = u_size / vec2(ts);
  vec4 h = texelFetch(u_state, c, 0);
  vec4 hr = texelFetch(u_state, clamp(c + ivec2(1, 0), ivec2(0), mx), 0);
  vec4 hl = texelFetch(u_state, clamp(c - ivec2(1, 0), ivec2(0), mx), 0);
  vec4 hu = texelFetch(u_state, clamp(c + ivec2(0, 1), ivec2(0), mx), 0);
  vec4 hd = texelFetch(u_state, clamp(c - ivec2(0, 1), ivec2(0), mx), 0);
  vec2 fineSlope = vec2((hr.r - hl.r) / (2.0 * texel.x), (hd.r - hu.r) / (2.0 * texel.y));
  vec2 bigSlope = vec2((hr.b - hl.b) / (2.0 * texel.x), (hd.b - hu.b) / (2.0 * texel.y));
  vec2 bigBend = bigSlope / (1.0 + length(bigSlope) * 1.5);
  vec4 lap = (hr + hl + hu + hd - 4.0 * h) / (texel.x * texel.y);

  vec2 p = vec2(v_uv.x, 1.0 - v_uv.y) * u_size;
  const float angle = 0.7;
  const float aniso = 1.06;
  float ca = cos(angle), sa = sin(angle);
  mat2 M = mat2(ca * u_scale * aniso, -sa * u_scale / aniso, sa * u_scale * aniso, ca * u_scale / aniso);
  vec2 q = M * p;
  float t = u_time;
  vec3 g;
  float swell = snoiseGrad(vec3(q + vec2(t * 0.05, t * 0.032), t * 0.3), g);
  vec2 slope = g.xy;
  swell += 0.42 * snoiseGrad(vec3(q * 1.97 + vec2(-t * 0.045, t * 0.07) + 11.3, t * 0.42), g);
  slope += 0.42 * 1.97 * g.xy;
  swell += 0.15 * snoiseGrad(vec3(q * 4.1 + vec2(t * 0.09, -t * 0.06) - 7.1, t * 0.6), g);
  slope += 0.15 * 4.1 * g.xy;
  slope = transpose(M) * slope;
  o = vec4(swell + h.r * u_fine.x + h.b * u_big.x, slope + fineSlope * u_fine.x * u_fine.y + bigBend * u_big.x * u_big.y, lap.r * u_fine.x + lap.b * u_big.x);
}`;

export const VERT_CAUSTIC = `#version 300 es
precision highp float;
precision highp sampler2D;
in vec2 a_pos;
uniform sampler2D u_surface;
uniform vec2 u_size;
uniform float u_depth;
out vec2 v_old;
out vec2 v_new;
void main() {
  vec4 s = texture(u_surface, vec2(a_pos.x / u_size.x, 1.0 - a_pos.y / u_size.y));
  vec2 np = a_pos + u_depth * s.yz;
  v_old = a_pos;
  v_new = np;
  gl_Position = vec4(np.x / u_size.x * 2.0 - 1.0, 1.0 - np.y / u_size.y * 2.0, 0.0, 1.0);
}`;

export const FRAG_CAUSTIC = `${GLSL_HEADER}
in vec2 v_old;
in vec2 v_new;
out vec4 o;
void main() {
  vec2 ox = dFdx(v_old), oy = dFdy(v_old);
  vec2 nx = dFdx(v_new), ny = dFdy(v_new);
  float oldArea = abs(ox.x * oy.y - ox.y * oy.x);
  float newArea = abs(nx.x * ny.y - nx.y * ny.x);
  float I = min(oldArea / max(newArea, 1e-6), 30.0);
  o = vec4(I, I, I, 1.0);
}`;

export const FRAG_BLUR = `${GLSL_HEADER}
in vec2 v_uv;
uniform sampler2D u_tex;
uniform vec2 u_dir;
out vec4 o;
void main() {
  vec4 s = texture(u_tex, v_uv) * 0.2270270270;
  s += texture(u_tex, v_uv + u_dir * 1.3846153846) * 0.3162162162;
  s += texture(u_tex, v_uv - u_dir * 1.3846153846) * 0.3162162162;
  s += texture(u_tex, v_uv + u_dir * 3.2307692308) * 0.0702702703;
  s += texture(u_tex, v_uv - u_dir * 3.2307692308) * 0.0702702703;
  o = s;
}`;

export const FRAG_FLOOR = `${GLSL_HEADER}${GLSL_NOISE}
in vec2 v_uv;
uniform vec2 u_size;
uniform float u_unit;
uniform float u_pixel;
uniform vec4 u_stones[${STONES.length}];
uniform vec4 u_stoneSize[${STONES.length}];
uniform int u_pass;
uniform float u_heightScale;
uniform float u_day;
out vec4 o;

const int STONE_COUNT = ${STONES.length};
const vec2 SUN_DIR = vec2(-0.7914, -0.6115);
const float SUN_SLANT = 0.8;
const vec3 SUN = vec3(-0.4943, -0.3819, 0.7809);

vec3 voronoi(vec2 x) {
  vec2 n = floor(x), f = fract(x);
  float f1 = 8.0, f2 = 8.0;
  vec2 id = vec2(0.0);
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 g = vec2(float(i), float(j));
    vec2 r = g + hash22(n + g) - f;
    float d = dot(r, r);
    if (d < f1) { f2 = f1; f1 = d; id = n + g; }
    else if (d < f2) { f2 = d; }
  }
  return vec3(sqrt(f1), sqrt(f2), hash12(id * 7.13));
}

vec2 stoneLocal(vec2 p, int i) {
  vec2 d = p - u_stones[i].xy;
  float a = u_stones[i].z;
  return vec2(cos(a) * d.x + sin(a) * d.y, -sin(a) * d.x + cos(a) * d.y) / u_stoneSize[i].xy;
}

float stoneReach(int i) { return max(u_stoneSize[i].x, u_stoneSize[i].y) * 1.3; }

float stoneRadius(vec2 q, float seed) {
  float t = atan(q.y, q.x + 1e-6);
  float wander = 1.0
    + 0.05 * cos(t + seed * 41.0)
    + 0.07 * cos(2.0 * t + seed * 73.0)
    + 0.045 * cos(3.0 * t + seed * 29.0)
    + 0.025 * cos(4.0 * t + seed * 97.0)
    + 0.012 * cos(6.0 * t + seed * 53.0);
  return length(q) / wander;
}

float stoneDome(vec2 p, int i, out float rho) {
  vec2 q = stoneLocal(p, i);
  float seed = u_stones[i].w;
  rho = stoneRadius(q, seed);
  if (rho >= 1.0) return 0.0;
  vec2 tilt = vec2(cos(seed * 61.0), sin(seed * 61.0)) * 0.2;
  return u_stoneSize[i].z * pow(1.0 - rho * rho, 0.7) * (1.0 + dot(q, tilt));
}

float bedHeight(vec2 p, int skip) {
  float h = 0.0;
  float rho;
  for (int i = 0; i < STONE_COUNT; i++) {
    if (i == skip || distance(p, u_stones[i].xy) > stoneReach(i)) continue;
    h = max(h, stoneDome(p, i, rho));
  }
  return h;
}

float sunlight(vec2 p, float h0, int skip) {
  float blocked = -1.0;
  for (int k = 1; k <= 20; k++) {
    float d = float(k) * 1.4 * u_unit;
    blocked = max(blocked, (bedHeight(p + SUN_DIR * d, skip) - h0 - d / SUN_SLANT) / d);
  }
  return 1.0 - smoothstep(-0.4, 0.4, blocked);
}

float crevice(vec2 p) {
  float ao = 1.0;
  float rho;
  for (int i = 0; i < STONE_COUNT; i++) {
    if (distance(p, u_stones[i].xy) > stoneReach(i) + 30.0 * u_unit) continue;
    stoneDome(p, i, rho);
    float gap = max(rho - 1.0, 0.0) * (u_stoneSize[i].x + u_stoneSize[i].y) * 0.5;
    ao *= 1.0 - 0.35 * exp(-gap / (0.5 * u_stoneSize[i].z + u_unit));
  }
  return ao;
}

float stoneSurface(vec2 p, int i) {
  vec2 sp = p / u_unit + u_stones[i].w * 97.0;
  float rho;
  return stoneDome(p, i, rho) * (1.0 + 0.08 * snoise(vec3(sp * 0.04, 1.7)) + 0.025 * snoise(vec3(sp * 0.13, 5.3)));
}

vec3 stoneColor(vec2 p, vec3 n, int i, vec3 sand) {
  float seed = u_stones[i].w;
  float kind = u_stoneSize[i].w;
  vec2 sp = p / u_unit + seed * 97.0;
  vec3 c = kind < 0.5
    ? mix(vec3(0.22, 0.27, 0.33), vec3(0.42, 0.46, 0.44), u_day)
    : kind < 1.5
      ? mix(vec3(0.28, 0.25, 0.35), vec3(0.54, 0.52, 0.39), u_day)
      : mix(vec3(0.15, 0.20, 0.25), vec3(0.26, 0.3, 0.29), u_day);
  float patches = snoise(vec3(sp * 0.035, seed * 5.0)) * 0.6 + snoise(vec3(sp * 0.08, seed * 9.0)) * 0.3 + snoise(vec3(sp * 0.2, seed * 3.0)) * 0.12;
  float tint = snoise(vec3(sp * 0.05, seed * 13.0));
  c *= (1.0 + 0.16 * patches) * vec3(1.0 + 0.05 * tint, 1.0, 1.0 - 0.05 * tint);
  if (kind > 0.5 && kind < 1.5) {
    c = mix(c, mix(vec3(0.32, 0.24, 0.42), vec3(0.4, 0.35, 0.24), u_day), smoothstep(0.2, 0.7, snoise(vec3(sp * 0.06, seed * 17.0))) * 0.35);
  } else {
    float vein = abs(snoise(vec3(sp * vec2(0.03, 0.012), seed * 31.0)));
    c = mix(c, mix(vec3(0.42, 0.48, 0.58), vec3(0.58, 0.62, 0.58), u_day), (1.0 - smoothstep(0.02, 0.06, vein)) * 0.25);
  }
  c *= 0.96 + 0.08 * vnoise(p * 1.3);
  vec3 g = voronoi(p / 1.6 + seed * 131.0);
  c *= 1.0 - 0.2 * step(0.93, g.z) * smoothstep(0.35, 0.05, g.x);
  float film = smoothstep(0.0, 0.7, snoise(vec3(sp * 0.045, seed * 23.0))) * smoothstep(0.5, 0.9, n.z);
  c = mix(c, mix(vec3(0.18, 0.30, 0.34), vec3(0.3, 0.36, 0.22), u_day), film * mix(0.22, 0.2, u_day));
  float silt = smoothstep(0.85, 0.98, n.z) * smoothstep(0.35, 0.8, vnoise(sp * 0.09 + 3.0) * 0.7 + vnoise(p * 0.8) * 0.3);
  return mix(c, sand, silt * 0.25);
}

void main() {
  vec2 p = vec2(v_uv.x, 1.0 - v_uv.y) * u_size;
  int top = -1;
  float topRho = 2.0;
  float topH = 0.0;
  bool near = false;
  for (int i = 0; i < STONE_COUNT; i++) {
    float reach = distance(p, u_stones[i].xy);
    if (reach > stoneReach(i) + 32.0 * u_unit) continue;
    near = true;
    if (reach > stoneReach(i)) continue;
    float rho;
    float h = stoneDome(p, i, rho);
    if (rho < 1.05 && (top < 0 || h > topH)) { top = i; topRho = rho; topH = h; }
  }
  if (u_pass == 1) {
    o = vec4(topH / u_heightScale, 0.0, 0.0, 1.0);
    return;
  }

  float big = snoise(vec3(p * 0.0032, 1.3)) * 0.6 + snoise(vec3(p * 0.0075, 7.7)) * 0.3 + snoise(vec3(p * 0.02, 2.2)) * 0.15;
  float blot = snoise(vec3(p * 0.06, 4.4)) * 0.5 + snoise(vec3(p * 0.13, 8.1)) * 0.3;
  vec3 v = voronoi(p / 3.2);
  float pebble = mix(1.0, 0.9 + 0.2 * v.z, smoothstep(0.02, 0.25, v.y - v.x));
  float grain = vnoise(p * 2.3) * 0.6 + hash12(gl_FragCoord.xy) * 0.4;
  vec3 sand = mix(vec3(0.18, 0.28, 0.32), vec3(0.47, 0.59, 0.53), u_day);
  vec3 silt = mix(vec3(0.09, 0.15, 0.19), vec3(0.3, 0.42, 0.38), u_day);
  vec3 c = mix(silt, sand, smoothstep(-0.55, 0.55, big));
  c *= 0.93 + 0.1 * blot;
  c *= pebble;
  c *= 0.92 + 0.16 * grain;
  vec3 sandGrain = voronoi(p / 1.4 + 57.0);
  float grains = mix(0.82, 1.12, smoothstep(0.05, 0.95, sandGrain.z)) * mix(0.72, 1.0, smoothstep(0.0, 0.3, sandGrain.y - sandGrain.x));
  grains = mix(grains, 1.35, step(0.94, sandGrain.z) * 0.5);
  c *= mix(1.0, grains, 0.5);

  vec3 col = c;
  float sun = 1.0;
  if (near) {
    col *= crevice(p);
    sun = sunlight(p, 0.0, -1);
  }
  if (top >= 0) {
    float e = 0.5;
    vec2 g = vec2(
      stoneSurface(p + vec2(e, 0.0), top) - stoneSurface(p - vec2(e, 0.0), top),
      stoneSurface(p + vec2(0.0, e), top) - stoneSurface(p - vec2(0.0, e), top)
    ) / (2.0 * e);
    g /= max(1.0, length(g) / 3.0);
    vec3 n = normalize(vec3(-g, 1.0));
    float lambert = mix(max(dot(n, SUN), 0.0) / SUN.z, n.z, 0.2);
    float stoneSun = lambert * sunlight(p, topH, top);
    float ao = mix(0.6, 1.0, smoothstep(1.0, 0.5, topRho));
    vec3 stone = stoneColor(p, n, top, c) * ao;
    float lip = (vnoise(p * 0.5 / u_unit + u_stones[top].w * 9.0) - 0.5) * 1.6 * u_unit;
    float edge = (topRho - 1.0) * (u_stoneSize[top].x + u_stoneSize[top].y) * 0.5 + lip;
    float cover = 1.0 - smoothstep(-0.75 * u_pixel, 0.75 * u_pixel, edge);
    col = mix(col, stone, cover);
    sun = mix(sun, stoneSun, cover);
  }
  o = vec4(col, clamp(sun / 1.5, 0.0, 1.0));
}`;

export const VERT_SEAWEED = `#version 300 es
precision highp float;
in vec2 a_pos;
in vec3 a_leaf;
uniform vec2 u_size;
out vec3 v_leaf;
void main() {
  v_leaf = a_leaf;
  gl_Position = vec4(a_pos.x / u_size.x * 2.0 - 1.0, 1.0 - a_pos.y / u_size.y * 2.0, 0.0, 1.0);
}`;

export const FRAG_SEAWEED = `${GLSL_HEADER}${GLSL_NOISE}
in vec3 v_leaf;
uniform float u_day;
out vec4 o;
void main() {
  float t = v_leaf.x;
  float side = v_leaf.y;
  float seed = v_leaf.z;
  vec3 root = mix(vec3(0.03, 0.09, 0.11), vec3(0.05, 0.15, 0.08), u_day);
  vec3 tip = mix(vec3(0.11, 0.25, 0.27), vec3(0.2, 0.32, 0.12), u_day);
  vec3 c = mix(root, tip, smoothstep(0.05, 1.0, t));
  c *= 0.85 + 0.3 * hash12(vec2(seed * 91.0, 3.7));
  // Midrib: a violet sheen at night, a sunlit highlight by day.
  vec3 ribNight = mix(c, vec3(0.38, 0.30, 0.52), exp(-pow(side / 0.22, 2.0)) * 0.28 * t);
  vec3 ribDay = mix(c, c * 1.4, exp(-pow(side / 0.2, 2.0)) * 0.35);
  c = mix(ribNight, ribDay, u_day);
  c *= 0.92 + 0.08 * sin(side * 14.0 + seed * 20.0);
  float a = (1.0 - smoothstep(0.7, 1.0, abs(side))) * mix(0.97, 0.8, t);
  o = vec4(c * a, a);
}`;

export const FRAG_SCENE = `${GLSL_HEADER}${GLSL_NOISE}
in vec2 v_uv;
uniform sampler2D u_floor;
uniform sampler2D u_floorDay;
uniform sampler2D u_surface;
uniform sampler2D u_caustic;
uniform sampler2D u_shadow;
uniform sampler2D u_top;
uniform sampler2D u_plants;
uniform sampler2D u_relief;
uniform float u_heightScale;
uniform vec2 u_size;
uniform float u_time;
uniform vec3 u_ambient;
uniform vec3 u_sun;
uniform float u_viewRefraction;
uniform float u_dispersion;
uniform float u_ringContrast;
uniform float u_exposure;
uniform float u_day;
out vec4 o;
vec2 uvOf(vec2 p) { return vec2(p.x / u_size.x, 1.0 - p.y / u_size.y); }
vec3 aces(vec3 x) {
  return clamp((x * (2.51 * x + vec3(0.03))) / (x * (2.43 * x + vec3(0.59)) + vec3(0.14)), 0.0, 1.0);
}
void main() {
  vec2 p = vec2(v_uv.x, 1.0 - v_uv.y) * u_size;
  vec4 S = texture(u_surface, v_uv);
  vec2 pf = p - S.yz * u_viewRefraction;
  // The bed is baked once per size for night and for day; blend the two.
  vec4 bed = mix(texture(u_floor, uvOf(pf)), texture(u_floorDay, uvOf(pf)), u_day);
  vec3 albedo = pow(bed.rgb, vec3(2.2));
  float sunlit = bed.a * 1.5;
  vec2 pl = pf + vec2(0.6331, 0.4892) * texture(u_relief, uvOf(pf)).r * u_heightScale;
  vec4 plant = texture(u_plants, uvOf(pf));
  albedo = mix(albedo, pow(plant.rgb / max(plant.a, 1e-3), vec3(2.2)), plant.a);

  vec2 split = S.yz * (u_dispersion * mix(1.45, 1.0, u_day));
  vec3 C = vec3(
    texture(u_caustic, uvOf(pl + split)).r,
    texture(u_caustic, uvOf(pl)).g,
    texture(u_caustic, uvOf(pl - split)).b
  );
  C = pow(max(C, 0.0), vec3(mix(1.55, 1.5, u_day))) * mix(0.85, 0.8, u_day);
  C *= exp(mix(1.25, 1.2, u_day) * tanh(-u_ringContrast * S.w / 1.2));

  // Moonlit palette: the site's dark-mode lilac (#cea2fd) drifting into a cool
  // moon blue (#9fb8ff), with soft gold (#ffd08a) glints where the wave runs warm.
  float bioWave = 0.5 + 0.5 * snoise(vec3(pl / u_size * 2.1, u_time * 0.11));
  vec3 lilac = vec3(0.808, 0.635, 0.992);
  vec3 moonBlue = vec3(0.624, 0.722, 1.0);
  vec3 gold = vec3(1.0, 0.816, 0.541);
  vec3 moonTeal = vec3(0.20, 0.58, 0.68);

  // Chromatic caustic tinting: gold on the R-shifted edge, moonlit teal centre,
  // lilac and moon blue on the B-shifted edge.
  vec3 cool = mix(lilac, moonBlue, smoothstep(0.15, 0.85, bioWave));
  vec3 causticTint = mix(cool, gold, smoothstep(0.4, 0.9, bioWave) * 0.65);
  vec3 bioCaustic = vec3(
    C.r * mix(0.65, 1.15, bioWave),
    C.g * 0.58,
    C.b * mix(1.25, 0.75, bioWave)
  ) * mix(moonTeal, causticTint, 0.78);

  // By day the caustics are plain sunlight; at night, the tinted glow above.
  vec3 caustic = mix(bioCaustic, C, u_day);
  float night = 1.0 - u_day;

  float shadow = texture(u_shadow, uvOf(pl)).a * 0.92;
  vec3 light = u_ambient * (1.0 - mix(0.65, 0.62, u_day) * shadow) + u_sun * caustic * sunlit * (1.0 - 0.95 * shadow);
  vec3 col = albedo * light;

  // Direct subtle bioluminescent glow on focussed caustic filaments & ripple crests
  float filament = pow(max(0.0, dot(C, vec3(0.333)) - 0.18), 1.35);
  col += filament * mix(lilac * 0.42, gold * 0.19, bioWave) * sunlit * (1.0 - 0.92 * shadow) * 0.055 * night;

  // Subtle moonlit surface specular shimmer on water ripples
  float slopeMag = length(S.yz);
  float shimmer = smoothstep(0.08, 0.45, slopeMag) * 0.035;
  col += shimmer * mix(mix(lilac, moonBlue, 0.4), gold, clamp(S.y * 2.5 + 0.5, 0.0, 1.0) * 0.5) * night;

  col = pow(aces(col * u_exposure), vec3(1.0 / 2.2));

  // Composite the floating layer (lily pads, water lilies, frogs, droplets).
  vec4 topLayer = texture(u_top, v_uv);
  col = col * (1.0 - topLayer.a) + topLayer.rgb;

  col += vec3((hash12(gl_FragCoord.xy + fract(u_time * 7.13) * 311.0) - 0.5) * mix(0.022, 0.024, u_day));
  o = vec4(col, 1.0);
}`;

export const FRAG_POST = `${GLSL_HEADER}${GLSL_NOISE}
in vec2 v_uv;
uniform sampler2D u_scene;
uniform vec2 u_size;
uniform float u_unit;
uniform float u_feather;
uniform float u_grain;
uniform float u_grainSize;
uniform float u_grainFrame;
out vec4 o;
float grainAt(vec2 x) {
  return (vnoise(x) * 0.65 + vnoise(x * 2.03 + 19.7) * 0.35 - 0.5) * 2.0;
}
void main() {
  vec2 p = vec2(v_uv.x, 1.0 - v_uv.y) * u_size;
  vec2 halfSize = u_size * 0.5;
  float corner = u_feather * 1.8;
  vec2 q = abs(p - halfSize) - (halfSize - corner);
  float inside = corner - length(max(q, 0.0)) - min(max(q.x, q.y), 0.0);
  vec2 wp = p / u_unit;
  float wander = snoise(vec3(wp * 0.007, 3.1)) * 0.65 + snoise(vec3(wp * 0.018, 8.3)) * 0.35;
  inside -= clamp(wander * 0.5 + 0.5, 0.0, 1.0) * u_feather * 0.25;

  vec3 col = texture(u_scene, v_uv).rgb;
  vec2 gp = gl_FragCoord.xy / u_grainSize + hash22(vec2(u_grainFrame, 7.0)) * 512.0;
  vec3 grain = grainAt(gp) * 0.8 + vec3(grainAt(gp + 41.3), grainAt(gp + 83.1), grainAt(gp + 127.9)) * 0.2;
  float luma = dot(col, vec3(0.299, 0.587, 0.114));
  col = max(col + grain * u_grain * mix(0.55, 1.0, 4.0 * luma * (1.0 - luma)), 0.0);

  float alpha = pow(smoothstep(0.0, 1.0, clamp(inside / u_feather, 0.0, 1.0)), 1.3);
  o = vec4(col * alpha, alpha);
}`;

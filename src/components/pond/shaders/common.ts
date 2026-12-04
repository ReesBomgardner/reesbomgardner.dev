import { POND_LIGHT } from "../scene";

const [SX, SY, SZ] = POND_LIGHT.sun;

export const VERT_OBJECT = `#version 300 es
in vec2 a_corner;
uniform vec2 u_size;
uniform vec2 u_center;
uniform vec2 u_rot;
uniform float u_scale;
uniform vec4 u_bounds;
out vec2 v_local;
void main() {
  vec2 local = mix(u_bounds.xy, u_bounds.zw, a_corner * 0.5 + 0.5);
  v_local = local;
  vec2 w = u_center + vec2(u_rot.x * local.x - u_rot.y * local.y, u_rot.y * local.x + u_rot.x * local.y) * u_scale;
  gl_Position = vec4(w.x / u_size.x * 2.0 - 1.0, 1.0 - w.y / u_size.y * 2.0, 0.0, 1.0);
}`;

export const GLSL_OBJECT_COMMON = `
const float PI = 3.14159265;
const vec3 SUN_W = vec3(${SX}, ${SY}, ${SZ});

uniform vec2 u_rot;
uniform float u_exposure;
uniform float u_day;

// Key light: dim, cool moonlight at night (so the pads, flowers and frogs sit
// in the dark water rather than glowing above it), warm sunlight by day.
#define KEY (mix(vec3(0.88, 0.92, 1.04) * 0.72, vec3(1.0, 0.955, 0.84) * 1.04, u_day))

vec3 toWorld(vec3 v) { return vec3(u_rot.x * v.x - u_rot.y * v.y, u_rot.y * v.x + u_rot.x * v.y, v.z); }

float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}
float smax(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(a, b, h) + k * h * (1.0 - h);
}

vec3 voronoi2(vec2 x) {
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

/** Irregular blotches: returns 0..1 coverage. */
float blotches(vec2 x, float seed, float density, float rMin, float rMax, float aa) {
  x += 0.28 * vec2(snoise(vec3(x * 0.55, seed)), snoise(vec3(x * 0.55 + 7.3, seed + 3.1)));
  vec2 n = floor(x), f = fract(x);
  float m = 0.0;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 g = vec2(float(i), float(j));
    vec2 id = n + g + seed * 17.0;
    float present = step(hash12(id * 1.31 + 4.7), density);
    float r = mix(rMin, rMax, hash12(id * 2.17));
    vec2 c = g + 0.2 + 0.6 * hash22(id) - f;
    m = max(m, present * (1.0 - smoothstep(r - aa, r + aa, length(c))));
  }
  return m;
}

/**
 * The sky seen in reflections. Night: indigo zenith, violet horizon, a faint
 * gold rim. Day: soft blue zenith, hazy horizon, a band of green from the banks.
 */
vec3 skyEnv(vec3 r, float rough) {
  float up = clamp(r.z, -0.2, 1.0);
  float zen = smoothstep(0.0, 0.85, up);
  float low = 1.0 - smoothstep(0.0, 0.55, up);
  vec2 warmDir = normalize(vec2(0.62, 0.78));
  float w = max(dot(normalize(r.xy + 1e-5), warmDir), 0.0);
  vec3 night = mix(vec3(0.20, 0.15, 0.30), vec3(0.055, 0.06, 0.13), zen);
  night += vec3(0.62, 0.48, 0.28) * pow(w, 3.0) * low * 0.4;
  vec3 day = mix(vec3(0.40, 0.44, 0.42), vec3(0.17, 0.27, 0.40), zen);
  day += vec3(0.10, 0.20, 0.06) * pow(w, 2.0) * low * 0.8;
  vec3 c = mix(night, day, u_day);
  float s = max(dot(r, normalize(SUN_W)), 0.0);
  // Soft halo around the key light (the sharp highlight comes from GGX).
  c += mix(vec3(0.9, 0.9, 1.0), vec3(1.0, 0.97, 0.88), u_day) * smoothstep(mix(0.97, 0.6, rough), 1.0, s) * mix(2.2, 0.25, rough);
  return c;
}

float ggx(float nh, float a) {
  float a2 = a * a;
  float d = nh * nh * (a2 - 1.0) + 1.0;
  return a2 / (PI * d * d);
}

/**
 * Lights an opaque surface. n is in object space (rotation about z only),
 * L is the key light in object space, nW the world normal for reflections.
 */
vec3 shadeSurface(vec3 albedo, float rough, float f0, float wrap, vec3 sss, vec3 n, vec3 L, float shadow, float ao, float specOcc) {
  vec3 V = vec3(0.0, 0.0, 1.0);
  vec3 nW = toWorld(n);
  float ndl = dot(n, L);
  float diff = max((ndl + wrap) / ((1.0 + wrap) * (1.0 + wrap)), 0.0);
  vec3 col = albedo * KEY * diff * shadow;
  float up = nW.z * 0.5 + 0.5;
  vec3 amb = mix(
    mix(vec3(0.028, 0.04, 0.034), vec3(0.11, 0.105, 0.19), up),
    mix(vec3(0.045, 0.065, 0.045), vec3(0.17, 0.21, 0.25), up),
    u_day
  );
  col += albedo * amb * ao;
  col += sss * KEY * (0.55 + 0.45 * (1.0 - abs(ndl))) * mix(0.3, 1.0, shadow) * ao;

  float a = max(rough * rough, 0.0035);
  vec3 H = normalize(L + V);
  float nh = max(dot(n, H), 0.0);
  float nv = max(n.z, 1e-3);
  float nl = max(ndl, 0.0);
  float k = a * 0.5 + 0.0001;
  float G = 1.0 / ((nv * (1.0 - k) + k) * (nl * (1.0 - k) + k));
  float F = f0 + (1.0 - f0) * pow(1.0 - max(dot(L, H), 0.0), 5.0);
  col += KEY * ggx(nh, a) * F * G * 0.25 * nl * shadow * specOcc;

  vec3 R = reflect(-V, nW);
  float Fv = f0 + (max(1.0 - rough, f0) - f0) * pow(1.0 - nv, 5.0);
  col += skyEnv(R, rough) * Fv * ao * specOcc;
  return col;
}

vec3 acesTone(vec3 x) {
  return clamp((x * (2.51 * x + vec3(0.03))) / (x * (2.43 * x + vec3(0.59)) + vec3(0.14)), 0.0, 1.0);
}
vec3 toDisplay(vec3 c) { return pow(acesTone(c * u_exposure), vec3(1.0 / 2.2)); }
`;

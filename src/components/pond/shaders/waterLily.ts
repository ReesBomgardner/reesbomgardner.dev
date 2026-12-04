import { GLSL_OBJECT_COMMON } from "./common";
import { GLSL_HEADER, GLSL_NOISE } from "./water";

export const FRAG_WATER_LILY = `${GLSL_HEADER}${GLSL_NOISE}${GLSL_OBJECT_COMMON}
in vec2 v_local;
uniform int u_mode;
uniform vec2 u_shadowDir;
uniform float u_shadowBase;
uniform float u_px;
uniform vec3 u_light;
uniform float u_seed;
uniform float u_open;
uniform vec3 u_base;
uniform vec3 u_tip;
uniform vec3 u_heart;
uniform vec3 u_sepal;
out vec4 o;

struct Hit { float h; float sd; float s; float v; float whorl; float id; };

void whorlParams(int k, out float N, out float len, out float wid, out float el, out float z0, out float r0, out float off) {
  if (k == 0)      { N = 4.0; len = 0.9;  wid = 0.27; el = 0.05; z0 = 0.0;   r0 = 0.05;  off = 0.4; }
  else if (k == 1) { N = 8.0; len = 1.0;  wid = 0.235; el = 0.15; z0 = 0.012; r0 = 0.06;  off = 0.0; }
  else if (k == 2) { N = 8.0; len = 0.88; wid = 0.225; el = 0.36; z0 = 0.035; r0 = 0.07;  off = 0.393; }
  else if (k == 3) { N = 7.0; len = 0.7;  wid = 0.2;   el = 0.66; z0 = 0.07;  r0 = 0.12;  off = 0.15; }
  else             { N = 6.0; len = 0.48; wid = 0.17;  el = 0.98; z0 = 0.1;   r0 = 0.17;  off = 0.62; }
}

void petals(vec2 p, inout Hit best) {
  float th = atan(p.y, p.x);
  for (int k = 0; k < 5; k++) {
    float N, len, wid, el, z0, r0, off;
    whorlParams(k, N, len, wid, el, z0, r0, off);
    el = min(el * mix(1.9, 1.0, u_open), 1.35);
    off += u_seed * 6.2831;
    float stepA = 6.2831853 / N;
    float i0 = floor((th - off) / stepA);
    for (int j = 0; j < 2; j++) {
      float idx = i0 + float(j);
      float idw = mod(idx, N);
      vec2 hid = vec2(idw + float(k) * 13.0, u_seed * 91.0);
      float ang = off + idx * stepA + (hash12(hid) - 0.5) * 0.2 * stepA;
      float L = len * (0.9 + 0.18 * hash12(hid + 5.1));
      vec2 dir = vec2(cos(ang), sin(ang));
      float along = dot(p, dir);
      float lat = dir.x * p.y - dir.y * p.x;
      float lp = L * cos(el);
      float s = (along - r0) / lp;
      float sc = clamp(s, 0.0, 1.0);
      float w = wid * L * pow(sin(PI * pow(sc, 0.58)), 0.7) + 0.003;
      float sd = max(abs(lat) - w, max(-s, s - 1.0) * lp * 0.5);
      float vv = lat / w;
      float z = z0 + sc * L * sin(el) + 0.34 * w * vv * vv + 0.035 * sc * sc * sc * L;
      if (sd < 0.0 && z > best.h) {
        best = Hit(z, sd, sc, vv, float(k), idw);
      }
      best.sd = min(best.sd, sd);
    }
  }
}

Hit flower(vec2 p) {
  Hit best = Hit(-1.0, 1e3, 0.0, 0.0, -1.0, 0.0);
  petals(p, best);
  float r = length(p);
  const float rIn = 0.08;
  const float rOut = 0.28;
  if (r < rOut) {
    float th = atan(p.y, p.x);
    // Stamens: two staggered rings of filaments rising from the outer edge
    // and curling inwards, anthers on their upper ends.
    float zc = -1.0;
    float stamen = 0.0;
    float anther = 0.0;
    for (int ring = 0; ring < 2; ring++) {
      float N = ring == 0 ? 54.0 : 47.0;
      float a = th / 6.2831853 * N + float(ring) * 0.5 + u_seed * 7.0;
      float fi = floor(a);
      float rnd = hash12(vec2(fi + float(ring) * 101.0, u_seed * 13.0));
      float inner = rIn + (ring == 0 ? 0.0 : 0.035) + rnd * 0.02;
      float t = clamp((rOut - r) / (rOut - inner), 0.0, 1.0);
      float d = abs(fract(a) - 0.5) * 6.2831853 / N * r;
      float w = mix(0.0085, 0.006, t) * (0.8 + 0.4 * rnd);
      // Below pixel size the filaments melt into a soft, fuzzy ring.
      float cover = 1.0 - smoothstep(w - u_px, w + u_px, d);
      if (r > inner - 0.01 && cover > 0.0) {
        float z = 0.1 + 0.11 * pow(t, 0.8) + 0.014 * rnd - float(ring) * 0.014;
        z += sqrt(max(w * w - d * d, 0.0)) * 0.9 * cover + (1.0 - cover) * 0.004;
        if (z > zc) {
          zc = z;
          stamen = rnd;
          anther = smoothstep(0.6, 0.9, t);
        }
      }
    }
    // Stigma: shallow bowl with radiating ridges and a central knob.
    if (r < rIn + 0.01) {
      float rays = pow(abs(cos(th * 8.0 + u_seed * 3.0)), 6.0);
      float z = 0.155 - 0.02 * (1.0 - r / rIn) + 0.006 * rays + 0.02 * exp(-r * r / 0.0004);
      if (z > zc) { zc = z; stamen = -1.0; anther = rays; }
    }
    if (zc > best.h) best = Hit(zc, r - rOut, anther, stamen, 9.0, 0.0);
    best.sd = min(best.sd, r - rOut);
  }
  return best;
}

float heightAt(vec2 p) { return flower(p).h; }

void main() {
  vec2 p = v_local;
  if (u_mode == 1) {
    vec2 q = p - u_shadowDir * u_shadowBase;
    Hit h = flower(q);
    q = p - u_shadowDir * (u_shadowBase + max(h.h, 0.0));
    h = flower(q);
    o = vec4(0.0, 0.0, 0.0, clamp(0.5 - h.sd / (1.5 * u_px), 0.0, 1.0) * 0.9);
    return;
  }

  Hit hit = flower(p);
  float alpha = clamp(0.5 - hit.sd / (1.2 * u_px), 0.0, 1.0);
  if (alpha <= 0.003 || hit.h < -0.5) discard;

  float e = max(u_px * 1.25, 0.003);
  float hx = heightAt(p + vec2(e, 0.0));
  float hy = heightAt(p + vec2(0.0, e));
  vec3 n = normalize(vec3(-(hx - hit.h) / e, -(hy - hit.h) / e, 1.0));
  vec3 L = normalize(u_light);
  vec3 P = vec3(p, hit.h);

  vec3 albedo;
  float sssAmt;
  float rough;
  if (hit.whorl > 8.0) {
    if (hit.v < -0.5) {
      // Stigma disc.
      albedo = u_heart * vec3(1.0, 0.72, 0.3) * (0.75 + 0.35 * hit.s);
    } else {
      // Filament: deep gold at the base, pale anther at the tip, the outer
      // stamens blushed with the petal colour.
      albedo = mix(u_heart * vec3(0.95, 0.7, 0.35), u_heart * vec3(1.08, 1.05, 0.8) + 0.04, hit.s);
      albedo = mix(albedo, u_tip, (1.0 - hit.s) * 0.35 * step(0.5, hit.v));
      albedo *= 0.85 + 0.3 * hit.v;
    }
    sssAmt = 0.35;
    rough = 0.6;
  } else {
    float s = hit.s;
    float tipMix = pow(smoothstep(0.02, 0.92, s), 0.85) * mix(1.0, 0.75, hit.whorl / 4.0);
    albedo = mix(u_base, u_tip, tipMix);
    // Petals blush a touch deeper along the margins.
    albedo = mix(albedo, u_tip, smoothstep(0.55, 1.0, abs(hit.v)) * 0.25 * s);
    if (hit.whorl < 0.5) {
      // Sepals: pale inner face washed green towards tip and margins.
      albedo = mix(albedo * 0.85, u_sepal, smoothstep(0.35, 1.0, s) * 0.7 + smoothstep(0.6, 1.0, abs(hit.v)) * 0.4);
    }
    // Fine longitudinal veins and a faint midrib.
    float veins = 0.5 + 0.5 * cos(hit.v * PI * 7.0 + snoise(vec3(hit.v * 3.0, s * 4.0, hit.id + u_seed * 9.0)));
    albedo *= 0.94 + 0.06 * veins;
    albedo *= 1.0 - 0.06 * exp(-hit.v * hit.v * 30.0);
    albedo *= 0.96 + 0.08 * hash12(vec2(hit.id, hit.whorl + u_seed * 3.0));
    sssAmt = 0.7;
    rough = 0.48;
  }

  // Self-shadowing between petals.
  float sh = 1.0;
  float t = 0.005 * (1.0 + 0.4 * hash12(gl_FragCoord.xy));
  for (int i = 0; i < 12; i++) {
    vec3 q = P + n * 0.003 + L * t;
    sh = min(sh, clamp(0.5 + (q.z - heightAt(q.xy)) / (1.1 * t), 0.0, 1.0));
    t *= 1.45;
  }
  sh = sh * sh * (3.0 - 2.0 * sh);
  float ao = 0.0;
  for (int i = 0; i < 4; i++) {
    float a = float(i) * 1.5708 + 0.4;
    ao += clamp((heightAt(p + vec2(cos(a), sin(a)) * 0.05) - hit.h) / 0.07, 0.0, 1.0);
  }
  ao = 1.0 - ao * 0.16;

  // Thin petals transmit light, so shadowed parts still glow softly.
  vec3 sss = albedo * sssAmt * mix(0.55, 0.3, sh);
  vec3 col = shadeSurface(albedo, rough, 0.03, 0.45, sss, n, L, sh, ao, 0.7);
  o = vec4(toDisplay(col) * alpha, alpha);
}`;

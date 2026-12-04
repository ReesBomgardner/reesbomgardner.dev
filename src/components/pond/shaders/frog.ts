import { MAX_FROG_GROUPS, MAX_FROG_PRIMS } from "../frogRig";
import { GLSL_OBJECT_COMMON } from "./common";
import { GLSL_HEADER, GLSL_NOISE } from "./water";

export const FRAG_FROG = `${GLSL_HEADER}${GLSL_NOISE}${GLSL_OBJECT_COMMON}
in vec2 v_local;
layout(std140) uniform FrogRig {
  vec4 u_prims[${MAX_FROG_PRIMS * 4}];
  vec4 u_groups[${MAX_FROG_GROUPS + 1}];
};
uniform int u_groupCount;
uniform int u_mode;
uniform vec2 u_shadowDir;
uniform float u_shadowBase;
uniform float u_px;
uniform vec3 u_light;
uniform vec4 u_eyes[2];
uniform float u_blink;
uniform int u_pattern;
uniform int u_eyeType;
uniform vec3 u_pal[8];
uniform float u_rough;
uniform float u_granules;
uniform float u_seed;
out vec4 o;

struct Surf { float h; float sd; vec4 mat; vec4 attr; float crease; };

float sdTri(vec2 p, vec2 p0, vec2 p1, vec2 p2) {
  vec2 e0 = p1 - p0, e1 = p2 - p1, e2 = p0 - p2;
  vec2 v0 = p - p0, v1 = p - p1, v2 = p - p2;
  vec2 pq0 = v0 - e0 * clamp(dot(v0, e0) / dot(e0, e0), 0.0, 1.0);
  vec2 pq1 = v1 - e1 * clamp(dot(v1, e1) / dot(e1, e1), 0.0, 1.0);
  vec2 pq2 = v2 - e2 * clamp(dot(v2, e2) / dot(e2, e2), 0.0, 1.0);
  float s = sign(e0.x * e2.y - e0.y * e2.x);
  vec2 d = min(min(vec2(dot(pq0, pq0), s * (v0.x * e0.y - v0.y * e0.x)),
                   vec2(dot(pq1, pq1), s * (v1.x * e1.y - v1.y * e1.x))),
                   vec2(dot(pq2, pq2), s * (v2.x * e2.y - v2.y * e2.x)));
  return -sqrt(d.x) * sign(d.y);
}

// Height of one primitive's upper surface at p. Outside its footprint the
// value keeps falling ("skirt") so smooth unions form natural fillets.
float evalPrim(int i, vec2 p, out float sd, out vec4 attr) {
  vec4 A = u_prims[i * 4];
  vec4 B = u_prims[i * 4 + 1];
  vec4 C = u_prims[i * 4 + 2];
  vec4 D = u_prims[i * 4 + 3];
  float h;
  if (C.x < 0.5) {
    vec2 ab = B.xy - A.xy;
    float l2 = max(dot(ab, ab), 1e-7);
    float t = clamp(dot(p - A.xy, ab) / l2, 0.0, 1.0);
    vec3 c = mix(A.xyz, B.xyz, t);
    float r = mix(A.w, B.w, t) * (1.0 + D.x * sin(PI * t));
    vec2 dv = p - c.xy;
    float d = length(dv);
    sd = d - r;
    h = sd < 0.0 ? c.z + sqrt(max(r * r - d * d, 0.0)) * C.w : c.z - sd * 3.0;
    float side = ab.x * dv.y - ab.y * dv.x;
    attr = vec4(t * sqrt(l2) + D.y, side < 0.0 ? -d : d, D.z, d / max(r, 1e-4));
  } else if (C.x < 1.5) {
    vec2 q = p - A.xy;
    q = vec2(B.z * q.x + B.w * q.y, -B.w * q.x + B.z * q.y);
    vec2 ax = vec2(B.x, B.y * (1.0 + D.x * clamp(q.x / B.x, -1.0, 1.0)));
    float rr = length(q / ax);
    sd = (rr - 1.0) * min(ax.x, ax.y);
    h = rr < 1.0 ? A.z + A.w * pow(max(1.0 - rr * rr, 0.0), C.w) : A.z - sd * 3.0;
    attr = vec4(q + D.yy, D.z, rr);
  } else {
    vec2 a = A.xy, b = A.zw, c = B.xy;
    float tri = sdTri(p, a, b, c);
    vec2 bc = c - b;
    float tt = clamp(dot(p - b, bc) / max(dot(bc, bc), 1e-7), 0.0, 1.0);
    vec2 nrm = normalize(vec2(-bc.y, bc.x));
    if (dot(a - b, nrm) < 0.0) nrm = -nrm;
    float e = dot(p - b, nrm);
    sd = max(tri, B.w * 4.0 * tt * (1.0 - tt) - e);
    h = sd < 0.0 ? B.z + C.w : B.z + C.w - sd * 3.0;
    attr = vec4(e, tt, 2.0, 0.0);
  }
  return h;
}

Surf evalFrog(vec2 p, bool full) {
  Surf s;
  s.h = -1.0;
  s.sd = 1e3;
  s.mat = vec4(1.0, 0.0, 0.0, 0.0);
  s.attr = vec4(0.0);
  s.crease = 0.0;
  for (int g = 0; g < u_groupCount; g++) {
    vec4 G = u_groups[g];
    vec2 dg = p - G.xy;
    if (dot(dg, dg) > G.z * G.z) continue;
    int i1 = int(u_groups[g + 1].w + 0.5);
    for (int i = int(G.w + 0.5); i < i1; i++) {
      float sdi;
      vec4 at;
      float hi = evalPrim(i, p, sdi, at);
      vec4 C = u_prims[i * 4 + 2];
      float k = C.z;
      float bl = clamp(0.5 + 0.5 * (hi - s.h) / k, 0.0, 1.0);
      float cr = k * bl * (1.0 - bl);
      s.h = mix(s.h, hi, bl) + cr;
      s.sd = smin(s.sd, sdi, k * 0.3);
      if (full) {
        s.crease += cr;
        int mi = int(C.y + 0.5);
        s.mat = mix(s.mat, vec4(mi == 0, mi == 1, mi == 2, mi == 3), smoothstep(0.42, 0.58, bl));
        if (bl > 0.5) s.attr = at;
      }
    }
  }
  return s;
}

float heightAt(vec2 p) { return evalFrog(p, false).h; }

float selfShadow(vec3 P, vec3 L) {
  float res = 1.0;
  float t = 0.018;
  for (int i = 0; i < 6; i++) {
    vec3 q = P + L * t;
    float hq = heightAt(q.xy);
    res = min(res, clamp(0.5 + (q.z - hq) / (0.3 * t), 0.0, 1.0));
    t *= 1.75;
  }
  return res * res * (3.0 - 2.0 * res);
}

float occlusion(vec3 P) {
  float occ = 0.0;
  for (int i = 0; i < 5; i++) {
    float a = float(i) * 1.2566 + u_seed * 6.0;
    vec2 off = vec2(cos(a), sin(a)) * 0.045;
    occ += clamp((heightAt(P.xy + off) - P.z) / 0.06, 0.0, 1.0);
  }
  return 1.0 - occ / 5.0 * 0.55;
}

// --- Skin ------------------------------------------------------------------

float granuleField(vec2 p) {
  vec3 v = voronoi2(p * 95.0 + u_seed * 41.0);
  float g = 1.0 - smoothstep(0.0, 0.7, v.x);
  float soft = vnoise(p * 22.0 - u_seed * 17.0);
  return g * g * 0.55 + soft * 0.45;
}

vec3 bodySkin(vec2 p, float flank, float aa, out float spec) {
  spec = 1.0;
  vec3 c;
  if (u_pattern == 0) {
    float tone = 0.5 + 0.5 * snoise(vec3(p * 3.2, u_seed * 9.0));
    c = mix(u_pal[0], u_pal[1], tone * 0.55 + smoothstep(0.1, 0.5, p.x) * 0.15);
    // Sparse cream flecks.
    float fleck = blotches(p * 46.0, u_seed + 2.0, 0.06, 0.06, 0.14, aa * 46.0);
    c = mix(c, vec3(0.62, 0.7, 0.42), fleck * 0.6);
    // Darker, more olive tone along the sides of the back.
    c *= mix(1.0, 0.72, smoothstep(0.08, 0.2, abs(p.y)));
    // Blue flanks with pale vertical bars, only between the limbs.
    float bars = smoothstep(0.35, 0.6, sin(p.x * 30.0 + 2.0 * snoise(vec3(p * 5.0, 3.0))));
    vec3 side = mix(u_pal[2], u_pal[3], bars);
    float flankZone = smoothstep(0.12, 0.02, p.x) * smoothstep(-0.36, -0.22, p.x);
    c = mix(c, side, smoothstep(0.45, 0.9, flank) * flankZone);
  } else if (u_pattern == 1) {
    float n = snoise(vec3(p * 2.6, u_seed * 7.0));
    float band = sin(p.x * 15.0 - 2.9 + 1.3 * n);
    float yellow = smoothstep(-0.12, 0.12, band + 0.08);
    float spot = blotches(p * 9.0, u_seed + 5.0, 0.45, 0.14, 0.3, aa * 9.0);
    yellow *= 1.0 - spot * smoothstep(0.4, 1.0, band + 0.6);
    c = mix(u_pal[0], u_pal[1] * (0.9 + 0.2 * n), yellow);
    spec = mix(1.15, 0.9, yellow);
  } else if (u_pattern == 2) {
    float spots = blotches(p * 7.5, u_seed + 1.0, 0.72, 0.12, 0.34, aa * 7.5);
    c = mix(u_pal[0], u_pal[1], smoothstep(0.1, 0.9, flank + 0.25 * snoise(vec3(p * 2.0, 1.0))));
    c = mix(c, u_pal[3], spots);
  } else {
    float flecks = blotches(p * 24.0, u_seed + 3.0, 0.4, 0.06, 0.16, aa * 24.0);
    float tone = 0.5 + 0.5 * snoise(vec3(p * 2.4, u_seed * 4.0));
    c = mix(u_pal[0], u_pal[1], tone * 0.5 + flank * 0.4);
    c = mix(c, u_pal[3], flecks * 0.85);
  }
  return c;
}

vec3 limbSkin(vec2 uv, vec2 p, float flank, float aa, out float spec) {
  spec = 1.0;
  vec2 q = vec2(uv.x * 1.0, uv.y * 1.6);
  if (u_pattern == 0) {
    float tone = 0.5 + 0.5 * snoise(vec3(q * 4.0, u_seed));
    vec3 top = mix(u_pal[4], u_pal[1], tone * 0.35);
    return mix(top, u_pal[5], smoothstep(0.75, 1.0, flank) * 0.35);
  } else if (u_pattern == 1) {
    float n = snoise(vec3(q * vec2(13.0, 20.0), u_seed * 3.0)) + 0.5 * snoise(vec3(q * 30.0, 2.0));
    float black = smoothstep(0.2, 0.42, n);
    spec = mix(0.9, 1.15, black);
    return mix(u_pal[4], u_pal[5], black);
  } else if (u_pattern == 2) {
    float spots = blotches(q * 16.0, u_seed + 9.0, 0.5, 0.1, 0.24, aa * 16.0);
    return mix(u_pal[4] * (0.85 + 0.3 * (1.0 - flank)), u_pal[5], spots);
  }
  float flecks = blotches(q * 26.0, u_seed + 6.0, 0.5, 0.07, 0.16, aa * 26.0);
  return mix(u_pal[4] * (0.9 + 0.2 * snoise(vec3(q * 5.0, 1.0))), u_pal[5], flecks * 0.9);
}

vec3 extremitySkin(vec4 attr, out float sss) {
  vec3 c = u_pal[6];
  sss = u_pattern == 0 ? 0.55 : 0.15;
  if (attr.z > 0.5 && attr.z < 1.5) {
    // Adhesive disc: paler, slightly translucent pad with a marginal groove.
    c = mix(c, c * vec3(1.15, 1.25, 1.1) + 0.02, 0.5);
    float groove = smoothstep(0.7, 0.8, attr.w) * (1.0 - smoothstep(0.86, 0.95, attr.w));
    c *= 1.0 - groove * 0.35;
  }
  if (attr.z > 1.5) {
    // Webbing: thin, translucent membrane.
    c = mix(c, c * 0.75, 0.3);
    sss = 0.9;
  }
  if (u_pattern == 1) c = mix(c, u_pal[4] * 0.6, 0.18);
  return c;
}

// --- Eye -------------------------------------------------------------------

vec3 eyeColor(vec3 P, vec3 n, vec3 skin, out float rough) {
  int ei = P.y > 0.0 ? 1 : 0;
  vec4 E = u_eyes[ei];
  float side = ei == 1 ? 1.0 : -1.0;
  vec3 en = normalize(P - E.xyz);
  // Gaze: outward, slightly forward and up (frogs see almost all around).
  vec3 g = normalize(vec3(0.3, side * 0.72, 0.62));
  vec3 up = normalize(vec3(0.0, 0.0, 1.0) - g * g.z);
  vec3 rt = cross(up, g);
  // Cornea refraction: the iris sits deeper than the glossy surface.
  vec3 V = vec3(0.0, 0.0, 1.0);
  vec3 ep = normalize(en - (V - en * dot(V, en)) * 0.18);
  vec2 ip = vec2(dot(ep, rt), dot(ep, up));
  float facing = dot(ep, g);
  float ang = acos(clamp(facing, -1.0, 1.0));
  float th = atan(ip.y, ip.x);
  rough = 0.035;

  vec3 c;
  if (u_eyeType == 0) {
    // Fiery iris with fine dark reticulation and radial fibres.
    vec3 iris = u_pal[7] * (0.85 + 0.3 * smoothstep(0.9, 0.3, ang));
    float fibres = snoise(vec3(th * 5.0, ang * 7.0, 2.0)) * 0.5 + snoise(vec3(th * 16.0, ang * 3.0, 5.0)) * 0.3;
    iris *= 0.8 + 0.35 * fibres;
    vec3 net = voronoi2(vec2(th * 6.0, ang * 9.0) + u_seed * 13.0);
    iris *= mix(0.55, 1.0, smoothstep(0.02, 0.09, net.y - net.x));
    iris = mix(iris, iris * vec3(1.6, 1.5, 0.6) + vec3(0.06, 0.03, 0.0), smoothstep(0.55, 0.2, ang) * 0.6);
    // Dark limbal ring towards the back of the eye.
    iris *= mix(1.0, 0.25, smoothstep(1.05, 1.45, ang));
    // Vertical slit pupil.
    float pupil = 1.0 - smoothstep(0.85, 1.05, length(vec2(ip.x / 0.22, ip.y / 0.46)));
    pupil *= step(0.0, facing);
    c = mix(iris, vec3(0.004, 0.003, 0.004), pupil);
  } else {
    // Dark bronze-flecked iris, horizontal pupil, glassy black.
    float fleck = smoothstep(0.55, 0.9, vnoise(vec2(th * 9.0, ang * 14.0) + u_seed * 20.0));
    vec3 iris = u_pal[7] * (0.3 + 0.6 * fleck);
    float pupil = 1.0 - smoothstep(0.85, 1.05, length(vec2(ip.x / 0.42, ip.y / 0.26)));
    c = mix(iris, vec3(0.003), max(pupil * step(0.0, facing), smoothstep(0.9, 1.3, ang)));
  }
  // Blink: the upper lid (skin) slides down over the top of the eye while the
  // translucent nictitating membrane rises from below; they meet just under
  // the eye's equator as seen from above.
  vec3 lidAxis = normalize(vec3(0.05, -side * 0.55, 0.83));
  float lidPos = dot(en, lidAxis);
  float meet = -0.05;
  float upperEdge = mix(1.08, meet, u_blink);
  float lowerEdge = mix(-1.15, meet, u_blink);
  float aaL = 0.035;
  float upper = smoothstep(upperEdge - aaL, upperEdge + aaL, lidPos);
  float lower = 1.0 - smoothstep(lowerEdge - aaL, lowerEdge + aaL, lidPos);
  vec3 membrane = u_eyeType == 0 ? vec3(0.42, 0.36, 0.12) : vec3(0.12, 0.13, 0.15);
  vec3 veins = voronoi2(ip * 18.0 + u_seed * 7.0);
  membrane *= mix(0.6, 1.0, smoothstep(0.02, 0.06, veins.y - veins.x));
  c = mix(c, mix(c, membrane, 0.75), lower);
  // Lid margin: a darker crease right at the moving edge.
  float margin = (1.0 - smoothstep(0.0, 0.09, abs(lidPos - upperEdge))) * step(0.02, u_blink);
  c = mix(c, skin, upper);
  c *= 1.0 - margin * 0.45;
  rough = mix(rough, 0.25, max(lower, upper));
  return c;
}

void main() {
  vec2 p = v_local;

  if (u_mode == 1) {
    // Shadow caster: find the surface point whose shadow lands on p.
    vec2 q = p - u_shadowDir * u_shadowBase;
    Surf s = evalFrog(q, false);
    for (int i = 0; i < 2; i++) {
      q = p - u_shadowDir * (u_shadowBase + max(s.h, 0.0));
      s = evalFrog(q, false);
    }
    float a = clamp(0.5 - s.sd / (1.5 * u_px), 0.0, 1.0);
    o = vec4(0.0, 0.0, 0.0, a);
    return;
  }

  Surf s = evalFrog(p, true);
  float alpha = clamp(0.5 - s.sd / (1.2 * u_px), 0.0, 1.0);
  if (alpha <= 0.003) discard;

  float e = max(u_px * 1.25, 0.0025);
  float hx = heightAt(p + vec2(e, 0.0));
  float hy = heightAt(p + vec2(0.0, e));
  vec3 n = normalize(vec3(-(hx - s.h) / e, -(hy - s.h) / e, 1.0));
  vec3 P = vec3(p, s.h);
  vec3 L = normalize(u_light);

  float flank = 1.0 - smoothstep(0.22, 0.62, n.z);
  float aa = u_px * 1.5;
  vec4 w = s.mat / max(dot(s.mat, vec4(1.0)), 1e-4);

  float specBody, specLimb, sssExt;
  vec3 cBody = bodySkin(p, flank, aa, specBody);
  vec3 cLimb = limbSkin(s.attr.xy, p, flank, aa, specLimb);
  vec3 cExt = extremitySkin(s.attr, sssExt);
  float eyeRough = 0.035;
  vec3 cEye = w.w > 0.01 ? eyeColor(P, n, cBody, eyeRough) : vec3(0.0);

  vec3 albedo = cBody * w.x + cLimb * w.y + cExt * w.z + cEye * w.w;
  float specMul = specBody * w.x + specLimb * w.y + w.z + w.w;

  // Granular skin micro-normal (suppressed on the glassy eye).
  float gAmt = u_granules * (1.0 - w.w) * 0.0024;
  if (gAmt > 0.0) {
    float ge = 0.004;
    float g0 = granuleField(p);
    float gx = granuleField(p + vec2(ge, 0.0));
    float gy = granuleField(p + vec2(0.0, ge));
    n = normalize(n + vec3(-(gx - g0), -(gy - g0), 0.0) * gAmt / ge);
    albedo *= 0.98 + 0.04 * g0;
  }

  float shadow = selfShadow(P + n * 0.004, L);
  float ao = occlusion(P) * (1.0 - clamp(s.crease * 7.0, 0.0, 0.55));
  // Ground contact darkening at the very base of the body.
  ao *= mix(0.55, 1.0, smoothstep(0.0, 0.05, s.h));

  float rough = mix(u_rough, eyeRough, w.w);
  // Moist sheen: patchy wet film tightens the highlight.
  rough *= mix(1.0, 0.65, smoothstep(0.1, 0.7, snoise(vec3(p * 6.0, u_seed * 3.0 + 5.0))));
  float f0 = mix(0.03, 0.025, w.w);
  vec3 sss = albedo * albedo * (w.z * sssExt + (w.x + w.y) * (u_pattern == 0 ? 0.25 : 0.06)) * 0.6;

  vec3 col = shadeSurface(albedo, rough, f0, mix(0.12, 0.02, w.w), sss, n, L, shadow, ao, specMul * mix(ao, 1.0, 0.4));

  o = vec4(toDisplay(col) * alpha, alpha);
}`;

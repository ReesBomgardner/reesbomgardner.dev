import { GLSL_OBJECT_COMMON } from "./common";
import { GLSL_HEADER, GLSL_NOISE } from "./water";

export const FRAG_LILYPAD = `${GLSL_HEADER}${GLSL_NOISE}${GLSL_OBJECT_COMMON}
in vec2 v_local;
uniform int u_mode;
uniform vec2 u_shadowShift;
uniform float u_px;
uniform vec3 u_light;
uniform float u_seed;
uniform float u_notch;
uniform float u_curl;
uniform float u_maturity;
uniform vec2 u_tilt;
uniform float u_wet;
uniform sampler2D u_cast;
uniform vec2 u_target;
out vec4 o;

float wrapA(float a) { return atan(sin(a), cos(a)); }

float padSD(vec2 p) {
  float r = length(p);
  float th = atan(p.y, p.x);
  float rim = 1.0
    + 0.016 * sin(th * 5.0 + u_seed * 19.0)
    + 0.011 * cos(th * 9.0 + u_seed * 37.0)
    + 0.005 * sin(th * 17.0 + u_seed * 53.0);
  // Insect nibbles along the margin.
  rim -= 0.022 * smoothstep(0.8, 0.97, vnoise(vec2(th * 13.0, u_seed * 40.0)));
  float sd = r - rim;
  float dn = abs(wrapA(th - u_notch));
  float slit = (0.008 + 0.05 * r) - dn * r;
  sd = smax(sd, slit, 0.018);
  // The odd insect bite hole.
  vec2 g = p * 4.2 + u_seed * 31.0;
  vec2 gn = floor(g);
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 id = gn + vec2(float(i), float(j));
    if (hash12(id * 3.7 + 1.3) > 0.03) continue;
    vec2 c = (id + hash22(id) - u_seed * 31.0) / 4.2;
    if (length(c) > 0.8) continue;
    float hr = mix(0.022, 0.045, hash12(id * 5.1)) * (1.0 + 0.35 * snoise(vec3((p - c) * 40.0, u_seed)));
    sd = max(sd, hr - length(p - c));
  }
  return sd;
}

float veinMask(vec2 p) {
  float r = length(p);
  float th = atan(p.y, p.x);
  float a = wrapA(th - u_notch);
  float warp = 0.05 * sin(r * 7.0 + u_seed * 20.0) + 0.02 * snoise(vec3(p * 3.0, u_seed));
  float N = floor(19.0 + 7.0 * fract(u_seed * 7.31));
  float f1 = (a + warp) * N / 6.28318;
  float d1 = abs(fract(f1) - 0.5) * 6.28318 / N * r;
  float w1 = mix(0.008, 0.0028, r);
  float v = 1.0 - smoothstep(w1 * 0.35, w1, d1);
  float f2 = (a + warp * 1.25) * N * 2.0 / 6.28318 + 0.5;
  float d2 = abs(fract(f2) - 0.5) * 6.28318 / (N * 2.0) * r;
  float w2 = 0.0032 * (1.1 - r * 0.5);
  v = max(v, (1.0 - smoothstep(w2 * 0.35, w2, d2)) * smoothstep(0.42, 0.62, r) * 0.75);
  v = max(v, 1.0 - smoothstep(0.018, 0.05, r));
  return v * (1.0 - smoothstep(0.9, 1.0, r));
}

float beads(vec2 p, out float dist, out float rad, out vec2 centre) {
  vec2 g = p * 7.0 + u_seed * 23.0;
  vec2 n = floor(g);
  float best = 0.0;
  dist = 1.0; rad = 1.0; centre = vec2(0.0);
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 id = n + vec2(float(i), float(j));
    float present = step(hash12(id * 1.7 + 3.3), 0.08);
    float r = mix(0.007, 0.02, pow(hash12(id * 2.9), 1.5)) * 7.0;
    vec2 c = id + 0.25 + 0.5 * hash22(id + 1.9);
    float d = length(g - c);
    if (present > 0.5 && d < r) {
      float hgt = sqrt(r * r - d * d) / 7.0 * 0.85;
      if (hgt > best) { best = hgt; dist = d / r; rad = r / 7.0; centre = (c - u_seed * 23.0) / 7.0; }
    }
  }
  return best;
}

float padHeight(vec2 p, float sd) {
  float r = length(p);
  float th = atan(p.y, p.x);
  float curl = u_curl * (0.35 + 0.65 * (0.5 + 0.5 * sin(th * 2.0 + u_seed * 7.0)));
  float edge = smoothstep(-0.16, 0.0, sd);
  float h = 0.014 * r * r + curl * edge * edge * 0.06;
  h += 0.005 * snoise(vec3(p * 4.5, u_seed * 3.0));
  h -= 0.0022 * veinMask(p);
  h += dot(p, u_tilt);
  float bd, br; vec2 bc;
  float b = beads(p, bd, br, bc);
  h += b * step(sd, -0.06);
  return h;
}

void main() {
  vec2 p = v_local;
  if (u_mode == 1) {
    float sd = padSD(p - u_shadowShift);
    o = vec4(0.0, 0.0, 0.0, clamp(0.5 - sd / (1.5 * u_px), 0.0, 1.0));
    return;
  }

  float sd = padSD(p);
  vec3 L = normalize(u_light);

  if (sd > 0.0) {
    // Meniscus: a dark contact line and a thin sky reflection hugging the rim.
    if (sd > 0.06) discard;
    float contact = exp(-sd / 0.006) * 0.42;
    float glint = exp(-pow((sd - 0.014) / 0.007, 2.0)) * 0.55;
    vec3 sky = skyEnv(normalize(vec3(toWorld(vec3(normalize(p), 0.0)).xy * 0.7, 0.7)), 0.3);
    vec3 rgb = toDisplay(sky * 0.5) * glint * 0.5;
    float a = clamp(contact + glint * 0.15, 0.0, 1.0);
    o = vec4(rgb, a);
    return;
  }

  float alpha = clamp(0.5 - sd / (1.2 * u_px), 0.0, 1.0);
  float e = max(u_px * 1.25, 0.002);
  float h0 = padHeight(p, sd);
  float hx = padHeight(p + vec2(e, 0.0), padSD(p + vec2(e, 0.0)));
  float hy = padHeight(p + vec2(0.0, e), padSD(p + vec2(0.0, e)));
  vec3 n = normalize(vec3(-(hx - h0) / e, -(hy - h0) / e, 1.0));

  float r = length(p);
  float th = atan(p.y, p.x);
  float vein = veinMask(p);

  // Leaf colour: deep glossy green, younger pads flushed bronze-red.
  float tone = hash12(vec2(u_seed * 17.0, 3.1));
  vec3 deep = mix(vec3(0.014, 0.042, 0.018), vec3(0.02, 0.05, 0.016), tone);
  vec3 bright = mix(vec3(0.045, 0.11, 0.032), vec3(0.06, 0.12, 0.028), tone);
  float mottle = smoothstep(-0.7, 0.7, snoise(vec3(p * 1.5, u_seed * 5.0)) + 0.4 * snoise(vec3(p * 5.0, u_seed * 2.0)));
  vec3 leaf = mix(deep, bright, mottle);
  float young = clamp(-u_maturity, 0.0, 1.0);
  vec3 bronze = vec3(0.12, 0.05, 0.03);
  leaf = mix(leaf, bronze, young * (0.35 + 0.4 * smoothstep(0.3, 1.0, r)) * (0.6 + 0.4 * mottle));
  // Palisade cells & areole network.
  leaf *= 0.9 + 0.2 * vnoise(p * 70.0 + u_seed * 9.0);
  vec3 net = voronoi2(p * 26.0 + u_seed * 11.0);
  leaf *= mix(0.86, 1.0, smoothstep(0.0, 0.05, net.y - net.x));
  leaf = mix(leaf, leaf * vec3(1.3, 1.35, 1.0), vein * 0.5);
  // Age: yellowing patches and necrotic spots with dark halos.
  vec3 cell = voronoi2(p * 5.0 + u_seed * 3.0);
  float spotEdge = cell.x + 0.08 * snoise(vec3(p * 22.0, u_seed * 3.0));
  float spotOn = step(cell.z, 0.05);
  float spot = spotOn * (1.0 - smoothstep(0.08, 0.16, spotEdge));
  float halo = spotOn * (smoothstep(0.06, 0.14, spotEdge) - smoothstep(0.16, 0.26, spotEdge));
  leaf = mix(leaf, vec3(0.075, 0.05, 0.018), spot * 0.85);
  leaf *= 1.0 - halo * 0.35;
  float yellowing = smoothstep(0.35, 0.85, snoise(vec3(p * 1.2, u_seed * 8.0 + 2.0))) * smoothstep(0.55, 1.0, r);
  leaf = mix(leaf, vec3(0.085, 0.08, 0.016), yellowing * 0.4);
  // Margin: browned edge and the reddish underside where the rim rolls up.
  float curl = u_curl * (0.35 + 0.65 * (0.5 + 0.5 * sin(th * 2.0 + u_seed * 7.0)));
  float outer = smoothstep(0.82, 0.92, r);
  leaf = mix(leaf, vec3(0.12, 0.07, 0.02), smoothstep(-0.03, 0.0, sd) * 0.55 * outer);
  leaf = mix(leaf, vec3(0.16, 0.025, 0.06), smoothstep(-0.022, -0.004, sd) * smoothstep(0.2, 0.8, curl) * 0.85 * outer);
  // Bite holes: a thin browned scar.
  leaf = mix(leaf, vec3(0.09, 0.06, 0.02), smoothstep(-0.012, 0.0, sd) * (1.0 - outer) * 0.8);

  // Water film: patchy, plus flooding on the side the pad is dipping.
  float wet = smoothstep(0.55, 0.9, snoise(vec3(p * 2.2, u_seed * 6.0 + 9.0))) * 0.45;
  vec2 tiltDir = length(u_tilt) > 1e-5 ? normalize(u_tilt) : vec2(0.0);
  wet = max(wet, u_wet * smoothstep(0.35, 0.95, dot(p, -tiltDir)) * smoothstep(-0.25, 0.0, sd));
  leaf *= 1.0 - wet * 0.25;
  float rough = mix(0.42, 0.14, wet);

  // Water beads: magnify the leaf, dark refractive rim, focused caustic.
  float bd, br; vec2 bc;
  float bh = beads(p, bd, br, bc) * step(sd, -0.06);
  float caustic = 0.0;
  if (bh > 0.0) {
    leaf *= mix(1.15, 0.35, smoothstep(0.55, 1.0, bd));
    vec2 cpos = bc - L.xy * br * 0.45;
    caustic = exp(-dot(p - cpos, p - cpos) / (br * br * 0.12));
    rough = 0.03;
  }

  // Shadows cast by frogs and flowers sitting on the pad.
  float castAmt = texture(u_cast, gl_FragCoord.xy / u_target).a;
  float shadow = 1.0 - 0.88 * castAmt;
  float ao = 1.0 - 0.35 * castAmt;
  ao *= mix(0.75, 1.0, smoothstep(0.0, 0.05, r));

  vec3 sss = leaf * vec3(0.5, 0.9, 0.35) * 0.12;
  vec3 col = shadeSurface(leaf, rough, 0.045, 0.2, sss, n, L, shadow, ao, 1.0);
  col += KEY * caustic * vec3(0.6, 0.9, 0.55) * 0.9 * shadow;

  o = vec4(toDisplay(col) * alpha, alpha);
}`;

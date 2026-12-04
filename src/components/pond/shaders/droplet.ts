import { POND_LIGHT } from "../scene";
import { GLSL_HEADER } from "./water";

const [SX, SY, SZ] = POND_LIGHT.sun;

export const VERT_DROPLET = `#version 300 es
in vec4 a_drop;   // x, y (css px), radius (css px), alpha
uniform vec2 u_size;
uniform float u_dpr;
out float v_alpha;
void main() {
  v_alpha = a_drop.w;
  gl_PointSize = max(a_drop.z * 2.0 * u_dpr, 1.0);
  gl_Position = vec4(a_drop.x / u_size.x * 2.0 - 1.0, 1.0 - a_drop.y / u_size.y * 2.0, 0.0, 1.0);
}`;

export const FRAG_DROPLET = `${GLSL_HEADER}
in float v_alpha;
uniform float u_day;
out vec4 o;
void main() {
  vec2 c = gl_PointCoord * 2.0 - 1.0;
  c.y = -c.y;
  float r2 = dot(c, c);
  if (r2 > 1.0) discard;
  vec3 n = vec3(c.x, -c.y, sqrt(1.0 - r2));
  vec3 L = normalize(vec3(${SX}, ${SY}, ${SZ}));
  vec2 away = vec2(-L.x, L.y) * 0.5;
  float fres = 0.04 + 0.96 * pow(1.0 - n.z, 5.0);
  float spec = pow(max(dot(reflect(-L, n), vec3(0.0, 0.0, 1.0)), 0.0), 90.0) * 4.0;
  // Night droplets pick up the violet sky; day droplets the pale green banks.
  vec3 deep = mix(vec3(0.05, 0.06, 0.1), vec3(0.07, 0.1, 0.08), u_day);
  vec3 rim = mix(vec3(0.55, 0.5, 0.75), vec3(0.78, 0.9, 0.82), u_day);
  vec3 col = mix(deep, rim, fres) + spec;
  // Focused light on the far side from the key light.
  col += mix(vec3(0.7, 0.75, 0.9), vec3(1.0, 0.97, 0.86), u_day) * exp(-dot(c - away, c - away) * 9.0) * 0.6;
  float a = clamp((0.25 + 0.6 * fres + spec) * v_alpha, 0.0, 1.0) * smoothstep(1.0, 0.8, r2);
  o = vec4(col * a, a);
}`;

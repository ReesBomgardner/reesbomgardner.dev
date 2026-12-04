import type { Rgb } from "@/lib/color";

const VERT = `attribute vec2 aPos;
varying vec2 vUv;
void main() { vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }`;

const FRAG = `precision mediump float;
varying vec2 vUv;
uniform float uProgress;
uniform float uAspect;
uniform vec3 uFill;
uniform float uScale;
uniform float uSoft;
float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + vec3(33.33));
  return fract((p3.x + p3.y) * p3.z);
}
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), u.x),
             mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), u.x), u.y);
}
void main() {
  vec2 p = vec2(vUv.x * uAspect, vUv.y) * uScale;
  float n = 0.6 * vnoise(p) + 0.3 * vnoise(p * 2.03 + 7.1) + 0.1 * vnoise(p * 4.1 + 3.3);
  // Spread the noise (bunched around 0.5) so the colour arrives evenly.
  n = smoothstep(0.22, 0.78, n);
  float t = uProgress * (1.0 + 2.0 * uSoft) - uSoft;
  float a = 1.0 - smoothstep(t - uSoft, t + uSoft, n);
  gl_FragColor = vec4(uFill * a, a);
}`;

export interface NoiseCoverOptions {
  fill: Rgb;
  scale?: number;
  soft?: number;
}

/**
 * Draws into the canvas: draw(0) clear, draw(1) covered. dispose() frees
 * the WebGL context, which browsers keep only a few of, dropping the
 * oldest (the pond's) past that. Where WebGL is slow or missing, an even
 * fade in the same colour.
 */
export function noiseCover(
  canvas: HTMLCanvasElement,
  { fill, scale = 5, soft = 0.185 }: NoiseCoverOptions,
) {
  const gl = canvas.getContext("webgl", {
    premultipliedAlpha: true,
    failIfMajorPerformanceCaveat: true,
  });
  if (!gl) {
    const ctx = canvas.getContext("2d");
    const [r, g, b] = fill.map((c) => Math.round(c * 255));
    return {
      draw: (p: number) => {
        if (!ctx) return;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = `rgba(${r},${g},${b},${p})`;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      },
      dispose: () => {},
    };
  }
  const shader = (type: number, src: string) => {
    const sh = gl.createShader(type) as WebGLShader;
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    return sh;
  };
  const prog = gl.createProgram() as WebGLProgram;
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  // As in the pond's renderer: called by another name, since the linter
  // reads any use…() as a React hook.
  const bindProgram = gl.useProgram.bind(gl);
  bindProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
    gl.STATIC_DRAW,
  );
  const loc = gl.getAttribLocation(prog, "aPos");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  gl.viewport(0, 0, canvas.width, canvas.height);
  const u = (name: string) => gl.getUniformLocation(prog, name);
  gl.uniform1f(u("uAspect"), canvas.width / canvas.height || 1);
  gl.uniform3fv(u("uFill"), fill);
  gl.uniform1f(u("uScale"), scale);
  gl.uniform1f(u("uSoft"), soft);
  const progress = u("uProgress");
  return {
    draw: (p: number) => {
      gl.uniform1f(progress, p);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    dispose: () => gl.getExtension("WEBGL_lose_context")?.loseContext(),
  };
}

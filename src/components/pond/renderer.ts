import type { FrogRig } from "./frogRig";
import {
  POND_FEATHER,
  POND_LIGHT,
  POND_MAX_DROPS,
  POND_UNIT_WIDTH,
  SEAWEED_CLUSTERS,
  STONES,
} from "./scene";
import { VERT_OBJECT } from "./shaders/common";
import { FRAG_DROPLET, VERT_DROPLET } from "./shaders/droplet";
import { FRAG_FROG } from "./shaders/frog";
import { FRAG_LILYPAD } from "./shaders/lilypad";
import {
  FRAG_BLUR,
  FRAG_CAUSTIC,
  FRAG_FLOOR,
  FRAG_POST,
  FRAG_RIPPLE,
  FRAG_SCENE,
  FRAG_SEAWEED,
  FRAG_SURFACE,
  VERT_CAUSTIC,
  VERT_FULLSCREEN,
  VERT_SEAWEED,
} from "./shaders/water";
import { FRAG_WATER_LILY } from "./shaders/waterLily";

export interface PadDraw {
  x: number;
  y: number;
  radius: number;
  rotation: number;
  seed: number;
  notch: number;
  curl: number;
  maturity: number;
  tilt: [number, number];
  wet: number;
}

export interface LilyDraw {
  x: number;
  y: number;
  radius: number;
  rotation: number;
  seed: number;
  open: number;
  palette: Float32Array;
}

export interface FrogDraw {
  id: number;
  x: number;
  y: number;
  scale: number;
  heading: number;
  rig: FrogRig;
  palette: Float32Array;
  pattern: number;
  eye: number;
  roughness: number;
  granules: number;
  seed: number;
  blink: number;
  lift: number;
}

export interface PondFrame {
  pads: PadDraw[];
  lilies: LilyDraw[];
  frogs: FrogDraw[];
  drops: Float32Array;
  dropCount: number;
}

interface FBTarget {
  tex: WebGLTexture;
  fb: WebGLFramebuffer;
  w: number;
  h: number;
}

const SUN = POND_LIGHT.sun;
const { night: NIGHT, day: DAY } = POND_LIGHT.times;

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const mix3 = (
  a: readonly [number, number, number],
  b: readonly [number, number, number],
  t: number,
): [number, number, number] => [
  mix(a[0], b[0], t),
  mix(a[1], b[1], t),
  mix(a[2], b[2], t),
];
const SHADOW_SLOPE: [number, number] = [-SUN[0] / SUN[2], -SUN[1] / SUN[2]];

function toLocal(
  v: readonly [number, number],
  c: number,
  s: number,
): [number, number] {
  return [c * v[0] + s * v[1], -s * v[0] + c * v[1]];
}

export function createPondRenderer(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl2", {
    alpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    premultipliedAlpha: true,
    // A decorative scene: don't wake a laptop's discrete GPU for it.
    powerPreference: "default",
    // Refuse software rendering: drawn on the CPU, the pond would block the
    // page for seconds. HomePond keeps showing its still instead.
    failIfMajorPerformanceCaveat: true,
  });
  if (!gl?.getExtension("EXT_color_buffer_float")) return null;
  gl.getExtension("OES_texture_half_float_linear");

  type Program = {
    program: WebGLProgram;
    u: (name: string) => WebGLUniformLocation | null;
  };

  // Programs are compiled and linked without waiting on the result: asking
  // whether a shader compiled stalls the page until the GPU has finished,
  // which for these took ~2s on a phone-class CPU (Lighthouse's whole
  // blocking time on Home). Their status is read once the browser says
  // they're done (see `ready` below).
  const programs: WebGLProgram[] = [];
  const shaders = new Map<WebGLProgram, WebGLShader[]>();
  const compile = (
    vertSrc: string,
    fragSrc: string,
    attribs: string[] = [],
  ): Program => {
    const prog = gl.createProgram();
    if (!prog) throw new Error("Failed to create program");
    for (const [type, src] of [
      [gl.VERTEX_SHADER, vertSrc],
      [gl.FRAGMENT_SHADER, fragSrc],
    ] as const) {
      const sh = gl.createShader(type);
      if (!sh) throw new Error("Failed to create shader");
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      gl.attachShader(prog, sh);
      shaders.set(prog, [...(shaders.get(prog) ?? []), sh]);
    }
    attribs.forEach((name, idx) => {
      gl.bindAttribLocation(prog, idx, name);
    });
    gl.linkProgram(prog);
    programs.push(prog);
    const uniforms = new Map<string, WebGLUniformLocation | null>();
    return {
      program: prog,
      u: (name: string) => {
        if (!uniforms.has(name)) {
          let loc = gl.getUniformLocation(prog, name);
          if (!loc && name.endsWith("[0]"))
            loc = gl.getUniformLocation(prog, name.slice(0, -3));
          uniforms.set(name, loc);
        }
        return uniforms.get(name) ?? null;
      },
    };
  };

  let pRipple: Program;
  let pSurface: Program;
  let pCaustic: Program;
  let pBlur: Program;
  let pFloor: Program;
  let pSeaweed: Program;
  let pScene: Program;
  let pPost: Program;
  let pFrog: Program;
  let pPad: Program;
  let pLily: Program;
  let pDrop: Program;

  try {
    pRipple = compile(VERT_FULLSCREEN, FRAG_RIPPLE);
    pSurface = compile(VERT_FULLSCREEN, FRAG_SURFACE);
    pCaustic = compile(VERT_CAUSTIC, FRAG_CAUSTIC, ["a_pos"]);
    pBlur = compile(VERT_FULLSCREEN, FRAG_BLUR);
    pFloor = compile(VERT_FULLSCREEN, FRAG_FLOOR);
    pSeaweed = compile(VERT_SEAWEED, FRAG_SEAWEED, ["a_pos", "a_leaf"]);
    pScene = compile(VERT_FULLSCREEN, FRAG_SCENE);
    pPost = compile(VERT_FULLSCREEN, FRAG_POST);
    pFrog = compile(VERT_OBJECT, FRAG_FROG, ["a_corner"]);
    pPad = compile(VERT_OBJECT, FRAG_LILYPAD, ["a_corner"]);
    pLily = compile(VERT_OBJECT, FRAG_WATER_LILY, ["a_corner"]);
    pDrop = compile(VERT_DROPLET, FRAG_DROPLET, ["a_drop"]);
  } catch (err) {
    console.error(err);
    for (const p of programs) gl.deleteProgram(p);
    return null;
  }

  // Ready once every program has linked: polled each frame where the
  // browser compiles in the background (KHR_parallel_shader_compile, in
  // all current browsers), otherwise checked a moment after the page's
  // first paint. Until then nothing is drawn and the still stays up.
  let ready = false;
  // Set by dispose(): a pond removed before its programs finish (leaving
  // Home within ~2s on a phone, or React's double mount in development)
  // must stop checking them (and not report a failure: it was removed, not
  // broken). A deleted program never reports done, so the check would
  // otherwise run every frame until the tab closes.
  let disposed = false;
  let pendingSize: [number, number, number] | null = null;
  const parallel = gl.getExtension("KHR_parallel_shader_compile");
  const whenReady = new Promise<boolean>((resolve) => {
    const finish = () => {
      if (disposed) return;
      if (gl.isContextLost()) {
        resolve(false);
        return;
      }
      const failed = programs.find(
        (p) => !gl.getProgramParameter(p, gl.LINK_STATUS),
      );
      for (const list of shaders.values())
        for (const sh of list) {
          if (failed && !gl.getShaderParameter(sh, gl.COMPILE_STATUS))
            console.error(gl.getShaderInfoLog(sh));
          gl.deleteShader(sh);
        }
      shaders.clear();
      if (failed) {
        console.error(gl.getProgramInfoLog(failed) ?? "Program link error");
        resolve(false);
        return;
      }
      const frogBlock = gl.getUniformBlockIndex(pFrog.program, "FrogRig");
      gl.uniformBlockBinding(pFrog.program, frogBlock, 0);
      ready = true;
      if (pendingSize) api.resize(...pendingSize);
      resolve(true);
    };
    if (!parallel) {
      setTimeout(finish, 0);
      return;
    }
    const poll = () => {
      if (disposed) return;
      if (gl.isContextLost()) {
        resolve(false);
        return;
      }
      if (
        programs.every((p) =>
          gl.getProgramParameter(p, parallel.COMPLETION_STATUS_KHR),
        )
      )
        finish();
      else requestAnimationFrame(poll);
    };
    requestAnimationFrame(poll);
  });

  const frogBuffers = new Map<number, WebGLBuffer>();

  const quadVao = gl.createVertexArray();

  const objectVao = gl.createVertexArray();
  const objectBuf = gl.createBuffer();
  gl.bindVertexArray(objectVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, objectBuf);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
    gl.STATIC_DRAW,
  );
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const dropVao = gl.createVertexArray();
  const dropBuf = gl.createBuffer();
  gl.bindVertexArray(dropVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, dropBuf);
  gl.bufferData(gl.ARRAY_BUFFER, POND_MAX_DROPS * 16, gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null);

  let day = 0;
  const exposure = () => mix(NIGHT.exposure, DAY.exposure, day);

  const drops = new Float32Array(128);
  let dropCount = 0;
  const splashes = new Float32Array(128);
  let splashCount = 0;
  const pushes = new Float32Array(64);
  let pushCount = 0;

  const makeTarget = (w: number, h: number, isFloat: boolean): FBTarget => {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    if (isFloat) {
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA16F,
        w,
        h,
        0,
        gl.RGBA,
        gl.HALF_FLOAT,
        null,
      );
    } else {
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA8,
        w,
        h,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        null,
      );
    }
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(
      gl.FRAMEBUFFER,
      gl.COLOR_ATTACHMENT0,
      gl.TEXTURE_2D,
      tex,
      0,
    );
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    return { tex, fb, w, h };
  };

  const deleteTarget = (t: FBTarget) => {
    gl.deleteTexture(t.tex);
    gl.deleteFramebuffer(t.fb);
  };

  const bindTarget = (t: FBTarget | null) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.fb : null);
    gl.viewport(
      0,
      0,
      t ? t.w : gl.drawingBufferWidth,
      t ? t.h : gl.drawingBufferHeight,
    );
  };

  const bindTex = (
    prog: Program,
    name: string,
    tex: WebGLTexture,
    unit: number,
  ) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.uniform1i(prog.u(name), unit);
  };

  const drawFullScreen = () => {
    gl.bindVertexArray(quadVao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  const bindProgram = gl.useProgram.bind(gl);

  const blurPass = (src: FBTarget, tmp: FBTarget, radius: number) => {
    gl.disable(gl.BLEND);
    bindProgram(pBlur.program);
    bindTarget(tmp);
    bindTex(pBlur, "u_tex", src.tex, 0);
    gl.uniform2f(pBlur.u("u_dir"), radius / src.w, 0);
    drawFullScreen();
    bindTarget(src);
    bindTex(pBlur, "u_tex", tmp.tex, 0);
    gl.uniform2f(pBlur.u("u_dir"), 0, radius / src.h);
    drawFullScreen();
  };

  let state: {
    width: number;
    height: number;
    unit: number;
    rippleA: FBTarget;
    rippleB: FBTarget;
    surface: FBTarget;
    caustic: FBTarget;
    causticBlur: FBTarget;
    floor: FBTarget;
    floorDay: FBTarget;
    relief: FBTarget;
    plants: FBTarget;
    shadow: FBTarget;
    shadowBlur: FBTarget;
    padCast: FBTarget;
    padCastBlur: FBTarget;
    objects: FBTarget;
    scene: FBTarget;
    gridVao: WebGLVertexArrayObject;
    gridBuffers: WebGLBuffer[];
    gridIndexCount: number;
    seaweed: {
      vertices: Float32Array;
      indices: Uint16Array;
      write: (t: number) => void;
    };
    seaweedVao: WebGLVertexArrayObject;
    seaweedBuffers: [WebGLBuffer, WebGLBuffer];
  } | null = null;

  const cleanupState = () => {
    if (!state) return;
    for (const t of [
      state.rippleA,
      state.rippleB,
      state.surface,
      state.caustic,
      state.causticBlur,
      state.floor,
      state.floorDay,
      state.relief,
      state.plants,
      state.shadow,
      state.shadowBlur,
      state.padCast,
      state.padCastBlur,
      state.objects,
      state.scene,
    ]) {
      deleteTarget(t);
    }
    gl.deleteVertexArray(state.gridVao);
    gl.deleteVertexArray(state.seaweedVao);
    for (const b of state.gridBuffers) gl.deleteBuffer(b);
    for (const b of state.seaweedBuffers) gl.deleteBuffer(b);
    state = null;
  };

  const renderFloorPasses = (passes: [FBTarget, number, number][]) => {
    if (!state) return;
    const { width: w, height: h, unit } = state;
    gl.disable(gl.BLEND);
    bindProgram(pFloor.program);
    gl.uniform2f(pFloor.u("u_size"), w, h);
    gl.uniform1f(pFloor.u("u_unit"), unit);
    gl.uniform1f(pFloor.u("u_heightScale"), 40 * unit);
    gl.uniform4fv(
      pFloor.u("u_stones[0]"),
      new Float32Array(
        STONES.flatMap((s) => [s.x * w, s.y * h, s.angle, s.seed]),
      ),
    );
    gl.uniform4fv(
      pFloor.u("u_stoneSize[0]"),
      new Float32Array(
        STONES.flatMap((s) => [
          s.length * unit,
          s.width * unit,
          s.height * unit,
          s.kind,
        ]),
      ),
    );
    for (const [target, passIdx, dayAmount] of passes) {
      bindTarget(target);
      gl.uniform1i(pFloor.u("u_pass"), passIdx);
      gl.uniform1f(pFloor.u("u_day"), dayAmount);
      gl.uniform1f(pFloor.u("u_pixel"), w / target.w);
      drawFullScreen();
    }
  };

  const buildSeaweed = (w: number, h: number) => {
    const unit = w / POND_UNIT_WIDTH;
    let rng = 1234567;
    const rand = () => {
      rng = (16807 * rng) % 0x7fffffff;
      return rng / 0x7fffffff;
    };
    const blades = SEAWEED_CLUSTERS.flatMap((cl) =>
      Array.from({ length: cl.count }, () => ({
        x: cl.x * w + (rand() - 0.5) * cl.root * unit,
        y: cl.y * h + (rand() - 0.5) * cl.root * unit,
        angle: cl.angle + (rand() - 0.5) * cl.spread,
        length: (cl.length[0] + rand() * (cl.length[1] - cl.length[0])) * unit,
        width: (cl.width[0] + rand() * (cl.width[1] - cl.width[0])) * unit,
        curl: (rand() - 0.5) * 1.2,
        seed: rand(),
      })),
    );

    const vertices = new Float32Array(14 * blades.length * 10);
    const indices = new Uint16Array(13 * blades.length * 6);
    let idxOffset = 0;
    blades.forEach((_, idx) => {
      const base = 14 * idx * 2;
      for (let s = 0; s < 13; s++) {
        const v = base + 2 * s;
        indices.set([v, v + 2, v + 1, v + 1, v + 2, v + 3], idxOffset);
        idxOffset += 6;
      }
    });

    const write = (timeSec: number) => {
      let ptr = 0;
      for (const b of blades) {
        const stepLen = b.length / 13;
        let bx = b.x;
        let by = b.y;
        for (let s = 0; s < 14; s++) {
          const t = s / 13;
          const sway =
            0.28 * Math.sin(0.8 * timeSec + 17 * b.seed - 2.4 * t) * t +
            0.05 * Math.sin(1.9 * timeSec + 5 * b.seed - 4.5 * t) * t;
          const ang = b.angle + b.curl * t + sway;
          if (s > 0) {
            bx += Math.cos(ang) * stepLen;
            by += Math.sin(ang) * stepLen;
          }
          const halfW =
            0.5 *
            b.width *
            Math.sin(Math.PI * Math.min(1, 0.15 + 0.85 * t)) ** 0.6;
          const nx = -Math.sin(ang) * halfW;
          const ny = Math.cos(ang) * halfW;
          for (const side of [-1, 1]) {
            vertices[ptr++] = bx + nx * side;
            vertices[ptr++] = by + ny * side;
            vertices[ptr++] = t;
            vertices[ptr++] = side;
            vertices[ptr++] = b.seed;
          }
        }
      }
    };

    write(0);
    return { vertices, indices, write };
  };

  const setObjectCommon = (
    prog: Program,
    x: number,
    y: number,
    rot: number,
    scale: number,
  ) => {
    if (!state) return;
    gl.uniform2f(prog.u("u_size"), state.width, state.height);
    gl.uniform2f(prog.u("u_center"), x, y);
    gl.uniform2f(prog.u("u_rot"), Math.cos(rot), Math.sin(rot));
    gl.uniform1f(prog.u("u_scale"), scale);
    gl.uniform1f(prog.u("u_exposure"), exposure());
    gl.uniform1f(prog.u("u_day"), day);
    const c = Math.cos(rot);
    const s = Math.sin(rot);
    const l = toLocal([SUN[0], SUN[1]], c, s);
    gl.uniform3f(prog.u("u_light"), l[0], l[1], SUN[2]);
  };

  const drawQuad = (
    prog: Program,
    bounds: [number, number, number, number],
  ) => {
    gl.uniform4f(
      prog.u("u_bounds"),
      bounds[0],
      bounds[1],
      bounds[2],
      bounds[3],
    );
    gl.bindVertexArray(objectVao);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };

  const castBounds = (
    b: readonly [number, number, number, number],
    dir: [number, number],
    base: number,
    maxH: number,
  ): [number, number, number, number] => {
    const out: [number, number, number, number] = [b[0], b[1], b[2], b[3]];
    for (const hgt of [base, base + maxH]) {
      out[0] = Math.min(out[0], b[0] + dir[0] * hgt);
      out[1] = Math.min(out[1], b[1] + dir[1] * hgt);
      out[2] = Math.max(out[2], b[2] + dir[0] * hgt);
      out[3] = Math.max(out[3], b[3] + dir[1] * hgt);
    }
    return out;
  };

  const drawPad = (pad: PadDraw, mode: 0 | 1, pxScale: number, shiftPx = 0) => {
    setObjectCommon(pPad, pad.x, pad.y, pad.rotation, pad.radius);
    const c = Math.cos(pad.rotation);
    const s = Math.sin(pad.rotation);
    const dir = toLocal(SHADOW_SLOPE, c, s);
    const shift: [number, number] = [
      (dir[0] * shiftPx) / pad.radius,
      (dir[1] * shiftPx) / pad.radius,
    ];
    gl.uniform1i(pPad.u("u_mode"), mode);
    gl.uniform2f(pPad.u("u_shadowShift"), shift[0], shift[1]);
    gl.uniform1f(pPad.u("u_px"), 1 / (pad.radius * pxScale));
    gl.uniform1f(pPad.u("u_seed"), pad.seed);
    gl.uniform1f(pPad.u("u_notch"), pad.notch);
    gl.uniform1f(pPad.u("u_curl"), pad.curl);
    gl.uniform1f(pPad.u("u_maturity"), pad.maturity);
    gl.uniform2f(pPad.u("u_tilt"), pad.tilt[0], pad.tilt[1]);
    gl.uniform1f(pPad.u("u_wet"), pad.wet);
    const e = 1.08;
    drawQuad(pPad, [
      -e + Math.min(0, shift[0]),
      -e + Math.min(0, shift[1]),
      e + Math.max(0, shift[0]),
      e + Math.max(0, shift[1]),
    ]);
  };

  const drawLily = (
    lily: LilyDraw,
    mode: 0 | 1,
    pxScale: number,
    basePx = 0,
  ) => {
    setObjectCommon(pLily, lily.x, lily.y, lily.rotation, lily.radius);
    const dir = toLocal(
      SHADOW_SLOPE,
      Math.cos(lily.rotation),
      Math.sin(lily.rotation),
    );
    const base = basePx / lily.radius;
    gl.uniform1i(pLily.u("u_mode"), mode);
    gl.uniform2f(pLily.u("u_shadowDir"), dir[0], dir[1]);
    gl.uniform1f(pLily.u("u_shadowBase"), base);
    gl.uniform1f(pLily.u("u_px"), 1 / (lily.radius * pxScale));
    gl.uniform1f(pLily.u("u_seed"), lily.seed);
    gl.uniform1f(pLily.u("u_open"), lily.open);
    gl.uniform3fv(pLily.u("u_base"), lily.palette.subarray(0, 3));
    gl.uniform3fv(pLily.u("u_tip"), lily.palette.subarray(3, 6));
    gl.uniform3fv(pLily.u("u_heart"), lily.palette.subarray(6, 9));
    gl.uniform3fv(pLily.u("u_sepal"), lily.palette.subarray(9, 12));
    const b: [number, number, number, number] = [-1.06, -1.06, 1.06, 1.06];
    drawQuad(pLily, mode === 1 ? castBounds(b, dir, base, 0.6) : b);
  };

  const uploadFrogRig = (frog: FrogDraw) => {
    let buf = frogBuffers.get(frog.id);
    if (!buf) {
      buf = gl.createBuffer();
      frogBuffers.set(frog.id, buf);
    }
    gl.bindBuffer(gl.UNIFORM_BUFFER, buf);
    gl.bufferData(gl.UNIFORM_BUFFER, frog.rig.data, gl.DYNAMIC_DRAW);
  };

  const drawFrog = (
    frog: FrogDraw,
    mode: 0 | 1,
    pxScale: number,
    basePx = 0,
  ) => {
    const buf = frogBuffers.get(frog.id);
    if (!buf) return;
    gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, buf);
    setObjectCommon(pFrog, frog.x, frog.y, frog.heading, frog.scale);
    const dir = toLocal(
      SHADOW_SLOPE,
      Math.cos(frog.heading),
      Math.sin(frog.heading),
    );
    const base = basePx / frog.scale + frog.lift;
    gl.uniform1i(pFrog.u("u_groupCount"), frog.rig.groupCount);
    gl.uniform1i(pFrog.u("u_mode"), mode);
    gl.uniform2f(pFrog.u("u_shadowDir"), dir[0], dir[1]);
    gl.uniform1f(pFrog.u("u_shadowBase"), base);
    gl.uniform1f(pFrog.u("u_px"), 1 / (frog.scale * pxScale));
    gl.uniform4fv(pFrog.u("u_eyes[0]"), frog.rig.eyes);
    gl.uniform1f(pFrog.u("u_blink"), frog.blink);
    gl.uniform1i(pFrog.u("u_pattern"), frog.pattern);
    gl.uniform1i(pFrog.u("u_eyeType"), frog.eye);
    gl.uniform3fv(pFrog.u("u_pal[0]"), frog.palette);
    gl.uniform1f(pFrog.u("u_rough"), frog.roughness);
    gl.uniform1f(pFrog.u("u_granules"), frog.granules);
    gl.uniform1f(pFrog.u("u_seed"), frog.seed);
    const b = frog.rig.bounds;
    const m = 0.03;
    const bounds: [number, number, number, number] = [
      b[0] - m,
      b[1] - m,
      b[2] + m,
      b[3] + m,
    ];
    drawQuad(pFrog, mode === 1 ? castBounds(bounds, dir, base, 0.4) : bounds);
  };

  const renderObjects = (frame: PondFrame) => {
    if (!state) return;
    const s = state;
    const depthPx = POND_LIGHT.waterDepth * s.unit;
    const castScale = s.padCast.w / s.width;
    const objScale = s.objects.w / s.width;
    for (const f of frame.frogs) uploadFrogRig(f);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    bindTarget(s.padCast);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    bindProgram(pLily.program);
    for (const l of frame.lilies) drawLily(l, 1, castScale);
    bindProgram(pFrog.program);
    for (const f of frame.frogs) drawFrog(f, 1, castScale);
    gl.disable(gl.BLEND);
    blurPass(s.padCast, s.padCastBlur, 1.0);
    gl.enable(gl.BLEND);

    bindTarget(s.shadow);
    gl.clear(gl.COLOR_BUFFER_BIT);
    bindProgram(pPad.program);
    for (const p of frame.pads) drawPad(p, 1, castScale, depthPx);
    bindProgram(pLily.program);
    for (const l of frame.lilies) drawLily(l, 1, castScale, depthPx);
    bindProgram(pFrog.program);
    for (const f of frame.frogs) drawFrog(f, 1, castScale, depthPx);
    gl.disable(gl.BLEND);
    blurPass(s.shadow, s.shadowBlur, 1.35);
    blurPass(s.shadow, s.shadowBlur, 1.35);
    gl.enable(gl.BLEND);

    bindTarget(s.objects);
    gl.clear(gl.COLOR_BUFFER_BIT);
    bindProgram(pPad.program);
    bindTex(pPad, "u_cast", s.padCast.tex, 0);
    gl.uniform2f(pPad.u("u_target"), s.objects.w, s.objects.h);
    for (const p of frame.pads) drawPad(p, 0, objScale);
    bindProgram(pLily.program);
    for (const l of frame.lilies) drawLily(l, 0, objScale);
    bindProgram(pFrog.program);
    for (const f of frame.frogs) if (f.lift < 0.02) drawFrog(f, 0, objScale);
    if (frame.dropCount > 0) {
      bindProgram(pDrop.program);
      gl.uniform2f(pDrop.u("u_size"), s.width, s.height);
      gl.uniform1f(pDrop.u("u_day"), day);
      gl.uniform1f(pDrop.u("u_dpr"), objScale);
      gl.bindVertexArray(dropVao);
      gl.bindBuffer(gl.ARRAY_BUFFER, dropBuf);
      gl.bufferSubData(
        gl.ARRAY_BUFFER,
        0,
        frame.drops.subarray(0, frame.dropCount * 4),
      );
      gl.drawArrays(gl.POINTS, 0, frame.dropCount);
    }
    bindProgram(pFrog.program);
    for (const f of frame.frogs) if (f.lift >= 0.02) drawFrog(f, 0, objScale);
    gl.disable(gl.BLEND);
  };

  const api = {
    ready: whenReady,

    resize(cssW: number, cssH: number, dpr: number) {
      if (!ready) {
        pendingSize = [cssW, cssH, dpr];
        return;
      }
      const l = Math.max(1, Math.round(cssW));
      const c = Math.max(1, Math.round(cssH));
      const u = Math.max(1, Math.round(cssW * dpr));
      const f = Math.max(1, Math.round(cssH * dpr));

      if (
        state &&
        state.width === l &&
        state.height === c &&
        canvas.width === u &&
        canvas.height === f
      )
        return;
      cleanupState();
      canvas.width = u;
      canvas.height = f;

      const gridStep = 3;
      const cols = Math.ceil((l + 96) / gridStep) + 1;
      const rows = Math.ceil((c + 96) / gridStep) + 1;
      const gridPos = new Float32Array(cols * rows * 2);
      for (let r = 0; r < rows; r++) {
        for (let col = 0; col < cols; col++) {
          const idx = (r * cols + col) * 2;
          gridPos[idx] = -48 + gridStep * col;
          gridPos[idx + 1] = -48 + gridStep * r;
        }
      }
      const gridIdx = new Uint32Array((cols - 1) * (rows - 1) * 6);
      let ptr = 0;
      for (let r = 0; r < rows - 1; r++) {
        for (let col = 0; col < cols - 1; col++) {
          const a = r * cols + col;
          gridIdx[ptr++] = a;
          gridIdx[ptr++] = a + cols;
          gridIdx[ptr++] = a + 1;
          gridIdx[ptr++] = a + 1;
          gridIdx[ptr++] = a + cols;
          gridIdx[ptr++] = a + cols + 1;
        }
      }
      const gridVao = gl.createVertexArray();
      const gridPosBuf = gl.createBuffer();
      const gridIdxBuf = gl.createBuffer();
      gl.bindVertexArray(gridVao);
      gl.bindBuffer(gl.ARRAY_BUFFER, gridPosBuf);
      gl.bufferData(gl.ARRAY_BUFFER, gridPos, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gridIdxBuf);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, gridIdx, gl.STATIC_DRAW);
      gl.bindVertexArray(null);

      const seaweed = buildSeaweed(l, c);
      const seaweedVao = gl.createVertexArray();
      const swPosBuf = gl.createBuffer();
      const swIdxBuf = gl.createBuffer();
      gl.bindVertexArray(seaweedVao);
      gl.bindBuffer(gl.ARRAY_BUFFER, swPosBuf);
      gl.bufferData(gl.ARRAY_BUFFER, seaweed.vertices, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 20, 0);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 20, 8);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, swIdxBuf);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, seaweed.indices, gl.STATIC_DRAW);
      gl.bindVertexArray(null);

      const hw = Math.ceil(l / 2);
      const hh = Math.ceil(c / 2);
      state = {
        width: l,
        height: c,
        unit: l / POND_UNIT_WIDTH,
        rippleA: makeTarget(l, c, true),
        rippleB: makeTarget(l, c, true),
        surface: makeTarget(l, c, true),
        caustic: makeTarget(l, c, true),
        causticBlur: makeTarget(l, c, true),
        floor: makeTarget(u, f, false),
        floorDay: makeTarget(u, f, false),
        relief: makeTarget(l, c, false),
        plants: makeTarget(u, f, false),
        shadow: makeTarget(hw, hh, false),
        shadowBlur: makeTarget(hw, hh, false),
        padCast: makeTarget(hw, hh, false),
        padCastBlur: makeTarget(hw, hh, false),
        objects: makeTarget(u, f, false),
        scene: makeTarget(u, f, false),
        gridVao,
        gridBuffers: [gridPosBuf, gridIdxBuf],
        gridIndexCount: gridIdx.length,
        seaweed,
        seaweedVao,
        seaweedBuffers: [swPosBuf, swIdxBuf],
      };

      renderFloorPasses([
        [state.floor, 0, 0],
        [state.floorDay, 0, 1],
        [state.relief, 1, 0],
      ]);
    },

    drop(x: number, y: number, r: number, strength: number) {
      if (dropCount >= 32) return;
      drops.set([x, y, r, strength], 4 * dropCount);
      dropCount++;
    },

    splash(x: number, y: number, r: number, strength: number) {
      if (splashCount >= 32) return false;
      splashes.set([x, y, r, strength], 4 * splashCount);
      splashCount++;
      return true;
    },

    push(x: number, y: number, r: number, strength: number) {
      if (pushCount >= 16) return false;
      pushes.set([x, y, r, strength], 4 * pushCount);
      pushCount++;
      return true;
    },

    stepRipples(dt: number) {
      if (!ready || !state) return;
      gl.disable(gl.BLEND);
      bindTarget(state.rippleB);
      bindProgram(pRipple.program);
      bindTex(pRipple, "u_state", state.rippleA.tex, 0);
      gl.uniform2f(pRipple.u("u_size"), state.width, state.height);
      gl.uniform1f(pRipple.u("u_dt"), dt);
      gl.uniform1f(pRipple.u("u_stiffness"), 22500);
      gl.uniform2f(pRipple.u("u_damping"), 0.06 ** dt, 0.2 ** dt);
      gl.uniform1f(pRipple.u("u_smoothing"), 3 * dt);
      gl.uniform1i(pRipple.u("u_dropCount"), dropCount);
      gl.uniform4fv(pRipple.u("u_drops[0]"), drops);
      gl.uniform1i(pRipple.u("u_splashCount"), splashCount);
      gl.uniform4fv(pRipple.u("u_splashes[0]"), splashes);
      gl.uniform1i(pRipple.u("u_pushCount"), pushCount);
      gl.uniform4fv(pRipple.u("u_pushes[0]"), pushes);
      drawFullScreen();
      dropCount = 0;
      splashCount = 0;
      pushCount = 0;
      const tmp = state.rippleA;
      state.rippleA = state.rippleB;
      state.rippleB = tmp;
    },

    render(timeSec: number, frame: PondFrame, dayAmount = 0) {
      if (!ready || !state || gl.isContextLost()) return false;
      day = Math.min(1, Math.max(0, dayAmount));
      const s = state.unit;

      gl.disable(gl.BLEND);
      bindTarget(state.surface);
      bindProgram(pSurface.program);
      bindTex(pSurface, "u_state", state.rippleA.tex, 0);
      gl.uniform2f(pSurface.u("u_size"), state.width, state.height);
      gl.uniform1f(pSurface.u("u_time"), timeSec);
      gl.uniform1f(pSurface.u("u_scale"), 0.0042 / s);
      gl.uniform2f(pSurface.u("u_fine"), 0.05, 0.35);
      gl.uniform2f(pSurface.u("u_big"), 0.13, 0.55);
      drawFullScreen();

      bindTarget(state.caustic);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      bindProgram(pCaustic.program);
      bindTex(pCaustic, "u_surface", state.surface.tex, 0);
      gl.uniform2f(pCaustic.u("u_size"), state.width, state.height);
      gl.uniform1f(pCaustic.u("u_depth"), 560 * s * s);
      gl.bindVertexArray(state.gridVao);
      gl.drawElements(gl.TRIANGLES, state.gridIndexCount, gl.UNSIGNED_INT, 0);
      gl.disable(gl.BLEND);
      blurPass(state.caustic, state.causticBlur, 1.3);

      renderObjects(frame);

      state.seaweed.write(timeSec);
      bindTarget(state.plants);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      bindProgram(pSeaweed.program);
      gl.uniform2f(pSeaweed.u("u_size"), state.width, state.height);
      gl.uniform1f(pSeaweed.u("u_day"), day);
      gl.bindVertexArray(state.seaweedVao);
      gl.bindBuffer(gl.ARRAY_BUFFER, state.seaweedBuffers[0]);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, state.seaweed.vertices);
      gl.drawElements(
        gl.TRIANGLES,
        state.seaweed.indices.length,
        gl.UNSIGNED_SHORT,
        0,
      );
      gl.disable(gl.BLEND);

      bindTarget(state.scene);
      bindProgram(pScene.program);
      bindTex(pScene, "u_floor", state.floor.tex, 0);
      bindTex(pScene, "u_surface", state.surface.tex, 1);
      bindTex(pScene, "u_caustic", state.caustic.tex, 2);
      bindTex(pScene, "u_shadow", state.shadow.tex, 3);
      bindTex(pScene, "u_top", state.objects.tex, 4);
      bindTex(pScene, "u_plants", state.plants.tex, 5);
      bindTex(pScene, "u_relief", state.relief.tex, 6);
      bindTex(pScene, "u_floorDay", state.floorDay.tex, 7);
      gl.uniform1f(pScene.u("u_heightScale"), 40 * s);
      gl.uniform2f(pScene.u("u_size"), state.width, state.height);
      gl.uniform1f(pScene.u("u_time"), timeSec);
      gl.uniform3fv(
        pScene.u("u_ambient"),
        mix3(NIGHT.ambient, DAY.ambient, day),
      );
      gl.uniform3fv(pScene.u("u_sun"), mix3(NIGHT.sun, DAY.sun, day));
      gl.uniform1f(pScene.u("u_day"), day);
      gl.uniform1f(pScene.u("u_viewRefraction"), 120 * s * s);
      gl.uniform1f(pScene.u("u_dispersion"), 60 * s * s);
      gl.uniform1f(pScene.u("u_ringContrast"), 150);
      gl.uniform1f(pScene.u("u_exposure"), exposure());
      drawFullScreen();

      bindTarget(null);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      bindProgram(pPost.program);
      bindTex(pPost, "u_scene", state.scene.tex, 0);
      gl.uniform2f(pPost.u("u_size"), state.width, state.height);
      gl.uniform1f(pPost.u("u_unit"), s);
      gl.uniform1f(pPost.u("u_feather"), POND_FEATHER * s);
      gl.uniform1f(pPost.u("u_grain"), 0.065);
      gl.uniform1f(
        pPost.u("u_grainSize"),
        1.2 * (gl.drawingBufferWidth / state.width),
      );
      gl.uniform1f(pPost.u("u_grainFrame"), Math.floor(24 * timeSec) % 1024);
      drawFullScreen();
      return true;
    },

    dispose() {
      disposed = true;
      cleanupState();
      for (const p of programs) gl.deleteProgram(p);
      for (const b of frogBuffers.values()) gl.deleteBuffer(b);
      gl.deleteBuffer(objectBuf);
      gl.deleteBuffer(dropBuf);
      gl.deleteVertexArray(quadVao);
      gl.deleteVertexArray(objectVao);
      gl.deleteVertexArray(dropVao);
    },
  };
  return api;
}

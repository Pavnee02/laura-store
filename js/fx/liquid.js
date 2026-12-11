/**
 * Liquid hero background.
 *
 * A single-pass WebGL fragment shader that domain-warps the hero footage with
 * flowing fbm noise and a decaying pointer ripple, then split-tones it into
 * the LAURA palette. Written by hand rather than pulling threejs-components
 * (~509 KB incl. three.js) because this is one full-screen quad — the whole
 * effect costs ~4 KB and keeps the hero inside the performance budget.
 *
 * The texture source is a looping <video> (created here, never attached to
 * the DOM); every frame is re-uploaded while it plays. If the video can't
 * load or play, the poster image becomes the texture and the liquid keeps
 * moving over the still — same effect, static footage.
 *
 * Progressive enhancement: the <canvas> sits on top of a real <img>. If WebGL
 * is missing, the context is lost, or the visitor asked for reduced motion,
 * the canvas never paints and the image alone is the hero.
 */

const VERT = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

const FRAG = `
precision highp float;

uniform sampler2D uTex;
uniform vec2  uRes;      // canvas pixels
uniform vec2  uTexRes;   // source image pixels
uniform float uTime;     // seconds
uniform vec2  uPointer;  // 0..1, y-up
uniform float uRipple;   // 0..1, decays after pointer move
uniform float uAmp;      // global motion amount
uniform float uTint;     // palette grade strength

varying vec2 vUv;

const vec3 WINE = vec3(0.522, 0.055, 0.208); // #850e35
const vec3 ROSE = vec3(0.933, 0.412, 0.514); // #ee6983
const vec3 CREAM = vec3(1.000, 0.961, 0.894); // #fff5e4

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}

float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p *= 2.02;
    a *= 0.5;
  }
  return v;
}

/* Cover-fit so the image never distorts, whatever the viewport. */
vec2 coverUv(vec2 uv) {
  float canvasAspect = uRes.x / uRes.y;
  float imgAspect = uTexRes.x / uTexRes.y;
  vec2 scale = canvasAspect > imgAspect
    ? vec2(1.0, imgAspect / canvasAspect)
    : vec2(canvasAspect / imgAspect, 1.0);
  return (uv - 0.5) * scale + 0.5;
}

void main() {
  vec2 uv = coverUv(vUv);
  float t = uTime * 0.05;

  // Two rounds of domain warping: slow, thick, water-like drift.
  vec2 q = vec2(fbm(uv * 3.0 + t), fbm(uv * 3.0 + vec2(5.2, 1.3) - t));
  vec2 r = vec2(fbm(uv * 3.0 + 3.4 * q + vec2(1.7, 9.2) + t * 1.4),
                fbm(uv * 3.0 + 3.4 * q + vec2(8.3, 2.8) - t * 1.2));
  vec2 warp = (r - 0.5) * 0.030 * uAmp;

  // Pointer ripple — concentric ring travelling outward, aspect corrected.
  vec2 d = (vUv - uPointer) * vec2(uRes.x / uRes.y, 1.0);
  float dist = length(d);
  float ring = sin(dist * 26.0 - uTime * 3.2) * exp(-dist * 5.5) * uRipple;
  warp += normalize(d + 1e-5) * ring * 0.022 * uAmp;

  // Sample the channels at slightly different offsets — reads as refraction.
  vec3 col;
  col.r = texture2D(uTex, uv + warp * 1.04).r;
  col.g = texture2D(uTex, uv + warp).g;
  col.b = texture2D(uTex, uv + warp * 0.96).b;

  // Surface sheen where the warp field steepens.
  float sheen = clamp(length(r - q) * 1.1, 0.0, 1.0);
  col += ROSE * sheen * 0.10 * uAmp;

  // Split-tone into the brand palette: wine in the shadows, rose through the
  // midtones, cream in the highlights — a purple stock has to read as LAURA.
  float lum = dot(col, vec3(0.299, 0.587, 0.114));
  vec3 graded = mix(WINE * 0.75, ROSE, smoothstep(0.02, 0.55, lum));
  graded = mix(graded, CREAM, smoothstep(0.55, 0.95, lum));
  // Keep a little of the original chroma so the flowers stay legible as flowers.
  graded = mix(graded, col, 0.22);
  col = mix(col, graded, uTint);

  gl_FragColor = vec4(col, 1.0);
}`;

function compile(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(s) || "shader compile failed");
  }
  return s;
}

/**
 * @param {HTMLCanvasElement} canvas
 * @param {string | {video?: string, poster: string}} src footage to distort —
 *   a bare string is treated as a poster image (the original API).
 * @returns {{destroy: () => void} | null} null when unsupported/declined
 */
export function createLiquid(canvas, src) {
  const sources = typeof src === "string" ? { poster: src } : src;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced) return null;

  const gl =
    canvas.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" }) ||
    canvas.getContext("experimental-webgl");
  if (!gl) return null;

  let program, tex, raf = 0, running = false, destroyed = false;
  const pointer = { x: 0.5, y: 0.5, ripple: 0 };
  let amp = 0; // eases up once the texture lands, so there's no first-frame jolt

  try {
    program = gl.createProgram();
    gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERT));
    gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error("link failed");
  } catch (err) {
    console.warn("[liquid] shader unavailable, falling back to still image:", err.message);
    return null;
  }

  gl.useProgram(program);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(program, "aPos");
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  const u = Object.fromEntries(
    ["uTex", "uRes", "uTexRes", "uTime", "uPointer", "uRipple", "uAmp", "uTint"].map((n) => [
      n,
      gl.getUniformLocation(program, n),
    ])
  );

  const texSize = { w: 1, h: 1 };
  tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  // 1px placeholder so the first frames have something legal bound
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([133, 14, 53]));
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

  /* Texture sources. `video` streams frames while playing; the poster is both
     the no-video fallback and the stand-in until the first frame decodes. */
  let video = null;

  function uploadFrame(source, w, h) {
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, source);
    texSize.w = w;
    texSize.h = h;
    canvas.classList.add("is-ready");
  }

  function usePoster() {
    const image = new Image();
    image.decoding = "async";
    image.src = sources.poster;
    image
      .decode()
      .then(() => !destroyed && uploadFrame(image, image.naturalWidth, image.naturalHeight))
      .catch(() => {
        /* poster failed too — the <img> fallback underneath is already showing */
      });
  }

  if (sources.video) {
    video = document.createElement("video");
    video.muted = true;
    video.loop = true;
    video.playsInline = true;
    video.preload = "auto";
    video.src = sources.video;
    video.addEventListener("error", () => {
      video = null;
      usePoster();
    }, { once: true });
    // Autoplay of muted video is broadly allowed; if a browser still refuses,
    // fall back to the still rather than showing a frozen first frame.
    video.play().catch(() => {
      video = null;
      usePoster();
    });
  } else {
    usePoster();
  }

  function resize() {
    // Cap DPR: this is a soft-focus background, retina buys nothing but heat.
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = Math.round(canvas.clientWidth * dpr);
    const h = Math.round(canvas.clientHeight * dpr);
    if (w === canvas.width && h === canvas.height) return;
    canvas.width = w;
    canvas.height = h;
    gl.viewport(0, 0, w, h);
  }

  const start = performance.now();
  function frame(now) {
    if (destroyed) return;
    raf = requestAnimationFrame(frame);
    resize();

    // Stream the current video frame into the texture while footage plays.
    if (video && video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
      uploadFrame(video, video.videoWidth, video.videoHeight);
    }

    amp += (1 - amp) * 0.02;
    pointer.ripple *= 0.94;

    gl.uniform1i(u.uTex, 0);
    gl.uniform2f(u.uRes, canvas.width, canvas.height);
    gl.uniform2f(u.uTexRes, texSize.w, texSize.h);
    gl.uniform1f(u.uTime, (now - start) / 1000);
    gl.uniform2f(u.uPointer, pointer.x, pointer.y);
    gl.uniform1f(u.uRipple, pointer.ripple);
    gl.uniform1f(u.uAmp, amp);
    gl.uniform1f(u.uTint, 0.92);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function play() {
    if (running || destroyed) return;
    running = true;
    raf = requestAnimationFrame(frame);
    video?.play().catch(() => {});
  }
  function pause() {
    running = false;
    cancelAnimationFrame(raf);
    video?.pause(); // stop decoding while the hero is off-screen
  }

  function onPointer(e) {
    const r = canvas.getBoundingClientRect();
    pointer.x = (e.clientX - r.left) / r.width;
    pointer.y = 1 - (e.clientY - r.top) / r.height;
    pointer.ripple = Math.min(1, pointer.ripple + 0.35);
  }

  // Only burn GPU while the hero is actually on screen and the tab is focused.
  const io = new IntersectionObserver(([entry]) => (entry.isIntersecting ? play() : pause()), {
    threshold: 0,
  });
  io.observe(canvas);

  const onVisibility = () => (document.hidden ? pause() : io.takeRecords(), document.hidden ? null : play());
  document.addEventListener("visibilitychange", onVisibility);
  canvas.addEventListener("pointermove", onPointer, { passive: true });

  canvas.addEventListener(
    "webglcontextlost",
    (e) => {
      e.preventDefault();
      pause();
      canvas.classList.remove("is-ready");
    },
    { once: true }
  );

  return {
    destroy() {
      destroyed = true;
      pause();
      if (video) {
        video.removeAttribute("src"); // release the decoder, not just pause it
        video.load();
        video = null;
      }
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      canvas.removeEventListener("pointermove", onPointer);
      gl.deleteTexture(tex);
      gl.deleteBuffer(buf);
      gl.deleteProgram(program);
    },
  };
}

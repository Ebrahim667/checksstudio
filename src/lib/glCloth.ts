import { SHADING, type ClothParams, type RGB } from './render'
import { weaveTable, type Weave } from './weaves'

/**
 * GPU twin of `drawCloth`: the same per-pixel weave, shading and melange,
 * evaluated in a WebGL2 fragment shader. Every pixel is computed in parallel,
 * so a full-screen repaint costs well under a millisecond and the loom can be
 * redrawn on every keystroke, drag and zoom step.
 *
 * The sett lives in two small colour textures (warp and weft) and the
 * interlacement in a small rep x rep texture, so only those are re-uploaded
 * when the design changes; panning is just a uniform update.
 */

/** Texels per row of a colour texture. */
const ROW = 1024

/** A number written the way GLSL wants a float: 46 becomes 46.0. */
const glFloat = (n: number) => (Number.isInteger(n) ? n.toFixed(1) : String(n))

const VERT = `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`

const FRAG = `#version 300 es
precision highp float;
precision highp int;

uniform sampler2D uWarp;   // L colours, wrapped into rows of ROW texels
uniform sampler2D uWeft;   // M colours, wrapped the same way
uniform sampler2D uWeave;  // rep x rep, red = 1 where warp is up
// Thread indices are done in integers: float division on the GPU can land a
// hair under a thread boundary and paint the neighbouring thread's colour.
uniform int uL;
uniform int uM;
uniform int uRep;
uniform int uCell;
uniform ivec2 uOffset;     // global thread index at the left / top edge
uniform int uHeight;
uniform float uTexture;
uniform float uRelief;

out vec4 outColor;

const int ROW = ${ROW};

vec3 colourAt(sampler2D tex, int k) {
  return texelFetch(tex, ivec2(k % ROW, k / ROW), 0).rgb;
}

/** Floored modulo; GLSL leaves % undefined for negative operands. */
int wrap(int a, int m) {
  return a >= 0 ? a % m : m - 1 - (-a - 1) % m;
}

float hash2(uint x, uint y) {
  uint n = x * 374761393u + y * 668265263u;
  n = (n ^ (n >> 13u)) * 1274126177u;
  return float(n ^ (n >> 16u)) / 4294967295.0;
}

float roundShade(float d, float amt) {
  return 1.0 - amt * d * d
    + amt * ${glFloat(SHADING.highlight)}
      * max(0.0, 1.0 - abs(d + ${glFloat(SHADING.highlightOffset)}) * ${glFloat(SHADING.highlightWidth)});
}

float pinchShade(float d, float amt) {
  return 1.0 - amt * pow(abs(d), 4.0);
}

void main() {
  int x = int(gl_FragCoord.x);
  int y = uHeight - 1 - int(gl_FragCoord.y);

  int tx = x / uCell;
  int ty = y / uCell;
  int gi = uOffset.x + tx;
  int gj = uOffset.y + ty;
  int wi = wrap(gi, uL);
  int wj = wrap(gj, uM);
  bool fine = uCell > 1;
  float u = fine ? float(x - tx * uCell) / float(uCell - 1) : 0.5;
  float v = fine ? float(y - ty * uCell) / float(uCell - 1) : 0.5;

  ivec2 wv = ivec2(wrap(gi, uRep), wrap(gj, uRep));
  bool warpUp = texelFetch(uWeave, wv, 0).r > 0.5;

  float shadeAmt = uRelief * ${glFloat(SHADING.round)};
  float pinchAmt = uRelief * ${glFloat(SHADING.pinch)};
  float du = u * 2.0 - 1.0;
  float dv = v * 2.0 - 1.0;

  vec3 c;
  float shade;
  if (warpUp) {
    c = colourAt(uWarp, wi);
    float slub = (hash2(uint(wi), ${SHADING.warpSeed}u) - 0.5) * uTexture * ${glFloat(SHADING.slub)};
    shade = (fine ? roundShade(du, shadeAmt) * pinchShade(dv, pinchAmt) : 1.0)
      * (1.0 + slub);
  } else {
    c = colourAt(uWeft, wj);
    float slub = (hash2(${SHADING.weftSeed}u, uint(wj)) - 0.5) * uTexture * ${glFloat(SHADING.slub)};
    shade = (fine ? roundShade(dv, shadeAmt) * pinchShade(du, pinchAmt) : 1.0)
      * (1.0 + slub) * ${glFloat(SHADING.weftDepth)};
  }

  float n = (hash2(uint(x + 1), uint(y + 1)) - 0.5) * uTexture * ${glFloat(SHADING.noise)} / 255.0;
  outColor = vec4(clamp(c * shade + n, 0.0, 1.0), 1.0);
}
`

export interface GlCloth {
  /** Re-uploads the sett and weave; call when the compiled design changes. */
  setSett(warp: RGB[], weft: RGB[], weave: Weave): void
  /** Paints the full drawing buffer with the current sett. */
  draw(w: number, h: number, p: Pick<ClothParams, 'cell' | 'offsetI' | 'offsetJ' | 'texture' | 'relief'>): void
  dispose(): void
}

function compileShader(gl: WebGL2RenderingContext, type: number, src: string): WebGLShader {
  const s = gl.createShader(type)!
  gl.shaderSource(s, src)
  gl.compileShader(s)
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(s)
    gl.deleteShader(s)
    throw new Error('Cloth shader failed to compile: ' + log)
  }
  return s
}

function makeTexture(gl: WebGL2RenderingContext): WebGLTexture {
  const t = gl.createTexture()!
  gl.bindTexture(gl.TEXTURE_2D, t)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  return t
}

function uploadColours(gl: WebGL2RenderingContext, tex: WebGLTexture, colours: RGB[]) {
  const n = Math.max(1, colours.length)
  const width = Math.min(n, ROW)
  const rows = Math.ceil(n / ROW)
  const data = new Uint8Array(width * rows * 4)
  colours.forEach((c, i) => {
    data[i * 4] = c[0]
    data[i * 4 + 1] = c[1]
    data[i * 4 + 2] = c[2]
    data[i * 4 + 3] = 255
  })
  gl.bindTexture(gl.TEXTURE_2D, tex)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, data)
}

/**
 * Sets up the GPU renderer on `canvas`, or returns null when WebGL2 isn't
 * available so the caller can fall back to the CPU painter.
 */
export function createGlCloth(canvas: HTMLCanvasElement): GlCloth | null {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false })
  if (!gl) return null

  let program: WebGLProgram
  try {
    const vs = compileShader(gl, gl.VERTEX_SHADER, VERT)
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG)
    program = gl.createProgram()!
    gl.attachShader(program, vs)
    gl.attachShader(program, fs)
    gl.linkProgram(program)
    gl.deleteShader(vs)
    gl.deleteShader(fs)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? '')
  } catch (err) {
    console.warn(err)
    return null
  }

  // One triangle that covers the whole viewport.
  const vao = gl.createVertexArray()
  const buf = gl.createBuffer()
  gl.bindVertexArray(vao)
  gl.bindBuffer(gl.ARRAY_BUFFER, buf)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const aPos = gl.getAttribLocation(program, 'aPos')
  gl.enableVertexAttribArray(aPos)
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0)

  const warpTex = makeTexture(gl)
  const weftTex = makeTexture(gl)
  const weaveTex = makeTexture(gl)

  const u = (name: string) => gl.getUniformLocation(program, name)
  const loc = {
    warp: u('uWarp'),
    weft: u('uWeft'),
    weave: u('uWeave'),
    L: u('uL'),
    M: u('uM'),
    rep: u('uRep'),
    cell: u('uCell'),
    offset: u('uOffset'),
    height: u('uHeight'),
    texture: u('uTexture'),
    relief: u('uRelief'),
  }

  let L = 1
  let M = 1
  let rep = 1

  return {
    setSett(warp, weft, weave) {
      L = Math.max(1, warp.length)
      M = Math.max(1, weft.length)
      rep = Math.max(1, weave.repeat)
      uploadColours(gl, warpTex, warp)
      uploadColours(gl, weftTex, weft)
      const table = weaveTable(weave, 255)
      gl.bindTexture(gl.TEXTURE_2D, weaveTex)
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, rep, rep, 0, gl.RED, gl.UNSIGNED_BYTE, table)
    },

    draw(w, h, p) {
      gl.viewport(0, 0, w, h)
      gl.useProgram(program)
      gl.bindVertexArray(vao)
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, warpTex)
      gl.activeTexture(gl.TEXTURE1)
      gl.bindTexture(gl.TEXTURE_2D, weftTex)
      gl.activeTexture(gl.TEXTURE2)
      gl.bindTexture(gl.TEXTURE_2D, weaveTex)
      gl.uniform1i(loc.warp, 0)
      gl.uniform1i(loc.weft, 1)
      gl.uniform1i(loc.weave, 2)
      gl.uniform1i(loc.L, L)
      gl.uniform1i(loc.M, M)
      gl.uniform1i(loc.rep, rep)
      gl.uniform1i(loc.cell, p.cell)
      gl.uniform2i(loc.offset, p.offsetI, p.offsetJ)
      gl.uniform1i(loc.height, h)
      gl.uniform1f(loc.texture, p.texture)
      gl.uniform1f(loc.relief, p.relief)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },

    dispose() {
      gl.deleteTexture(warpTex)
      gl.deleteTexture(weftTex)
      gl.deleteTexture(weaveTex)
      gl.deleteBuffer(buf)
      gl.deleteVertexArray(vao)
      gl.deleteProgram(program)
    },
  }
}

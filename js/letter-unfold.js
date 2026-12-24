/* Lettera: il foglio stropicciato si apre davvero (WebGL2, senza librerie). */
(() => {
'use strict';
// Lo stesso file fa anche da Web Worker, per calcolare le pieghe senza bloccare la pagina.

const NX = 24, NY = 40, ASPECT = 505 / 305, NV = (NX + 1) * (NY + 1), FRAMES = 40, SUB = 4;
const REVEAL = 2950, END = 3350, DEPTH = 1400, LIGHT = [-.47, .59, .66];
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const easeOut = t => 1 - Math.pow(1 - t, 3);
const easeInOut = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(2 - 2 * t, 3) / 2;
const random = seed => () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const qaxis = (a, t) => { const s = Math.sin(t / 2); return [a[0] * s, a[1] * s, a[2] * s, Math.cos(t / 2)]; };
const qmul = (a, b) => [
    a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
    a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
    a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
    a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const qmat = ([x, y, z, w]) => [
    1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w),
    2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w),
    2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y)];

/* ---------- Il foglio ---------- */
const rnd = random(11);
const flat = new Float32Array(NV * 3), uv = new Float32Array(NV * 2), index = [];
for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) {
    const k = j * (NX + 1) + i;
    const u = (i + (i % NX ? (rnd() - .5) * .62 : 0)) / NX;
    const v = (j + (j % NY ? (rnd() - .5) * .62 : 0)) / NY;
    flat.set([u - .5, (v - .5) * ASPECT, 0], k * 3);
    uv.set([u, 1 - v], k * 2);
}
for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
    const a = j * (NX + 1) + i, b = a + 1, c = a + NX + 1, d = c + 1;
    if (rnd() < .5) index.push(a, b, d, a, d, c); else index.push(a, b, c, b, d, c);
}

/* ---------- Si appallottola una volta; l'apertura è il movimento al contrario ---------- */
const norm = (x, y, z) => Math.sqrt(x * x + y * y + z * z); // più veloce di Math.hypot
const dist = (p, i, j) => norm(p[i * 3] - p[j * 3], p[i * 3 + 1] - p[j * 3 + 1], p[i * 3 + 2] - p[j * 3 + 2]);
function links() {
    const edges = [], bend = [], long = [], seen = new Map();
    for (let t = 0; t < index.length; t += 3) for (let e = 0; e < 3; e++) {
        const i = index[t + e], j = index[t + (e + 1) % 3], o = index[t + (e + 2) % 3];
        const key = i < j ? i * NV + j : j * NV + i;
        if (seen.has(key)) bend.push([seen.get(key), o]); else { seen.set(key, o); edges.push([i, j]); }
    }
    for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) {
        const k = j * (NX + 1) + i;
        if (i + 5 <= NX && i % 2 === 0) long.push([k, k + 5]);
        if (j + 5 <= NY && j % 2 === 0) long.push([k, k + 5 * (NX + 1)]);
    }
    return [edges, bend, long].map(p => ({
        a: Int32Array.from(p, l => l[0] * 3), b: Int32Array.from(p, l => l[1] * 3),
        rest: Float64Array.from(p, l => dist(flat, l[0], l[1]))
    }));
}
/* Tiene separati gli strati di carta (griglia spaziale su array fissi). */
const CELLS = 72, H = .036;
const head = new Int32Array(CELLS * CELLS * CELLS), chain = new Int32Array(NV), home = new Int32Array(NV);
const around = [];
for (let p = -1; p <= 1; p++) for (let q = -1; q <= 1; q++) for (let r = -1; r <= 1; r++) around.push(p + CELLS * (q + CELLS * r));
function repel(x) {
    const cell = v => Math.max(1, Math.min(CELLS - 2, Math.floor(v / H) + CELLS / 2));
    head.fill(-1);
    for (let k = 0; k < NV; k++) {
        const id = cell(x[k * 3]) + CELLS * (cell(x[k * 3 + 1]) + CELLS * cell(x[k * 3 + 2]));
        home[k] = id; chain[k] = head[id]; head[id] = k;
    }
    for (let k = 0; k < NV; k++) {
        const i = k * 3, col = k % (NX + 1), row = k / (NX + 1) | 0;
        for (let n = 0; n < 27; n++) for (let m = head[home[k] + around[n]]; m >= 0; m = chain[m]) {
            if (m <= k) continue;
            const j = m * 3, dx = x[j] - x[i], dy = x[j + 1] - x[i + 1], dz = x[j + 2] - x[i + 2];
            const d2 = dx * dx + dy * dy + dz * dz;
            if (d2 >= H * H || !d2) continue;
            if (Math.abs(m % (NX + 1) - col) < 3 && Math.abs((m / (NX + 1) | 0) - row) < 3) continue;
            const f = (H / Math.sqrt(d2) - 1) * .25;
            x[i] -= dx * f; x[i + 1] -= dy * f; x[i + 2] -= dz * f;
            x[j] += dx * f; x[j + 1] += dy * f; x[j + 2] += dz * f;
        }
    }
}
/* Toglie la rotazione globale, così il foglio si apre rivolto verso chi guarda. */
function align(x, quat) {
    const c = [0, 0, 0], A = [0, 0, 0, 0, 0, 0, 0, 0, 0], out = new Float32Array(NV * 3);
    for (let k = 0; k < NV * 3; k++) c[k % 3] += x[k] / NV;
    for (let k = 0; k < NV; k++) for (let col = 0; col < 2; col++) for (let row = 0; row < 3; row++)
        A[col * 3 + row] += (x[k * 3 + row] - c[row]) * flat[k * 3 + col];
    for (let it = 0; it < 40; it++) {
        const R = qmat(quat), w = [0, 0, 0];
        let den = 0;
        for (let n = 0; n < 9; n += 3) {
            w[0] += R[n + 1] * A[n + 2] - R[n + 2] * A[n + 1];
            w[1] += R[n + 2] * A[n] - R[n] * A[n + 2];
            w[2] += R[n] * A[n + 1] - R[n + 1] * A[n];
            den += R[n] * A[n] + R[n + 1] * A[n + 1] + R[n + 2] * A[n + 2];
        }
        const scale = 1 / (Math.abs(den) + 1e-9), angle = Math.hypot(...w) * scale;
        if (angle < 1e-6) break;
        const next = qmul(qaxis(w.map(v => v * scale / angle), angle), quat), len = Math.hypot(...next);
        next.forEach((v, n) => { quat[n] = v / len; });
    }
    const R = qmat(quat);
    for (let k = 0; k < NV * 3; k += 3) for (let col = 0; col < 3; col++)
        out[k + col] = R[col * 3] * (x[k] - c[0]) + R[col * 3 + 1] * (x[k + 1] - c[1]) + R[col * 3 + 2] * (x[k + 2] - c[2]);
    return out;
}
/* Toglie l'effetto "scodella" a metà apertura, lasciando intatte le grinze. */
function flatten(f, amount) {
    if (amount <= 0) return f;
    const M = Array.from({ length: 6 }, () => new Array(7).fill(0));
    const terms = k => [f[k] * f[k], f[k + 1] * f[k + 1], f[k] * f[k + 1], f[k], f[k + 1], 1];
    for (let k = 0; k < NV * 3; k += 3) {
        const t = terms(k);
        for (let r = 0; r < 6; r++) { for (let c = 0; c < 6; c++) M[r][c] += t[r] * t[c]; M[r][6] += t[r] * f[k + 2]; }
    }
    for (let c = 0; c < 6; c++) for (let r = 0; r < 6; r++) if (r !== c && M[c][c]) {
        const q = M[r][c] / M[c][c];
        for (let n = c; n < 7; n++) M[r][n] -= q * M[c][n];
    }
    const fit = M.map((row, r) => row[6] / (row[r] || 1)), out = Float32Array.from(f);
    for (let k = 0; k < NV * 3; k += 3) out[k + 2] -= amount * terms(k).reduce((sum, v, n) => sum + v * fit[n], 0);
    return out;
}
function* crumple() {
    const x = Float64Array.from(flat), prev = Float64Array.from(flat), [edges, bend, long] = links();
    for (let k = 0; k < NV * 3; k += 3)
        x[k + 2] = prev[k + 2] = .034 * Math.sin(9 * x[k] + 1.7) * Math.cos(7 * x[k + 1] + .4) +
            .022 * Math.sin(17 * x[k] - 13 * x[k + 1]) + (rnd() - .5) * .012;
    const lumps = Array.from({ length: 11 }, () => {
        const a = rnd() * 6.283, z = rnd() * 2 - 1, r = Math.sqrt(1 - z * z);
        return [r * Math.cos(a), r * Math.sin(a), z, rnd() * .62 - .4];
    });
    const solve = (set, stiffness) => {
        for (let n = 0; n < set.rest.length; n++) {
            const i = set.a[n], j = set.b[n];
            const dx = x[j] - x[i], dy = x[j + 1] - x[i + 1], dz = x[j + 2] - x[i + 2];
            const d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-9, f = (d - set.rest[n]) / d * .5 * stiffness;
            x[i] += dx * f; x[i + 1] += dy * f; x[i + 2] += dz * f;
            x[j] -= dx * f; x[j + 1] -= dy * f; x[j + 2] -= dz * f;
        }
    };
    const R0 = Math.hypot(.5, ASPECT / 2), R1 = .3, steps = (FRAMES - 1) * SUB;
    const frames = [Float32Array.from(flat)], quat = [0, 0, 0, 1];
    for (let t = 1; t <= steps; t++) {
        const radius = R1 + (R0 - R1) * Math.pow(1 - t / steps, 1.7), depth = .075 + .3 * Math.pow(t / steps, 2.6);
        for (let c = 0; c < NV * 3; c++) { const v = (x[c] - prev[c]) * .8; prev[c] = x[c]; x[c] += v; }
        // nella fase finale i bordi vengono ripiegati verso l'interno, come con le mani
        const tuck = Math.pow(t / steps, 3);
        for (let k = 0; k < NV; k++) {
            const i = k % (NX + 1), j = k / (NX + 1) | 0;
            const f = 1 - tuck * (Math.min(i, NX - i, j, NY - j) < 5 ? .035 : .008);
            x[k * 3] *= f; x[k * 3 + 1] *= f; x[k * 3 + 2] *= f;
        }
        for (let it = 0; it < 7; it++) {
            solve(edges, 1); solve(bend, .1); solve(long, .045);
            for (let k = 0; k < NV * 3; k += 3) {
                const d = norm(x[k], x[k + 1], x[k + 2]);
                let limit = radius;
                for (const l of lumps) {
                    const dot = (x[k] * l[0] + x[k + 1] * l[1] + x[k + 2] * l[2]) / (d || 1);
                    if (dot > 0) limit += radius * l[3] * dot * dot * dot * dot;
                }
                if (d > limit) { const f = 1 - (1 - limit / d) * .6; x[k] *= f; x[k + 1] *= f; x[k + 2] *= f; }
                if (Math.abs(x[k + 2]) > depth) x[k + 2] += (Math.sign(x[k + 2]) * depth - x[k + 2]) * .5;
            }
        }
        repel(x);
        for (const set of [bend, long]) for (let n = 0; n < set.rest.length; n++) {
            const d = dist(x, set.a[n] / 3, set.b[n] / 3);
            if (d < set.rest[n] * .93) set.rest[n] += (d - set.rest[n]) * .22;
        }
        if (t % SUB === 0) frames.push(flatten(align(x, quat), .85 * (1 - smooth(.4, .9, t / steps))));
        yield null;
    }
    return frames;
}

if (typeof document === 'undefined') {
    const run = crumple();
    let step;
    do { step = run.next(); } while (!step.done);
    self.postMessage(step.value, step.value.map(frame => frame.buffer));
    return;
}

const source = document.currentScript && document.currentScript.src;
const $ = id => document.getElementById(id);
const panel = $('giftPanelBottom'), ballStage = $('paperBallStage'), sheet = $('letterSheetStage');
const btn = $('openCrumpledPaperBtn'), textarea = $('letterTextarea');
const paper = sheet && sheet.querySelector('.notebook-paper');
if (!panel || !ballStage || !paper || !btn || !textarea) return;

/* ---------- Carta, testo e grinze ---------- */
const surface = (w, h, dpr) => {
    const c = document.createElement('canvas');
    c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
    const g = c.getContext('2d');
    g.scale(dpr, dpr);
    return [c, g];
};
function writeText(g) {
    const cs = getComputedStyle(textarea), mirror = document.createElement('div');
    const font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    mirror.style.cssText = 'position:absolute;left:-9999px;top:0;visibility:hidden;box-sizing:border-box;white-space:pre-wrap;overflow-wrap:break-word';
    mirror.style.width = textarea.clientWidth + 'px';
    for (const key of ['fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'letterSpacing', 'lineHeight', 'paddingTop', 'paddingRight', 'paddingLeft'])
        mirror.style[key] = cs[key];
    const value = textarea.value;
    mirror.textContent = value;
    document.body.appendChild(mirror);
    const node = mirror.firstChild, base = mirror.getBoundingClientRect(), range = document.createRange();
    g.font = font; g.fillStyle = cs.color; g.textBaseline = 'alphabetic';
    const ascent = g.measureText('Mg').fontBoundingBoxAscent || parseFloat(cs.fontSize) * .9;
    const put = (from, to) => {
        range.setStart(node, from); range.setEnd(node, to);
        const rects = range.getClientRects();
        if (rects.length !== 1) return false;
        const y = rects[0].top - base.top;
        if (y < textarea.clientHeight - 20) g.fillText(value.slice(from, to), rects[0].left - base.left, y + ascent);
        return true;
    };
    for (const word of value.matchAll(/\S+/g)) {
        if (put(word.index, word.index + word[0].length)) continue;
        let at = word.index;
        for (const letter of word[0]) { put(at, at + letter.length); at += letter.length; }
    }
    mirror.remove();
}
function paperTexture(w, h, dpr) {
    const [c, g] = surface(w, h, dpr);
    const points = getComputedStyle(paper).clipPath.match(/[\d.]+%\s+[\d.]+%/g) || [];
    if (points.length > 2) {
        g.beginPath();
        points.forEach((p, n) => {
            const [a, b] = p.split(/\s+/).map(parseFloat);
            g[n ? 'lineTo' : 'moveTo'](a * w / 100, b * h / 100);
        });
        g.clip();
    }
    g.fillStyle = '#F6EDD9'; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(176,160,134,.42)';
    for (let y = 27; y < h; y += 28) g.fillRect(0, y, w, 1);
    g.fillStyle = 'rgba(214,128,128,.45)'; g.fillRect(36, 0, 1.5, h);
    for (const hole of paper.querySelectorAll('span')) {
        const r = hole.offsetWidth / 2 || 7;
        let x = r, y = r;
        for (let e = hole; e && e !== paper; e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop; }
        g.beginPath(); g.arc(x, y, r - .5, 0, 6.283);
        g.fillStyle = '#FCE4EC'; g.fill();
        g.strokeStyle = '#DFC9AE'; g.lineWidth = 1; g.stroke();
    }
    writeText(g);
    return c;
}
function creaseTexture(w, h, dpr) {
    const W = Math.round(w), H = Math.round(h), r = random(29), seeds = [];
    for (let j = 0; j < 8; j++) for (let i = 0; i < 5; i++) seeds.push({
        x: (i + .5 + (r() - .5) * .95) * W / 5, y: (j + .5 + (r() - .5) * .95) * H / 8,
        tx: (r() - .5) * .0011, ty: (r() - .5) * .0011, base: (r() - .5) * .012 });
    const folds = [[.5, .34, .07], [.48, .67, -.11], [.57, .5, 1.53]].map(([x, y, a]) =>
        [x * W, y * H, Math.sin(a), -Math.cos(a)]);
    const small = document.createElement('canvas');
    small.width = W; small.height = H;
    const ctx = small.getContext('2d'), image = ctx.createImageData(W, H), px = image.data;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        let d1 = 1e9, d2 = 1e9, a = 0, b = 0;
        for (let k = 0; k < seeds.length; k++) {
            const s = seeds[k], d = (x - s.x) * (x - s.x) + (y - s.y) * (y - s.y);
            if (d < d1) { d2 = d1; b = a; d1 = d; a = k; } else if (d < d2) { d2 = d; b = k; }
        }
        const near = seeds[a], edge = Math.sqrt(d2) - Math.sqrt(d1);
        let tone = .974 + near.base + (x - near.x) * near.tx + (y - near.y) * near.ty;
        // solo alcuni confini diventano pieghe visibili, con forza diversa
        const crease = Math.max(0, (Math.min(a, b) * 7 + Math.max(a, b) * 13) % 10 - 5) / 4;
        if (edge < 1.8) tone -= (1 - edge / 1.8) * .045 * crease;
        else if (edge < 8) tone += .012 * crease * (1 - edge / 8);
        for (const [fx, fy, nx, ny] of folds) {
            const d = (x - fx) * nx + (y - fy) * ny, far = Math.abs(d);
            if (far < 40) tone += (d > 0 ? .022 : -.028) * Math.pow(1 - far / 40, 2);
        }
        const v = clamp(tone, .9, 1) * 255, n = (y * W + x) * 4;
        px[n] = v; px[n + 1] = v - 1; px[n + 2] = v - 2.5; px[n + 3] = 255;
    }
    ctx.putImageData(image, 0, 0);
    const [c, g] = surface(w, h, dpr);
    g.drawImage(small, 0, 0, w, h);
    return c;
}

/* ---------- Disegno 3D con ombre ---------- */
const VERT = `#version 300 es
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNormal;
layout(location=2) in vec2 aUv; layout(location=3) in float aAo;
layout(location=4) in vec2 aArtUv;
uniform vec3 uView; uniform mat4 uLight; uniform float uCast;
out vec3 vPos, vNormal; out vec2 vUv, vArtUv; out float vAo; out vec4 vShadow;
void main(){
  vPos=aPos; vNormal=aNormal; vUv=aUv; vArtUv=aArtUv; vAo=aAo; vShadow=uLight*vec4(aPos,1.);
  float w=(uView.z-aPos.z)/uView.z;
  gl_Position=uCast>.5 ? vShadow : vec4(aPos.x/uView.x, aPos.y/uView.y, -aPos.z/2000.*w, w);
}`;
const FRAG = `#version 300 es
precision highp float; precision highp sampler2DShadow;
in vec3 vPos, vNormal; in vec2 vUv, vArtUv; in float vAo; in vec4 vShadow;
uniform sampler2D uTex, uCrease, uArt; uniform sampler2DShadow uShadow;
uniform float uCast, uFacet, uCreaseAmt, uShade, uGrain, uArtAmt, uBodyAmt, uArtPixel;
out vec4 color;
float hash(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float lit(){
  vec3 p=vShadow.xyz*.5+.5; float sum=0.;
  for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++)
    sum+=texture(uShadow,vec3(p.xy+vec2(x,y)*.0016, min(p.z-.008,1.)));
  return sum/9.;
}
void main(){
  vec4 t=texture(uTex,vUv);
  if(t.a<.5) discard;
  if(uCast>.5){ color=vec4(1); return; }
  vec3 face=normalize(cross(dFdx(vPos),dFdy(vPos)));
  vec3 soft=normalize(vNormal); if(dot(soft,face)<0.) soft=-soft;
  // Materiale carta: normali morbide, fibra opaca e ombre calde.
  // UV solidali al foglio: la grana segue le pieghe senza scivolare.
  vec3 n=normalize(mix(soft,face,mix(uFacet,uFacet*.28,uGrain)));
  vec3 base=gl_FrontFacing ? t.rgb : mix(vec3(.970,.929,.849),t.rgb,.16);
  base*=mix(1.,texture(uCrease,vUv).r,uCreaseAmt);
  vec2 fibreUv=vUv*vec2(420.,630.);
  float fibre=noise(fibreUv*vec2(.55,1.3));
  float flecks=noise(vUv*vec2(145.,218.));
  float softGrain=noise(vUv*vec2(28.,45.));
  float grain=(fibre-.5)*.12+(flecks-.5)*.075+(softGrain-.5)*.05;
  base*=1.+grain*uGrain;
  vec3 lightDir=vec3(-.47,.59,.66);
  float shadow=mix(1.,lit(),uShade);
  float d=max(dot(n,lightDir),0.)*shadow;
  float li=.66+.515*d;
  vec3 original=base*li*vAo*mix(vec3(1.,.915,.905),vec3(1.),clamp((li-.66)*3.,0.,1.));
  float wrapped=max((dot(n,lightDir)+.28)/1.28,0.);
  float fill=.12*max(dot(n,vec3(.65,.12,.75)),0.);
  float diffuse=.57+.48*wrapped*shadow+fill;
  float grazing=pow(1.-clamp(abs(n.z),0.,1.),2.)*.032;
  vec3 warmShadow=mix(vec3(.98,.84,.68),vec3(1.,.985,.957),clamp(wrapped*shadow,0.,1.));
  vec3 paper=base*diffuse*warmShadow*mix(vAo,1.,.12)+vec3(grazing)*shadow;
  vec3 c=mix(original,paper,uGrain);
  // L'illustrazione approvata è proiettata sui vertici del foglio chiuso.
  // Durante l'apertura le coordinate seguono la superficie (non lo schermo).
  vec4 art=texture(uArt,vArtUv);
  // Una piega appena scoperta non deve mostrare la vecchia foto allungata.
  float du=length(vec2(dFdx(vArtUv.x),dFdy(vArtUv.x)));
  float dv=length(vec2(dFdx(vArtUv.y),dFdy(vArtUv.y)));
  float density=smoothstep(.52,.92,min(du,dv)/max(uArtPixel,.0001));
  float artCoverage=smoothstep(.03,.85,art.a)*uArtAmt*density;
  vec3 illustrated=art.rgb*mix(.94,1.035,wrapped);
  c=mix(c,illustrated,artCoverage);
  color=vec4(clamp(c,0.,1.)*uBodyAmt,uBodyAmt);
}`;
const ART_GRID = 20;
const ART_VERTS = ART_GRID*ART_GRID*4;
const PHOTO_VERT = `#version 300 es
layout(location=0) in vec3 aPos; layout(location=1) in vec2 aUv; layout(location=2) in float aFade;
uniform vec2 uView; out vec2 vUv; out float vFade;
void main(){vUv=aUv;vFade=aFade;gl_Position=vec4(aPos.xy/uView,-aPos.z/2000.,1.);}`;
const PHOTO_FRAG = `#version 300 es
precision highp float; in vec2 vUv; in float vFade; uniform sampler2D uArt;
uniform float uOpacity; out vec4 color;
void main(){vec4 p=texture(uArt,vUv);float a=p.a*uOpacity*vFade;if(a<.006)discard;color=vec4(p.rgb*a,a);}`;
function makeRenderer() {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true });
    if (!gl) return null;
    const program = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, src); gl.compileShader(shader); gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(program)); return null; }
    gl.useProgram(program);
    const u = {};
    for (const name of ['uView', 'uLight', 'uCast', 'uFacet', 'uCreaseAmt', 'uShade', 'uGrain', 'uTex', 'uCrease', 'uShadow', 'uArt', 'uArtAmt', 'uBodyAmt', 'uArtPixel'])
        u[name] = gl.getUniformLocation(program, name);
    const mesh = (arrays, indices) => {
        const vao = gl.createVertexArray();
        gl.bindVertexArray(vao);
        const buffers = arrays.map(([data, size], n) => {
            const buffer = gl.createBuffer();
            gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
            gl.enableVertexAttribArray(n); gl.vertexAttribPointer(n, size, gl.FLOAT, false, 0, 0);
            return buffer;
        });
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);
        return { vao, buffers, count: indices.length };
    };
    const pos = new Float32Array(NV * 3), normal = new Float32Array(NV * 3), ao = new Float32Array(NV);
    const artUv = new Float32Array(NV * 2);
    const sheetMesh = mesh([[pos, 3], [normal, 3], [uv, 2], [ao, 1], [artUv, 2]], index);
    const photoPos=new Float32Array(ART_VERTS*3),photoUv=new Float32Array(ART_VERTS*2),photoFade=new Float32Array(ART_VERTS),photoIndex=[];
    for(let y=0;y<ART_GRID;y++)for(let x=0;x<ART_GRID;x++){
        const k=(y*ART_GRID+x)*4;
        photoUv.set([x/ART_GRID,y/ART_GRID,(x+1)/ART_GRID,y/ART_GRID,x/ART_GRID,(y+1)/ART_GRID,(x+1)/ART_GRID,(y+1)/ART_GRID],k*2);
        photoIndex.push(k,k+1,k+2,k+1,k+3,k+2);
    }
    const photoMesh=mesh([[photoPos,3],[photoUv,2],[photoFade,1]],photoIndex);
    const photoProgram=gl.createProgram();
    for(const [type,src] of [[gl.VERTEX_SHADER,PHOTO_VERT],[gl.FRAGMENT_SHADER,PHOTO_FRAG]]){
        const shader=gl.createShader(type);gl.shaderSource(shader,src);gl.compileShader(shader);gl.attachShader(photoProgram,shader);
    }
    gl.linkProgram(photoProgram);
    if(!gl.getProgramParameter(photoProgram,gl.LINK_STATUS)){console.warn(gl.getProgramInfoLog(photoProgram));return null;}
    const photoView=gl.getUniformLocation(photoProgram,'uView'),photoOpacity=gl.getUniformLocation(photoProgram,'uOpacity'),photoSampler=gl.getUniformLocation(photoProgram,'uArt');
    const texture = unit => {
        const tex = gl.createTexture();
        gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        return tex;
    };
    const paperTex = texture(0), creaseTex = texture(1), shadowTex = texture(2), SIZE = 1024;
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, SIZE, SIZE, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shadowTex, 0);
    const empty = texture(3);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, 1, 1, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
    // anche la riserva deve essere una texture "da ombra", altrimenti il disegno fallisce
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
    const artTex = texture(4);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0,0,0,0]));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.uniform1i(u.uTex, 0); gl.uniform1i(u.uCrease, 1); gl.uniform1i(u.uArt, 4);
    const update = (buffer, data) => { gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data); };
    let view = [1, 1];

    return {
        canvas, pos, normal, ao, artUv, photoPos, photoFade,
        artwork(image) {
            gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, artTex);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
            gl.generateMipmap(gl.TEXTURE_2D);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
            update(sheetMesh.buffers[4], artUv);
        },
        size(w, h, dpr) {
            canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
            view = [w / 2, h / 2];
        },
        textures(paperImage, creaseImage) {
            [[paperTex, paperImage, 0], [creaseTex, creaseImage, 1]].forEach(([tex, image, unit]) => {
                gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex);
                gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
                gl.generateMipmap(gl.TEXTURE_2D);
                gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
            });
        },
        draw({ center, radius, facet, crease, shade, grain, artAmount = 0, bodyAmount=1, photoAmount=0, artPixel=.004 }) {
            gl.useProgram(program);
            const L = LIGHT, len = Math.hypot(L[2], L[0]);
            const right = [L[2] / len, 0, -L[0] / len];
            const up = [L[1] * right[2] - L[2] * right[1], L[2] * right[0] - L[0] * right[2], L[0] * right[1] - L[1] * right[0]];
            const axes = [right, up, L.map(v => -v / 2.4)], m = new Float32Array(16);
            axes.forEach((axis, row) => {
                for (let col = 0; col < 3; col++) m[col * 4 + row] = axis[col] / radius;
                m[12 + row] = -(axis[0] * center[0] + axis[1] * center[1] + axis[2] * center[2]) / radius;
            });
            m[15] = 1;
            update(sheetMesh.buffers[0], pos); update(sheetMesh.buffers[1], normal); update(sheetMesh.buffers[3], ao);
            gl.uniformMatrix4fv(u.uLight, false, m);
            gl.uniform3f(u.uView, view[0], view[1], DEPTH);
            gl.uniform1f(u.uFacet, facet); gl.uniform1f(u.uCreaseAmt, crease);
            gl.uniform1f(u.uShade, shade); gl.uniform1f(u.uGrain, grain); gl.uniform1f(u.uArtAmt, artAmount); gl.uniform1f(u.uBodyAmt, bodyAmount); gl.uniform1f(u.uArtPixel,artPixel);
            // passata 1: ombre
            gl.uniform1i(u.uShadow, 3);
            gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, SIZE, SIZE);
            gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND);
            gl.clear(gl.DEPTH_BUFFER_BIT);
            gl.uniform1f(u.uCast, 1);
            gl.bindVertexArray(sheetMesh.vao); gl.drawElements(gl.TRIANGLES, sheetMesh.count, gl.UNSIGNED_SHORT, 0);
            // passata 2: il foglio
            gl.uniform1i(u.uShadow, 2); gl.uniform1f(u.uCast, 0);
            gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height);
            gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
            gl.bindVertexArray(sheetMesh.vao); gl.drawElements(gl.TRIANGLES, sheetMesh.count, gl.UNSIGNED_SHORT, 0);
            if(photoAmount>0){
                // Ogni lembo mantiene la sua texture e ruota con la piega originale.
                gl.useProgram(photoProgram);gl.uniform2f(photoView,view[0],view[1]);
                gl.uniform1i(photoSampler,4);gl.uniform1f(photoOpacity,photoAmount);
                gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,artTex);
                update(photoMesh.buffers[0],photoPos);update(photoMesh.buffers[2],photoFade);gl.bindVertexArray(photoMesh.vao);
                gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.disable(gl.CULL_FACE);gl.enable(gl.BLEND);
                gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
                gl.drawElements(gl.TRIANGLES,photoMesh.count,gl.UNSIGNED_SHORT,0);
                gl.disable(gl.BLEND);
            }
        }
    };
}

/* ---------- Coreografia ---------- */
const KEYS = [[0, 1], [320, 1], [820, .66], [980, .64], [1480, .39], [1640, .37], [2180, .14], [2300, .12], [REVEAL, 0]];
const PULLS = [[320, 1], [980, -1], [1640, .7]];
function crumpleAt(t) {
    for (let i = 1; i < KEYS.length; i++) if (t < KEYS[i][0]) {
        const [t0, s0] = KEYS[i - 1], [t1, s1] = KEYS[i], p = clamp((t - t0) / (t1 - t0));
        return s0 + (s1 - s0) * (i === KEYS.length - 1 ? easeInOut(p) : easeOut(p));
    }
    return 0;
}
function poseAt(t, L, from) {
    const s = crumpleAt(t), move = easeInOut(clamp((t - 250) / 2400)), arc = Math.sin(Math.PI * clamp(t / REVEAL));
    const wait = t < 320 ? Math.sin(Math.PI * t / 320) : 0, settle = Math.sin(Math.PI * clamp((t - 2500) / 450)) * .024;
    let jerk = 0, pop = 0;
    for (const [at, side] of PULLS) if (t > at && t < at + 500) {
        const wave = Math.sin(Math.PI * (t - at) / 500);
        jerk += wave * side; pop += wave;
    }
    const k = 1 - clamp(t / 320);
    const spin = jerk * .13 + (t < 320 ? Math.sin(t * .075) * .1 * t / 320 : 0) - from.angle * k;
    const q = qmul(qaxis([1, 0, 0], -.4 * arc), qmul(qaxis([0, 0, 1], spin), qaxis([.3, .5, .81], 1.4 * Math.pow(s, 1.2))));
    return {
        s, q,
        scale: L.pw * (1 + .26 * s * s) * (1 - .09 * wait + .04 * pop + settle) * (1 + (from.scale - 1) * k),
        sy: L.sy,
        center: [L.bx + (L.px - L.bx) * move, L.by + (L.py - L.by) * move - from.y * k, 90 * arc]
    };
}

let frames = null, reach = [], renderer = null, failed = false, state = 'ball';
let layoutNow = null, textures = null, t0 = 0, raf = 0, origin = 0, audio = null, voice = null, shown = false, decorated = false;
const still = { y: 0, angle: 0, scale: 1 };
let from = still;
const paperArt = new Image();
paperArt.src = new URL('../assets/gifts/paper-ball.webp', source || location.href).href;
let artReady = false;
let photoAnchors=null, artPixel=.004;
const sub=(a,b)=>a.map((v,k)=>v-b[k]);
const dot=(a,b)=>a.reduce((n,v,k)=>n+v*b[k],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=a=>{const d=Math.hypot(...a)||1;return a.map(v=>v/d);};
function meshPoint(pos,k){const j=k*3;return [pos[j],pos[j+1],pos[j+2]];}
function projectPoint(pos,k){const j=k*3,w=Math.max(.2,1-pos[j+2]/DEPTH);return [pos[j]/w,pos[j+1]/w];}
function basis(pos,ids){const a=meshPoint(pos,ids[0]),b=meshPoint(pos,ids[1]),c=meshPoint(pos,ids[2]);const x=unit(sub(b,a)),z=unit(cross(x,sub(c,a))),y=unit(cross(z,x));return [x,y,z];}
function anchorWorld(a,pos){const p=[0,0,0];for(let j=0;j<3;j++){const v=meshPoint(pos,a.ids[j]);for(let k=0;k<3;k++)p[k]+=v[k]*a.weights[j];}return p;}
function prepareArtwork(L){
    artReady=paperArt.complete&&paperArt.naturalWidth>0;photoAnchors=null;if(!artReady)return;
    geometry(poseAt(0,L,still));const {pos,artUv}=renderer;
    let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
    for(let k=0;k<NV;k++){const [x,y]=projectPoint(pos,k);artUv[k*2]=x;artUv[k*2+1]=y;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}
    for(let k=0;k<NV;k++){artUv[k*2]=(artUv[k*2]-x0)/Math.max(1,x1-x0);artUv[k*2+1]=1-(artUv[k*2+1]-y0)/Math.max(1,y1-y0);}
    const adjacent=[];for(let i=0;i<index.length;i+=3){const ids=[index[i],index[i+1],index[i+2]];for(let j=0;j<3;j++)if(!adjacent[ids[j]])adjacent[ids[j]]={ids,weights:[0,1,2].map(n=>n===j?1:0)};}
    const anchors=[];
    // Ogni lembo è collegato a UN triangolo, non a punti di pieghe diverse.
    for(let gy=0;gy<ART_GRID;gy++)for(let gx=0;gx<ART_GRID;gx++){
        const u=(gx+.5)/ART_GRID,v=(gy+.5)/ART_GRID;let best=null,depth=-Infinity;
        for(let i=0;i<index.length;i+=3){
            const a=index[i],b=index[i+1],c=index[i+2],ax=artUv[a*2],ay=artUv[a*2+1],bx=artUv[b*2],by=artUv[b*2+1],cx=artUv[c*2],cy=artUv[c*2+1];
            const det=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);if(Math.abs(det)<1e-8)continue;
            const wa=((by-cy)*(u-cx)+(cx-bx)*(v-cy))/det,wb=((cy-ay)*(u-cx)+(ax-cx)*(v-cy))/det,wc=1-wa-wb;
            if(Math.min(wa,wb,wc)<-1e-5)continue;
            const z=pos[a*3+2]*wa+pos[b*3+2]*wb+pos[c*3+2]*wc;if(z>depth){depth=z;best={ids:[a,b,c],weights:[wa,wb,wc]};}
        }
        if(!best){let d=Infinity,nearest=0;for(let k=0;k<NV;k++){const dx=artUv[k*2]-u,dy=artUv[k*2+1]-v,dd=dx*dx+dy*dy;if(dd<d){d=dd;nearest=k;}}best=adjacent[nearest];}
        anchors.push({...best,gx,gy});
    }
    const initialPose=poseAt(0,L,from);geometry(initialPose);
    const width=btn.offsetWidth*210/220*from.scale,height=btn.offsetHeight*210/220*from.scale;
    artPixel=1/Math.max(1,width*ratio());const co=Math.cos(from.angle),si=Math.sin(from.angle);
    for(const a of anchors){
        const base=anchorWorld(a,pos),w=Math.max(.2,1-base[2]/DEPTH),B=basis(pos,a.ids);a.local=[];a.startScale=initialPose.scale;
        for(const [x,y] of [[0,0],[1,0],[0,1],[1,1]]){
            const dx=((a.gx+x)/ART_GRID-.5)*width,dy=(.5-(a.gy+y)/ART_GRID)*height;
            const sx=initialPose.center[0]+co*dx+si*dy,sy=initialPose.center[1]-si*dx+co*dy;
            const offset=[sx*w-base[0],sy*w-base[1],0];a.local.push(B.map(axis=>dot(offset,axis)));
        }
        a.initialNormal=B[2];
    }
    photoAnchors=anchors;renderer.artwork(paperArt);
}
function deformPhoto(t,pose){
    if(!artReady||!photoAnchors||t>=1180)return 0;
    const {pos,photoPos,photoFade}=renderer;
    for(let k=0;k<photoAnchors.length;k++){
        const a=photoAnchors[k],B=basis(pos,a.ids),base=anchorWorld(a,pos),scale=pose.scale/a.startScale;
        // Rotazione rigida nello spazio: nessun allungamento fra due pieghe separate.
        const turn=Math.max(-1,Math.min(1,dot(a.initialNormal,B[2])));
        const localFade=1-smooth(.12,.78,1-turn)*smooth(320,680,t);
        for(let j=0;j<4;j++){
            const local=a.local[j],world=base.map((v,n)=>v+scale*(B[0][n]*local[0]+B[1][n]*local[1]+B[2][n]*local[2]));
            const w=Math.max(.2,1-world[2]/DEPTH),i=(k*4+j)*3;photoPos[i]=world[0]/w;photoPos[i+1]=world[1]/w;photoPos[i+2]=world[2];photoFade[k*4+j]=localFade;
        }
    }
    return 1-smooth(500,1180,t);
}

function geometry(pose) {
    const f = pose.s * (FRAMES - 1), i = Math.min(FRAMES - 2, f | 0), mix = f - i;
    const A = frames[i], B = frames[i + 1], R = qmat(pose.q), dim = smooth(.04, .6, pose.s);
    const radius = reach[i] + (reach[i + 1] - reach[i]) * mix, { pos, normal, ao } = renderer;
    for (let k = 0; k < NV; k++) {
        const n = k * 3;
        const x = A[n] + (B[n] - A[n]) * mix, y = (A[n + 1] + (B[n + 1] - A[n + 1]) * mix) * pose.sy;
        const z = A[n + 2] + (B[n + 2] - A[n + 2]) * mix;
        for (let c = 0; c < 3; c++) pos[n + c] = pose.center[c] + (R[c] * x + R[3 + c] * y + R[6 + c] * z) * pose.scale;
        ao[k] = 1 - .42 * dim * (1 - smooth(.25, .92, Math.hypot(x, y, z) / radius));
    }
    normal.fill(0);
    for (let t = 0; t < index.length; t += 3) {
        const a = index[t] * 3, b = index[t + 1] * 3, c = index[t + 2] * 3;
        const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2];
        const vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
        const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
        for (const n of [a, b, c]) { normal[n] += nx; normal[n + 1] += ny; normal[n + 2] += nz; }
    }
    return radius;
}
function render(t, L, ground) {
    const pose = poseAt(t, L, from), unit = geometry(pose);
    const radius = Math.max(unit * pose.scale * 1.25, L.pw * .7);
    const photoAmount=deformPhoto(t,pose);
    renderer.draw({
        center: pose.center, radius,
        facet: .35 + .55 * smooth(0, .25, pose.s),
        crease: 1 - smooth(0, .45, pose.s),
        shade: .66 * smooth(.01, .14, pose.s),
        grain: 1 - smooth(2400, REVEAL, t),
        artAmount: artReady ? smooth(.22,.88,pose.s) : 0, artPixel,
        bodyAmount: photoAnchors ? smooth(240,560,t) : 1, photoAmount
    });
    // Ombra morbida sullo sfondo: più il foglio è sollevato, più è lontana e sfumata.
    const lift = pose.center[2] / 90, alpha = ground * (1 - smooth(2450, REVEAL, t));
    const shadowMix=photoAnchors?smooth(0,720,t):1;
    const sx=(7+6*pose.s+9*lift)*shadowMix;
    const sy=18*(1-shadowMix)+(11+10*pose.s+16*lift)*shadowMix;
    const blur=28*(1-shadowMix)+(12+10*lift)*shadowMix;
    const opacity=.24*(1-shadowMix)+alpha*shadowMix;
    renderer.canvas.style.filter = opacity ? `drop-shadow(${sx}px ${sy}px ${blur}px rgba(110,30,59,${opacity}))` : 'none';
}

function offsetIn(el) {
    let x = 0, y = 0;
    for (let e = el; e && e !== panel; e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop; }
    return { x, y, w: el.offsetWidth, h: el.offsetHeight };
}
function measure() {
    const W = panel.clientWidth, H = panel.clientHeight, p = offsetIn(paper), b = offsetIn(btn);
    if (!W || !p.w || !p.h || !b.w) return null;
    return {
        W, H, pw: p.w, ph: p.h, sy: p.h / p.w / ASPECT,
        px: p.x + p.w / 2 - W / 2, py: H / 2 - p.y - p.h / 2,
        bx: b.x + b.w / 2 - W / 2, by: H / 2 - b.y - b.h / 2
    };
}
const ratio = () => Math.min(window.devicePixelRatio || 1, 2);
function prepareTextures(L) {
    const dpr = ratio();
    textures = [paperTexture(L.pw, L.ph, dpr), creaseTexture(L.pw, L.ph, dpr)];
    renderer.textures(...textures);
}

const style = document.createElement('style');
style.textContent = `
.lu-canvas{position:absolute;inset:0;width:100%;height:100%;z-index:45;pointer-events:none;display:none}
.lu-ball{position:absolute;left:50%;top:50%;width:300px;height:300px;max-width:none;transform:translate(-50%,-50%);pointer-events:none;display:none}
.lu-ready>svg{visibility:visible}.lu-ready>.lu-ball{display:none}
.paper-ball-stage.lu-fade{transform:none;transition:opacity .3s ease}
.letter-sheet-stage.lu-3d{transition:none;transform:none}
.lu-crease{position:absolute;inset:0;width:100%;height:100%;mix-blend-mode:multiply;pointer-events:none;z-index:9}
.lu-3d h2,.lu-3d .washi-tape-top,.lu-3d .anim-cat-0{transition:opacity .4s ease,translate .6s cubic-bezier(.34,1.56,.64,1),scale .4s cubic-bezier(.34,1.56,.64,1)}
.lu-3d h2{transition-delay:.12s}.lu-3d .anim-cat-0{transition-delay:.3s}
.lu-pending h2{opacity:0;translate:0 16px}
.lu-pending .washi-tape-top{opacity:0;scale:1.8}
.lu-pending .anim-cat-0{opacity:0;translate:-28px 40px}`;
document.head.appendChild(style);
const canvasBall = document.createElement('canvas');
canvasBall.className = 'lu-ball';
btn.appendChild(canvasBall);

function drawBall() {
    if (!frames || !renderer || state !== 'ball') return;
    const L = measure();
    if (!L) return;
    renderer.size(300, 300, ratio());
    prepareTextures(L);
    from = still;
    render(0, { ...L, bx: 0, by: 0, px: 0, py: 0 }, 0);
    canvasBall.width = renderer.canvas.width; canvasBall.height = renderer.canvas.height;
    canvasBall.getContext('2d').drawImage(renderer.canvas, 0, 0);
    btn.classList.add('lu-ready');
}

function ready(result) {
    frames = result;
    reach = frames.map(f => {
        let max = 0;
        for (let k = 0; k < f.length; k += 3) max = Math.max(max, norm(f[k], f[k + 1], f[k + 2]));
        return max;
    });
    try { if (setup()) (document.fonts ? document.fonts.ready : Promise.resolve()).then(drawBall); }
    catch (error) { failed = true; console.warn('Animazione lettera non disponibile:', error); }
}
let job = null;
function work(budget) {
    if (frames) return true;
    job = job || crumple();
    const end = performance.now() + budget;
    let step;
    do { step = job.next(); } while (!step.done && performance.now() < end);
    if (step.done) ready(step.value);
    return step.done;
}
// Riserva se il Web Worker non parte: calcolo a piccoli pezzi.
function background() { if (!work(10)) setTimeout(background, 20); }
function prepare() {
    try {
        const worker = new Worker(source);
        worker.onmessage = event => { worker.terminate(); if (!frames) ready(event.data); };
        worker.onerror = () => { worker.terminate(); background(); };
    } catch (error) { background(); }
}
function setup() {
    if (renderer || failed) return !failed;
    renderer = makeRenderer();
    if (!renderer) { failed = true; return false; }
    renderer.canvas.className = 'lu-canvas';
    renderer.canvas.setAttribute('aria-hidden', 'true');
    panel.appendChild(renderer.canvas);
    renderer.canvas.addEventListener('webglcontextlost', () => { failed = true; finish(); btn.classList.remove('lu-ready'); });
    return true;
}
/* ---------- Fruscio della carta, generato al momento ---------- */
function rustle() {
    try {
        const Context = window.AudioContext || window.webkitAudioContext;
        if (!Context) return;
        audio = audio || new Context();
        audio.resume();
        const rate = audio.sampleRate, length = Math.floor(rate * 3.3);
        const buffer = audio.createBuffer(1, length, rate), data = buffer.getChannelData(0);
        let amp = 0, decay = 0, last = 0, low = 0, speed = 0;
        for (let i = 0; i < length; i++) {
            const t = i / rate * 1000;
            if (i % 256 === 0) speed = clamp(Math.abs(crumpleAt(t + 15) - crumpleAt(t - 15)) * 20 + (t < 300 ? .22 : 0) +
                (t > 2250 && t < 2900 ? .2 * Math.sin(Math.PI * (t - 2250) / 650) : 0));
            const white = Math.random() * 2 - 1;
            if (Math.random() < speed * 240 / rate) {
                amp = .12 + Math.pow(Math.random(), 3) * .88;
                decay = Math.exp(-1 / (rate * (.0008 + Math.random() * .004)));
            }
            amp *= decay;
            low += (white - low) * .2;
            data[i] = (white - last) * amp * .5 + low * speed * .15;
            if (t > 3000 && t < 3140) data[i] += Math.sin((t - 3000) * 1.05) * Math.exp(-(t - 3000) / 24) * .45;
            last = white;
        }
        const source = audio.createBufferSource(), filter = audio.createBiquadFilter(), gain = audio.createGain();
        source.buffer = buffer;
        filter.type = 'highpass'; filter.frequency.value = 140;
        gain.gain.value = .55;
        source.connect(filter).connect(gain).connect(audio.destination);
        source.start();
        voice = source;
    } catch (error) { console.warn('Suono della carta non disponibile:', error); }
}
function hush() { try { voice && voice.stop(); } catch (e) {} voice = null; }
const buzz = pattern => { try { navigator.vibrate && navigator.vibrate(pattern); } catch (e) {} };

/* ---------- Regia ---------- */
function creaseOverlay() {
    let overlay = paper.querySelector('.lu-crease');
    if (!overlay) {
        overlay = document.createElement('canvas');
        overlay.className = 'lu-crease';
        overlay.setAttribute('aria-hidden', 'true');
        paper.appendChild(overlay);
    }
    overlay.width = textures[1].width; overlay.height = textures[1].height;
    overlay.getContext('2d').drawImage(textures[1], 0, 0);
}
function reveal() {
    if (shown) return;
    shown = true;
    creaseOverlay();
    sheet.classList.add('lu-3d', 'lu-pending', 'is-unfolded');
}
function decorate() {
    if (decorated) return;
    decorated = true;
    reveal();
    void sheet.offsetWidth;
    sheet.classList.remove('lu-pending');
    if (typeof window.spawnHeartBurst === 'function') window.spawnHeartBurst(10);
}
function finish() {
    if (state !== 'run') return;
    cancelAnimationFrame(raf);
    decorate();
    state = 'open';
    renderer.canvas.style.display = 'none';
    photoAnchors = null;
}
function frame(t) {
    if (t >= REVEAL) reveal();
    if (t >= REVEAL + 60) decorate();
    renderer.canvas.style.opacity = String(1 - smooth(REVEAL + 40, END, t));
    render(Math.min(t, REVEAL), layoutNow, .27);
}
function tick(now) {
    if (state !== 'run') return;
    const t = Math.max(0, now - t0);
    if (t >= END || Math.abs(panel.getBoundingClientRect().top - origin) > 90) return finish();
    frame(t);
    raf = requestAnimationFrame(tick);
}
function play() {
    if (state === 'run') return true;
    if (failed || matchMedia('(prefers-reduced-motion: reduce)').matches || document.body.classList.contains('profile-reduce-motion')) return false;
    try {
        while (!work(1000)) {}
        if (!setup()) return false;
        layoutNow = measure();
        if (!layoutNow) return false;
        const float = new DOMMatrixReadOnly(getComputedStyle(btn).transform.replace('none', ''));
        from = { y: float.m42, angle: Math.atan2(float.m12, float.m11), scale: Math.hypot(float.m11, float.m12) };
        renderer.size(layoutNow.W, layoutNow.H, ratio());
        prepareTextures(layoutNow);
        prepareArtwork(layoutNow);
        state = 'run'; shown = false; decorated = false;
        renderer.canvas.style.display = 'block';
        frame(0);
        ballStage.classList.add('lu-fade', 'is-hidden-ball');
        btn.classList.remove('lu-ready');
        btn.querySelector('svg').style.visibility = 'hidden';
        origin = panel.getBoundingClientRect().top;
        rustle();
        buzz([14, 306, 22, 638, 22, 638, 18, 1340, 35]);
        t0 = performance.now();
        raf = requestAnimationFrame(tick);
        return true;
    } catch (error) {
        console.warn('Animazione lettera non disponibile:', error);
        failed = true; state = 'ball';
        if (renderer) renderer.canvas.style.display = 'none';
        photoAnchors=null;
        return false;
    }
}
function reset() {
    state = 'ball';
    photoAnchors=null; artReady=false;
    sheet.classList.remove('lu-3d', 'lu-pending');
    ballStage.classList.remove('lu-fade', 'is-hidden-ball');
    btn.querySelector('svg').style.visibility = '';
    drawBall();
}

// Un tocco durante l'animazione la porta subito alla fine.
panel.addEventListener('click', () => {
    if (state !== 'run' || performance.now() - t0 < 350) return;
    t0 = Math.min(t0, performance.now() - REVEAL);
    hush(); buzz(0);
}, true);
new MutationObserver(() => { if (state === 'open' && !sheet.classList.contains('is-unfolded')) reset(); })
    .observe(sheet, { attributes: true, attributeFilter: ['class'] });
if (window.ResizeObserver) new ResizeObserver(() => setTimeout(drawBall, 60)).observe(btn);

window.LetterUnfold = {
    play,
    // usato per controllare i singoli momenti dell'animazione
    seek(t) { cancelAnimationFrame(raf); if (state === 'run') frame(t); }
};
setTimeout(prepare, 200);
})();

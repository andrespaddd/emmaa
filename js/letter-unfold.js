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
    const simulation = step.value;
    self.postMessage({ frames: simulation, edges: creaseEdges(simulation) }, simulation.map(frame => frame.buffer));
    return;
}

// Il binario contiene i Float32 originali e gli angoli diedri in Float64, senza quantizzazione.
function decodePhysics(buffer){
    const v=new DataView(buffer),header=20;
    if(v.byteLength<header||v.getUint32(0,true)!==0x414d4d45||v.getUint32(4,true)!==1||v.getUint32(8,true)!==NV||v.getUint32(12,true)!==FRAMES)throw new Error('Dati fisici incompatibili');
    const count=v.getUint32(16,true),length=NV*3,frameBytes=FRAMES*length*4;
    if(count!==2816||v.byteLength!==header+frameBytes+count*16)throw new Error('Dati fisici incompleti');
    const frames=[];let offset=header;
    for(let i=0;i<FRAMES;i++){
        const frame=new Float32Array(length);
        for(let j=0;j<length;j++,offset+=4){const x=v.getFloat32(offset,true);if(!Number.isFinite(x))throw new Error('Vertice non valido');frame[j]=x;}
        frames.push(frame);
    }
    const edges=[];
    for(let i=0;i<count;i++,offset+=16){
        const a=v.getUint16(offset,true),b=v.getUint16(offset+2,true),sign=v.getInt8(offset+4),strength=v.getFloat64(offset+8,true);
        if(a>=NV||b>=NV||a===b||![-1,1].includes(sign)||!Number.isFinite(strength)||strength<0||strength>Math.PI)throw new Error('Piega non valida');
        edges.push({a,b,sign,strength});
    }
    return {frames,edges};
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
    const value = textarea.value, visibleHeight = textarea.clientHeight;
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
        if (y < visibleHeight - 20) g.fillText(value.slice(from, to), rects[0].left - base.left, y + ascent);
        return true;
    };
    for (const word of value.matchAll(/\S+/g)) {
        if (put(word.index, word.index + word[0].length)) continue;
        let at = word.index;
        for (const letter of word[0]) { put(at, at + letter.length); at += letter.length; }
    }
    mirror.remove();
}
// Il materiale viene misurato dalla stessa fotografia mostrata a riposo.
function paperColorFromPixels(rgba) {
    const samples = [];
    for (let i=0;i<rgba.length;i+=4) {
        const r=rgba[i],g=rgba[i+1],b=rgba[i+2];
        if (rgba[i+3]<245 || r<g || g<b || r-b<8 || r-g>65 || g-b>65) continue;
        const light=.2126*r+.7152*g+.0722*b;
        if(light>90 && light<250) samples.push([light,r,g,b]);
    }
    if(samples.length<20) return null;
    samples.sort((a,b)=>a[0]-b[0]);
    // Campiona i mezzitoni illuminati, non le ombre della pallina o i riflessi bruciati.
    const lo=Math.floor(samples.length*.57),hi=Math.max(lo+1,Math.floor(samples.length*.77));
    return [1,2,3].map(k=>Math.round(samples.slice(lo,hi).reduce((sum,p)=>sum+p[k],0)/(hi-lo)));
}
function paperRgb() {
    return getComputedStyle(paper).backgroundColor.match(/[\d.]+/g).slice(0,3).map(Number);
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
    g.fillStyle = getComputedStyle(paper).backgroundColor; g.fillRect(0, 0, w, h);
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
// Mappa delle pieghe vere: misura gli angoli diedri fra i triangoli adiacenti
// durante la simulazione originale. Le grinze rimangono nello stesso punto della carta.
function creaseEdges(simulation) {
    const edges=new Map();
    for(let i=0;i<index.length;i+=3) for(let j=0;j<3;j++){
        const a=index[i+j],b=index[i+(j+1)%3],key=Math.min(a,b)*NV+Math.max(a,b);
        if(edges.has(key)) edges.get(key).second=i;
        else edges.set(key,{a,b,first:i,second:-1,strength:0,sign:1});
    }
    const result=[...edges.values()].filter(e=>e.second>=0);
    for(const frame of simulation.filter((_,i)=>i>=4 && (i%3===0 || i===simulation.length-1))){
        const normals=new Float32Array(index.length);
        for(let i=0;i<index.length;i+=3){
            const a=index[i]*3,b=index[i+1]*3,c=index[i+2]*3;
            const x=frame[b]-frame[a],y=frame[b+1]-frame[a+1],z=frame[b+2]-frame[a+2];
            const X=frame[c]-frame[a],Y=frame[c+1]-frame[a+1],Z=frame[c+2]-frame[a+2];
            const nx=y*Z-z*Y,ny=z*X-x*Z,nz=x*Y-y*X,len=Math.hypot(nx,ny,nz)||1;
            normals.set([nx/len,ny/len,nz/len],i);
        }
        for(const e of result){
            const a=e.first,b=e.second,dot=clamp(normals[a]*normals[b]+normals[a+1]*normals[b+1]+normals[a+2]*normals[b+2],-1,1);
            const theta=Math.acos(dot);
            if(theta<=e.strength)continue;
            const i=e.a*3,j=e.b*3,x=frame[j]-frame[i],y=frame[j+1]-frame[i+1],z=frame[j+2]-frame[i+2];
            const crossX=normals[a+1]*normals[b+2]-normals[a+2]*normals[b+1];
            const crossY=normals[a+2]*normals[b]-normals[a]*normals[b+2];
            const crossZ=normals[a]*normals[b+1]-normals[a+1]*normals[b];
            e.strength=theta;e.sign=x*crossX+y*crossY+z*crossZ<0?-1:1;
        }
    }
    return result;
}
function* creaseTexture(w,h,dpr) {
    const [canvas,g]=surface(w,h,dpr),r=random(29);
    const W=Math.max(1,Math.round(w)),H=Math.max(1,Math.round(h));
    const fine=document.createElement('canvas');fine.width=W;fine.height=H;
    const c=fine.getContext('2d'),image=c.createImageData(W,H);
    // Dettaglio ad alta frequenza della fotografia originale, senza importare
    // le ombre già stampate nella pallina. Il valore resta neutro, non colorato.
    let detail=null,blurred=null;
    if(paperArt.complete && paperArt.naturalWidth){
        try {
            const size=paperArt.naturalWidth*.46,sy=paperArt.naturalHeight*.46;
            c.drawImage(paperArt,paperArt.naturalWidth*.27,paperArt.naturalHeight*.27,size,sy,0,0,W,H);
            detail=c.getImageData(0,0,W,H).data;
            c.clearRect(0,0,W,H);c.filter='blur(2px)';
            c.drawImage(paperArt,paperArt.naturalWidth*.27,paperArt.naturalHeight*.27,size,sy,0,0,W,H);
            c.filter='none';blurred=c.getImageData(0,0,W,H).data;
        } catch(error) { detail=blurred=null; }
    }
    const luma=(pixels,k)=>.2126*pixels[k]+.7152*pixels[k+1]+.0722*pixels[k+2];
    for(let y=0;y<H;y++){
      if (y % 12 === 0) yield;
      for(let x=0;x<W;x++){
        const k=(y*W+x)*4;
        const fiber=.008*Math.sin(x*1.72+y*.24)*Math.sin(y*.91+x*.17);
        const photo=detail&&blurred?clamp((luma(detail,k)-luma(blurred,k))/255,-.08,.08)*.33:0;
        const tone=clamp(.988+fiber+photo+(r()-.5)*.021,.94,1)*255;
        image.data[k]=image.data[k+1]=image.data[k+2]=tone;image.data[k+3]=255;
    }
    }
    c.putImageData(image,0,0);g.drawImage(fine,0,0,w,h);
    g.lineCap='round';g.lineJoin='round';
    const edges=creaseCache || (creaseCache=creaseEdges(frames));
    // Collega gli spigoli più marcati in linee di piega continue, seguendo la
    // direzione materiale. Una rete di piccoli triangoli separati sembrerebbe
    // una mesh di plastica invece che la memoria di un foglio stropicciato.
    const candidates=edges.map(e=>({...e,amount:smooth(1.05,2.7,e.strength)*(.83+.34*r())}))
        .filter(e=>e.amount>.21 && r()>.20).sort((a,b)=>b.amount-a.amount);
    const byVertex=new Map(),used=new Set();
    for(const e of candidates)for(const v of [e.a,e.b]){
        if(!byVertex.has(v))byVertex.set(v,[]);
        byVertex.get(v).push(e);
    }
    const point=v=>[uv[v*2]*w,uv[v*2+1]*h];
    function extend(chain,side){
        for(let i=0;i<6;i++){
            const a=side?chain.at(-2):chain[1],b=side?chain.at(-1):chain[0];
            const [x,y]=point(a),[X,Y]=point(b);let best=null,score=.23;
            for(const e of byVertex.get(b)||[]){
                if(used.has(e))continue;
                const c=e.a===b?e.b:e.a;
                if(chain.includes(c))continue;
                const [cx,cy]=point(c);
                const cos=((X-x)*(cx-X)+(Y-y)*(cy-Y))/Math.max(.001,Math.hypot(X-x,Y-y)*Math.hypot(cx-X,cy-Y));
                const value=cos*.7+e.amount*.3;
                if(cos>.12 && value>score){best=e;score=value;}
            }
            if(!best)break;
            used.add(best);const next=best.a===b?best.b:best.a;
            if(side)chain.push(next);else chain.unshift(next);
        }
    }
    let pathCount=0;
    for(const e of candidates){
        if (++pathCount % 10 === 0) yield;
        if(used.has(e))continue;
        used.add(e);
        const chain=[e.a,e.b];extend(chain,0);extend(chain,1);
        // Le punte isolate, poco marcate, non lasciano una linea artificiale.
        if(chain.length===2 && e.amount<.57)continue;
        const points=chain.map(point),amount=e.amount,width=.65+amount*1.55;
        const path=(shift)=>{
            const moved=points.map(([x,y],i)=>{
                const a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)];
                const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy)||1;
                return [x-dy/len*shift*e.sign,y+dx/len*shift*e.sign];
            });
            g.beginPath();g.moveTo(...moved[0]);
            for(let i=1;i<moved.length-1;i++){
                const next=moved[i+1];
                g.quadraticCurveTo(...moved[i],(moved[i][0]+next[0])/2,(moved[i][1]+next[1])/2);
            }
            g.lineTo(...moved.at(-1));
        };
        // Il bordo centrale è sottile e la penombra si dissolve gradualmente.
        g.filter='blur(.8px)';g.strokeStyle='rgba(65,65,65,'+(amount*.055)+')';g.lineWidth=width*3.0;path(width*.42);g.stroke();
        g.filter='none';g.strokeStyle='rgba(55,55,55,'+(amount*.085)+')';g.lineWidth=width*.66;path(0);g.stroke();
        g.strokeStyle='rgba(255,255,255,'+(amount*.62)+')';g.lineWidth=width*.72;path(-width*.72);g.stroke();
    }
    return canvas;
}

/* ---------- Disegno 3D con ombre ---------- */
const VERT = `#version 300 es
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNormal;
layout(location=2) in vec2 aUv; layout(location=3) in float aAo;
layout(location=4) in vec4 aArtUv; layout(location=5) in float aRefTone;
uniform vec3 uView; uniform mat4 uLight; uniform float uCast;
out vec3 vPos, vNormal; out vec2 vUv; out vec4 vArtUv; out float vAo, vRefTone; out vec4 vShadow;
void main(){
  vPos=aPos; vNormal=aNormal; vUv=aUv; vArtUv=aArtUv; vAo=aAo; vRefTone=aRefTone; vShadow=uLight*vec4(aPos,1.);
  float w=(uView.z-aPos.z)/uView.z;
  gl_Position=uCast>.5 ? vShadow : vec4(aPos.x/uView.x, aPos.y/uView.y, -aPos.z/2000.*w, w);
}`;
const FRAG = `#version 300 es
precision highp float; precision highp sampler2DShadow;
in vec3 vPos, vNormal; in vec2 vUv; in vec4 vArtUv; in float vAo, vRefTone; in vec4 vShadow;
uniform sampler2D uTex, uCrease, uArt, uArtDepth; uniform sampler2DShadow uShadow;
uniform vec3 uPaperColor, uFinalColor;
uniform float uCast, uFacet, uCreaseAmt, uShade, uGrain, uArtAmt, uArtPixel, uClosed, uFold, uPhotoMaterial, uRelight;
out vec4 color;
float hash(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
vec2 mirrored(vec2 p){return 1.-abs(mod(p,2.)-1.);}
float luminance(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
// Dettaglio fotografico in coordinate materiali: non dipende dalla proiezione
// della pallina, quindi anche una piega appena scoperta ha fibre della vera carta.
vec2 paperPhotoDetail(vec2 p){
  vec2 a=vec2(.24,.23)+.51*mirrored(p*vec2(2.7,4.4)+vec2(.17,.61));
  // Il dettaglio medio usa un'unica porzione irregolare del materiale,
  // non un motivo specchiato che diventerebbe visibile sul foglio aperto.
  vec2 b=vec2(.20,.20)+vec2(.60,.60)*vec2(p.y,1.-p.x);
  float fine=luminance(texture(uArt,a).rgb)-luminance(textureLod(uArt,a,2.0).rgb);
  float crease=luminance(textureLod(uArt,b,.8).rgb)-luminance(textureLod(uArt,b,4.1).rgb);
  return vec2(clamp(fine,-.21,.21),clamp(crease,-.24,.24));
}
// Una luce ampia, con ombre di contatto aderenti alle pieghe. Il bias
// segue la pendenza del ricevitore, così non si stacca il bordo della carta.
float lit(float facing){
  vec3 p=vShadow.xyz*.5+.5,dx=dFdx(p),dy=dFdy(p);
  float det=dx.x*dy.y-dx.y*dy.x;
  vec2 slope=vec2(0.);
  if(abs(det)>1e-10)slope=clamp(vec2(dx.z*dy.y-dy.z*dx.y,dx.x*dy.z-dy.x*dx.z)/det,vec2(-2.),vec2(2.));
  float bias=.00095+.00115*(1.-facing);
  vec2 px=1./vec2(textureSize(uShadow,0));
  float sum=texture(uShadow,vec3(p.xy,p.z-bias))*2.;
  // Quattro campioni vicini e quattro più larghi: penombra graduale e contatto.
  const vec2 taps[8]=vec2[](vec2(1.35,0.),vec2(2.05,2.05),vec2(0.,1.35),vec2(-2.05,2.05),
      vec2(-1.35,0.),vec2(-2.05,-2.05),vec2(0.,-1.35),vec2(2.05,-2.05));
  for(int i=0;i<8;i++){
    vec2 o=taps[i]*px;
    sum+=texture(uShadow,vec3(p.xy+o,clamp(p.z+dot(slope,o)-bias,0.,1.)));
  }
  return sum*.1;
}
float photoVisibility(vec2 uv, float z){
  // Confronto filtrato per non far lampeggiare le zone che si scoprono.
  ivec2 size=textureSize(uArtDepth,0);
  vec2 q=uv*vec2(size)-.5,f=fract(q);ivec2 k=ivec2(floor(q));
  float v[4];
  for(int i=0;i<4;i++){
    float d=texelFetch(uArtDepth,clamp(k+ivec2(i%2,i/2),ivec2(0),size-1),0).r;
    v[i]=1.-smoothstep(3.,22.,d-z);
  }
  return mix(mix(v[0],v[1],f.x),mix(v[2],v[3],f.x),f.y);
}
// Una sola albedo, presa dalla fotografia. La luce modifica la luminosità,
// non il colore del materiale, e torna neutra quando il foglio si distende.
vec3 photoPalette(float light){
  // Ombra dorata, come nella fotografia, e luce avorio. Le componenti
  // sono proporzioni della stessa albedo, non un secondo materiale grigio.
  vec3 exposure=mix(vec3(.84,.72,.56),vec3(1.055,1.075,1.11),smoothstep(.02,.94,light));
  return uPaperColor*exposure;
}
// Normale a rilievo nel piano della superficie: le micro-grinze non scorrono
// sull'immagine e reagiscono alla luce quando il lembo ruota.
vec3 wrinkleNormal(vec3 n,vec3 p,float height){
  vec3 px=dFdx(p),py=dFdy(p),r1=cross(py,n),r2=cross(n,px);
  float det=dot(px,r1),base=max(abs(det),.00001);
  return normalize(base*n-sign(det)*(dFdx(height)*r1+dFdy(height)*r2));
}
void main(){
  vec4 t=texture(uTex,vUv);
  float paperMask=smoothstep(.35,.65,t.a);
  if(uCast>.5){ if(mix(paperMask,1.,uClosed)<.5)discard; color=vec4(1); return; }
  if(paperMask<.003 && uClosed<.003)discard;
  // Il foglio completamente piano coincide con il DOM: nessuna ombra o foto invisibile da calcolare.
  if(uFold<=.00001 && uArtAmt<=.00001){
    vec3 flatColor=gl_FrontFacing?t.rgb:uFinalColor;
    color=vec4(flatColor*paperMask,paperMask); return;
  }
  vec3 face=normalize(cross(dFdx(vPos),dFdy(vPos)));
  vec3 soft=normalize(vNormal); if(dot(soft,face)<0.) soft=-soft;
  float wrinkled=clamp(uFold,0.,1.);
  vec3 n=normalize(mix(soft,face,mix(uFacet,.085+.095*wrinkled,uGrain)));
  vec3 dpx=dFdx(vPos),dpy=dFdy(vPos);
  float curve=(dot(dFdx(soft),dpx)+dot(dFdy(soft),dpy))/max(dot(dpx,dpx)+dot(dpy,dpy),.015);
  float cavity=smoothstep(.003,.042,-curve)*wrinkled;
  float crest=smoothstep(.004,.052,curve)*wrinkled;
  // La stessa mappa di grinze serve a colorare il foglio piatto e a scolpire
  // la luce durante l'apertura: pieghe fisiche, fibre, bordi e avvallamenti.
  float creaseTone=mix(1.,texture(uCrease,vUv).r,uCreaseAmt);
  // Avorio caldo durante l'apertura; sfuma al crema chiaro finale.
  // Le righe e il testo sono parte della texture originale, non un overlay.
  float folded=smoothstep(.002,.25,wrinkled);
  vec3 material=mix(uFinalColor,uPaperColor,folded);
  vec3 base=gl_FrontFacing ? t.rgb*material/max(uFinalColor,vec3(.1)) : material;
  vec3 flatPaper=base*creaseTone;
  vec2 detail=vec2(0.);
  if(uPhotoMaterial>.001) detail=paperPhotoDetail(vUv);
  vec2 fibreUv=vUv*vec2(340.,520.);
  float fibre=noise(fibreUv*vec2(.55,1.28));
  float flecks=noise(vUv*vec2(150.,236.));
  float grain=(fibre-.5)*.065+(flecks-.5)*.036;
  float height=(creaseTone-1.)*1.7+detail.x*.44*uPhotoMaterial+grain*.40;
  vec3 micro=wrinkleNormal(n,vPos,height);
  n=normalize(mix(n,micro,.69*uGrain));
  vec3 lightDir=normalize(vec3(-.47,.59,.66));
  float shadow=1.;
  if(uShade>0.) shadow=mix(1.,lit(abs(dot(face,lightDir))),uShade);
  float wrapped=max((dot(n,lightDir)+.28)/1.28,0.);
  float fill=.12*max(dot(n,normalize(vec3(.65,.12,.75))),0.);
  float foldLight=clamp(.27+.60*wrapped*shadow+fill-.07*cavity+.065*crest,0.,1.);
  vec3 diffuse=photoPalette(foldLight)/max(uPaperColor,vec3(.1));
  // Occlusione e trasmissione tenui: la carta non deve sembrare plastica o metallo.
  float occlusion=mix(vAo,1.,.78);
  float relief=1.+(detail.x*.74+detail.y*.32*uPhotoMaterial+grain*.36)*uGrain;
  vec3 litPaper=flatPaper*diffuse*occlusion*relief;
  litPaper+=uPaperColor*(.020*crest+.016*pow(1.-clamp(abs(n.z),0.,1.),2.)*wrinkled)*shadow;
  // A fine apertura coincide esattamente con il DOM liscio e più chiaro.
  // Le grinze appartengono solo alla fase in movimento.
  vec3 c=mix(gl_FrontFacing?t.rgb:uFinalColor,litPaper,folded);
  // L'intera fotografia appartiene alla stessa superficie triangolata del foglio.
  // Proiezione prospettica del modello chiuso, con visibilità dei soli strati esterni.
  float opacity=paperMask;
  if(uArtAmt>0. || uClosed>0.){
  vec2 auv=vArtUv.xy/max(vArtUv.z,.0001);
  vec4 art=texture(uArt,auv);
  float visible=photoVisibility(auv,vArtUv.w);
  // Valuta la direzione più stirata della texture (anche se deformata in diagonale).
  vec2 dx=dFdx(auv),dy=dFdy(auv);
  float tr=dot(dx,dx)+dot(dy,dy),det=dx.x*dy.y-dx.y*dy.x;
  float small=sqrt(max(0.,2.*det*det/max(tr+sqrt(max(0.,tr*tr-4.*det*det)),1e-12)));
  float density=smoothstep(.27,.75,small/max(uArtPixel,.0001));
  float coverage=art.a*uArtAmt*mix(visible*density,1.,uClosed);
  // Trasferimento di luce relativo alla posa fotografata: niente doppia ombra,
  // niente passaggio improvviso da illuminazione disegnata a illuminazione 3D.
  vec3 lightRatio=clamp(photoPalette(foldLight)/max(photoPalette(vRefTone),vec3(.35)),vec3(.72),vec3(1.23));
  vec3 illustrated=art.rgb*mix(vec3(1.),lightRatio,uRelight);
  c=mix(c,illustrated,coverage);
  opacity=mix(paperMask,art.a,uClosed);
  }
  if(opacity<.003) discard;
  color=vec4(clamp(c,0.,1.)*opacity,opacity);
}`;
async function makeRenderer() {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
    if (!gl) return null;
    const program = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, src); gl.compileShader(shader); gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    const parallel=gl.getExtension('KHR_parallel_shader_compile');
    if(parallel){
        while(!gl.getProgramParameter(program,parallel.COMPLETION_STATUS_KHR)){
            if(gl.isContextLost())return null;
            await new Promise(resolve=>setTimeout(resolve,16));
        }
    }
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(program)); return null; }
    gl.useProgram(program);
    const u = {};
    for (const name of ['uPaperColor', 'uFinalColor', 'uView', 'uLight', 'uCast', 'uFacet', 'uCreaseAmt', 'uShade', 'uGrain', 'uTex', 'uCrease', 'uShadow', 'uArt', 'uArtAmt', 'uArtPixel', 'uClosed', 'uArtDepth', 'uFold', 'uPhotoMaterial', 'uRelight'])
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
    const artUv = new Float32Array(NV * 4), refTone = new Float32Array(NV).fill(.65);
    const sheetMesh = mesh([[pos, 3], [normal, 3], [uv, 2], [ao, 1], [artUv, 4], [refTone, 1]], index);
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
    // FBO depth-only completo anche sui driver mobili più rigorosi.
    gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE){gl.bindFramebuffer(gl.FRAMEBUFFER,null);return null;}
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    const empty = texture(3);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, 1, 1, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
    // anche la riserva deve essere una texture "da ombra", altrimenti il disegno fallisce
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
    const artTex = texture(4);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0,0,0,0]));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    // Filtraggio obliquo della foto: mantiene nitide le fibre sui lembi inclinati.
    const aniso=gl.getExtension('EXT_texture_filter_anisotropic')||gl.getExtension('WEBKIT_EXT_texture_filter_anisotropic');
    if(aniso)gl.texParameterf(gl.TEXTURE_2D,aniso.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(4,gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    const artDepth=texture(5);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.R32F,1,1,0,gl.RED,gl.FLOAT,new Float32Array([-2000]));
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
    gl.uniform1i(u.uTex, 0); gl.uniform1i(u.uCrease, 1); gl.uniform1i(u.uArt, 4);gl.uniform1i(u.uArtDepth,5);
    const update = (buffer, data) => { gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data); };
    let view = [1, 1], fence = null, viewport = [0,0,1,1];
    const releaseFence=()=>{if(fence){gl.deleteSync(fence);fence=null;}};

    return {
        canvas, pos, normal, ao, artUv, refTone,
        artwork(image, depth, size) {
            gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, artTex);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
            gl.generateMipmap(gl.TEXTURE_2D);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
            gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,artDepth);
            gl.texImage2D(gl.TEXTURE_2D,0,gl.R32F,size,size,0,gl.RED,gl.FLOAT,depth);
            update(sheetMesh.buffers[4], artUv);update(sheetMesh.buffers[5], refTone);
        },
        size(w, h, dpr, crop) {
            releaseFence();
            const r=crop||{x:0,y:0,w,h}, W=Math.round(w*dpr), H=Math.round(h*dpr);
            const left=Math.round(r.x*dpr),top=Math.round(r.y*dpr);
            canvas.width=Math.max(1,Math.round((r.x+r.w)*dpr)-left);
            canvas.height=Math.max(1,Math.round((r.y+r.h)*dpr)-top);
            canvas.style.inset='auto';canvas.style.left=r.x+'px';canvas.style.top=r.y+'px';
            canvas.style.width=r.w+'px';canvas.style.height=r.h+'px';
            view=[w/2,h/2];viewport=[-left, -(H-top-canvas.height), W,H];
        },
        // Al massimo un fotogramma in coda: non blocca il thread e non satura la GPU.
        presented(){
            if(gl.isContextLost())throw new Error('Contesto grafico perso');
            if(!fence)return true;
            const status=gl.clientWaitSync(fence,0,0);
            if(status===gl.TIMEOUT_EXPIRED)return false;
            releaseFence();
            if(status===gl.WAIT_FAILED)throw new Error('Sincronizzazione grafica non riuscita');
            return true;
        },
        submit(){releaseFence();fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush();},
        release:releaseFence,
        textures(paperImage, creaseImage, rgb, finalRgb) {
            gl.uniform3f(u.uPaperColor,...rgb.map(v=>v/255));
            gl.uniform3f(u.uFinalColor,...finalRgb.map(v=>v/255));
            [[paperTex, paperImage, 0], [creaseTex, creaseImage, 1]].forEach(([tex, image, unit]) => {
                if(!image)return;
                gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex);
                gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
                gl.generateMipmap(gl.TEXTURE_2D);
                gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
            });
        },
        draw({ center, radius, facet, crease, shade, grain, artAmount = 0, closed=0, artPixel=.004, fold=0, photoMaterial=0, relight=0 }) {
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
            gl.uniform1f(u.uShade, shade); gl.uniform1f(u.uGrain, grain); gl.uniform1f(u.uArtAmt, artAmount); gl.uniform1f(u.uClosed,closed); gl.uniform1f(u.uArtPixel,artPixel);gl.uniform1f(u.uFold,fold);gl.uniform1f(u.uPhotoMaterial,photoMaterial);gl.uniform1f(u.uRelight,relight);
            // passata 1: ombre
            if(shade>0){
            gl.uniform1i(u.uShadow, 3);
            gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, SIZE, SIZE);
            gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND);
            gl.clear(gl.DEPTH_BUFFER_BIT);
            gl.uniform1f(u.uCast, 1);
            gl.bindVertexArray(sheetMesh.vao); gl.drawElements(gl.TRIANGLES, sheetMesh.count, gl.UNSIGNED_SHORT, 0);
            }
            // passata 2: il foglio
            gl.uniform1i(u.uShadow, 2); gl.uniform1f(u.uCast, 0);
            gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(...viewport); gl.enable(gl.DEPTH_TEST); gl.depthMask(true);
            gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
            gl.bindVertexArray(sheetMesh.vao); gl.drawElements(gl.TRIANGLES, sheetMesh.count, gl.UNSIGNED_SHORT, 0);
            // Un'unica mesh, un unico draw del foglio: nessun pezzo sovrapposto.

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

let frames = null, creaseCache=null, reach = [], renderer = null, failed = false, state = 'ball';
let layoutNow = null, raf = 0, audio = null, voice = null, shown = false, decorated = false;
let timeline=0,lastPresented=0,firstFrame=true,serial=0,lastRendered=-1;
const still = { y: 0, angle: 0, scale: 1 };
let from = still;
const paperArt = new Image();
let calibratedPaper=false, photographicRgb=[241,216,185];
function calibratePaper() {
    if(calibratedPaper || state==='run' || !paperArt.complete || !paperArt.naturalWidth)return;
    try {
        const c=document.createElement('canvas');c.width=128;c.height=128;
        const g=c.getContext('2d',{willReadFrequently:true});
        g.drawImage(paperArt,0,0,128,128);
        const rgb=paperColorFromPixels(g.getImageData(0,0,128,128).data);
        if(rgb){photographicRgb=rgb;calibratedPaper=true;}
    } catch(error) { console.warn('Tinta fotografica non disponibile:',error); }
}
paperArt.addEventListener('load',calibratePaper);
paperArt.src = new URL('../assets/gifts/paper-ball.webp', source || location.href).href;
let artReady = false;
let artFit=null, artPixel=.004;
const OUTLINE_BINS=128, ART_DEPTH_SIZE=192;
function outlineAt(r, angle){
    const t=((angle/(2*Math.PI)+1)%1)*r.length,i=Math.floor(t),f=t-i;
    return r[i]*(1-f)+r[(i+1)%r.length]*f;
}
// Illumina una sola volta la posa fotografata: mappa di profondità temporanea
// vista dalla sorgente luminosa, poi un tono di riferimento per ciascun vertice.
// Non altera la simulazione e non aggiunge passate durante l'apertura.
function* bakeReferenceLight(pose){
    const {pos,normal,refTone}=renderer,N=192,L=LIGHT,len=Math.hypot(L[2],L[0]);
    const right=[L[2]/len,0,-L[0]/len],up=[L[1]*right[2]-L[2]*right[1],L[2]*right[0]-L[0]*right[2],L[0]*right[1]-L[1]*right[0]];
    const map=new Float32Array(NV*3);let bound=1;
    for(let k=0;k<NV;k++){
        const j=k*3,x=pos[j]-pose.center[0],y=pos[j+1]-pose.center[1],z=pos[j+2]-pose.center[2];
        map[j]=x*right[0]+y*right[1]+z*right[2];map[j+1]=x*up[0]+y*up[1]+z*up[2];map[j+2]=x*L[0]+y*L[1]+z*L[2];
        bound=Math.max(bound,Math.abs(map[j]),Math.abs(map[j+1]));
    }
    const scale=(N-6)/(2*bound),depth=new Float32Array(N*N).fill(-1e6);
    for(let k=0;k<NV;k++){map[k*3]=map[k*3]*scale+N/2;map[k*3+1]=map[k*3+1]*scale+N/2;}
    for(let i=0;i<index.length;i+=3){
        if(i%288===0)yield;
        const a=index[i]*3,b=index[i+1]*3,c=index[i+2]*3,ax=map[a],ay=map[a+1],bx=map[b],by=map[b+1],cx=map[c],cy=map[c+1];
        const d=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);if(Math.abs(d)<1e-7)continue;
        const left=Math.max(0,Math.floor(Math.min(ax,bx,cx))),right=Math.min(N-1,Math.ceil(Math.max(ax,bx,cx)));
        const top=Math.max(0,Math.floor(Math.min(ay,by,cy))),bottom=Math.min(N-1,Math.ceil(Math.max(ay,by,cy)));
        for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++){
            const wa=((by-cy)*(x+.5-cx)+(cx-bx)*(y+.5-cy))/d,wb=((cy-ay)*(x+.5-cx)+(ax-cx)*(y+.5-cy))/d,wc=1-wa-wb;
            if(Math.min(wa,wb,wc)<-.002)continue;
            const z=wa*map[a+2]+wb*map[b+2]+wc*map[c+2],k=y*N+x;if(z>depth[k])depth[k]=z;
        }
    }
    for(let k=0;k<NV;k++){
        const j=k*3,nl=Math.hypot(normal[j],normal[j+1],normal[j+2])||1,sign=normal[j+2]<0?-1:1;
        const nx=normal[j]*sign/nl,ny=normal[j+1]*sign/nl,nz=normal[j+2]*sign/nl;
        const dot=nx*L[0]+ny*L[1]+nz*L[2],wrapped=clamp((dot+.28)/1.28);
        let visible=0;const sx=Math.floor(map[j]),sy=Math.floor(map[j+1]),bias=1.6+2.4*(1-Math.abs(dot));
        for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
            const px=clamp(sx+dx,0,N-1),py=clamp(sy+dy,0,N-1);
            visible+=depth[py*N+px]-map[j+2]<bias?1:0;
        }
        const shadow=.28+.72*visible/9,fill=.12*Math.max(0,nx*.65+ny*.12+nz*.75);
        refTone[k]=clamp(.27+.60*wrapped*shadow+fill);
    }
}
function* fitArtwork(L,rgba,iw,ih){
    const pose=poseAt(0,L,from); geometry(pose);
    const {pos,artUv}=renderer;
    const co=Math.cos(from.angle),si=Math.sin(from.angle),cx=pose.center[0],cy=pose.center[1];
    const width=btn.offsetWidth*210/220*from.scale,height=btn.offsetHeight*210/220*from.scale;
    const points=new Float32Array(NV*2);
    let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
    for(let k=0;k<NV;k++){
        const j=k*3,w=1-pos[j+2]/DEPTH,x=pos[j]/w-cx,y=pos[j+1]/w-cy;
        const u=(co*x-si*y)/width,v=(si*x+co*y)/height;
        points[k*2]=u;points[k*2+1]=v;
        x0=Math.min(x0,u);x1=Math.max(x1,u);y0=Math.min(y0,v);y1=Math.max(y1,v);
    }
    const mx=(x0+x1)/2,my=(y0+y1)/2;
    for(let k=0;k<NV;k++){points[k*2]-=mx;points[k*2+1]-=my;}
    const sourceRadius=new Float32Array(OUTLINE_BINS),meshRadius=new Float32Array(OUTLINE_BINS);
    // Contorno della foto e del modello, misurati lungo gli stessi raggi.
    for(let i=0;i<OUTLINE_BINS;i++){
        if(i%4===0)yield;
        const angle=i*2*Math.PI/OUTLINE_BINS,dx=Math.cos(angle),dy=Math.sin(angle);
        let edge=0;
        for(let r=.71;r>0;r-=1/Math.max(iw,ih)){
            const x=Math.floor((.5+r*dx)*iw),y=Math.floor((.5-r*dy)*ih);
            if(x>=0&&x<iw&&y>=0&&y<ih&&rgba[(y*iw+x)*4+3]>100){edge=r;break;}
        }
        sourceRadius[i]=edge||.44;
        for(let j=0;j<index.length;j+=3)for(let l=0;l<3;l++){
            const a=index[j+l]*2,b=index[j+(l+1)%3]*2,ax=points[a],ay=points[a+1],ex=points[b]-ax,ey=points[b+1]-ay;
            const denom=dx*ey-dy*ex;if(Math.abs(denom)<1e-7)continue;
            const r=(ax*ey-ay*ex)/denom,t=(ax*dy-ay*dx)/denom;
            if(t>=0&&t<=1&&r>meshRadius[i])meshRadius[i]=r;
        }
    }
    // Calibrazione soltanto visiva del contorno nella posa chiusa, non dei keyframe.
    const offs=new Float32Array(NV*3),R=qmat(pose.q);
    for(let k=0;k<NV;k++){
        const j=k*3,x=points[k*2],y=points[k*2+1],angle=Math.atan2(y,x);
        const scale=clamp(outlineAt(sourceRadius,angle)/Math.max(.05,outlineAt(meshRadius,angle)),.7,1.55);
        const u=x*scale,v=y*scale,w=1-pos[j+2]/DEPTH;
        const worldX=(cx+co*u*width+si*v*height)*w,worldY=(cy-si*u*width+co*v*height)*w;
        const dx=worldX-pos[j],dy=worldY-pos[j+1];
        for(let n=0;n<3;n++)offs[j+n]=(R[n*3]*dx+R[n*3+1]*dy)/pose.scale;
    }
    artFit=offs;artPixel=1/Math.max(1,width*ratio());
    fitClosedSurface(pose);
    yield* bakeReferenceLight(pose);
    for(let k=0;k<NV;k++){
        const j=k*3,w=1-pos[j+2]/DEPTH,x=pos[j]/w-cx,y=pos[j+1]/w-cy;
        artUv.set([(.5+(co*x-si*y)/width)*w,(.5-(si*x+co*y)/height)*w,w,pos[j+2]],k*4);
    }
    const N=ART_DEPTH_SIZE,depth=new Float32Array(N*N);depth.fill(-2000);
    // Mappa di profondità originale: le pieghe scoperte in seguito non riusano
    // i dettagli della faccia che prima le nascondeva.
    const uvAt=k=>{const j=k*4,w=artUv[j+2];return [artUv[j]/w*N,artUv[j+1]/w*N,w];};
    for(let i=0;i<index.length;i+=3){
        if(i%288===0)yield;
        const [ax,ay,aw]=uvAt(index[i]),[bx,by,bw]=uvAt(index[i+1]),[cx,cy,cw]=uvAt(index[i+2]);
        const d=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);if(Math.abs(d)<1e-7)continue;
        const left=Math.max(0,Math.floor(Math.min(ax,bx,cx))),right=Math.min(N-1,Math.ceil(Math.max(ax,bx,cx)));
        const top=Math.max(0,Math.floor(Math.min(ay,by,cy))),bottom=Math.min(N-1,Math.ceil(Math.max(ay,by,cy)));
        for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++){
            const a=((by-cy)*(x+.5-cx)+(cx-bx)*(y+.5-cy))/d,b=((cy-ay)*(x+.5-cx)+(ax-cx)*(y+.5-cy))/d,c=1-a-b;
            if(Math.min(a,b,c)<-.001)continue;
            const z=DEPTH*(1-1/(a/aw+b/bw+c/cw)),k=y*N+x;if(z>depth[k])depth[k]=z;
        }
    }
    return depth;
}
async function prepareArtwork(L){
    artReady=paperArt.complete&&paperArt.naturalWidth>0;artFit=null;if(!artReady)return;
    const canvas=document.createElement('canvas'),w=paperArt.naturalWidth,h=paperArt.naturalHeight;
    canvas.width=w;canvas.height=h;const c=canvas.getContext('2d',{willReadFrequently:true});
    c.drawImage(paperArt,0,0);const rgba=c.getImageData(0,0,w,h).data;
    const depth=await sliced(fitArtwork(L,rgba,w,h));renderer.artwork(paperArt,depth,ART_DEPTH_SIZE);
}
function fitClosedSurface(pose){
    if(!artFit)return;
    const amount=smooth(.52,1,pose.s);if(amount<=0)return;
    const {pos,normal}=renderer,R=qmat(pose.q),scale=pose.scale*amount;
    for(let j=0;j<pos.length;j+=3)for(let k=0;k<3;k++)
        pos[j+k]+=scale*(R[k]*artFit[j]+R[k+3]*artFit[j+1]+R[k+6]*artFit[j+2]);
    // Le normali sono condivise dai triangoli adiacenti come i punti della carta.
    normal.fill(0);
    for(let t=0;t<index.length;t+=3){
        const a=index[t]*3,b=index[t+1]*3,c=index[t+2]*3,ux=pos[b]-pos[a],uy=pos[b+1]-pos[a+1],uz=pos[b+2]-pos[a+2],vx=pos[c]-pos[a],vy=pos[c+1]-pos[a+1],vz=pos[c+2]-pos[a+2];
        const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
        for(const n of [a,b,c]){normal[n]+=nx;normal[n+1]+=ny;normal[n+2]+=nz;}
    }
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
    fitClosedSurface(pose);
    renderer.draw({
        center: pose.center, radius,
        facet: .35 + .55 * smooth(0, .25, pose.s),
        crease: smooth(.015,.23,pose.s),
        shade: .72 * smooth(.002, .13, pose.s),
        grain: 1 - smooth(2680, REVEAL, t),
        fold: smooth(0,.48,pose.s),
        photoMaterial: artReady ? 1-smooth(2680,REVEAL,t) : 0,
        artAmount: artReady ? smooth(.47,1,pose.s) : 0, artPixel,
        relight: artReady ? smooth(80,780,t)*.86 : 0,
        closed: artReady ? smooth(.88,1,pose.s) : 0
    });
    // Ombra morbida sullo sfondo: più il foglio è sollevato, più è lontana e sfumata.
    const lift = pose.center[2] / 90, alpha = ground * (1 - smooth(2450, REVEAL, t));
    const shadowMix=artFit?smooth(0,720,t):1;
    const sx=(7+6*pose.s+9*lift)*shadowMix;
    const sy=18*(1-shadowMix)+(11+10*pose.s+16*lift)*shadowMix;
    const blur=28*(1-shadowMix)+(12+10*lift)*shadowMix;
    const opacity=.24*(1-shadowMix)+alpha*shadowMix;
    renderer.canvas.style.filter = opacity ? `drop-shadow(${sx}px ${sy}px ${blur}px rgba(110,30,59,${opacity}))` : 'none';
    renderer.submit();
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
// La dimensione, la mesh (1025 vertici), il DPR e la mappa d'ombra restano invariati.
// La preparazione pesante viene suddivisa e riusata. Il tocco non esegue mai un ciclo sincrono.
const pauseTask=()=>new Promise(resolve=>setTimeout(resolve,0));
async function sliced(generator,budget=6){
    let step;
    do{
        const until=performance.now()+budget;
        do{step=generator.next();}while(!step.done&&performance.now()<until);
        if(!step.done)await pauseTask();
    }while(!step.done);
    return step.value;
}
let creaseKey='',paperKey='',artKey='';
function resourceKey(L){
    return [L.W,L.H,L.pw,L.ph,L.bx,L.by,L.px,L.py,ratio(),paperArt.naturalWidth].join('/');
}
async function prepareTextures(L){
    calibratePaper();const dpr=ratio(),cs=getComputedStyle(textarea);
    const key=[L.pw,L.ph,dpr,paperArt.naturalWidth].join('/');
    const textKey=[key,textarea.value,cs.fontFamily,cs.fontSize,cs.fontWeight,cs.lineHeight,cs.color,cs.letterSpacing,paperRgb().join(',')].join('|');
    let paperImage=null,creaseImage=null;
    if(creaseKey!==key){creaseImage=await sliced(creaseTexture(L.pw,L.ph,dpr));}
    if(paperKey!==textKey){await pauseTask();paperImage=paperTexture(L.pw,L.ph,dpr);}
    if(paperImage||creaseImage){
        renderer.textures(paperImage,creaseImage,photographicRgb,paperRgb());
        creaseKey=key;paperKey=textKey;
    }
}
// Contenitore limitato al percorso possibile della carta, non alla schermata intera.
// Si usa il raggio conservativo della mesh proiettata (non si tagliano i lembi).
function renderBounds(L){
    let l=L.W,r=0,top=L.H,b=0,fitRadius=0;
    if(artFit)for(let k=0;k<artFit.length;k+=3)fitRadius=Math.max(fitRadius,norm(artFit[k],artFit[k+1],artFit[k+2]));
    for(let t=0;t<=REVEAL;t+=50){
        const p=poseAt(t,L,from),f=p.s*(FRAMES-1),i=Math.min(FRAMES-2,f|0);
        const radius=(Math.max(reach[i],reach[i+1])*Math.max(1,p.sy)+fitRadius*smooth(.52,1,p.s))*p.scale*1.12;
        const z=clamp(p.center[2]+radius,0,DEPTH*.8),scale=1/(1-z/DEPTH);
        const x=L.W/2+p.center[0]*scale,y=L.H/2-p.center[1]*scale;
        const margin=(radius+Math.max(Math.abs(p.center[0]),Math.abs(p.center[1])))*scale+32;
        l=Math.min(l,x-margin);r=Math.max(r,x+margin);top=Math.min(top,y-margin);b=Math.max(b,y+margin);
    }
    const x=Math.max(0,Math.floor(l)),y=Math.max(0,Math.floor(top));
    return {x,y,w:Math.min(L.W,Math.ceil(r))-x,h:Math.min(L.H,Math.ceil(b))-y};
}
const style = document.createElement('style');
style.textContent = `
.lu-canvas{position:absolute;z-index:45;pointer-events:none;display:none}
.paper-ball-stage.lu-fade{transform:none;transition:opacity .3s ease}
.letter-sheet-stage.lu-3d{transition:none;transform:none}
.lu-3d h2,.lu-3d .washi-tape-top,.lu-3d .anim-cat-0{transition:opacity .4s ease,translate .6s cubic-bezier(.34,1.56,.64,1),scale .4s cubic-bezier(.34,1.56,.64,1)}
.lu-3d h2{transition-delay:.12s}.lu-3d .anim-cat-0{transition-delay:.3s}
.lu-pending h2{opacity:0;translate:0 16px}
.lu-pending .washi-tape-top{opacity:0;scale:1.8}
.lu-pending .anim-cat-0{opacity:0;translate:-28px 40px}
.lu-loading .paper-ball-btn{animation-play-state:paused;cursor:progress}
.lu-busy .gift-illustration,.lu-busy .cue-bounce{animation-play-state:paused!important}
.lu-preparing-status{position:absolute;bottom:max(16px,env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);white-space:nowrap;font-size:12px;color:#8E1E44;font-weight:700;pointer-events:none}
.lu-preparing-status[hidden]{display:none}
`;
document.head.appendChild(style);
const status=document.createElement('span');
status.className='lu-preparing-status';status.setAttribute('role','status');status.textContent='Preparazione del foglio…';status.hidden=true;
ballStage.appendChild(status);
let statusTimer=0;
function loading(active){
    clearTimeout(statusTimer);status.hidden=true;
    ballStage.classList.toggle('lu-loading',active);
    btn.setAttribute('aria-busy',String(active));
    panel.classList.toggle('lu-busy',active||state==='run');
    if(active){status.textContent='Preparazione del foglio…';statusTimer=setTimeout(()=>{if(state==='preparing')status.hidden=false;},400);}
}

let resolveFrames;const framesReady=new Promise(resolve=>{resolveFrames=resolve;});
function ready(result){
    if(frames)return;
    frames=result.frames||result;creaseCache=result.edges||null;
    reach=frames.map(f=>{let max=0;for(let k=0;k<f.length;k+=3)max=Math.max(max,norm(f[k],f[k+1],f[k+2]));return max;});
    resolveFrames();
    scheduleWarm();
}
let job=null,worker=null,workerTimer=0,started=false;
function work(budget){
    if(frames)return true;
    job=job||crumple();const until=performance.now()+budget;let step;
    do{step=job.next();}while(!step.done&&performance.now()<until);
    if(step.done)ready(step.value);
    return step.done;
}
function background(){if(!work(6))setTimeout(background,16);}
async function prepare(){
    if(started)return;started=true;
    // Scarica i dati già simulati; il worker resta una riserva per cache vecchie o offline.
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),3500);
    try{
        const response=await fetch(new URL('../assets/gifts/paper-physics.bin',source||location.href),{signal:controller.signal});
        if(!response.ok)throw new Error('Dati fisici non scaricati');
        const result=decodePhysics(await response.arrayBuffer());ready(result);return;
    }catch(error){/* riserva identica, mai calcolata in un singolo blocco sul thread UI */}
    finally{clearTimeout(timer);}
    const fallback=()=>{clearTimeout(workerTimer);if(worker){worker.terminate();worker=null;}if(!frames)background();};
    try{
        worker=new Worker(source);
        worker.onmessage=event=>{clearTimeout(workerTimer);worker.terminate();worker=null;ready(event.data);};
        worker.onerror=fallback;
        workerTimer=setTimeout(fallback,12000);
    }catch(error){fallback();}
}
let rendererTask=null;
function setup(){
    if(!rendererTask)rendererTask=(async()=>{
        renderer=await makeRenderer();
        if(!renderer)throw new Error('WebGL2 non disponibile');
        renderer.canvas.className='lu-canvas';
        renderer.canvas.setAttribute('aria-hidden','true');
        panel.appendChild(renderer.canvas);
        renderer.canvas.addEventListener('webglcontextlost',event=>{
            event.preventDefault();failed=true;
            if(state==='run'||state==='preparing')fallbackOpen();
        });
        return renderer;
    })();
    return rendererTask;
}
let resourceQueue=Promise.resolve(),warmTimer=0;
function warm(L){
    const task=resourceQueue.catch(()=>{}).then(async()=>{
        prepare();await framesReady;await setup();
        // La lettera può cambiare per effetto della condivisione o del caricamento.
        // Si aggiorna solo la texture del testo, non tutte le mappe della carta.
        await prepareTextures(L);
        const key=resourceKey(L);
        if(artKey!==key){
            from=still;await prepareArtwork(L);artKey=key;
        }
    });
    resourceQueue=task;return task;
}
function scheduleWarm(){
    clearTimeout(warmTimer);
    warmTimer=setTimeout(()=>{
        if(state!=='ball'||failed||document.hidden||(world&&world.dataset.giftZone&&world.dataset.giftZone!=='bottom'))return;
        const L=measure();if(!L)return;
        warm(L).catch(error=>{console.warn('Preparazione lettera:',error);failed=true;});
    },80);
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
function reveal() {
    if (shown) return;
    shown = true;
    // Il foglio leggibile non deve conservare alcuna grinza grafica.
    paper.querySelector('.lu-crease')?.remove();
    sheet.classList.add('lu-3d', 'lu-pending', 'is-unfolded');
    // La lettera DOM, già completa di testo, sostituisce il canvas nello stesso frame.
    // Nessuna dissolvenza su un foglio 3D vuoto e nessun fotogramma bianco intermedio.
    if(renderer)renderer.canvas.style.display='none';
}
function decorate() {
    if (decorated) return;
    decorated = true;
    reveal();
    void sheet.offsetWidth;
    sheet.classList.remove('lu-pending');
    if (typeof window.spawnHeartBurst === 'function') window.spawnHeartBurst(10);
}
function finish(){
    if(state!=='run')return;
    cancelAnimationFrame(raf);decorate();state='open';
    renderer.release();renderer.canvas.style.display='none';
    loading(false);hush();buzz(0);
}
function fallbackOpen(){
    // Se WebGL non è realmente disponibile, non lasciare mai la pagina bloccata.
    ++serial;cancelAnimationFrame(raf);state='open';loading(false);hush();buzz(0);
    if(renderer){renderer.release();renderer.canvas.style.display='none';}
    btn.querySelector('svg').style.visibility='';
    ballStage.classList.remove('lu-fade');
    sheet.classList.remove('lu-3d','lu-pending');
    ballStage.classList.add('is-hidden-ball');
    sheet.classList.add('is-unfolded');
}
function frame(t){
    // Non disegnare una posa finale vuota: al termine dell'apertura mostra direttamente il DOM.
    if(t>=REVEAL){reveal();return;}
    renderer.canvas.style.opacity='1';
    render(t,layoutNow,.27);lastRendered=t;
}
// Avanza solo in presenza di una nuova immagine realmente elaborata.
// Un frame in ritardo non può consumare l'intera animazione.
function advanceTimeline(time,previous,now){
    return Math.min(END,time+Math.min(50,Math.max(0,now-previous)));
}
function tick(now){
    if(state!=='run')return;
    try{
        if(!renderer.presented()){raf=requestAnimationFrame(tick);return;}
        if(firstFrame){
            firstFrame=false;lastPresented=now;
            loading(false);renderer.canvas.style.opacity='1';
            ballStage.classList.add('lu-fade','is-hidden-ball');
            btn.querySelector('svg').style.visibility='hidden';
            rustle();buzz([14,306,22,638,22,638,18,1340,35]);
        }
        // Al limite REVEAL, il passaggio al foglio leggibile è atomico.
        if(timeline>=REVEAL)reveal();
        if(timeline>=REVEAL+60)decorate();
        if(timeline>=END){finish();return;}
        if(document.hidden){lastPresented=now;raf=requestAnimationFrame(tick);return;}
        const next=advanceTimeline(timeline,lastPresented,now);
        if(next>timeline){
            const wall=Math.max(1,now-lastPresented);
            if(voice&&audio)voice.playbackRate.setTargetAtTime(clamp((next-timeline)/wall,.2,1),audio.currentTime,.08);
            timeline=next;lastPresented=now;frame(timeline);
        }
        raf=requestAnimationFrame(tick);
    }catch(error){console.warn('Rendering lettera:',error);failed=true;fallbackOpen();}
}
async function begin(token,snapshot){
    try{
        // Il contenuto viene caricato in anticipo. Se la rete è lenta, conserva la pallina
        // finché c'è una lettera da mostrare, anziché far apparire un foglio bianco.
        if(!textarea.value.trim()&&window.EmmaLetterContentReady){
            await window.EmmaLetterContentReady;
            if(token!==serial||state!=='preparing')return;
            if(!textarea.value.trim()){
                state='ball';loading(false);
                status.textContent='La lettera non è ancora disponibile. Riprova.';status.hidden=false;
                return;
            }
        }
        const L=measure();if(!L)throw new Error('Dimensione lettera non disponibile');
        await warm(L);
        if(token!==serial||state!=='preparing')return;
        // Controlla di nuovo il layout dopo aver terminato le attività in background.
        layoutNow=measure();if(!layoutNow)throw new Error('Dimensione lettera non disponibile');
        if(resourceKey(L)!==resourceKey(layoutNow))await warm(layoutNow);
        if(token!==serial||state!=='preparing')return;
        from=snapshot;
        renderer.size(layoutNow.W,layoutNow.H,ratio(),renderBounds(layoutNow));
        state='run';shown=false;decorated=false;timeline=0;lastPresented=0;firstFrame=true;lastRendered=-1;
        renderer.canvas.style.display='block';
        frame(0);renderer.canvas.style.opacity='0';
        raf=requestAnimationFrame(tick);
    }catch(error){
        console.warn('Animazione lettera non disponibile:',error);failed=true;
        if(token===serial)fallbackOpen();
    }
}
function play(){
    if(state==='run'||state==='preparing')return true;
    if(state==='open')return true;
    if(failed||matchMedia('(prefers-reduced-motion: reduce)').matches||document.body.classList.contains('profile-reduce-motion'))return false;
    // Sblocca l'audio nel gesto originale (iOS); il fruscio partirà solo alla prima immagine pronta.
    try{const Context=window.AudioContext||window.webkitAudioContext;if(Context){audio=audio||new Context();audio.resume().catch(()=>{});}}catch(error){}
    const transform=getComputedStyle(btn).transform;
    const float=new DOMMatrixReadOnly(transform==='none'?'matrix(1,0,0,1,0,0)':transform);
    const snapshot={y:float.m42,angle:Math.atan2(float.m12,float.m11),scale:Math.hypot(float.m11,float.m12)};
    state='preparing';loading(true);const token=++serial;
    // Rilascia il click e mostra la pallina ancora visibile mentre si prepara.
    setTimeout(()=>begin(token,snapshot),0);
    return true;
}
function reset(){
    ++serial;cancelAnimationFrame(raf);state='ball';loading(false);hush();buzz(0);
    if(renderer){renderer.release();renderer.canvas.style.display='none';}
    sheet.classList.remove('lu-3d','lu-pending');
    ballStage.classList.remove('lu-fade','is-hidden-ball');
    btn.querySelector('svg').style.visibility='';
    scheduleWarm();
}
new MutationObserver(()=>{if(state==='open'&&!sheet.classList.contains('is-unfolded'))reset();})
    .observe(sheet,{attributes:true,attributeFilter:['class']});
const world=panel.closest('#spatialWorld');
if(world)new MutationObserver(()=>{
    if(world.dataset.giftZone==='bottom')scheduleWarm();
    else if(state==='run'||state==='preparing')reset();
}).observe(world,{attributes:true,attributeFilter:['data-gift-zone']});
if(window.ResizeObserver)new ResizeObserver(scheduleWarm).observe(paper);
textarea.addEventListener('input',scheduleWarm);
textarea.addEventListener('emma:letter-content',scheduleWarm);
paperArt.addEventListener('load',scheduleWarm);
if(document.fonts)document.fonts.ready.then(scheduleWarm);
document.addEventListener('visibilitychange',()=>{lastPresented=performance.now();if(!document.hidden)scheduleWarm();});
window.LetterUnfold={
    play,
    // La diagnostica permette di osservare ciascuna posa senza aspettare il clock.
    seek(t){cancelAnimationFrame(raf);if(state==='run'){firstFrame=false;timeline=clamp(t,0,END);frame(timeline);if(timeline>=REVEAL+60)decorate();}}
};
setTimeout(()=>{prepare();scheduleWarm();},200);
})();

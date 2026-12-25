/* Reads the text on a bill photo, on the device. Models: PP-OCRv6 small (Apache-2.0), run by ONNX Runtime Web (MIT). */
importScripts('ort.wasm.min.js');
ort.env.wasm.wasmPaths = new URL('./', self.location.href).href;
ort.env.wasm.numThreads = 1;
let ready;
const init = () => ready ??= (async () => {
  const get = async f => { const r = await fetch(f); if (!r.ok) throw Error('Missing ' + f); return r; };
  const opt = { executionProviders: ['wasm'], graphOptimizationLevel: 'all' };
  const chars = (await (await get('chars.txt')).text()).split('\n');
  const det = await ort.InferenceSession.create(new Uint8Array(await (await get('det.onnx')).arrayBuffer()), opt);
  const rec = await ort.InferenceSession.create(new Uint8Array(await (await get('rec.onnx')).arrayBuffer()), opt);
  return { det, rec, chars: ['', ...chars, ' '] };
})().catch(e => { ready = null; throw e; });

const canvas = (w, h) => new OffscreenCanvas(w, h);
const tensor = (ctx, w, h) => { // blue, green, red planes from -1 to 1
  const d = ctx.getImageData(0, 0, w, h).data, n = w * h, t = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { t[i] = d[i * 4 + 2] / 127.5 - 1; t[n + i] = d[i * 4 + 1] / 127.5 - 1; t[2 * n + i] = d[i * 4] / 127.5 - 1; }
  return new ort.Tensor('float32', t, [1, 3, h, w]);
};
const run = async (s, x) => { const o = await s.run({ [s.inputNames[0]]: x }), r = o[s.outputNames[0]]; const out = { data: r.data, dims: r.dims }; return out; };

const minRect = pts => { // smallest rectangle around the points, along one hull edge
  pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = p => { const h = []; for (const q of p) { while (h.length > 1) { const [a, b] = h.slice(-2); if ((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]) <= 0) h.pop(); else break; } h.push(q); } h.pop(); return h; };
  const hull = [...half(pts), ...half([...pts].reverse())];
  let best;
  for (let i = 0; i < hull.length; i++) {
    const a = hull[i], b = hull[(i + 1) % hull.length], t = Math.atan2(b[1] - a[1], b[0] - a[0]), c = Math.cos(t), s = Math.sin(t);
    let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
    for (const [x, y] of hull) { const u = x * c + y * s, v = y * c - x * s; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
    const area = (u1 - u0) * (v1 - v0);
    if (!best || area < best.area) { const u = (u0 + u1) / 2, v = (v0 + v1) / 2; best = { area, cx: u * c - v * s, cy: u * s + v * c, w: u1 - u0, h: v1 - v0, a: t }; }
  }
  if (!best) return null;
  while (best.a > Math.PI / 4) { best.a -= Math.PI / 2; [best.w, best.h] = [best.h, best.w]; }
  while (best.a <= -Math.PI / 4) { best.a += Math.PI / 2; [best.w, best.h] = [best.h, best.w]; }
  return best;
};

const detect = async (m, img) => {
  const W = img.width, H = img.height, k = Math.min(1, 1600 / Math.max(W, H)) * Math.max(1, 736 / Math.min(W, H) * (Math.max(W, H) < 1600 ? 1 : 0));
  const w = Math.max(32, Math.round(W * k / 32) * 32), h = Math.max(32, Math.round(H * k / 32) * 32);
  const x = canvas(w, h).getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, w, h);
  const p = (await run(m.det, tensor(x, w, h))).data, seen = new Uint8Array(w * h), out = [], stack = [];
  for (let i = 0; i < w * h; i++) {
    if (seen[i] || p[i] <= .3) continue;
    let sum = 0, n = 0; const lo = new Map(), hi = new Map(); stack.push(i); seen[i] = 1;
    while (stack.length) {
      const j = stack.pop(), X = j % w, Y = (j - X) / w; sum += p[j]; n++;
      if (!lo.has(Y) || X < lo.get(Y)) lo.set(Y, X); if (!hi.has(Y) || X > hi.get(Y)) hi.set(Y, X);
      for (const q of [X && j - 1, X < w - 1 && j + 1, Y && j - w, Y < h - 1 && j + w]) if (q !== false && !seen[q] && p[q] > .3) { seen[q] = 1; stack.push(q); }
    }
    if (n < 12 || sum / n < .5) continue;
    const pts = []; for (const [Y, X] of lo) pts.push([X, Y], [hi.get(Y) + 1, Y], [X, Y + 1], [hi.get(Y) + 1, Y + 1]);
    const r = minRect(pts); if (!r || Math.min(r.w, r.h) < 3) continue;
    const grow = r.w * r.h * 1.6 / (2 * (r.w + r.h)); // same margin as the model was trained with
    out.push({ cx: r.cx * W / w, cy: r.cy * H / h, w: (r.w + 2 * grow) * W / w, h: (r.h + 2 * grow) * H / h, a: r.a });
  }
  return out;
};

const recognise = async (m, img, b) => {
  const h = 48, w = Math.min(2400, Math.max(48, Math.round(b.w / b.h * h))), x = canvas(w, h).getContext('2d', { willReadFrequently: true });
  x.imageSmoothingQuality = 'high'; x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.scale(w / b.w, h / b.h); x.translate(b.w / 2, b.h / 2); x.rotate(-b.a); x.drawImage(img, -b.cx, -b.cy);
  const { data, dims } = await run(m.rec, tensor(x, w, h)), [, T, C] = dims; let text = '', prev = 0, sum = 0, n = 0;
  for (let t = 0; t < T; t++) { let k = 0, v = -1; for (let c = 0, o = t * C; c < C; c++) if (data[o + c] > v) { v = data[o + c]; k = c; } if (k && k !== prev) { text += m.chars[k]; sum += v; n++; } prev = k; }
  return { text: text.trim(), conf: n ? sum / n : 0 };
};
const turn = (img, q) => { const c = q % 2 ? canvas(img.height, img.width) : canvas(img.width, img.height), x = c.getContext('2d'); x.translate(c.width / 2, c.height / 2); x.rotate(q * Math.PI / 2); x.drawImage(img, -img.width / 2, -img.height / 2); return c; };

const read = async (blob, note) => {
  const m = await init(), bmp = await createImageBitmap(blob); let img = canvas(bmp.width, bmp.height); img.getContext('2d').drawImage(bmp, 0, 0); bmp.close?.();
  note(5); let boxes = await detect(m, img);
  if (boxes.length > 3 && boxes.filter(b => b.h > b.w * 1.5).length > boxes.length * .6) { img = turn(img, 1); boxes = await detect(m, img); }
  const all = async show => { const out = []; for (const [i, b] of boxes.entries()) { const r = await recognise(m, img, b); if (r.text && r.conf > .5) out.push({ ...b, ...r }); if (show && i % 3 === 0) note(10 + Math.round(88 * i / boxes.length)); } return out; };
  // upside down photos read badly: compare a few wide lines both ways
  const wide = [...boxes].sort((a, b) => b.w / b.h - a.w / a.h).slice(0, 6), mean = async (im, f) => { let s = 0; for (const b of wide) s += (await recognise(m, im, f(b))).conf; return s / (wide.length || 1); };
  if (await mean(img, b => b) < .8) { const back = turn(img, 2), flip = b => ({ ...b, cx: img.width - b.cx, cy: img.height - b.cy }); if (await mean(back, flip) > await mean(img, b => b) + .05) { boxes = boxes.map(flip); img = back; } }
  return { width: img.width, height: img.height, lines: await all(true) };
};
let chain = Promise.resolve();
onmessage = ({ data: { id, blob, warm } }) => { chain = chain.then(async () => {
  try { if (warm) { await init(); postMessage({ id, result: true }); } else postMessage({ id, result: await read(blob, p => postMessage({ id, progress: p })) }); }
  catch (e) { postMessage({ id, error: String(e?.message || e) }); } }); };

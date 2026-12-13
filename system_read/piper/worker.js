/* Lexa neural voices for Russian, German and Chinese (Piper, runs offline in a background thread).
   Files next to this worker: ort.wasm.min.js + ort-wasm*.wasm (ONNX runtime 1.18), piper_phonemize.js/.wasm/.data (espeak-ng).
   Voices: voices/<name>.onnx(.json) next to this worker (the PC app ships them); otherwise they are downloaded once
   from Hugging Face (rhasspy/piper-voices) and kept in the browser cache.
   Messages in:  {type:'load', code}  {type:'say', id, code, text, slow}
   Messages out: {id, type:'ready'|'audio'|'error', audio:Float32Array, sr} */
importScripts('ort.wasm.min.js', 'piper_phonemize.js');
const B = new URL('./', self.location.href).href;
ort.env.wasm.wasmPaths = B;
ort.env.wasm.numThreads = 1;
const HF = 'https://huggingface.co/rhasspy/piper-voices/resolve/main/';
const VOICES = {
  'ru-RU': 'ru/ru_RU/irina/medium/ru_RU-irina-medium',
  'de-DE': 'de/de_DE/thorsten/medium/de_DE-thorsten-medium',
  'zh-CN': 'zh/zh_CN/huayan/medium/zh_CN-huayan-medium'
};
const LOADED = {};
let PH = null;   // phonemizer files, fetched once

async function getFile(path, json) {
  const name = path.split('/').pop();
  try { const r = await fetch(B + 'voices/' + name); if (r.ok && !/text\/html/.test(r.headers.get('content-type') || '')) return json ? r.json() : r.arrayBuffer(); } catch (e) { }
  let cache = null; try { cache = await caches.open('lexa-voices-v1'); } catch (e) { }
  let r = cache ? await cache.match(HF + path) : null;
  if (!r) {
    r = await fetch(HF + path);
    if (!r.ok) throw new Error('voice download failed: ' + r.status);
    if (cache) { try { await cache.put(HF + path, r.clone()); } catch (e) { } }
  }
  return json ? r.json() : r.arrayBuffer();
}
async function phonemizer() {
  if (!PH) PH = Promise.all([fetch(B + 'piper_phonemize.wasm'), fetch(B + 'piper_phonemize.data')])
    .then(async ([w, d]) => { if (!w.ok || !d.ok) throw new Error('phonemizer files missing'); return { wasm: await w.arrayBuffer(), data: await d.arrayBuffer() }; })
    .catch(e => { PH = null; throw e; });
  return PH;
}
/* text -> phoneme ids (espeak-ng, the same way Piper does it) */
async function phonemize(text, voice) {
  const f = await phonemizer(), ids = [];
  const m = await createPiperPhonemize({
    print: line => { try { ids.push(...JSON.parse(line).phoneme_ids); } catch (e) { } },
    printErr: () => { },
    wasmBinary: f.wasm,
    getPreloadedPackage: () => f.data,
    locateFile: n => B + n
  });
  m.callMain(['-l', voice, '--input', JSON.stringify([{ text }]), '--espeak_data', '/espeak-ng-data']);
  if (!ids.length) throw new Error('no phonemes');
  return ids;
}
async function voice(code) {
  if (!LOADED[code]) LOADED[code] = (async () => {
    const p = VOICES[code]; if (!p) throw new Error('no voice for ' + code);
    const [cfg, model] = await Promise.all([getFile(p + '.onnx.json', true), getFile(p + '.onnx'), phonemizer()]);
    const sess = await ort.InferenceSession.create(model, { executionProviders: ['wasm'] });
    return { cfg, sess };
  })().catch(e => { delete LOADED[code]; throw e; });
  return LOADED[code];
}
async function synth(code, text, slow) {
  const { cfg, sess } = await voice(code);
  const ids = await phonemize(text, cfg.espeak.voice), inf = cfg.inference || {};
  const feeds = {
    input: new ort.Tensor('int64', BigInt64Array.from(ids, BigInt), [1, ids.length]),
    input_lengths: new ort.Tensor('int64', BigInt64Array.from([BigInt(ids.length)]), [1]),
    scales: new ort.Tensor('float32', Float32Array.from([inf.noise_scale ?? 0.667, (inf.length_scale ?? 1) * (slow ? 1.5 : 1.05), inf.noise_w ?? 0.8]), [3])
  };
  if (Object.keys(cfg.speaker_id_map || {}).length) feeds.sid = new ort.Tensor('int64', BigInt64Array.from([0n]), [1]);
  const out = await sess.run(feeds);
  return { audio: new Float32Array(out.output.data), sr: cfg.audio.sample_rate };
}
let chain = Promise.resolve();
async function handle(d) {
  try {
    if (d.type === 'load') { await voice(d.code); await synth(d.code, d.code === 'zh-CN' ? '你好' : d.code === 'de-DE' ? 'Hallo' : 'Привет', false); self.postMessage({ id: d.id, type: 'ready' }); }
    else if (d.type === 'say') { const t0 = Date.now(), r = await synth(d.code, d.text, d.slow); self.postMessage({ id: d.id, type: 'audio', audio: r.audio, sr: r.sr, ms: Date.now() - t0 }, [r.audio.buffer]); }
  } catch (e) { self.postMessage({ id: d.id, type: 'error', msg: String((e && e.message) || e) }); }
}
self.onmessage = e => { const d = e.data; chain = chain.then(() => handle(d)); };

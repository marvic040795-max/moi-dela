/* Воркер смыслового поиска: многоязычная модель multilingual-e5-small (ONNX, int8) через transformers.js.
   Модель скачивается один раз с Hugging Face и лежит в Cache Storage браузера; движок (wasm) — свой, из этой же папки. */
import * as TF from "./transformers.min.js";

const MODEL = "Xenova/multilingual-e5-small", DIM = 384;
let ext = null, mock = false;

const post = (m, tr) => self.postMessage(m, tr || []);

// тестовая «модель»: хэш символьных триграмм → вектор 384 (только для проверки обвязки без интернета)
function mockEmbed(texts) {
  const out = new Float32Array(texts.length * DIM);
  texts.forEach((t, k) => {
    const s = String(t).toLowerCase().replace(/^(query|passage): /, "").replace(/ё/g, "е");
    for (const w of s.split(/[^\p{L}\p{N}]+/u)) { if (!w) continue; const g = "  " + w.slice(0, 5) + "  "; for (let i = 0; i + 3 <= g.length; i++) { let h = 2166136261; for (let j = i; j < i + 3; j++) { h ^= g.charCodeAt(j); h = Math.imul(h, 16777619); } out[k * DIM + ((h >>> 0) % DIM)] += 1; } }
    let n = 0; for (let i = 0; i < DIM; i++) n += out[k * DIM + i] ** 2; n = Math.sqrt(n) || 1; for (let i = 0; i < DIM; i++) out[k * DIM + i] /= n;
  });
  return out;
}

self.onmessage = async e => {
  const m = e.data;
  try {
    if (m.t === "load") {
      mock = !!m.mock;
      if (!mock && !ext) {
        const { pipeline, env } = TF, base = new URL("./", self.location.href).href;
        env.allowLocalModels = false; env.useBrowserCache = true;
        const w = env.backends && env.backends.onnx && env.backends.onnx.wasm;
        if (w) { w.wasmPaths = { mjs: base + "ort-wasm-simd-threaded.mjs", wasm: base + "ort-wasm-simd-threaded.wasm" }; w.numThreads = self.crossOriginIsolated ? Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 2) - 1)) : 1; }
        const files = {};
        ext = await pipeline("feature-extraction", MODEL, {
          dtype: "q8", device: "wasm",
          progress_callback: p => { if (p && p.status === "progress" && p.total) { files[p.file] = [p.loaded || 0, p.total]; let a = 0, b = 0; for (const k in files) { a += files[k][0]; b += files[k][1]; } post({ t: "prog", loaded: a, total: b }); } },
        });
      }
      post({ t: "ready", mock });
    } else if (m.t === "embed") {
      let data;
      if (mock) data = mockEmbed(m.texts);
      else { const r = await ext(m.texts, { pooling: "mean", normalize: true }); data = r.data instanceof Float32Array ? r.data : Float32Array.from(r.data); }
      post({ t: "vec", id: m.id, n: m.texts.length, data }, [data.buffer]);
    }
  } catch (err) {
    post({ t: "err", id: m.id, msg: String((err && err.message) || err) });
  }
};

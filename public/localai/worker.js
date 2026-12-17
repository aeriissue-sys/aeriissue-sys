import { pipeline, env } from "./transformers.min.js";
env.allowLocalModels = false;
env.useBrowserCache = true;
env.backends.onnx.wasm.numThreads = 1;
env.backends.onnx.wasm.wasmPaths = new URL("./", self.location.href).href;
let generator;
async function init() {
  let gpu;
  try {
    gpu = await navigator.gpu?.requestAdapter();
  } catch {}
  const fp16 = gpu?.features.has("shader-f16");
  generator = await pipeline("text-generation", "onnx-community/Qwen3-0.6B-ONNX", {
    device: fp16 ? "webgpu" : "wasm",
    dtype: fp16 ? "q4f16" : "q8",
    progress_callback: (p) => {
      if (p.status === "progress" && p.file?.endsWith(".onnx"))
        self.postMessage({ progress: Math.round(p.progress || 0) });
    },
  });
  self.postMessage({ ready: true });
}
let queue = Promise.resolve();
self.onmessage = ({ data }) => {
  queue = queue
    .then(async () => {
      if (!data.prompt) return init();
      const prompt = generator.tokenizer.apply_chat_template(data.prompt, {
        add_generation_prompt: true,
        tokenize: false,
        enable_thinking: false,
      });
      const out = await generator(prompt, {
        return_full_text: false,
        max_new_tokens: 112,
        do_sample: true,
        temperature: 0.68,
        top_p: 0.86,
        repetition_penalty: 1.1,
      });
      let answer = out[0].generated_text
        .split("</think>")
        .pop()
        .replace(/<think>[\s\S]*/g, "")
        .trim();
      if (!answer || answer.length < 3 || /[\u4e00-\u9fa5]/.test(answer)) answer = "";
      self.postMessage({ id: data.id, text: answer });
    })
    .catch(() => self.postMessage({ id: data.id, error: true }));
};

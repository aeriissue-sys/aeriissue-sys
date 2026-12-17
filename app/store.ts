import { useEffect, useState, useRef, useCallback } from "react";
import { seed, uid, type Key, type View, type Action, type Result } from "./world";
export async function rpc(op: string, body: Record<string, unknown> = {}): Promise<Result> {
  try {
    const r = await fetch("/api/world", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Starligth": "1" },
      body: JSON.stringify({ ...body, op }),
    });
    const res = (await r.json()) as Result;
    if (!r.ok) throw Error(res.msg || "Tente de novo.");
    return res;
  } catch (e) {
    return { success: false, msg: e instanceof Error ? e.message : "Falha de conexão." };
  }
}
export function useWorld({ sid, pid }: Key) {
  const [world, set] = useState<View>(() => seed(0) as View),
    [ready, loaded] = useState(false),
    [error, fail] = useState("");
  const state = useRef(world),
    rev = useRef(0);
  function receive(r: Partial<Result>) {
    if (r.world && r.rev && r.rev >= rev.current) {
      rev.current = r.rev;
      state.current = r.world;
      set(r.world);
      loaded(true);
    }
  }
  useEffect(() => {
    let live = true,
      loading = false,
      n = 0;
    async function refresh() {
      if (loading || document.hidden) return;
      loading = true;
      try {
        const r = await fetch(
          "/api/world?" +
            new URLSearchParams({ sid, pid, rev: String(rev.current) }) +
            (++n % 15 === 0 ? "&tick=1" : ""),
          { cache: "no-store" },
        );
        const data = (await r.json()) as Result;
        if (!r.ok) throw Error(data.msg || "Entre novamente.");
        if (live) {
          receive(data);
          fail("");
        }
      } catch (e) {
        if (live) fail(e instanceof Error ? e.message : "Sem conexão.");
      } finally {
        loading = false;
      }
    }
    refresh();
    const i = setInterval(refresh, 4000);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      live = false;
      clearInterval(i);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [sid, pid]);
  const act: Action = async (op, b = {}) => {
    const r = await rpc(op, { ...b, sid, pid });
    receive(r);
    return r;
  };
  return { world, state, ready, error, act };
}
export async function video(file: File) {
  if (file.size > 24000000) throw Error("Escolha um vídeo de até 24 MB.");
  const response = await fetch("/api/media", {
    method: "POST",
    body: file,
    headers: { "X-Starligth": "1" },
  });
  if (!response.ok) throw Error("Tente um MP4 ou WebM de até 24 MB.");
  return ((await response.json()) as { src: string }).src;
}
export async function upload(file: File) {
  if (!file.type.startsWith("image/")) throw Error("Escolha uma foto.");
  const img = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  const scale = Math.min(1, 1440 / Math.max(img.width, img.height));
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  img.close();
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.88));
  if (!blob) throw Error();
  const res = await fetch("/api/media", { method: "POST", body: blob, headers: { "X-Starligth": "1" } });
  if (!res.ok) throw Error();
  return ((await res.json()) as { src: string }).src;
}
export function useAI() {
  const [status, set] = useState<"off" | "loading" | "ready" | "failed">("off");
  const [progress, setProgress] = useState(0);
  const worker = useRef<Worker | null>(null),
    jobs = useRef<Record<string, (text: string) => void>>({});
  function stop() {
    worker.current?.terminate();
    worker.current = null;
    for (const resolve of Object.values(jobs.current)) resolve("");
    jobs.current = {};
    set("off");
    try {
      localStorage.removeItem("orbita-localai");
    } catch {}
  }
  function start() {
    if (worker.current) return;
    set("loading");
    setProgress(0);
    const fail = () => {
      stop();
      set("failed");
    };
    try {
      const runner = (worker.current = new Worker("/localai/worker.js", { type: "module" }));
      runner.onerror = fail;
      runner.onmessage = ({ data }) => {
        if (data.id) {
          jobs.current[data.id]?.(data.text || "");
          delete jobs.current[data.id];
        } else if (data.error) fail();
        else if (data.ready) {
          set("ready");
          try {
            localStorage.setItem("orbita-localai", "1");
          } catch {}
        } else if (typeof data.progress === "number") setProgress(data.progress);
      };
      runner.postMessage({ init: true });
    } catch {
      fail();
    }
  }
  useEffect(() => {
    let live = true;
    // Do not redownload the model without an explicit choice if browser storage was cleared.
    (async () => {
      try {
        if (!localStorage.getItem("orbita-localai") || !window.caches) return;
        const names = await caches.keys();
        for (const name of names) {
          if (!name.includes("transformers")) continue;
          const cache = await caches.open(name);
          const files = await cache.keys();
          if (live && files.some((f) => f.url.includes("Qwen3-0.6B-ONNX") && f.url.endsWith(".onnx"))) {
            start();
            break;
          }
        }
      } catch {}
    })();
    return () => {
      live = false;
      worker.current?.terminate();
      worker.current = null;
    };
  }, []);
  async function generate(prompt: { role: string; content: string }[]) {
    if (status !== "ready" || !worker.current) return "";
    const id = uid();
    return new Promise<string>((resolve) => {
      const timer = setTimeout(() => {
        delete jobs.current[id];
        resolve("");
        stop();
        set("failed");
      }, 45000);
      jobs.current[id] = (text) => {
        clearTimeout(timer);
        resolve(text);
      };
      worker.current?.postMessage({ id, prompt });
    });
  }
  return { status, start, stop, progress, generate };
}

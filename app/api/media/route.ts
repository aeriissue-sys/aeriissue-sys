import { env } from "cloudflare:workers";
import { owner, writable, json } from "../auth";
import { getRow, auth, mapFiles } from "../db";
import { view } from "../game";
export async function GET(req: Request) {
  const id = await owner(req),
    q = new URL(req.url).searchParams,
    key = q.get("file");
  if (!id || !key || !/^[a-f0-9-]{36}$/.test(key)) return json({}, 404);
  let prefix = id;
  if (q.get("s")) {
    const pid = q.get("p") || "",
      r = await getRow(q.get("s")!);
    if (!auth(r, id, pid)) return json({}, 404);
    const g = JSON.parse(r.data);
    let allowed = false;
    mapFiles(view(g, pid), (s) => {
      if (s === "/api/media?file=" + key) allowed = true;
      return s;
    });
    if (!allowed) return json({}, 404);
    prefix = g.media[key] || r.owner;
  }
  const range = req.headers.get("Range");
  const f = await env.BUCKET.get(prefix + "/" + key, range ? { range: req.headers } : undefined);
  if (!f) return json({}, 404);
  const headers = new Headers({
    "Content-Type": f.httpMetadata?.contentType || "image/jpeg",
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "private, no-store",
    "Accept-Ranges": "bytes",
  });
  if (
    range &&
    f.range &&
    "offset" in f.range &&
    typeof f.range.offset === "number" &&
    typeof f.range.length === "number"
  ) {
    headers.set(
      "Content-Range",
      "bytes " + f.range.offset + "-" + (f.range.offset + f.range.length - 1) + "/" + f.size,
    );
    headers.set("Content-Length", String(f.range.length));
    return new Response(f.body, { status: 206, headers });
  }
  headers.set("Content-Length", String(f.size));
  return new Response(f.body, { headers });
}
export async function POST(req: Request) {
  const id = await owner(req);
  if (!id || !writable(req)) return json({}, 403);
  if (Number(req.headers.get("content-length")) > 24000000) return json({}, 413);
  const data = await req.arrayBuffer(),
    b = new Uint8Array(data);
  const type =
    b[0] === 255 && b[1] === 216 && b[2] === 255
      ? "image/jpeg"
      : String.fromCharCode(...b.slice(4, 8)) === "ftyp"
        ? "video/mp4"
        : b[0] === 26 && b[1] === 69 && b[2] === 223 && b[3] === 163
          ? "video/webm"
          : "";
  if (!type || data.byteLength > (type === "image/jpeg" ? 3800000 : 24000000)) return json({}, 400);
  const key = crypto.randomUUID();
  await env.BUCKET.put(id + "/" + key, data, { httpMetadata: { contentType: type } });
  return json({ src: "/api/media?file=" + key });
}

import { env } from "cloudflare:workers";
import { init, must, str, view } from "./game";
import { covers, type Game, type View } from "../world";
export type Row = {
  id: string;
  owner: string;
  roster: string;
  title: string;
  cover: string;
  updated: number;
  rev: number;
  invite: string | null;
  expires: number | null;
  data: string;
};
export const uuid = () => crypto.randomUUID().replaceAll("-", "");
export async function hash(code: string) {
  return Array.from(
    new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(code))),
    (v) => v.toString(16).padStart(2, "0"),
  ).join("");
}
export const getRow = (sid: string) =>
  env.DB.prepare("SELECT * FROM starligth WHERE id=?").bind(sid).first<Row>();
export function auth(r: Row | null, account: string, pid: string): r is Row {
  return !!r && !!pid && JSON.parse(r.roster)[pid] === account;
}
export function mapFiles(v: View, scope: (s: string) => string) {
  for (const p of Object.values(v.people)) {
    p.photo = scope(p.photo);
    if (p.banner) p.banner = scope(p.banner);
    if (p.blog) p.blog = { ...p.blog, photos: p.blog.photos.map(scope), video: scope(p.blog.video) };
    if (p.highlights) p.highlights = p.highlights.map((h) => ({ ...h, photo: scope(h.photo) }));
  }
  for (const p of v.posts) p.photos = p.photos.map(scope);
  for (const s of v.stories) s.photo = scope(s.photo);
  for (const r of v.rooms) r.scene = { ...r.scene, photo: scope(r.scene.photo) };
  for (const a of [...Object.values(v.dms), ...v.rooms.map((r) => r.chat)])
    for (const m of a) {
      if (m.photo) m.photo = scope(m.photo);
      if (m.story) m.story = scope(m.story);
    }
  return v;
}
function scope(id: string, pid: string) {
  return (s: string) => (s?.startsWith("/api/media?file=") ? s + "&s=" + id + "&p=" + pid : s);
}
export const project = (r: Row, g: Game, pid: string) =>
  mapFiles(view(g, pid, r.title), scope(r.id, pid));
export async function clean(b: any, account: string) {
  const keys = new Map<string, boolean>();
  const transform = (src: unknown, vid = false) => {
    if (!src) return "";
    const s = str(src, 220).replace(/&s=[a-z0-9]+&p=[a-z0-9]+$/, "");
    if (!vid && /^\/img\/[\w-]+\.(webp|svg)$/.test(s)) return s;
    must(/^\/api\/media\?file=[a-f0-9-]{36}$/.test(s), "Imagem indisponível.");
    keys.set(s.split("=")[1], vid);
    return s;
  };
  b.photo = transform(b.photo);
  b.video = transform(b.video, true);
  b.photos = Array.isArray(b.photos)
    ? b.photos
        .slice(0, 6)
        .map((v: unknown) => transform(v))
        .filter(Boolean)
    : [];
  for (const [k, video] of keys) {
    const file = await env.BUCKET.head(account + "/" + k);
    must(
      file && !!file.httpMetadata?.contentType?.startsWith("video/") === video,
      "Escolha outro arquivo do seu dispositivo.",
    );
  }
  return Object.fromEntries([...keys.keys()].map((k) => [k, account]));
}
export async function insert(account: string, pid: string, b: any, g: Game, id = uuid()) {
  const title = str(b.title, 60);
  must(title, "Dê um nome ao save.");
  const cover = covers.includes(b.cover) ? b.cover : covers[0];
  await env.DB.prepare(
    "INSERT OR IGNORE INTO starligth(id,owner,roster,title,cover,updated,data) VALUES(?,?,?,?,?,?,?)",
  )
    .bind(id, account, JSON.stringify({ [pid]: account }), title, cover, Date.now(), JSON.stringify(g))
    .run();
  return id;
}
export async function list(account: string) {
  const sid = (await hash("legacy:" + account)).slice(0, 32);
  const old = await env.DB.prepare(
    "SELECT data FROM worlds WHERE owner=? AND NOT EXISTS (SELECT 1 FROM starligth WHERE id=?)",
  )
    .bind(account, sid)
    .first<{ data: string }>();
  if (old) {
    const pid = uuid();
    await insert(
      account,
      pid,
      { title: "Minha primeira história" },
      init(pid, {}, JSON.parse(old.data)),
      sid,
    );
  }
  const { results } = await env.DB.prepare(
    "SELECT id,owner,roster,title,cover,expires,json_extract(data,'$.lore') AS lore,json_extract(data,'$.people') AS people FROM starligth WHERE owner=? OR EXISTS(SELECT 1 FROM json_each(starligth.roster) WHERE value=?) ORDER BY updated DESC",
  )
    .bind(account, account)
    .all<Row & { lore: string; people: string }>();
  return results.map((r) => {
    const roster = JSON.parse(r.roster),
      profiles = JSON.parse(r.people),
      mine = Object.keys(roster).filter((k) => roster[k] === account);
    const players = Object.keys(roster).map((pid) => {
      const { name, handle, photo } = profiles[pid];
      return { pid, name, handle, photo: scope(r.id, mine[0])(photo) };
    });
    return {
      sid: r.id,
      title: r.title,
      cover: r.cover,
      owner: r.owner === account,
      players,
      mine,
      lore: r.lore,
      invited: r.owner === account && Number(r.expires) > Date.now(),
      members: new Set(Object.values(roster)).size,
    };
  });
}

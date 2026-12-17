// Run with Node 24 from the project root. The test database and object store live in memory.
const { execFileSync } = require("node:child_process");
require("node:fs").mkdirSync(".checks/check", { recursive: true });
execFileSync(
  process.execPath,
  [
    "node_modules/typescript/bin/tsc",
    "--outDir",
    ".checks/check",
    "--target",
    "es2023",
    "--module",
    "commonjs",
    "--skipLibCheck",
    "--strict",
    "--types",
    "node,@cloudflare/workers-types",
    "app/env.d.ts",
    "app/world.ts",
    "app/engine.ts",
    "app/api/db.ts",
    "app/api/auth.ts",
    "app/api/game.ts",
    "app/api/world/route.ts",
    "app/api/media/route.ts",
  ],
  { stdio: "inherit" },
);
require("node:fs").writeFileSync(".checks/check/package.json", JSON.stringify({ type: "commonjs" }));

const { DatabaseSync } = require("node:sqlite"),
  fs = require("node:fs"),
  a = require("node:assert/strict");
const db = new DatabaseSync(":memory:");
for (const f of fs
  .readdirSync("drizzle")
  .filter((f) => f.endsWith(".sql"))
  .sort())
  db.exec(fs.readFileSync("drizzle/" + f, "utf8"));
const files = new Map();
const env = {
  DB: {
    async batch(queries) {
      return Promise.all(queries.map((q) => q.run()));
    },
    prepare(sql) {
      return {
        bind(...args) {
          const s = db.prepare(sql);
          return {
            async first() {
              return s.get(...args) || null;
            },
            async all() {
              return { results: s.all(...args) };
            },
            async run() {
              return { meta: s.run(...args) };
            },
          };
        },
      };
    },
  },
  BUCKET: {
    async head(k) {
      return files.get(k);
    },
    async get(k) {
      return files.get(k);
    },
    async put(k, b, o) {
      files.set(k, { body: b, size: b.byteLength, ...o });
    },
  },
};
const mod = require("module"),
  load = mod._load;
mod._load = function (name, ...args) {
  return name === "cloudflare:workers" ? { env } : load.call(this, name, ...args);
};
const api = require("../.checks/check/api/world/route.js"),
  media = require("../.checks/check/api/media/route.js"),
  game = require("../.checks/check/api/game.js"),
  { seed } = require("../.checks/check/world.js");
const { handleAccess, owner } = require("../.checks/check/api/auth.js");
const sessions = {};
const url = "https://site/";
const headers = (account) => ({
  "X-Starligth": "1",
  Origin: "https://site",
  ...(sessions[account] ? { cookie: sessions[account] } : {}),
});
const authenticate = (user, op, body = {}, extra = {}) =>
  handleAccess(
    new Request(url + "api/access", {
      method: "POST",
      headers: { ...headers(user), ...extra },
      body: JSON.stringify({ op, ...body }),
    }),
  );
const cookieOf = (r) => r.headers.getSetCookie()[0].split(";")[0];
const get = async (account, key = {}) =>
  api.GET(new Request(url + "api/world?" + new URLSearchParams(key), { headers: headers(account) }));
async function action(account, key, op, b = {}, ok = true) {
  const res = await api.POST(
    new Request(url + "api/world", {
      method: "POST",
      headers: headers(account),
      body: JSON.stringify({ ...key, op, ...b }),
    }),
  );
  const j = await res.json();
  if (ok && !j.success) throw Error("failed " + op + " " + JSON.stringify(j));
  if (!ok) a(!j.success, op);
  return j;
}
async function upload(user, bytes) {
  const r = await media.POST(
    new Request(url + "api/media", {
      method: "POST",
      headers: headers(user),
      body: new Uint8Array(bytes),
    }),
  );
  return (await r.json()).src;
}
const see = async (account, src) =>
  (await media.GET(new Request(url + src, { headers: headers(account) }))).status;
const as = (name) => ({ name, handle: name.toLowerCase() + "abc", photo: "/img/n0.webp" });
async function test() {
  a.equal((await get("")).status, 401);
  await action("", {}, "create", { ...as("Joe"), title: "Test" }, false);
  a.equal(
    (await authenticate("", "create-code", {}, { Origin: "https://invalid.example" })).status,
    403,
  );
  for (const name of ["a", "b", "c", "old"]) {
    const r = await authenticate(name, "create-code");
    a.equal(r.status, 200);
    a.match(r.headers.getSetCookie()[0], /Secure/);
    a.match(r.headers.getSetCookie()[0], /HttpOnly/);
    sessions[name] = cookieOf(r);
  }
  const authId = async (name) => owner(new Request(url, { headers: headers(name) }));
  const id = await authId("a");
  a(id);
  a.notEqual(id, await authId("b"));
  const renewal = await authenticate("a", "renew");
  const codeA = (await renewal.json()).code;
  a.equal(await authId("a"), null);
  sessions.a = cookieOf(renewal);
  a.equal(await authId("a"), id);
  await authenticate("a", "logout");
  a.equal(await authId("a"), null);
  const relog = await authenticate("", "use-code", { code: codeA });
  sessions.a = cookieOf(relog);
  a.equal(await authId("a"), id);
  const again = await authenticate("a", "renew");
  sessions.a = cookieOf(again);
  a.equal((await authenticate("", "use-code", { code: codeA })).status, 401);
  const begin = await authenticate("", "begin-register");
  a((await begin.json()).options.challenge);
  a.equal(
    (await authenticate("", "register", { response: { id: "abc" } }, { cookie: cookieOf(begin) }))
      .status,
    401,
  );
  a.equal(db.prepare("select count(*) as qty from challenges").get().qty, 0);
  db.prepare("update sessions set expires=0 where player=?").run(await authId("c"));
  a.equal((await get("c")).status, 401);
  sessions.c = cookieOf(await authenticate("c", "create-code"));
  console.log(
    "PASS origin, session cookies, login with personal code, expiry, logout, rotation, one-use challenges",
  );
  db.prepare("insert into worlds(owner,data) values (?,?)").run(
    await authId("old"),
    JSON.stringify(seed()),
  );
  a.equal((await (await get("old")).json()).slots.length, 1);
  a.equal((await (await get("old")).json()).slots.length, 1);
  const { sid, pid } = await action("a", {}, "create", { ...as("Ada"), title: "Save", lore: "cosplay" });
  const A = { sid, pid };
  const doA = (op, b = {}, ok = true) => action("a", A, op, b, ok);
  a.equal((await (await get("b")).json()).slots.length, 0);
  a.equal((await get("b", A)).status, 403);
  const first = await doA("invite");
  await doA("revoke");
  await action("b", {}, "join", { ...as("Bob"), code: first.code }, false);
  const { code } = await doA("invite");
  const other = await action("b", {}, "join", { ...as("Bob"), code });
  const B = { sid, pid: other.pid };
  const doB = (op, b = {}, ok = true) => action("b", B, op, b, ok);
  await action("c", {}, "join", { ...as("Eva"), code }, false);
  await doB("invite", {}, false);
  await action("b", A, "profile", as("X"), false);
  const world = async (user, key) => (await (await get(user, key)).json()).world;
  a.equal((await world("b", B)).people.me.name, "Bob");
  a.equal((await world("a", A)).people.me.name, "Ada");
  console.log(
    "PASS login, legacy migration, invitation use/revoke, membership and impersonation isolation",
  );
  const file = await upload("a", [255, 216, 255, 1]);
  await doA("privacy", { private: true });
  const req = await doB("follow", { id: pid });
  a(req.world.requested.includes(pid));
  const p = await doA("publish", { photos: [file], caption: "segredo" });
  a(!p.world.people.me.followers);
  a(!JSON.stringify(await world("b", B)).includes("segredo"));
  const fileB = file + "&s=" + sid + "&p=" + B.pid;
  a.equal(await see("b", fileB), 404);
  a.equal(await see("", fileB), 404);
  await doA("request", { id: B.pid, accept: true });
  a.equal(await see("b", fileB), 200);
  a.equal(await see("c", fileB), 404);
  await doA("privacy", { close: [B.pid] });
  await doA("story", { photo: file, text: "só amigos", audience: "close" });
  a((await world("b", B)).stories.some((s) => s.text === "só amigos"));
  await doB("heartStory", { id: pid });
  await doA("privacy", { close: [] });
  a(!(await world("b", B)).stories.some((s) => s.text === "só amigos"));
  await doB("publish", { photos: [fileB] }, false);
  await doA("request", { id: B.pid, remove: true });
  a.equal(await see("b", fileB), 404);
  const dm = await doA("message", { id: B.pid, photo: file, text: "foto de chat" });
  a(!dm.bot);
  a.equal(await see("b", fileB), 200);
  const group = await doA("start", { guests: ["kai", "noah"], group: true, title: "Clube" });
  a(!(await world("b", B)).rooms.length);
  await doA("add", { id: group.id, guests: [B.pid] });
  const gm = await doB("message", { id: group.id, text: "Bom dia!" });
  a(gm.bot);
  await doB("answer", { id: group.id, ticket: gm.ticket, text: "Oi!" });
  a((await world("a", A)).rooms.some((r) => r.chat.some((m) => m.text === "Oi!")));
  console.log(
    "PASS private posts, media access and revocation, close friends, DMs, group membership and replies",
  );
  const solo = await doA("start", {
    title: "Quarto",
    setting: "No quarto",
    guests: ["kai"],
    mode: "never",
    rp: true,
  });
  const ms = await doA("message", { id: solo.id, text: "Oi!" });
  await doA("answer", { id: solo.id, ticket: ms.ticket, text: "Oi amor" });
  const fin = await doA("finish", { id: solo.id, mode: "never" });
  a(fin.world.rooms[0].memory);
  a(!JSON.stringify(await world("b", B)).includes("Quarto"));
  a(!fin.world.posts.some((p) => p.event === solo.id));
  await doA("privacy", { private: false });
  const party = await doA("start", { id: "roof", guests: ["luna"], mode: "during" });
  const m = await doA("message", { id: party.id, text: "parece uma festa" });
  const reply = await doA("answer", { id: party.id, ticket: m.ticket, text: "vamos dançar!" });
  a(reply.world.posts.some((p) => p.event === party.id));
  const after = await doA("finish", { id: party.id, mode: "after" });
  a.equal(after.world.posts.filter((p) => p.event === party.id).length, 1);
  console.log("PASS RP privacy, memory, event publication during meeting and no duplicates");
  const read = () => JSON.parse(db.prepare("select data from starligth where id=?").get(sid).data);
  const save = (g) => db.prepare("update starligth set data=? where id=?").run(JSON.stringify(g), sid);
  let g = read();
  g.people[pid].followers = 999999;
  g.heroes[pid].dms.kai.at(-1).time -= 1000000;
  save(g);
  const delay = await doA("message", { id: "kai", text: "voltei" });
  a(delay.delay);
  await doA("blog", { story: "proibido" }, false);
  const hit = await doA("publish", { caption: "Vou fazer uma live de games", pulse: true });
  a(hit.world.people.me.verified);
  a.equal(hit.world.people[hit.world.fans[0]].niche, "streaming");
  const input = await upload("a", [0, 0, 0, 0, 102, 116, 121, 112, 2]);
  const blog = await doA("blog", {
    favorite: "rosa",
    photos: [file],
    video: input,
    story: "fiz uma live",
  });
  a.equal(blog.world.people.me.blog.favorite, "rosa");
  const look = await doA("design", { color: "#606060", bg: "#aabbcc", photo: file });
  a.equal(look.world.people.me.color, "#606060");
  const deal = await doA("deal", { id: "studio", mid: hit.world.dms.studio.at(-1).id, accept: true });
  a.equal(deal.world.people.me.followers - hit.world.people.me.followers, 21600);
  const war = deal.world.posts.find((p) => p.war);
  await doA("war", { id: war.id, escalate: true });
  const result = await doA("war", { id: war.id, escalate: true });
  a(result.world.ban.includes("hate"));
  const next = await doA("publish", { caption: "cosplay com amigos", priority: true });
  a(next.world.posts[0].priority);
  g = read();
  a(g.questions.length);
  a(game.tick(g, pid, Date.now() + 700000));
  a(g.posts.some((p) => p.by === "praca" && p.comments.length));
  console.log(
    "PASS elapsed time, 1M unlock, blog and video, niche, colors, 20% bonus, fame, priority, moderation and ignored question",
  );
  await Promise.all([doA("publish", { caption: "1111111" }), doB("publish", { caption: "2222222" })]);
  a(
    read().posts.find((p) => p.caption === "1111111") &&
      read().posts.find((p) => p.caption === "2222222"),
  );
  console.log("PASS simultaneous players");
}
test().catch((e) => {
  console.error(e.message, e.stack.split("\n").slice(1, 3));
  process.exitCode = 1;
});

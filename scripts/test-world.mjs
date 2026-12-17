import { writeFileSync, mkdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
const output = ".checks/verify";
mkdirSync(output, { recursive: true });
writeFileSync(output + "/package.json", JSON.stringify({ type: "commonjs" }));
execFileSync(
  process.execPath,
  [
    "node_modules/typescript/bin/tsc",
    "--skipLibCheck",
    "--module",
    "commonjs",
    "--target",
    "es2023",
    "--outDir",
    output,
    "app/engine.ts",
    "app/world.ts",
  ],
  { stdio: "inherit" },
);
import { createRequire } from "node:module";
import assert from "node:assert/strict";
const require = createRequire(import.meta.url);
const { seed, scenes, uid } = require("../.checks/verify/world.js");
const {
  shareMemory,
  endSession,
  engagement,
  recall,
  reply,
  promptFor,
} = require("../.checks/verify/engine.js");
for (const mode of ["during", "after", "never"]) {
  for (const scene of scenes) {
    const w = seed(),
      before = w.posts.length,
      time = Date.now();
    const r = {
      id: uid(),
      scene,
      people: ["yumi", "kai"],
      mode,
      time,
      chat: [{ by: "kai", text: scene.open, time }],
    };
    w.rooms.unshift(r);
    shareMemory(w, r, "kai", time);
    assert.equal(w.posts.length, before);
    const txt =
      scene.id === "cafe"
        ? "Vamos chamar o gato de Caramelo. Yumi, você acha que combina com ele?"
        : "*Puxo sua mão pra dançar* Essa é a nossa música, Kai!";
    r.chat.push({ by: "me", text: txt, time });
    const output = reply(w, "kai", txt, r.chat, r);
    assert.ok(output.length > 5);
    if (scene.id === "cafe") assert.match(output, /Caramelo/);
    r.chat.push({ by: "kai", text: output, time });
    if (mode === "during") shareMemory(w, r, "kai", time);
    assert.equal(w.posts.length, before + (mode === "during" ? 1 : 0));
    endSession(w, r, time);
    endSession(w, r, time);
    shareMemory(w, r, "kai", time);
    assert.equal(w.posts.length, before + (mode === "never" ? 0 : 1));
    if (mode !== "never") {
      assert.ok(w.posts[0].caption.includes("@" + w.people.me.handle));
      assert.match(
        w.posts[0].caption,
        scene.id === "cafe" ? /Caramelo/ : /dançar/,
      );
      assert.equal(w.posts[0].event, r.id);
    }
    const reloaded = JSON.parse(JSON.stringify(w));
    assert.equal(recall(reloaded, "leo", "lembrança"), "");
    for (const id of r.people) {
      const memory = recall(reloaded, id, "Lembra do nosso encontro?");
      assert.ok(memory.includes(scene.title));
      assert.match(memory, scene.id === "cafe" ? /Caramelo/ : /dançar/);
      const t = [{ by: "me", text: "Lembra do nosso encontro?" }];
      assert.ok(reply(reloaded, id, t[0].text, t).includes(scene.title));
      assert.ok(
        promptFor(reloaded, w.people[id], id, t)[0].content.includes(
          scene.title,
        ),
      );
    }
  }
}
const w = seed(),
  before = w.people.me.followers;
const p = {
  id: uid(),
  by: "me",
  photos: ["1"],
  likes: 0,
  location: "",
  caption: "Café com a Missa 🐾",
  time: Date.now(),
  comments: [],
};
w.posts.unshift(p);
engagement(w, p);
assert.equal(w.people.me.followers, before + p.earned);
assert.equal(p.comments.length, 2);
console.log(
  "12 event scenarios passed, including privacy, deduplication, multi-user recall after reload, DM, prompt and caption. Feed +" +
    p.earned +
    " followers OK.",
);

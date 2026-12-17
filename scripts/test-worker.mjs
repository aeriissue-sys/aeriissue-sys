// Integration check on a local, disposable Worker with synthetic accounts.
import { unstable_dev } from "wrangler";
import assert from "node:assert/strict";
import { randomBytes, createHash, generateKeyPairSync, sign } from "node:crypto";
import { isoCBOR } from "@simplewebauthn/server/helpers";
const runner = await unstable_dev("worker/index.ts", {
  config: "wrangler.jsonc",
  local: true,
  persist: false,
  port: 0,
  ip: "127.0.0.1",
  inspectorPort: 0,
  logLevel: "error",
  experimental: {
    watch: false,
    testMode: true,
    disableDevRegistry: true,
    disableExperimentalWarning: true,
    forceLocal: true,
  },
});
const base = "http://127.0.0.1:" + runner.port;
function session() {
  const cookies = new Map();
  async function api(path, body, expected = 200) {
    const media = body instanceof Uint8Array;
    const response = await fetch(base + path, {
      method: body ? "POST" : "GET",
      headers: {
        Origin: base,
        "X-Starligth": "1",
        "Content-Type": media ? "image/jpeg" : "application/json",
        cookie: [...cookies].map(([k, v]) => k + "=" + v).join("; "),
      },
      body: body ? (media ? body : JSON.stringify(body)) : undefined,
    });
    for (const c of response.headers.getSetCookie()) {
      const [name, value] = c.split(";")[0].split("=");
      cookies.set(name, value);
    }
    assert.equal(
      response.status,
      expected,
      "unexpected status for " + path.split("?")[0] + " (" + response.status + ")",
    );
    if (response.headers.get("content-type")?.includes("application/json")) return response.json();
    return response;
  }
  return {
    api,
    access: (op, body = {}, expected = 200) => api("/api/access", { op, ...body }, expected),
  };
}
try {
  const home = await fetch(base + "/");
  assert.equal(home.status, 200);
  assert.match(await home.text(), /Starligth/);
  const a = session(),
    b = session(),
    c = session();
  await a.api("/api/world", null, 401);
  const { code: access } = await a.access("create-code");
  const photo = await a.api("/api/media", Uint8Array.from([255, 216, 255, 14, 42, 255, 217]));
  const actor = (name) => ({ name, handle: name.toLowerCase() + "abc", photo: "/img/a0.webp" });
  const first = await a.api("/api/world", {
    op: "create",
    title: "Teste",
    ...actor("Ana"),
    photo: photo.src,
  });
  const key = { sid: first.sid, pid: first.pid };
  const invite = await a.api("/api/world", { ...key, op: "invite" });
  await a.access("logout");
  await a.api("/api/world", null, 401);
  await a.access("use-code", { code: access });
  assert.equal((await a.api("/api/world")).slots[0].sid, first.sid);
  await b.access("create-code");
  await b.api(photo.src, null, 404);
  await b.api("/api/world?" + new URLSearchParams(key), null, 403);
  const joined = await b.api("/api/world", { op: "join", code: invite.code, ...actor("Bia") });
  assert.equal(joined.sid, first.sid);
  await b.api(photo.src + "&s=" + key.sid + "&p=" + joined.pid);
  console.log("PASS local Worker, D1, R2, sign-in, save, invitation and private photos");

  // WebAuthn test fixture, using a new signing key in memory on each run.
  const { publicKey, privateKey } = generateKeyPairSync("ec", { namedCurve: "prime256v1" });
  const jwk = publicKey.export({ format: "jwk" });
  const base64 = (value) => Buffer.from(value).toString("base64url");
  const bytes = (value) => new Uint8Array(Buffer.from(value, "base64url"));
  const digest = (value) => createHash("sha256").update(value).digest();
  const cose = isoCBOR.encode(
    new Map([
      [1, 2],
      [3, -7],
      [-1, 1],
      [-2, bytes(jwk.x)],
      [-3, bytes(jwk.y)],
    ]),
  );
  const cid = randomBytes(32);
  const basics = { id: base64(cid), rawId: base64(cid), type: "public-key", clientExtensionResults: {} };
  const { options } = await c.access("begin-register");
  const hash = digest(options.rp.id);
  const client = (type, challenge) =>
    Buffer.from(
      JSON.stringify({ type: "webauthn." + type, challenge, origin: base, crossOrigin: false }),
    );
  const registrationData = Buffer.concat([
    hash,
    Buffer.from([69, 0, 0, 0, 0]),
    Buffer.alloc(16),
    Buffer.from([0, 32]),
    cid,
    cose,
  ]);
  const attestation = isoCBOR.encode(
    new Map([
      ["fmt", "none"],
      ["attStmt", new Map()],
      ["authData", new Uint8Array(registrationData)],
    ]),
  );
  await c.access("register", {
    response: {
      ...basics,
      response: {
        attestationObject: base64(attestation),
        clientDataJSON: base64(client("create", options.challenge)),
        transports: ["internal"],
      },
    },
  });
  await c.api("/api/world", { op: "join", code: invite.code, ...actor("Cris") }, 400);
  await c.access("logout");
  const login = await c.access("begin-login");
  const clientData = client("get", login.options.challenge);
  const authData = Buffer.concat([hash, Buffer.from([5, 0, 0, 0, 1])]);
  const signature = sign("sha256", Buffer.concat([authData, digest(clientData)]), privateKey);
  const response = {
    ...basics,
    response: {
      clientDataJSON: base64(clientData),
      signature: base64(signature),
      authenticatorData: base64(authData),
      userHandle: options.user.id,
    },
  };
  await c.access("login", { response });
  await c.api("/api/world");
  await c.access("login", { response }, 401);
  console.log("PASS WebAuthn registration, logout, authentication and single-use checks");
} finally {
  await runner.stop();
}

import { env } from "cloudflare:workers";
import {
  generateRegistrationOptions,
  generateAuthenticationOptions,
  verifyRegistrationResponse,
  verifyAuthenticationResponse,
} from "@simplewebauthn/server";
import { isoBase64URL } from "@simplewebauthn/server/helpers";
import { hash, uuid } from "./db";

export function writable(req: Request) {
  return (
    req.headers.get("x-starligth") === "1" &&
    req.headers.get("origin") === new URL(req.url).origin &&
    (!req.headers.has("sec-fetch-site") || req.headers.get("sec-fetch-site") === "same-origin")
  );
}
export function json(body: unknown, status = 200) {
  return Response.json(body, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
    },
  });
}

const sessionTTL = 30 * 86400;
function name(req: Request, key: string) {
  return (new URL(req.url).protocol === "https:" ? "__Host-" : "") + "starligth-" + key;
}
function put(req: Request, response: Response, key: string, value: string, seconds: number) {
  const secure = new URL(req.url).protocol === "https:" ? "; Secure" : "";
  response.headers.append(
    "Set-Cookie",
    name(req, key) + "=" + value + "; HttpOnly; SameSite=Strict; Path=/; Max-Age=" + seconds + secure,
  );
  return response;
}
function get(req: Request, key: string) {
  const prefix = name(req, key) + "=";
  const token = req.headers
    .get("cookie")
    ?.split(";")
    .map((s) => s.trim())
    .find((s) => s.startsWith(prefix))
    ?.slice(prefix.length);
  return token && /^[a-f0-9]{64}$/.test(token) ? token : "";
}

const random = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(32)), (v) => v.toString(16).padStart(2, "0")).join(
    "",
  );
const accessCode = () => random().slice(0, 48).match(/.{6}/g)!.join("-").toUpperCase();
const codeHash = (s: string) => hash("game-key:" + s.replace(/[-\s]/g, "").toLowerCase());
const denial = () =>
  json({ msg: "Não consegui validar o acesso. Confira o código ou tente a chave de novo." }, 401);

export async function owner(req: Request): Promise<string | null> {
  const token = get(req, "session");
  if (!token) return null;
  const row = await env.DB.prepare("SELECT player FROM sessions WHERE digest=? AND expires>?")
    .bind(await hash(token), Date.now())
    .first<{ player: string }>();
  return row?.player || null;
}
type Credential = { id: string; publicKey: Uint8Array<ArrayBuffer>; counter: number };
async function signIn(req: Request, player: string, extra: D1PreparedStatement[] = [], code?: string) {
  const token = random();
  const now = Date.now();
  await env.DB.batch([
    ...extra,
    env.DB.prepare("DELETE FROM sessions WHERE expires<=?").bind(now),
    env.DB.prepare("INSERT INTO sessions(digest,player,expires) VALUES (?,?,?)").bind(
      await hash(token),
      player,
      now + sessionTTL * 1000,
    ),
  ]);
  const res = put(req, json({ ok: true, code }), "session", token, sessionTTL);
  return put(req, res, "flow", "", 0);
}
async function createAccount(req: Request, key?: Credential) {
  const player = uuid(),
    code = accessCode();
  const record = env.DB.prepare(
    "INSERT INTO players(id,login_hash,credential,public_key,counter) VALUES(?,?,?,?,?)",
  ).bind(
    player,
    await codeHash(code),
    key?.id ?? null,
    key ? isoBase64URL.fromBuffer(key.publicKey) : null,
    key?.counter ?? 0,
  );
  return signIn(req, player, [record], code);
}

export async function handleAccess(req: Request) {
  if (!writable(req)) return json({}, 403);
  const b = await req.json<any>().catch(() => null);
  if (!b || typeof b.op !== "string") return json({}, 400);
  const { op } = b;
  const { origin, hostname: rpID } = new URL(req.url);
  const now = Date.now();
  if (op === "logout") {
    await env.DB.prepare("DELETE FROM sessions WHERE digest=?")
      .bind(await hash(get(req, "session")))
      .run();
    return put(req, json({ ok: true }), "session", "", 0);
  }
  if (op === "renew") {
    const id = await owner(req);
    if (!id) return denial();
    const code = accessCode();
    return signIn(
      req,
      id,
      [
        env.DB.prepare("UPDATE players SET login_hash=? WHERE id=?").bind(await codeHash(code), id),
        env.DB.prepare("DELETE FROM sessions WHERE player=?").bind(id),
      ],
      code,
    );
  }
  if (op === "create-code") return createAccount(req);
  if (op === "use-code") {
    if (typeof b.code !== "string" || !/^[a-f0-9]{48}$/i.test(b.code.replace(/[-\s]/g, "")))
      return denial();
    const p = await env.DB.prepare("SELECT id FROM players WHERE login_hash=?")
      .bind(await codeHash(b.code))
      .first<{ id: string }>();
    return p ? signIn(req, p.id) : denial();
  }
  if (op === "begin-register" || op === "begin-login") {
    const mode = op === "begin-register" ? "register" : "login";
    const flow = random();
    const options =
      mode === "register"
        ? await generateRegistrationOptions({
            rpName: "Starligth",
            rpID,
            userName: "Starligth " + uuid().slice(0, 6),
            attestationType: "none",
            authenticatorSelection: { residentKey: "required", userVerification: "required" },
            timeout: 90000,
            supportedAlgorithmIDs: [-7, -257],
          })
        : await generateAuthenticationOptions({ rpID, userVerification: "required", timeout: 90000 });
    await env.DB.batch([
      env.DB.prepare("DELETE FROM challenges WHERE expires<=?").bind(now),
      env.DB.prepare(
        "INSERT INTO challenges(digest,challenge,mode,origin,expires) VALUES(?,?,?,?,?)",
      ).bind(await hash(flow), options.challenge, mode, origin, now + 120000),
    ]);
    return put(req, json({ options }), "flow", flow, 120);
  }
  if (op !== "register" && op !== "login") return json({}, 400);
  const flow = get(req, "flow");
  if (!flow || !b.response || typeof b.response.id !== "string") return denial();
  const challenge = await env.DB.prepare(
    "DELETE FROM challenges WHERE digest=? AND mode=? AND origin=? AND expires>? RETURNING challenge",
  )
    .bind(await hash(flow), op, origin, now)
    .first<{ challenge: string }>();
  if (!challenge) return denial();
  const params = {
    response: b.response,
    expectedChallenge: challenge.challenge,
    expectedOrigin: origin,
    expectedRPID: rpID,
    requireUserVerification: true,
  };
  if (op === "register") {
    const result = await verifyRegistrationResponse({
      ...params,
      supportedAlgorithmIDs: [-7, -257],
    }).catch(() => null);
    if (!result?.verified) return denial();
    return createAccount(req, result.registrationInfo.credential);
  }
  const user = await env.DB.prepare(
    "SELECT id,credential,public_key,counter FROM players WHERE credential=?",
  )
    .bind(b.response.id)
    .first<{ id: string; credential: string; public_key: string; counter: number }>();
  if (!user) return denial();
  const result = await verifyAuthenticationResponse({
    ...params,
    credential: {
      id: user.credential,
      publicKey: isoBase64URL.toBuffer(user.public_key),
      counter: user.counter,
    },
  }).catch(() => null);
  if (!result?.verified) return denial();
  const next = result.authenticationInfo.newCounter;
  if (next) {
    const update = await env.DB.prepare("UPDATE players SET counter=? WHERE id=? AND counter=?")
      .bind(next, user.id, user.counter)
      .run();
    if (!update.meta.changes) return denial();
  }
  return signIn(req, user.id);
}

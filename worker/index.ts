import { env } from "cloudflare:workers";
import legacy from "../drizzle/0000_world.sql";
import game from "../drizzle/0001_starligth.sql";
import accounts from "../drizzle/0002_access.sql";
import { handleAccess, writable, json } from "../app/api/auth";
import * as world from "../app/api/world/route";
import * as media from "../app/api/media/route";

// First request per isolate. All SQL statements are idempotent.
let initialized = false;
async function setup() {
  if (initialized) return;
  const schema = [legacy, game, accounts]
    .join("\n")
    .split(";")
    .map((s) => s.trim())
    .filter(Boolean);
  await env.DB.batch(schema.map((sql) => env.DB.prepare(sql)));
  initialized = true;
}
export default {
  async fetch(req: Request) {
    try {
      const { pathname, protocol, hostname } = new URL(req.url);
      if (protocol !== "https:" && !["localhost", "127.0.0.1", "[::1]"].includes(hostname))
        return json({}, 403);
      if (req.method !== "GET" && req.method !== "POST") return json({}, 405);
      const write = req.method === "POST";
      if (write && !writable(req)) return json({}, 403);
      const limit =
        pathname === "/api/access"
          ? env.AUTH_LIMIT
          : write && pathname === "/api/media"
            ? env.MEDIA_LIMIT
            : undefined;
      if (
        limit &&
        !(await limit.limit({ key: req.headers.get("CF-Connecting-IP") || "local" })).success
      ) {
        return json({ msg: "Muitas tentativas. Aguarde um minuto." }, 429);
      }
      if (write) {
        const max = pathname === "/api/media" ? 24000000 : 180000;
        const length = Number(req.headers.get("content-length") || 0);
        if (length > max) return json({}, 413);
        if (!length && pathname === "/api/media") return json({}, 411);
      }
      await setup();
      if (pathname === "/api/access" && write) return await handleAccess(req);
      const api = pathname === "/api/world" ? world : pathname === "/api/media" ? media : null;
      if (api) return await (write ? api.POST(req) : api.GET(req));
      return json({}, 404);
    } catch {
      return json({ msg: "Não foi possível abrir o Starligth. Tente novamente." }, 500);
    }
  },
} satisfies ExportedHandler;

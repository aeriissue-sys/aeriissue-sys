import { env } from "cloudflare:workers";
import { owner, writable, json } from "../auth";
import { Rule, apply, init, create, must, str, tick } from "../game";
import { uuid, hash, list, auth, clean, getRow, insert, project, type Row } from "../db";
import type { Game, Result } from "../../world";
export async function GET(req: Request) {
  const account = await owner(req);
  if (!account) return json({}, 401);
  const q = new URL(req.url).searchParams,
    sid = q.get("sid"),
    pid = q.get("pid") || "";
  if (!sid) return json({ slots: await list(account) });
  const rev = Number(q.get("rev"));
  if (rev && !q.has("tick")) {
    const ver = await env.DB.prepare(
      "SELECT rev FROM starligth WHERE id=? AND rev=? AND EXISTS (SELECT 1 FROM json_each(starligth.roster) WHERE key=? AND value=?)",
    )
      .bind(sid, rev, pid, account)
      .first();
    if (ver) return json({ unchanged: true });
  }
  const row = await getRow(sid);
  if (!auth(row, account, pid))
    return json({ msg: "Entre com a conta deste personagem ou use um convite." }, 403);
  const g: Game = JSON.parse(row.data);
  if (tick(g, pid)) {
    const ok = await env.DB.prepare("UPDATE starligth SET data=?,rev=rev+1 WHERE id=? AND rev=?")
      .bind(JSON.stringify(g), sid, row.rev)
      .run();
    if (ok.meta.changes) row.rev++;
  }
  return json({ rev: row.rev, world: project(row, g, pid) });
}
export async function POST(req: Request) {
  const account = await owner(req);
  if (!account || !writable(req)) return json({ msg: "Entre novamente." }, 403);
  try {
    const t = await req.text();
    must(t.length < 45000);
    const b = JSON.parse(t);
    must(b && typeof b === "object" && !Array.isArray(b));
    const op = str(b.op, 30),
      sid = str(b.sid, 40),
      pic = await clean(b, account);
    const pid = ["join", "create", "character"].includes(op) ? uuid() : str(b.pid, 40);
    if (op === "create") {
      const g = init(pid, b);
      g.media = pic;
      return json({ success: true, sid: await insert(account, pid, b, g), pid });
    }
    const join = op === "join",
      digest = join ? await hash(str(b.code, 64)) : "";
    for (let attempt = 0; attempt < 6; attempt++) {
      const now = Date.now(),
        row = join
          ? await env.DB.prepare("SELECT * FROM starligth WHERE invite=? AND expires>?")
              .bind(digest, now)
              .first<Row>()
          : await getRow(sid);
      must(row, join ? "Convite inválido, usado ou expirado." : "Save indisponível.");
      const roster = JSON.parse(row.roster),
        member = Object.values(roster).includes(account),
        host = row.owner === account;
      if (join) must(!member, "Você já está neste save. Volte ao início.");
      else if (op === "character") must(member);
      else must(auth(row, account, pid), "Esse personagem pertence a outra conta.");
      const g: Game = JSON.parse(row.data);
      Object.assign(g.media, pic);
      let { invite, expires } = row,
        result: Partial<Result> = {};
      if (join || op === "character") {
        create(g, pid, b);
        roster[pid] = account;
        if (join) {
          invite = null;
          expires = null;
        }
      } else if (op === "invite" || op === "revoke") {
        must(host);
        if (op === "invite") {
          result.code = uuid();
          invite = await hash(result.code);
          expires = now + 86400000;
        } else {
          invite = null;
          expires = null;
        }
      } else result = apply(g, pid, op, b, host);
      const data = JSON.stringify(g);
      must(
        new TextEncoder().encode(data).length < 1900000,
        "O save está cheio. Exclua posts antigos ou comece outra história.",
      );
      const update = await env.DB.prepare(
        "UPDATE starligth SET data=?,roster=?,invite=?,expires=?,updated=?,rev=rev+1 WHERE id=? AND rev=?",
      )
        .bind(data, JSON.stringify(roster), invite, expires, now, row.id, row.rev)
        .run();
      if (update.meta.changes)
        return json({
          success: true,
          ...result,
          sid: row.id,
          pid,
          rev: row.rev + 1,
          world: project(row, g, pid),
        });
    }
    return json({ msg: "A turma está escrevendo. Tente novamente." }, 409);
  } catch (e) {
    if (e instanceof Rule) return json({ msg: e.message }, 400);
    return json({ msg: "Não consegui salvar a alteração. Tente novamente." }, 500);
  }
}

import { useState } from "react";
import { Check, Copy, Fingerprint, KeyRound, LoaderCircle, ShieldCheck } from "lucide-react";
import {
  startRegistration,
  startAuthentication,
  browserSupportsWebAuthn,
} from "@simplewebauthn/browser";

export async function access(op: string, body: Record<string, unknown> = {}) {
  const result = await fetch("/api/access", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Starligth": "1" },
    body: JSON.stringify({ ...body, op }),
  });
  const data = (await result.json()) as any;
  if (!result.ok) throw Error(data.msg || "Tente de novo em instantes.");
  return data;
}
export function Access({ settings = false, done }: { settings?: boolean; done: () => void }) {
  const [mode, set] = useState<"register" | "login" | "manage">(settings ? "manage" : "login");
  const [error, fail] = useState("");
  const [key, write] = useState("");
  const [secret, reveal] = useState("");
  const [copied, copy] = useState(false);
  const [busy, wait] = useState(false);
  const passkeys = browserSupportsWebAuthn() && location.hostname !== "127.0.0.1";
  async function perform(op: string) {
    if (busy) return;
    wait(true);
    fail("");
    try {
      let response;
      if (op === "login" || op === "register") {
        const { options } = await access("begin-" + op);
        try {
          response =
            op === "login"
              ? await startAuthentication({ optionsJSON: options })
              : await startRegistration({ optionsJSON: options });
        } catch {
          fail("A chave não foi confirmada. Tente de novo ou use o código pessoal.");
          return;
        }
      }
      const data = await access(op, { code: op === "use-code" ? key : undefined, response });
      if (data.code) reveal(data.code);
      else done();
    } catch (e) {
      fail(e instanceof Error && e.name === "Error" ? e.message : "Falha ao conectar. Tente de novo.");
    } finally {
      wait(false);
    }
  }
  const flip = () => {
    set(mode === "login" ? "register" : "login");
    fail("");
    write("");
  };
  if (secret)
    return (
      <div className="bodyform loginCard">
        <ShieldCheck size={32} color="var(--accent)" />
        <h3>Guarde seu código pessoal</h3>
        <p>
          Este código dá acesso a todos os seus saves. Salve-o em um gerenciador de senhas. Ele só
          aparece agora.
        </p>
        <code className="personalCode">{secret}</code>
        <button
          className="soft"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(secret);
              copy(true);
            } catch {
              fail("Selecione o código acima para copiar manualmente.");
            }
          }}
        >
          {copied ? <Check size={18} /> : <Copy size={18} />}
          {copied ? "Copiado" : "Copiar código"}
        </button>
        <small>
          Para jogar com amigos, use o botão Convidar no save. Nunca compartilhe seu código pessoal.
        </small>
        {error && <p role="alert">{error}</p>}
        <button className="primary" onClick={done}>
          Já guardei, continuar
        </button>
      </div>
    );
  return (
    <form
      className="bodyform loginCard"
      onSubmit={(e) => {
        e.preventDefault();
        if (mode === "login" && key.trim()) perform("use-code");
      }}
    >
      {mode === "manage" ? (
        <>
          <p>
            Se perdeu o código, gere um novo e guarde-o. O anterior vai parar de funcionar e as outras
            sessões serão encerradas. Sua chave de acesso continuará válida.
          </p>
          <button className="primary" type="button" disabled={busy} onClick={() => perform("renew")}>
            <KeyRound size={19} />
            Trocar código pessoal
          </button>
        </>
      ) : (
        <>
          <div className="account-tabs">
            <button
              type="button"
              aria-pressed={mode === "login"}
              disabled={busy}
              onClick={() => mode !== "login" && flip()}
            >
              Entrar
            </button>
            <button
              type="button"
              aria-pressed={mode === "register"}
              disabled={busy}
              onClick={() => mode !== "register" && flip()}
            >
              Criar conta
            </button>
          </div>
          {passkeys && (
            <>
              <p>
                {mode === "login"
                  ? "Use a chave de acesso salva no seu dispositivo ou cole seu código pessoal."
                  : "Salve uma chave de acesso no seu dispositivo e confirme com PIN, digital ou reconhecimento facial."}
              </p>
              <button className="primary" type="button" disabled={busy} onClick={() => perform(mode)}>
                <Fingerprint size={22} />
                {mode === "login" ? "Entrar com chave de acesso" : "Criar chave de acesso"}
              </button>
              <div className="account-or">ou</div>
            </>
          )}
          {mode === "login" ? (
            <>
              <label>
                Código pessoal
                <input
                  required
                  type="password"
                  maxLength={90}
                  name="code"
                  autoComplete="current-password"
                  value={key}
                  onChange={(e) => write(e.target.value)}
                  placeholder="Cole o código da sua conta"
                />
              </label>
              <button disabled={busy || !key.trim()} className="soft" type="submit">
                <KeyRound size={18} />
                Entrar com código
              </button>
              <small>
                Recebeu um convite? Entre ou crie uma conta primeiro. Você poderá usar o convite em Meus
                saves.
              </small>
            </>
          ) : (
            <>
              <button
                disabled={busy}
                className="soft"
                type="button"
                onClick={() => perform("create-code")}
              >
                <KeyRound size={18} />
                Criar conta só com código
              </button>
              <small>
                Guarde o código pessoal. Sem ele ou uma chave de acesso, você perde o acesso aos seus
                saves.
              </small>
            </>
          )}
        </>
      )}
      {busy && <LoaderCircle className="spin" size={20} aria-label="Aguarde" />}
      {error && <p role="alert">{error}</p>}
    </form>
  );
}

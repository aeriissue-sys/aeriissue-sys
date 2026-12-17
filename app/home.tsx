"use client";
import { useState, useEffect, useRef, type ReactNode, type FormEvent } from "react";
import {
  Plus,
  UsersRound,
  Link2,
  Play,
  Star,
  BookOpen,
  LogOut,
  UserPlus,
  Camera,
  Check,
  ChevronRight,
  Copy,
  X,
  LockKeyhole,
  LoaderCircle,
  Sparkles,
} from "lucide-react";
import { covers, themes, norm, pic, personas, type Key, type Slot } from "./world";
import { rpc, upload } from "./store";
import Social from "./orbita";
import { Access, access } from "./access";
import { KeyRound } from "lucide-react";
function Logo() {
  return (
    <span className="wordmark">
      <img src="/favicon.svg" alt="" />
      Starligth
    </span>
  );
}
function Box({ title, close, children }: { title: string; close: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      d.close();
      document.body.style.overflow = "";
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className="modal"
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="inside">
        <h2 className="modaltitle">{title}</h2>
        <button aria-label="Fechar" className="icon dismiss" onClick={close}>
          <X size={19} />
        </button>
        {children}
      </div>
    </dialog>
  );
}
const titles = {
  help: "Como jogar",
  new: "Novo save",
  cast: "Seu primeiro personagem",
  play: "Escolher personagem",
  join: "Entrar com convite",
  invite: "Convidar para o save",
  lore: "Lore do save",
  character: "Novo personagem",
};
type Step = keyof typeof titles;
const ideas = [
  "Uma cidade litorânea durante as férias. A turma da faculdade se prepara para o festival de cosplay e se encontra no café da praia depois dos ensaios.",
  "Num reino que só aparece à noite, todos escondem a origem da sua magia.",
  "Durante a convenção de cosplay, a turma precisa formar duplas para competir no desfile.",
  "Uma pequena loja de discos recebe uma banda nova a cada sexta. Hoje é a nossa vez.",
  "Na noite do festival de verão, cada visitante da praia escreve um desejo secreto antes dos fogos.",
  "Na cobertura de um prédio no centro da cidade, desconhecidos recebem o mesmo convite misterioso.",
];
const defaults = ["kai", "bella", "luna", "noah", "yumi", "leo"];
export default function Home({ invite }: { invite: string }) {
  const [authBox, openAuth] = useState(false);
  const [authError, authFail] = useState("");
  async function logout() {
    try {
      await access("logout");
      location.replace("/");
    } catch {
      authFail("Não consegui sair da conta. Tente novamente.");
    }
  }
  const [active, play] = useState<Key | null>(null),
    [slots, list] = useState<Slot[]>(),
    [guest, anon] = useState(false);
  const [step, show] = useState<Step | null>(null),
    [slot, pick] = useState<Slot | null>(null),
    [code, write] = useState(invite),
    [link, setLink] = useState(""),
    [copied, copy] = useState(false);
  const [title, setTitle] = useState(""),
    [lore, setLore] = useState(""),
    [cover, setCover] = useState("horizon"),
    [cast, setCast] = useState(defaults);
  const [name, setName] = useState(""),
    [handle, setHandle] = useState(""),
    [bio, setBio] = useState(""),
    [photo, setPhoto] = useState(pic("a0")),
    [auto, setAuto] = useState(true);
  const [busy, loading] = useState(false),
    [err, fail] = useState("");
  const file = useRef<HTMLInputElement>(null);
  async function load() {
    try {
      const res = await fetch("/api/world", { cache: "no-store" });
      if (res.status === 401) {
        anon(true);
        return;
      }
      if (!res.ok) throw Error();
      const data = (await res.json()) as { slots: Slot[] };
      list(data.slots);
      if (slot) pick(data.slots.find((k) => k.sid === slot.sid) || null);
      return data.slots;
    } catch {
      fail("Não foi possível abrir os saves.");
    }
  }
  useEffect(() => {
    const q = new URLSearchParams(location.search),
      sid = q.get("s"),
      pid = q.get("p");
    if (sid && pid && /^[a-f0-9]{32}$/.test(sid) && /^[a-f0-9]{32}$/.test(pid) && !invite) {
      load().then((saves) => {
        if (saves?.some((s) => s.sid === sid && s.mine.includes(pid))) play({ sid, pid });
      });
      return;
    }
    load();
    if (invite) show("join");
  }, []);
  function start(t: Step, s: Slot | null = null, i = -1) {
    pick(s);
    show(t);
    write("");
    setLink("");
    copy(false);
    fail("");
    setTitle(themes[i] || "");
    setLore(s?.lore || ideas[i] || "");
    setCover(covers[i] || "horizon");
    setCast(defaults);
    setName("");
    setHandle("");
    setAuto(true);
    setPhoto(pic("a0"));
    setBio("");
  }
  function close() {
    if (!busy) {
      show(null);
      fail("");
      if (!guest && location.search) history.replaceState(null, "", "/");
    }
  }
  function enter(sid: string, pid: string) {
    history.replaceState(null, "", "/?s=" + sid + "&p=" + pid);
    play({ sid, pid });
  }
  async function act(op: string) {
    if (busy) return;
    loading(true);
    fail("");
    const result = await rpc(op, {
      sid: slot?.sid,
      pid: slot?.mine[0],
      title,
      lore,
      cover,
      cast,
      name,
      handle,
      photo,
      bio,
      code: code.trim().split("convite=").pop()?.split(/[&#]/)[0],
    });
    if (!result.success) fail(result.msg || "Tente novamente.");
    else if (["lore", "invite", "revoke"].includes(op)) {
      setLink(result.code ? location.origin + "/?convite=" + result.code : "");
      copy(false);
      await load();
      if (op === "lore") show(null);
    } else if (result.sid && result.pid) enter(result.sid, result.pid);
    loading(false);
  }
  const tips = (
    <button className="tips" onClick={() => start("help")}>
      <BookOpen size={18} />
      Como jogar
    </button>
  );
  const help = step === "help" && (
    <Box title="Como jogar" close={close}>
      <div className="bodyform manual">
        <h3>Escolha o mundo e seu papel</h3>
        <p>
          Crie um save, escreva sua lore e monte seu personagem. Gere convites para amigos jogarem no
          mesmo mundo.
        </p>
        <h3>Movimente a rede</h3>
        <p>
          Publique fotos e stories ou fale o que pensa nos Flashes. Curtidas e respostas podem mudar as
          relações com os personagens.
        </p>
        <h3>Viva sua história</h3>
        <p>
          Entre em um evento ou crie uma cena livre. Use *asteriscos* para descrever ações. Escolha se os
          bots podem publicar sobre o encontro.
        </p>
        <h3>Chegue a 1 milhão</h3>
        <p>
          O verificado libera blog, cores, parcerias e 20% a mais de seguidores. Tudo acontece dentro do
          jogo.
        </p>
        <button className="primary" onClick={close}>
          Entendi
        </button>
      </div>
    </Box>
  );
  if (guest)
    return (
      <main className="sky">
        <div className="skyInner">
          <header>
            <Logo />
            {tips}
          </header>
          <div className="skycopy">
            <div className="skylabel">
              <span />
              {invite ? "CONVITE PARA UM SAVE" : "REDE SOCIAL DE ROLEPLAY"}
            </div>
            <h1>
              {invite ? "Entre em uma" : "Sua história,"}
              <br />
              <em>{invite ? "nova história." : "seu universo."}</em>
            </h1>
            <p>
              {invite
                ? "Entre com sua conta e crie um personagem para jogar com quem te convidou."
                : "Crie personagens, poste fotos e viva histórias com amigos e bots que lembram dos seus encontros."}
            </p>
            <button type="button" onClick={() => openAuth(true)} className="skyenter">
              Entrar ou criar conta <Sparkles size={21} />
            </button>
            <div className="skyhint">
              <LockKeyhole size={15} />
              {invite
                ? "Este convite vale para uma pessoa."
                : "Só entra no seu save quem você convidar."}
            </div>
          </div>
          <div className="skyfoot">✧　Starligth　·　histórias compartilhadas</div>
        </div>
        {help}
        {authBox && (
          <Box
            title="Acesse o Starligth"
            close={() => {
              openAuth(false);
              void load().then((slots) => {
                if (slots) anon(false);
              });
            }}
          >
            <Access done={() => location.reload()} />
          </Box>
        )}
      </main>
    );
  if (active) return <Social key={active.pid} session={active} exit={() => location.assign("/")} />;
  if (!slots)
    return (
      <div className="splash">
        <Logo />
        {err ? (
          <>
            <p>{err}</p>
            <button className="primary" onClick={() => location.reload()}>
              Tentar de novo
            </button>
          </>
        ) : (
          <LoaderCircle className="spin" />
        )}
      </div>
    );
  const setup = step === "new",
    world = setup || step === "lore";
  function card(s: Slot, big = false) {
    const mine = s.players.filter((p) => s.mine.includes(p.pid));
    return (
      <article className={"worldCard" + (big ? " currentWorld" : "")} key={s.sid}>
        <button className="worldArt" aria-label={"Jogar em " + s.title} onClick={() => start("play", s)}>
          <img src={pic(s.cover)} alt="" />
        </button>
        <div className="worldData">
          <div className="worldMeta">
            <Star size={15} fill="currentColor" />
            {big ? "Último save" : s.owner ? "Meu mundo" : "Compartilhado"}
          </div>
          <h2>{s.title}</h2>
          <div className="castStack">
            <span>
              {mine.slice(0, 4).map((p) => (
                <img key={p.pid} src={p.photo} alt={p.name} />
              ))}
            </span>
            {mine.length === 1 ? mine[0].name : mine.length + " personagens"}
            <i />
            <UsersRound size={17} />
            {s.members} {s.members === 1 ? "jogador" : "jogadores"}
          </div>
          <div className="worldButtons">
            <button className="primary" onClick={() => start("play", s)}>
              <Play size={16} fill="currentColor" />
              Jogar
            </button>
            {s.owner && (
              <button className="glassBtn" onClick={() => start("invite", s)}>
                <UserPlus size={18} />
                Convidar
              </button>
            )}
            <button className="glassBtn" aria-label="Lore do save" onClick={() => start("lore", s)}>
              <BookOpen size={18} />
              Lore
            </button>
          </div>
        </div>
      </article>
    );
  }
  return (
    <div className="lobby">
      <div className="mast">
        <header>
          <Logo />
          <div>
            {tips}
            <button onClick={() => openAuth(true)} aria-label="Acesso à conta" title="Acesso à conta">
              <KeyRound size={19} />
            </button>
            <button onClick={logout} aria-label="Sair da conta" title="Sair da conta">
              <LogOut size={19} />
            </button>
          </div>
        </header>
      </div>
      {authBox && (
        <Box title="Acesso à conta" close={() => openAuth(false)}>
          <Access settings done={() => openAuth(false)} />
        </Box>
      )}
      <main className="hub">
        {authError && <p role="alert">{authError}</p>}
        <header>
          <div>
            <h1>Meus saves</h1>
            <p>{slots.length ? "Escolha onde continuar sua história." : "Onde sua história começa?"}</p>
          </div>
          <div>
            <button className="soft" onClick={() => start("join")}>
              <Link2 size={18} />
              Usar convite
            </button>
            <button className="primary" onClick={() => start("new")}>
              <Plus size={18} />
              Novo save
            </button>
          </div>
        </header>
        {slots.length ? (
          card(slots[0], true)
        ) : (
          <article className="worldCard currentWorld firstWorld">
            <img src={pic("horizon")} alt="" />
            <div className="worldData">
              <div className="worldMeta">
                <Sparkles size={16} />
                Sua primeira história
              </div>
              <h2>{themes[0]}</h2>
              <p>
                O festival de cosplay está chegando. Entre ensaios na praia e encontros no café, a cidade
                inteira só fala nisso.
              </p>
              <div className="worldButtons">
                <button className="primary" onClick={() => start("new", null, 0)}>
                  Usar este cenário
                </button>
              </div>
            </div>
          </article>
        )}
        {slots.length > 1 && <div className="gridSaves">{slots.slice(1).map((s) => card(s))}</div>}
        {!slots.length && (
          <>
            <h2 className="horizons">Mais cenários</h2>
            <div className="scenarios">
              {covers.slice(1, 5).map((c, i) => (
                <button key={c} onClick={() => start("new", null, i + 1)}>
                  <img src={pic(c)} alt="" />
                  <strong>{themes[i + 1]}</strong>
                </button>
              ))}
            </div>
          </>
        )}
      </main>
      {help}
      {step && step !== "help" && (
        <Box key={step} title={titles[step]} close={close}>
          {step === "play" && slot ? (
            <div className="bodyform">
              <p>{slot.title}</p>
              {slot.players
                .filter((p) => slot.mine.includes(p.pid))
                .map((p) => (
                  <button className="playerRow" key={p.pid} onClick={() => enter(slot.sid, p.pid)}>
                    <img src={p.photo} alt="" />
                    <span>
                      <b>{p.name}</b>
                      <small>@{p.handle}</small>
                    </span>
                    <ChevronRight size={18} />
                  </button>
                ))}
              <button className="soft" onClick={() => start("character", slot)}>
                <Plus size={17} />
                Novo personagem
              </button>
              {slot.members > 1 && (
                <>
                  <h3>Outros jogadores</h3>
                  {slot.players
                    .filter((p) => !slot.mine.includes(p.pid))
                    .map((p) => (
                      <div className="row" key={p.pid}>
                        <LockKeyhole size={16} />@{p.handle}
                      </div>
                    ))}
                </>
              )}
            </div>
          ) : step === "invite" && slot ? (
            <div className="bodyform">
              <h3>{slot.title}</h3>
              <p>
                Quem receber o link entra com a própria conta e cria um personagem. A pessoa verá a lore
                e as publicações liberadas para ela neste save.
              </p>
              {link ? (
                <>
                  <label>
                    Link de uso único
                    <input readOnly value={link} onClick={(e) => e.currentTarget.select()} />
                  </label>
                  <button
                    className="primary"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(link);
                        copy(true);
                      } catch {
                        fail("Selecione e copie o link acima.");
                      }
                    }}
                  >
                    <Copy size={17} />
                    {copied ? "Copiado" : "Copiar convite"}
                  </button>
                </>
              ) : (
                <button onClick={() => act("invite")} className="primary" disabled={busy}>
                  <Link2 size={18} />
                  {slot.invited ? "Substituir convite ativo" : "Gerar convite"}
                </button>
              )}
              <small>Válido por 24 horas. Gerar outro convite cancela o anterior.</small>
              {(slot.invited || link) && (
                <button className="link" disabled={busy} onClick={() => act("revoke")}>
                  Cancelar convite
                </button>
              )}
              {err && <p role="alert">{err}</p>}
            </div>
          ) : (
            <form
              className="bodyform"
              onSubmit={(e) => {
                e.preventDefault();
                if (setup) show("cast");
                else act(step === "cast" ? "create" : step);
              }}
            >
              {setup && (
                <>
                  <label>
                    Nome do save
                    <input
                      required
                      maxLength={60}
                      value={title}
                      placeholder="Ex. A turma do terceiro andar"
                      onChange={(e) => setTitle(e.target.value)}
                    />
                  </label>
                  <div>
                    <h3>Capa</h3>
                    <div className="coverOptions">
                      {covers.map((c, i) => (
                        <button
                          key={c}
                          type="button"
                          className={cover === c ? "picked" : ""}
                          onClick={() => setCover(c)}
                        >
                          <img src={pic(c)} alt={themes[i]} />
                          {cover === c && <Check size={17} />}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}
              {world ? (
                <>
                  <label>
                    Lore do mundo {setup ? "· opcional" : ""}
                    <textarea
                      maxLength={4000}
                      rows={setup ? 3 : 8}
                      readOnly={!setup && !slot?.owner}
                      value={lore}
                      placeholder="Como funciona esse mundo? O que aconteceu antes da história começar?"
                      onChange={(e) => setLore(e.target.value)}
                    />
                  </label>
                  <small>Visível aos jogadores. A lore inspira eventos e respostas da IA.</small>
                  {setup ? (
                    <>
                      <div>
                        <h3>Elenco principal</h3>
                        <small>Quem mais vai puxar assunto com você?</small>
                      </div>
                      <div className="chipsCast">
                        {personas.slice(1).map(([k, n], i) => (
                          <button
                            key={k}
                            type="button"
                            aria-pressed={cast.includes(k)}
                            onClick={() =>
                              setCast(cast.includes(k) ? cast.filter((a) => a !== k) : [...cast, k])
                            }
                          >
                            <img src={pic("a" + (i + 1))} alt="" />
                            {n.split(" ")[0]}
                            {cast.includes(k) && <Check size={14} />}
                          </button>
                        ))}
                      </div>
                      <button className="primary" disabled={!title.trim() || !cast.length}>
                        Continuar
                      </button>
                    </>
                  ) : (
                    slot?.owner && (
                      <button disabled={busy} className="primary">
                        Salvar lore
                      </button>
                    )
                  )}
                </>
              ) : (
                <>
                  {step === "join" && (
                    <label>
                      Link ou código de convite
                      <input
                        required
                        autoComplete="off"
                        value={code}
                        placeholder="Cole o convite aqui"
                        onChange={(e) => write(e.target.value)}
                      />
                    </label>
                  )}
                  <div className="charAvatar">
                    <img src={photo} alt="Foto do seu personagem" />
                    <button type="button" className="soft" onClick={() => file.current?.click()}>
                      <Camera size={18} />
                      Escolher foto
                    </button>
                    <input
                      hidden
                      ref={file}
                      type="file"
                      accept="image/*"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        loading(true);
                        try {
                          setPhoto(await upload(f));
                        } catch {
                          fail("Tente uma imagem JPG, PNG ou WebP.");
                        } finally {
                          loading(false);
                        }
                      }}
                    />
                  </div>
                  <div className="facesChoice">
                    {["a0", "n0", "n1", "n2", "n3", "n4", "n5", "n6", "n7", "n8"].map((k, i) => (
                      <button
                        type="button"
                        key={k}
                        aria-label={"Avatar " + (i + 1)}
                        aria-pressed={photo === pic(k)}
                        onClick={() => setPhoto(pic(k))}
                      >
                        <img src={pic(k)} alt="" />
                      </button>
                    ))}
                  </div>
                  <label>
                    Nome do personagem
                    <input
                      required
                      placeholder="Como você quer se chamar?"
                      maxLength={32}
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        if (auto)
                          setHandle(
                            norm(e.target.value)
                              .replace(/[^a-z0-9_]/g, "")
                              .slice(0, 26),
                          );
                      }}
                    />
                  </label>
                  <label>
                    @usuário
                    <input
                      required
                      value={handle}
                      maxLength={26}
                      placeholder="seu.usuario"
                      onChange={(e) => {
                        setAuto(false);
                        setHandle(e.target.value.replace(/^@/, ""));
                      }}
                    />
                  </label>
                  <label>
                    Bio · opcional
                    <textarea
                      rows={2}
                      value={bio}
                      maxLength={200}
                      placeholder="Quem é você nesse mundo?"
                      onChange={(e) => setBio(e.target.value)}
                    />
                  </label>
                  <button className="primary" disabled={busy || !name.trim() || !handle}>
                    {busy
                      ? "Salvando…"
                      : step === "join"
                        ? "Entrar no save"
                        : step === "character"
                          ? "Criar personagem e jogar"
                          : "Criar save e jogar"}
                  </button>
                  {step === "cast" && (
                    <button className="link" type="button" onClick={() => show("new")}>
                      Voltar ao mundo
                    </button>
                  )}
                </>
              )}
              {err && <p role="alert">{err}</p>}
            </form>
          )}
        </Box>
      )}
    </div>
  );
}

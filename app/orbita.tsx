"use client";
import {
  useState,
  useEffect,
  useRef,
  createContext,
  useContext,
  type ReactNode,
  type FormEvent,
  type ChangeEvent,
} from "react";
import {
  House,
  Compass,
  MessageCircle,
  CalendarDays,
  Heart,
  Bookmark,
  UserRound,
  Settings,
  Plus,
  Ellipsis,
  Search,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  Check,
  MapPin,
  Send,
  Smile,
  ImagePlus,
  Images,
  X,
  Camera,
  MessageCircleMore,
  UserRoundPlus,
  BookHeart,
  AtSign,
  SquarePen,
  Bot,
  Trash2,
  Pin,
  PinOff,
  LoaderCircle,
  Grid3x3,
  EyeOff,
  Moon,
  Sun,
  Pause,
  Play,
  PenLine,
  LockKeyhole,
  CalendarPlus,
  CalendarHeart,
  MessagesSquare,
  UsersRound,
  Zap,
  Star,
  Dice5,
  BookOpen,
  Globe,
  HeartHandshake,
  LibraryBig,
  ShieldCheck,
  UserPlus,
  BadgeCheck,
  Palette,
  Film,
  Flame,
  Crown,
  TriangleAlert,
} from "lucide-react";
import { video, useWorld, upload, useAI } from "./store";
import {
  scenes,
  gallery,
  pic,
  first,
  uid,
  cut,
  norm,
  when,
  fmt,
  clock,
  type Person,
  type Session,
  type Mode,
  type Msg,
  type Scene,
  type Post,
} from "./world";
import {
  anchoredReply,
  reply,
  promptFor,
  shareMemory,
  engagement,
  recall,
  recap,
  endSession,
  welcome,
  subject,
} from "./engine";
import { level, audienceName, million, type Audience, type Key, type Action } from "./world";
type Page =
  | "flashes"
  | "inicio"
  | "explorar"
  | "mensagens"
  | "eventos"
  | "notificacoes"
  | "salvos"
  | "perfil";
type Panel =
  | "compose"
  | "newstory"
  | "story"
  | "post"
  | "options"
  | "share"
  | "list"
  | "bot"
  | "edit"
  | "event"
  | "end"
  | "memory"
  | "settings"
  | "ia"
  | "eventpick"
  | "mode"
  | "confirm"
  | "flash"
  | "group"
  | "add"
  | "privacy"
  | "friends"
  | "bonds"
  | "spin"
  | "look"
  | "blog"
  | "highlight"
  | "showhigh"
  | "fame";
type Dialog = { kind: Panel; id?: string; who?: string };
const mainNav = [
  ["inicio", "Feed", House],
  ["explorar", "Explorar", Compass],
  ["mensagens", "Mensagens", MessageCircle],
  ["eventos", "História", BookOpen],
  ["notificacoes", "Notificações", Heart],
  ["salvos", "Salvos", Bookmark],
  ["perfil", "Perfil", UserRound],
  ["flashes", "Flashes", Zap],
] as const;
const modes: Record<Mode, string> = {
  after: "Ao encerrar",
  during: "Durante o RP",
  never: "Não publicar",
};
const delay = (n: number) => new Promise((r) => setTimeout(r, n));
function useControls(session: Key, exit: () => void) {
  const { world: w, ready, act, error, state } = useWorld(session);
  const [flashing, flash] = useState(false);
  const change: Action = async (op, args) => {
    const res = await act(op, args);
    if (res.msg) notify(res.msg);
    return res;
  };

  const [page, setPage] = useState<Page>("inicio");
  const [target, setTarget] = useState(""),
    [panel, show] = useState<Dialog | null>(null);
  const [toast, setToast] = useState(""),
    [query, search] = useState("");
  const [now, tick] = useState(0),
    [following, setFollowing] = useState(false),
    [dark, setDark] = useState(false);
  const [busy, setBusy] = useState<Record<string, string>>({});
  const busyMap = useRef<Record<string, string>>({});
  const ai = useAI(),
    route = useRef("");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  function notify(msg: string) {
    setToast(msg);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(""), 3600);
  }
  function open(kind: Panel, id?: string, who?: string) {
    show({ kind, id, who });
  }
  function close() {
    show(null);
  }
  const people = w.people,
    me = people.me;
  const bots = Object.keys(people).filter((k) => k !== "me" && !w.ban?.includes(k));
  const find = (id: string) => w.posts.find((p) => p.id === id);
  const room = (id: string) => w.rooms.find((r) => r.id === id);
  function go(p: Page, id = "", replace = false) {
    let path = "#" + p + (id ? "/" + id : "");
    if (location.hash !== path) {
      if (replace) history.replaceState(null, "", path);
      else history.pushState(null, "", path);
    }
    route.current = path;
    setPage(p);
    setTarget(id);
    close();
    search("");
    window.scrollTo({ top: 0 });
    if (p === "notificacoes" && state.current.notes.some((n) => !n.read)) void change("notes");
    if (
      (p === "mensagens" || p === "eventos") &&
      id &&
      id !== "me" &&
      (state.current.unread.includes(id) ||
        (p === "mensagens" &&
          !state.current.dms[id] &&
          state.current.people[id] &&
          !state.current.people[id].human))
    )
      void change("read", { id });
  }
  function dm(id: string) {
    go("mensagens", id);
  }
  function profile(id: string) {
    flash(page === "flashes");
    go("perfil", id === "me" ? "" : id);
  }
  function follow(id: string) {
    void change("follow", { id });
  }
  const pendingNotes = w.notes.some((n) => !n.read) || !!w.pending?.length;
  useEffect(() => {
    if (page === "notificacoes" && w.notes.some((n) => !n.read)) void change("notes");
    if (target && (page === "mensagens" || page === "eventos") && w.unread.includes(target))
      void change("read", { id: target });
  }, [w.latest]);

  useEffect(() => {
    tick(Date.now());
    const id = setInterval(() => tick(Date.now()), 20000);
    try {
      setDark(localStorage.getItem("orbita-dark") === "true");
    } catch {}
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
  }, [dark]);
  useEffect(() => {
    if (!ready) return;
    function read() {
      const [part, id] = location.hash.slice(1).split("/");
      const ok = mainNav.some(([name]) => name === part);
      const valid =
        id &&
        (part === "eventos" ||
        (part === "mensagens" && state.current.rooms.some((r) => r.group && r.id === id))
          ? state.current.rooms.some((r) => r.id === id)
          : id !== "me" &&
            ["mensagens", "perfil"].includes(part) &&
            Object.hasOwn(state.current.people, id));
      go(ok ? (part as Page) : "inicio", valid ? id : "", true);
    }
    read();
    window.addEventListener("popstate", read);
    return () => window.removeEventListener("popstate", read);
  }, [ready]);
  useEffect(() => {
    if (!panel) return;
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function esc(e: KeyboardEvent) {
      if (e.key === "Escape") close();
    }
    window.addEventListener("keydown", esc);
    return () => {
      document.body.style.overflow = old;
      window.removeEventListener("keydown", esc);
    };
  }, [panel]);
  async function start(scene: Scene, guests: string[], mode: Mode, rp = false) {
    const res = await change("start", {
      id: scene.id,
      title: scene.title,
      place: scene.place,
      setting: scene.setting,
      photo: scene.photo,
      guests,
      mode,
      rp,
    });
    if (res.id) go("eventos", res.id);
  }
  async function send(
    id: string,
    raw: string,
    details?: { photo?: string; story?: string; post?: string },
  ) {
    const text = raw.trim();
    if (!text && !details) return;
    if (busyMap.current[id]) {
      notify("Espere a resposta antes de enviar outra mensagem.");
      return;
    }
    const sent = await change("message", { id, text, ...details });
    if (!sent.success || !sent.bot || !sent.world) return sent.success;
    const by = sent.bot;
    busyMap.current[id] = by;
    setBusy({ ...busyMap.current });
    const original = sent.world;
    const club = original.rooms.find((r) => r.id === id);
    const multi = club?.people.some((k) => original.people[k].human);
    const snapshot = multi
      ? { ...original, rooms: [club!], posts: [], stories: [], dms: {}, notes: [] }
      : original;

    const currentRoom = snapshot.rooms.find((x) => x.id === id);
    const thread = currentRoom?.chat || snapshot.dms[id];
    const blog =
      !multi && (!original.people.me.private || original.fans.includes(by))
        ? original.people.me.blog
        : undefined;
    const info = blog
      ? [blog.favorite && "cor favorita " + blog.favorite, blog.likes, blog.story]
          .filter(Boolean)
          .join(". ")
      : "";
    const fallback = details?.photo
      ? "Recebi a foto! Me conta o que tava acontecendo nessa hora?"
      : details?.post
        ? "Esse post é muito a sua cara kkk o que mais te chamou atenção?"
        : blog && /cor favorita|minha cor/.test(norm(text)) && blog.favorite
          ? "É " + blog.favorite + "! Eu li no seu blog, viu?"
          : info && /meu blog|minha historia|sobre mim/.test(norm(text))
            ? "Eu li o seu blog! Você escreveu sobre " + cut(info, 210) + ". Como foi viver isso?"
            : snapshot.lore && /\blore\b|como funciona (esse|este) mundo/i.test(text)
              ? "Pelo que sei, " + cut(snapshot.lore, 300) + " Qual parte dessa história te trouxe aqui?"
              : reply(
                  snapshot,
                  by,
                  text || "foto",
                  thread,
                  currentRoom?.group ? undefined : currentRoom,
                );
    let line = "";
    try {
      if (
        ai.status === "ready" &&
        !anchoredReply(snapshot, by, text, currentRoom) &&
        !details?.post &&
        !details?.photo
      ) {
        const prompt = promptFor(snapshot, snapshot.people[by], by, thread, currentRoom);
        prompt[0].content +=
          " Contexto ficcional do mundo " +
          cut(snapshot.lore, 1300) +
          (multi
            ? ""
            : " Sua relação atual é " +
              level(snapshot.bonds[by]) +
              ". Blog do personagem do jogador " +
              cut(info, 950));
        line = await ai.generate(prompt);
      } else await delay(680 + Math.min(text.length * 9, 670));

      const response =
        line &&
        !/(?:\bcomo (?:uma? )?(?:ia|modelo de linguagem)|\bassistant\b|responda em|usuário:|\/no_think|não fale, mas|resposta:|<think>|\[INST\])/i.test(
          line,
        )
          ? line
          : fallback;
      const before = sent.delay
        ? "*Confiro a hora, sem entender.* Sumiu por " + sent.delay + "… aconteceu alguma coisa? "
        : "";
      await change("answer", {
        id,
        text: before + response,
        ticket: sent.ticket,
        read: route.current.endsWith("/" + id),
      });
      return true;
    } finally {
      delete busyMap.current[id];
      setBusy({ ...busyMap.current });
    }
  }
  return {
    w,
    people,
    me,
    ready,
    error,
    change,
    page,
    target,
    panel,
    open,
    close,
    now,
    go,
    profile,
    follow,
    find,
    room,
    dm,
    bots,
    exit,
    flashing,
    flash,
    toast,
    notify,
    query,
    search,
    pendingNotes,
    following,
    setFollowing,
    dark,
    setDark,
    ai,
    busy,
    start,
    send,
  };
}
const Context = createContext<ReturnType<typeof useControls> | null>(null);
const useApp = () => useContext(Context)!;
export default function Social({ session, exit }: { session: Key; exit: () => void }) {
  const ctx = useControls(session, exit);

  const { ready, page, target, error, panel, toast } = ctx;
  const chat = page === "mensagens" || (page === "eventos" && target);
  const wide = page === "explorar" || page === "eventos" || chat;
  return (
    <Context.Provider value={ctx}>
      {!ready ? (
        <div className="splash">
          <Brand />
          {error ? (
            <>
              <p>{error}</p>
              <button className="primary" onClick={exit}>
                Voltar ao início
              </button>
            </>
          ) : (
            <LoaderCircle className="spin" />
          )}
        </div>
      ) : (
        <div className={"layout" + (chat ? " chatting" : "") + (target && chat ? " in-thread" : "")}>
          <Sidebar />
          <div className={"workspace" + (wide ? " wide" : "")}>
            <main>
              {page === "inicio" ? (
                <Feed />
              ) : page === "flashes" ? (
                <Flashes />
              ) : page === "explorar" ? (
                <Explore />
              ) : page === "perfil" ? (
                <Profile key={target} />
              ) : page === "notificacoes" ? (
                <Notifications />
              ) : page === "salvos" ? (
                <Saved />
              ) : page === "eventos" && !target ? (
                <Events />
              ) : (
                <Chat />
              )}
            </main>
            {!wide && <Aside />}
          </div>
          {error && (
            <button onClick={() => location.reload()} className="sync-error">
              {error}
            </button>
          )}
          {panel && <Overlay key={panel.kind + (panel.id || "")} />}
          {toast && (
            <div className="toast" role="status">
              <span>{toast}</span>
            </div>
          )}
        </div>
      )}
    </Context.Provider>
  );
}
function Brand() {
  const { exit } = useApp();
  return (
    <button className="brand" aria-label="Início · Meus saves" title="Meus saves" onClick={exit}>
      <img src="/favicon.svg" alt="" />
      Starligth
    </button>
  );
}
function Avatar({
  id,
  size = 42,
  ring = false,
  online = false,
}: {
  id: string;
  size?: number;
  ring?: boolean;
  online?: boolean;
}) {
  const p = useApp().people[id];
  return (
    <span className={"avatar" + (ring ? " ring" : "")} style={{ width: size, height: size }}>
      <img src={p.photo} alt={p.name} />
      {online && p.online && <i />}
    </span>
  );
}
function Name({ id, handle = false }: { id: string; handle?: boolean }) {
  const person = useApp().people[id];
  return (
    <span className="name">
      <span>{handle ? person.handle : person.name}</span>
      {person.verified && (
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          style={{ color: person.color }}
          className="badge"
          aria-label="Verificado"
        >
          <path
            d="M9.8 2a3.1 3.1 0 014.4 0l.7.7 1-.2a3.1 3.1 0 013.6 2.6l.15 1 1 .5a3.1 3.1 0 011.3 4.2l-.5 1 .5 1a3.1 3.1 0 01-1.3 4.2l-1 .5-.15 1a3.1 3.1 0 01-3.6 2.6l-1-.2-.7.7a3.1 3.1 0 01-4.4 0l-.7-.7-1 .2a3.1 3.1 0 01-3.6-2.6l-.15-1-1-.5a3.1 3.1 0 01-1.3-4.2l.5-1-.5-1a3.1 3.1 0 011.3-4.2l1-.5.15-1a3.1 3.1 0 013.6-2.6l1 .2Z"
            fill="currentColor"
          />
          <path
            d="m7.6 12.1 2.9 2.8 5.9-6"
            fill="none"
            stroke="white"
            strokeWidth="2.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}
    </span>
  );
}
function Sidebar() {
  const { exit, page, go, open, w, me, pendingNotes, target } = useApp();
  const nav = mainNav.map(([id, label, Icon]) => (
    <button
      key={id}
      aria-label={label}
      aria-current={page === id ? "page" : undefined}
      className={"nav nav-" + id + (page === id ? " active" : "")}
      onClick={() => go(id)}
    >
      <span className="navicon">
        {id === "inicio" && page === id ? (
          <svg viewBox="0 0 24 24" width="23" height="23" fill="currentColor">
            <path d="M10.2 2.25a2.8 2.8 0 0 1 3.6 0l7.5 6.2a2 2 0 0 1 .7 1.52v9.25A2.78 2.78 0 0 1 19.25 22h-4.6v-6.15A1.85 1.85 0 0 0 12.8 14h-1.6a1.85 1.85 0 0 0-1.85 1.85V22h-4.6A2.78 2.78 0 0 1 2 19.22V9.97a2 2 0 0 1 .7-1.52Z" />
          </svg>
        ) : (
          <Icon size={23} strokeWidth={page === id ? 2.25 : 1.9} />
        )}
        {id === "notificacoes" && pendingNotes && <i />}
      </span>
      <span className="navtext">{label}</span>
      {id === "mensagens" && w.unread.length > 0 && <b>{w.unread.length}</b>}
    </button>
  ));
  return (
    <>
      <aside className="rail">
        <Brand />
        <nav>
          <button aria-label="Meus saves" title={w.saveTitle} className="nav nav-home" onClick={exit}>
            <span className="navicon">
              <LibraryBig size={23} />
            </span>
            <span className="navtext">Início</span>
          </button>
          {nav[0]}
          {nav[7]}
          {nav[1]}
          {nav[2]}
          {nav[3]}
          {nav[4]}
          {nav[5]}
          {nav[6]}
        </nav>
        <button className="primary create" aria-label="Criar post" onClick={() => open("compose")}>
          <Plus size={23} />
          <span>Criar post</span>
        </button>
        <div className="footnav">
          <button className="nav" aria-label="Configurações" onClick={() => open("settings")}>
            <Settings size={22} />
            <span className="navtext">Configurações</span>
          </button>
          <button className="account" onClick={() => go("perfil")}>
            <Avatar id="me" size={42} />
            <span className="userlines">
              <strong>{me.name}</strong>
              <small>@{me.handle}</small>
            </span>
            <Ellipsis size={20} />
          </button>
        </div>
      </aside>
      <div className="mobilehead">
        <Brand />
        <div>
          {nav[4]}
          {nav[2]}
          <button aria-label="Configurações" className="icon" onClick={() => open("settings")}>
            <Settings size={22} />
          </button>
        </div>
      </div>
      <nav className="mobilebar">
        {nav[0]}
        {nav[7]}
        {nav[1]}
        <button className="primary" onClick={() => open("compose")} aria-label="Criar post">
          <Plus />
        </button>
        {nav[3]}
        <button
          className={page === "perfil" && !target ? "selected" : ""}
          aria-label="Perfil"
          onClick={() => go("perfil")}
        >
          <Avatar id="me" size={29} />
        </button>
      </nav>
    </>
  );
}
function SearchBox({ inline = false }: { inline?: boolean }) {
  const { query, search, go, bots, people, profile, open, w } = useApp();
  const [focus, setFocus] = useState(false);
  const q = norm(query.replace(/^@/, ""));
  const results = (
    q ? bots.filter((k) => norm(people[k].name + people[k].handle).includes(q)) : w.following
  ).slice(0, 4);
  return (
    <div
      className="search-wrap"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setFocus(false);
      }}
    >
      <form
        className="search"
        onSubmit={(e) => {
          e.preventDefault();
          const old = query;
          go("explorar");
          search(old);
          setFocus(false);
        }}
      >
        <Search size={19} />
        <input
          placeholder="Buscar na Starligth"
          aria-label="Buscar na Starligth"
          value={query}
          onFocus={() => setFocus(true)}
          onChange={(e) => search(e.target.value)}
        />
        {query && (
          <button type="button" onClick={() => search("")} aria-label="Limpar busca">
            <X size={17} />
          </button>
        )}
      </form>
      {focus && !inline && (
        <div className="dropdown card">
          <strong>{q ? "Resultados" : "Seguindo"}</strong>
          {results.map((id) => (
            <button
              key={id}
              className="row"
              onClick={() => {
                profile(id);
                setFocus(false);
              }}
            >
              <Avatar id={id} size={36} />
              <Name id={id} />
            </button>
          ))}
          {scenes
            .filter((s) => q && norm(s.title).includes(q))
            .map((s) => (
              <button
                key={s.id}
                className="row"
                onClick={() => {
                  open("event", s.id);
                  setFocus(false);
                }}
              >
                <CalendarDays size={18} />
                {s.title}
              </button>
            ))}
          <button
            className="link"
            onClick={() => {
              const old = query;
              go("explorar");
              search(old);
              setFocus(false);
            }}
          >
            Ver tudo em Explorar
          </button>
        </div>
      )}
    </div>
  );
}
function UserRow({ id, children, onClick }: { id: string; children?: ReactNode; onClick?: () => void }) {
  const { profile, people } = useApp();
  return (
    <div className="personrow">
      <button className="row userbtn" onClick={onClick || (() => profile(id))}>
        <Avatar id={id} size={44} />
        <span className="userlines">
          <Name id={id} />
          <small>@{people[id].handle}</small>
        </span>
      </button>
      {children}
    </div>
  );
}
function Follow({ id }: { id: string }) {
  const { w, follow } = useApp();
  const on = w.following.includes(id);
  return (
    <button
      disabled={w.ban.includes(id)}
      className={on ? "follow on" : "follow"}
      onClick={() => follow(id)}
    >
      {w.ban.includes(id)
        ? "Suspenso"
        : on
          ? "Seguindo"
          : w.requested.includes(id)
            ? "Solicitado"
            : "Seguir"}
    </button>
  );
}
function Aside() {
  const { bots, open, go, w } = useApp();
  const order = ["min", "maya", "theo", "nina", "ren", "iris", "rafa", "gui"];
  const [suggested] = useState(() =>
    [...new Set([...order, ...bots])].filter((k) => !w.following.includes(k)).slice(0, 5),
  );
  const live = w.rooms.find((r) => !r.ended && !r.group && !r.rp);
  return (
    <aside className="right">
      <SearchBox />
      <section>
        <div className="section-heading">
          <h2>Eventos</h2>
          <button className="link" onClick={() => go("eventos")}>
            Ver todos
          </button>
        </div>
        <EventCard scene={live?.scene || w.plans[0] || scenes[0]} live={live} featured />
      </section>
      <section className="suggestions">
        <div className="section-heading">
          <h2>Sugestões para você</h2>
          <button className="link" onClick={() => open("list", "todos")}>
            Ver tudo
          </button>
        </div>
        {suggested.map((id) => (
          <UserRow key={id} id={id}>
            <Follow id={id} />
          </UserRow>
        ))}
        {!suggested.length && (
          <button className="soft" onClick={() => open("bot")}>
            <Plus size={18} /> Criar personagem
          </button>
        )}
      </section>
      <footer>
        <button onClick={() => open("settings")}>Sobre a Starligth</button>
        <span>·</span>
        <button onClick={() => open("ia")}>Personagens e IA</button>
        <br />© {new Date().getFullYear()} Starligth
      </footer>
    </aside>
  );
}
function Feed() {
  const { w, following, setFollowing, go } = useApp();
  const posts = w.posts
    .filter(
      (p) =>
        !p.pulse &&
        !w.muted.includes(p.id) &&
        (!following || w.following.includes(p.by) || p.by === "me"),
    )
    .sort(prioritize);
  return (
    <>
      <header className="page-heading">
        <h1>Feed</h1>
        <div className="tabs">
          <button onClick={() => setFollowing(false)} className={!following ? "current" : ""}>
            Para você
          </button>
          <button onClick={() => setFollowing(true)} className={following ? "current" : ""}>
            Seguindo
          </button>
        </div>
      </header>
      <Stories />
      <div className="postlist">
        {posts.map((p) => (
          <PostCard key={p.id} p={p} />
        ))}
        {!posts.length ? (
          <Empty
            icon={<UserRoundPlus />}
            title="Seu feed está vazio"
            info="Siga personagens para ver as publicações deles aqui."
          >
            <button className="soft" onClick={() => go("explorar")}>
              Explorar perfis
            </button>
          </Empty>
        ) : (
          <div className="endfeed">
            <Check />
            Você viu tudo por aqui.
            <button className="link" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
              Voltar ao topo
            </button>
          </div>
        )}
      </div>
    </>
  );
}
function Stories() {
  const { w, people, now, open, following } = useApp();
  const scroller = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const live = w.stories.filter((s) => s.by !== "me" || s.time + 86400000 > now);
  const my = live.find((s) => s.by === "me");
  const stories = live.filter((s) => s.by !== "me" && (!following || w.following.includes(s.by)));
  function move(dir: number) {
    scroller.current?.scrollBy({ left: dir * 320, behavior: "smooth" });
  }
  return (
    <div className="stories">
      <div
        className="storystrip"
        ref={scroller}
        onScroll={(e) => {
          const n = e.currentTarget;
          setAt(n.scrollLeft < 4 ? 0 : n.scrollLeft + n.clientWidth >= n.scrollWidth - 3 ? 2 : 1);
        }}
      >
        <div className="story yours">
          <button onClick={() => (my ? open("story", "me") : open("newstory"))}>
            <span className={"halo" + (my ? (my.audience === "close" ? " friendStory" : "") : " mine")}>
              <Avatar id="me" size={60} />
            </span>
            Seu story
          </button>
          <button aria-label="Adicionar story" className="storyplus" onClick={() => open("newstory")}>
            <Plus size={16} strokeWidth={2.75} />
          </button>
        </div>
        {stories.map((s) => (
          <button className="story" key={s.by} onClick={() => open("story", s.by)}>
            <span
              className={
                "halo" + (s.audience === "close" ? " friendStory" : "") + (s.seen ? " seen" : "")
              }
            >
              <Avatar id={s.by} size={60} />
            </span>
            <span>{first(people[s.by])}</span>
          </button>
        ))}
      </div>
      {at > 0 && (
        <button className="step prev" aria-label="Stories anteriores" onClick={() => move(-1)}>
          <ChevronLeft size={16} />
        </button>
      )}
      {at < 2 && stories.length >= 7 && (
        <button className="step next" aria-label="Mais stories" onClick={() => move(1)}>
          <ChevronRight size={16} />
        </button>
      )}
    </div>
  );
}
function Text({ text }: { text: string }) {
  const { people, profile } = useApp();
  return (
    <>
      {text.split(/(@[\w.]+|#[\p{L}\d_]+|\*[^*]+\*)/gu).map((part, i) => {
        const match =
          part.startsWith("@") && Object.keys(people).find((k) => people[k].handle === part.slice(1));
        return match ? (
          <button key={i} className="link" onClick={() => profile(match)}>
            {part}
          </button>
        ) : part.startsWith("*") && part.endsWith("*") ? (
          <em key={i}>{part.slice(1, -1)}</em>
        ) : part.startsWith("#") ? (
          <span className="purple" key={i}>
            {part}
          </span>
        ) : (
          part
        );
      })}
    </>
  );
}
function PostCard({ p, detail = false }: { p: Post; detail?: boolean }) {
  const { people, profile, open, change, w, now, notify, go, room } = useApp();
  const [idx, setIdx] = useState(0),
    [heart, beat] = useState(false);
  const startX = useRef(0);
  const name = people[p.by],
    n = p.photos.length,
    photo = p.photos[idx];
  const session = p.event && room(p.event);
  function like(twice = false) {
    void change("heart", { id: p.id, force: twice });

    if (twice) {
      beat(true);
      setTimeout(() => beat(false), 680);
    }
  }
  function jump() {
    if (detail) document.getElementById("write-comment")?.focus();
    else open("post", p.id);
  }
  return (
    <article className={"post card" + (p.pulse ? " pulse" : "") + (detail ? " detail" : "")}>
      <div className="posthead">
        <button className="row" onClick={() => profile(p.by)}>
          <Avatar id={p.by} size={43} />
          <span className="userlines">
            <span className="author">
              <Name id={p.by} />
              <span className="time">· &nbsp;{when(p.time, now)}</span>
            </span>
            <small>
              {p.location || "@" + name.handle}
              {p.audience && p.audience !== "save"
                ? " · " + audienceName[p.audience]
                : name.private
                  ? " · Privado"
                  : ""}
              {p.priority && p.time + 86400000 > now ? " · Prioritário" : ""}
            </small>
          </span>
        </button>
        <button className="icon" aria-label="Opções do post" onClick={() => open("options", p.id)}>
          <Ellipsis size={22} />
        </button>
      </div>
      {photo && (
        <div
          className="carousel"
          onTouchStart={(e) => (startX.current = e.touches[0].clientX)}
          onTouchEnd={(e) => {
            const d = e.changedTouches[0].clientX - startX.current;
            if (Math.abs(d) > 36) setIdx((x) => Math.max(0, Math.min(n - 1, x + (d < 0 ? 1 : -1))));
          }}
        >
          <img src={photo} alt={p.caption || "Foto de " + name.name} onDoubleClick={() => like(true)} />
          {p.edit && (
            <div className="editOverlay">
              ✦ <em>@{p.edit}</em> ✦
            </div>
          )}
          {n > 1 && (
            <>
              <div className="fraction">
                {idx + 1}/{n}
              </div>
              {idx > 0 && (
                <button className="step prev" aria-label="Foto anterior" onClick={() => setIdx(idx - 1)}>
                  <ChevronLeft size={18} />
                </button>
              )}
              {idx < n - 1 && (
                <button className="step next" aria-label="Próxima foto" onClick={() => setIdx(idx + 1)}>
                  <ChevronRight size={18} />
                </button>
              )}
              <div className="dots">
                {p.photos.map((_, i) => (
                  <button
                    key={i}
                    aria-label={"Foto " + (i + 1)}
                    className={idx === i ? "dot active" : "dot"}
                    onClick={() => setIdx(i)}
                  />
                ))}
              </div>
            </>
          )}
          {heart && <Heart className="burst" fill="white" size={96} />}
        </div>
      )}
      <div className="postbottom">
        {!photo && (
          <div className="textpost">
            <Text text={p.caption} />
          </div>
        )}
        {p.sticker && <img className="meme" src={p.sticker} alt="Figurinha" />}
        {p.plan && w.plans.some((s) => s.id === p.plan) && (
          <button className="tag" onClick={() => open("event", p.plan)}>
            <CalendarDays size={16} />
            Ver convite
          </button>
        )}
        <div className="postactions">
          <button
            aria-pressed={!!p.liked}
            aria-label={p.liked ? "Descurtir" : "Curtir"}
            onClick={() => like()}
            className={p.liked ? "liked" : ""}
          >
            <Heart fill={p.liked ? "currentColor" : "none"} />
            {fmt(p.likes + (p.liked ? 1 : 0))}
          </button>
          <button aria-label={p.pulse ? "Responder" : "Comentar"} onClick={jump}>
            <MessageCircle />
            {p.comments.length}
          </button>
          <button aria-label="Enviar post" onClick={() => open("share", p.id)}>
            <Send size={23} />
          </button>
          <button
            className={p.saved ? "purple" : ""}
            aria-pressed={!!p.saved}
            aria-label={p.saved ? "Remover dos salvos" : "Salvar post"}
            onClick={() => {
              void change("mark", { id: p.id });
              notify(p.saved ? "Removido dos salvos" : "Publicação salva");
            }}
          >
            <Bookmark fill={p.saved ? "currentColor" : "none"} />
          </button>
        </div>
        {photo && p.caption && (
          <p className="caption">
            <button onClick={() => profile(p.by)}>{name.handle}</button> <Text text={p.caption} />
          </p>
        )}
        {session && (
          <button className="tag" onClick={() => go("eventos", session.id)}>
            <CalendarHeart size={16} />
            {session.scene.title}
          </button>
        )}
        {!!p.earned && (
          <button className="tag" onClick={() => profile("me")}>
            <UserRoundPlus size={15} />+{fmt(p.earned)} seguidores
          </button>
        )}
        {!detail && !p.pulse && (
          <button className="allcomments" onClick={jump}>
            {p.comments.length
              ? "Ver " +
                (p.comments.length > 1
                  ? "todos os " + p.comments.length + " comentários"
                  : "1 comentário")
              : "Adicione um comentário…"}
          </button>
        )}
        {p.war && p.war < 4 && p.rival === "hate" && p.tagged?.includes("me") && <War p={p} />}
      </div>
    </article>
  );
}

function Empty({
  icon,
  title,
  info,
  children,
}: {
  icon: ReactNode;
  title: string;
  info?: string;
  children?: ReactNode;
}) {
  return (
    <div className="empty card">
      <span>{icon}</span>
      <h2>{title}</h2>
      {info && <p>{info}</p>}
      {children}
    </div>
  );
}
function Tiles({ posts }: { posts: Post[] }) {
  const { open } = useApp();
  return (
    <div className="tiles">
      {posts.map((p) => (
        <button key={p.id} onClick={() => open("post", p.id)} className="tile">
          {p.photos.length ? (
            <img loading="lazy" src={p.photos[0]} alt={p.caption || "Publicação"} />
          ) : (
            <span>{cut(p.caption, 95)}</span>
          )}
          {p.photos.length > 1 && <Images size={19} />}
          <span className="hover">
            <Heart size={20} fill="white" />
            {fmt(p.likes + Number(!!p.liked))}
            <MessageCircle size={20} />
            {p.comments.length}
          </span>
        </button>
      ))}
    </div>
  );
}
function Explore() {
  const { w, bots, open, query, people, profile } = useApp();
  const q = norm(query.replace(/^[@#]/, "").trim());
  const matches = bots.filter((id) =>
    norm(people[id].name + " " + people[id].bio + " " + people[id].handle).includes(q),
  );
  const posts = w.posts.filter(
    (p) =>
      !w.muted.includes(p.id) &&
      (matches.includes(p.by) || norm(p.caption + " " + p.location).includes(q)),
  );
  const events = scenes.filter((s) => q && norm(s.title + " " + s.place).includes(q));
  return (
    <div className="explore">
      <header className="page-heading">
        <h1>Explorar</h1>
        <button className="primary small" onClick={() => open("bot")}>
          <UserRoundPlus size={18} /> Criar personagem
        </button>
      </header>
      <SearchBox inline />
      {matches.length > 0 && (
        <>
          <div className="section-heading">
            <h2>Personagens</h2>
            <button className="link" onClick={() => open("list", "todos")}>
              Ver todos
            </button>
          </div>
          <div className="profiles">
            {matches.slice(0, q ? 16 : 5).map((id) => (
              <div className="card" key={id}>
                <button onClick={() => profile(id)}>
                  <Avatar id={id} size={70} />
                  <Name id={id} />
                  <small>@{people[id].handle}</small>
                </button>
                <Follow id={id} />
              </div>
            ))}
          </div>
        </>
      )}
      {events.length > 0 && (
        <div className="events-grid">
          {events.map((s) => (
            <EventCard key={s.id} scene={s} />
          ))}
        </div>
      )}
      {posts.length > 0 && (
        <>
          <h2>Publicações</h2>
          <Tiles posts={posts} />
        </>
      )}
      {!posts.length && !events.length && !matches.length && (
        <Empty icon={<Search />} title="Nenhum resultado" info="Tente outro nome, assunto ou lugar." />
      )}
    </div>
  );
}
function Profile() {
  const { flashing, flash, w, people, target, open, dm, go } = useApp();
  const id = target && people[target] ? target : "me",
    p = people[id],
    own = id === "me";
  const all = w.posts.filter((x) => x.by === id && !w.muted.includes(x.id));
  const [tab, select] = useState(
    flashing || (all.length > 0 && all.every((x) => x.pulse)) ? "flash" : "post",
  );
  const posts = all.filter((x) => (tab === "flash" ? x.pulse : !x.pulse));
  const priv = p.private && !own && !w.following.includes(id);
  const memories = w.rooms.filter((r) => r.people.includes(id) && r.ended);
  return (
    <>
      <header className="page-heading">
        <h1>{own ? "Meu perfil" : "Perfil"}</h1>
        {own ? (
          <button className="soft" onClick={() => open("edit")}>
            <PenLine size={16} />
            Editar perfil
          </button>
        ) : (
          <Follow id={id} />
        )}
      </header>
      <section
        className="card profile"
        style={{
          background: p.bg ? "linear-gradient(" + p.bg + "44," + p.bg + "11),var(--surface)" : undefined,
        }}
      >
        {(p.banner || tab === "flash") && (
          <div className="profileBanner">
            <img src={p.banner || pic("horizon")} alt="Banner do perfil" />
            {own && (
              <button className="glassBtn" onClick={() => open("look")}>
                <Camera size={18} />
                Banner
              </button>
            )}
          </div>
        )}
        <div className="row">
          <Avatar id={id} size={92} />
          <div className="userlines">
            <h2>
              <Name id={id} />
            </h2>
            <small>@{p.handle}</small>
            <p>{p.bio}</p>
            {p.private && (
              <span className="tinyTag">
                <LockKeyhole size={13} /> Perfil privado
              </span>
            )}
            {!own && (
              <span className="tinyTag">
                {w.ban.includes(id)
                  ? "Conta suspensa"
                  : p.human
                    ? "Jogador"
                    : p.page
                      ? "Página"
                      : level(w.bonds[id])}
              </span>
            )}
          </div>
        </div>
        <div className="statline">
          <div>
            <b>{all.length}</b>posts
          </div>
          <div>
            <b>{fmt(p.followers)}</b>
            {p.followers === 1 ? "seguidor" : "seguidores"}
          </div>
          {own ? (
            <button onClick={() => open("list", "following")}>
              <b>{w.following.length}</b>seguindo
            </button>
          ) : (
            <button onClick={() => open("memory", id)}>
              <b>{memories.length}</b>encontros
            </button>
          )}
        </div>
        <div className="profileactions">
          {own ? (
            <>
              <button className="primary" onClick={() => open(tab === "flash" ? "flash" : "compose")}>
                <Plus size={18} />
                {tab === "flash" ? "Criar flash" : "Criar post"}
              </button>
              <button className="soft" onClick={() => go("salvos")}>
                <Bookmark size={17} />
                Salvos
              </button>
            </>
          ) : (
            <>
              <button className="primary" disabled={w.ban.includes(id)} onClick={() => dm(id)}>
                <MessageCircle size={17} />
                Mensagem
              </button>
              <button
                className="soft"
                disabled={w.ban.includes(id)}
                onClick={() => open("eventpick", id)}
              >
                <CalendarDays size={17} />
                Convidar
              </button>
            </>
          )}
        </div>
        {own && <ProfileLinks />}
        {own && (
          <button
            className="fameMeter"
            style={{
              backgroundImage:
                "linear-gradient(90deg,var(--soft) " +
                Math.min(100, p.followers / 10000) +
                "%,transparent 0%)",
            }}
            onClick={() => open("fame")}
          >
            <BadgeCheck size={19} />
            {p.verified
              ? "Painel de verificado · +20%"
              : fmt(p.followers) + " / 1.000.000 para verificar"}
            <ChevronRight size={16} />
          </button>
        )}
      </section>
      {(own || !!p.highlights?.length) && (
        <div className="highstrip">
          {own && (
            <button onClick={() => open("highlight")}>
              <i>
                <Plus />
              </i>
              Novo destaque
            </button>
          )}
          {p.highlights?.map((h, i) => (
            <button key={i} onClick={() => open("showhigh", id, String(i))}>
              <img src={h.photo} alt="" />
              {h.title}
            </button>
          ))}
        </div>
      )}
      <div className="typeTabs profileTabs">
        <button aria-pressed={tab === "post"} onClick={() => select("post")}>
          <Grid3x3 size={16} />
          Posts
        </button>
        <button aria-pressed={tab === "flash"} onClick={() => select("flash")}>
          <Zap size={17} />
          Flashes
        </button>
        {p.verified && p.human && (
          <button aria-pressed={tab === "blog"} onClick={() => select("blog")}>
            <BookOpen size={17} />
            Blog
          </button>
        )}
      </div>
      {priv ? (
        <Empty
          icon={<LockKeyhole />}
          title="Perfil privado"
          info="Peça para seguir este perfil para ver as publicações."
        />
      ) : tab === "blog" ? (
        <BlogView id={id} />
      ) : posts.length ? (
        tab === "flash" ? (
          <div className="postlist">
            {posts.map((p) => (
              <PostCard key={p.id} p={p} />
            ))}
          </div>
        ) : (
          <Tiles posts={posts} />
        )
      ) : (
        <Empty
          icon={<Camera />}
          title="Ainda sem publicações"
          info={own ? "Divida um momento com a turma." : "Este perfil ainda não publicou aqui."}
        >
          {own && (
            <button className="link" onClick={() => open(tab === "flash" ? "flash" : "compose")}>
              Criar publicação
            </button>
          )}
        </Empty>
      )}
    </>
  );
}
function Saved() {
  const { w, go } = useApp();
  const posts = w.posts.filter((x) => x.saved && !w.muted.includes(x.id));
  return (
    <>
      <header className="page-heading">
        <h1>Salvos</h1>
      </header>
      {posts.length ? (
        <Tiles posts={posts} />
      ) : (
        <Empty
          icon={<Bookmark />}
          title="Guarde seus posts favoritos"
          info="Toque no marcador de uma publicação para encontrá-la aqui."
        >
          <button className="soft" onClick={() => go("inicio")}>
            Voltar ao feed
          </button>
        </Empty>
      )}
    </>
  );
}
function Notifications() {
  const { w, people, find, profile, open, now, go, room } = useApp();
  return (
    <>
      <header className="page-heading">
        <h1>Notificações</h1>
      </header>
      {!!w.pending.length && (
        <section className="card requests">
          <Requests />
        </section>
      )}
      <div className="card notices">
        {w.notes.map((n, i) => {
          const p = n.post ? find(n.post) : null;
          return (
            <button
              className="row"
              key={i}
              onClick={() =>
                p
                  ? open("post", p.id)
                  : n.event && room(n.event)
                    ? go(room(n.event)?.group ? "mensagens" : "eventos", n.event)
                    : n.event && [...w.plans, ...scenes].some((s) => s.id === n.event)
                      ? open("event", n.event, n.by)
                      : profile(n.by)
              }
            >
              <Avatar id={n.by} size={45} />
              <span>
                <b>{people[n.by].name}</b> {n.what} <small>{when(n.time, now)}</small>
              </span>
              {p?.photos[0] ? (
                <img src={p.photos[0]} alt="Post" />
              ) : n.event ? (
                <CalendarDays />
              ) : (
                <UserRoundPlus />
              )}
            </button>
          );
        })}
      </div>
    </>
  );
}
function Faces({ ids }: { ids: string[] }) {
  return (
    <span className="faces">
      {ids.map((id) => (
        <Avatar key={id} id={id} size={26} />
      ))}
    </span>
  );
}
function EventCard({
  scene,
  live,
  featured = false,
}: {
  scene: Scene;
  live?: Session;
  featured?: boolean;
}) {
  const { open, go, people } = useApp(),
    ids = live?.people || scene.guests;
  return (
    <button
      className={"eventcard" + (featured ? " featured" : "")}
      onClick={() => (live ? go("eventos", live.id) : open("event", scene.id))}
    >
      <img src={scene.photo} alt="" />
      <span className="veiltop" />
      <span className="live">
        <i />
        {live ? "Em andamento" : scene.reason ? cut(scene.reason, 35) : "Disponível"}
      </span>
      <span className="info">
        <strong>{scene.title}</strong>
        <span className="crowd">
          <Faces ids={ids} />
          <span>
            {ids.length === 1
              ? first(people[ids[0]])
              : first(people[ids[0]]) + " e +" + (ids.length - 1)}
          </span>
          <span className="join">{live ? "Continuar" : "Participar"}</span>
        </span>
      </span>
    </button>
  );
}
function Events() {
  const { open, w, go } = useApp();
  const [free, toggle] = useState(() => {
    try {
      return sessionStorage.getItem("historia") === "rp";
    } catch {
      return false;
    }
  });
  useEffect(() => {
    try {
      sessionStorage.setItem("historia", free ? "rp" : "eventos");
    } catch {}
  }, [free]);
  const active = w.rooms.filter((r) => !r.group && !r.ended && !!r.rp === free),
    past = w.rooms.filter((r) => r.ended && !!r.rp === free);
  return (
    <div className="events">
      <header className="page-heading">
        <h1>História</h1>
        <button className="primary small" onClick={() => open("event", free ? "rp" : "custom")}>
          <Plus size={18} />
          {free ? "Nova cena" : "Criar evento"}
        </button>
      </header>
      <div className="typeTabs profileTabs">
        <button aria-pressed={!free} onClick={() => toggle(false)}>
          <CalendarDays size={18} />
          Eventos
        </button>
        <button aria-pressed={free} onClick={() => toggle(true)}>
          <MessagesSquare size={18} />
          RP livre
        </button>
      </div>
      {free && (
        <div className="freeHero">
          <h2>Uma cena só de vocês</h2>
          <p>
            Escolha o lugar e quem está com você. Os personagens vão lembrar da conversa e só podem
            publicar se você permitir.
          </p>
          <button className="primary" onClick={() => open("event", "rp")}>
            Começar RP livre
          </button>
        </div>
      )}
      {w.lore && (
        <details className="lore">
          <summary>Lore · {w.saveTitle}</summary>
          <p>{w.lore}</p>
        </details>
      )}

      {active.length > 0 && (
        <>
          <h2>Continuar no chat</h2>
          <div className="events-grid">
            {active.map((r) => (
              <EventCard key={r.id} scene={r.scene} live={r} />
            ))}
          </div>
        </>
      )}
      {!free && (
        <>
          <div className="rollheading">
            <h2>Convites do save</h2>
            <button className="soft" onClick={() => open("spin")}>
              <Dice5 size={19} />
              Sortear evento
            </button>
          </div>
          <div className="events-grid">
            {w.plans.map((s) => (
              <EventCard key={s.id} scene={s} />
            ))}
          </div>
          <h2>Outros encontros</h2>
          <div className="events-grid">
            {scenes.map((s) => (
              <EventCard key={s.id} scene={s} />
            ))}
          </div>
        </>
      )}
      {past.length > 0 && (
        <>
          <h2>Memórias</h2>
          <div className="card notices">
            {past.map((r) => (
              <RoomBtn key={r.id} r={r} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
function RoomBtn({ r }: { r: Session }) {
  const { w, go, target, people } = useApp();
  return (
    <button
      className={
        "row threadbtn" + (w.unread.includes(r.id) ? " unread" : "") + (target === r.id ? " chosen" : "")
      }
      onClick={() => go(r.group ? "mensagens" : "eventos", r.id)}
    >
      <img src={r.scene.photo} alt="" />
      <span className="userlines">
        <strong>{r.scene.title}</strong>
        <small>
          {r.people.map((id) => first(people[id])).join(", ")} ·{" "}
          {r.group ? "Grupo" : r.ended ? "Encerrado" : "Em andamento"}
        </small>
      </span>
      {w.unread.includes(r.id) && <i />}
    </button>
  );
}
function Chat() {
  const { w, page, go, target, dm, people, open, now, ai } = useApp();
  const isRoom = page === "eventos";
  const threads = Object.keys(w.dms).sort((a, b) => w.dms[b].at(-1)!.time - w.dms[a].at(-1)!.time);
  return (
    <div className="chatpage">
      <div className="chatbox card">
        <div className="threadlist">
          <div className="page-heading">
            <h1>Mensagens</h1>
            <button aria-label="Nova conversa" className="icon" onClick={() => open("list", "chat")}>
              <SquarePen size={20} />
            </button>
          </div>
          <div className="tabs">
            <button className={!isRoom ? "current" : ""} onClick={() => go("mensagens")}>
              Conversas
            </button>
            <button className={isRoom ? "current" : ""} onClick={() => go("eventos")}>
              História
            </button>
          </div>
          <div className="threads">
            {isRoom ? (
              <>
                <button className="row link" onClick={() => go("eventos")}>
                  <CalendarPlus size={19} /> Nova cena
                </button>
                {w.rooms
                  .filter((r) => !r.group)
                  .map((r) => (
                    <RoomBtn key={r.id} r={r} />
                  ))}
              </>
            ) : (
              <>
                <button className="row link" onClick={() => open("group")}>
                  <UsersRound size={19} />
                  Novo grupo
                </button>
                {w.rooms
                  .filter((r) => r.group)
                  .map((r) => (
                    <RoomBtn key={r.id} r={r} />
                  ))}
                {threads.map((k) => {
                  const last = w.dms[k].at(-1)!;
                  return (
                    <button
                      className={
                        "row threadbtn" +
                        (target === k ? " chosen" : "") +
                        (w.unread.includes(k) ? " unread" : "")
                      }
                      key={k}
                      onClick={() => dm(k)}
                    >
                      <Avatar id={k} online size={45} />
                      <span className="userlines">
                        <strong>
                          <Name id={k} />
                          <time>{when(last.time, now)}</time>
                        </strong>
                        <small>
                          {last.by === "me" ? "Você · " : ""}
                          {last.post ? "Publicação" : last.photo ? "Foto" : last.text}
                        </small>
                      </span>
                      {w.unread.includes(k) && <i />}
                    </button>
                  );
                })}
              </>
            )}
          </div>
          {!isRoom && (
            <button className="row eventLink" onClick={() => go("eventos")}>
              <CalendarDays size={20} />
              <span className="userlines">
                <strong>História</strong>
                <small>Viva uma cena no chat</small>
              </span>
              <ChevronRight size={17} />
            </button>
          )}
        </div>
        {target &&
        (w.rooms.some((r) => r.id === target) || (!isRoom && people[target] && target !== "me")) ? (
          <Thread key={target} />
        ) : (
          <div className="startchat">
            <Empty
              icon={<MessagesSquare />}
              title="Suas conversas"
              info="Converse com alguém, monte um grupo ou abra História para começar uma cena."
            >
              <button className="primary small" onClick={() => open("list", "chat")}>
                Nova conversa
              </button>
              <button className="link" onClick={() => go("eventos")}>
                Abrir História
              </button>
              <button className="link" onClick={() => open("ia")}>
                <Bot size={17} />
                {ai.status === "ready" ? "IA local ativa" : "Configurar IA local"}
              </button>
            </Empty>
          </div>
        )}
      </div>
    </div>
  );
}
function Thread() {
  const {
    w,
    target: id,
    room,
    people,
    profile,
    open,
    change,
    go,
    busy,
    ai,
    send,
    find,
    notify,
  } = useApp();
  const r = room(id),
    messages = r?.chat || w.dms[id] || [],
    who = r?.people[0] || id;
  const [draft, write] = useState(""),
    [emoji, setEmoji] = useState(false);
  const scroller = useRef<HTMLDivElement>(null),
    field = useRef<HTMLTextAreaElement>(null);
  const isActive = !!busy[id];
  useEffect(() => {
    const sc = scroller.current;
    if (sc) sc.scrollTop = sc.scrollHeight;
  }, [messages.length, isActive, r?.ended]);
  const [attached, attach] = useState(""),
    [posting, sendState] = useState(false),
    picker = useRef<HTMLInputElement>(null);
  async function addPhoto(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    sendState(true);
    try {
      attach(await upload(file));
    } catch {
      notify("Tente JPG, PNG ou WebP.");
    } finally {
      sendState(false);
      if (picker.current) picker.current.value = "";
    }
  }
  async function submit() {
    if ((!draft.trim() && !attached) || isActive || posting) return;
    const before = draft,
      pic = attached;
    write("");
    attach("");
    setEmoji(false);
    sendState(true);
    field.current?.focus();
    const ok = await send(id, draft, attached ? { photo: attached } : undefined);
    if (!ok) {
      write((d) => d || before);
      attach(pic);
    }
    sendState(false);
  }

  function pin(i: number) {
    void change("pin", { id, mid: messages[i].id });

    notify(messages[i].pin ? "Removido das memórias" : "Guardado nas memórias");
  }
  const aiLabel =
    ai.status === "ready"
      ? "IA local"
      : ai.status === "loading"
        ? "IA " + ai.progress + "%"
        : "Modo leve";
  return (
    <div className="thread">
      <div className="chathead row">
        <button
          aria-label="Voltar"
          className="icon back"
          onClick={() => go(r && !r.group ? "eventos" : "mensagens")}
        >
          <ChevronLeft />
        </button>
        <button className="row userbtn" onClick={() => (r ? open("memory", who) : profile(who))}>
          {r ? <img src={r.scene.photo} alt="" /> : <Avatar id={id} size={43} online />}
          <span className="userlines">
            <strong>{r ? r.scene.title : people[who].name}</strong>
            <small>
              {r ? r.people.map((id) => first(people[id])).join(", ") : "@" + people[who].handle}
            </small>
          </span>
        </button>
        {!r && (
          <button
            aria-label="Convidar para evento"
            title="Convidar para evento"
            className="icon"
            onClick={() => open("eventpick", id)}
          >
            <CalendarPlus size={21} />
          </button>
        )}
        <button
          aria-label="Memórias"
          title="Memórias"
          className="icon"
          onClick={() => open("memory", who)}
        >
          <BookHeart size={21} />
        </button>
        {r && r.leader && !r.ended && (
          <button className="icon" aria-label="Adicionar participantes" onClick={() => open("add", id)}>
            <UserPlus size={20} />
          </button>
        )}
        {r && r.leader && !r.group && !r.ended && (
          <button disabled={isActive} className="finish" onClick={() => open("end", id)}>
            Encerrar
          </button>
        )}
      </div>
      <div className="chatbody" ref={scroller}>
        {r && !r.group ? (
          <div className="setting">
            <img src={r.scene.photo} alt="" />
            <div>
              <strong>
                <MapPin size={16} /> {r.scene.place}
              </strong>
              <p>{r.scene.setting}</p>
            </div>
          </div>
        ) : (
          <span className="chatdate">Início da conversa</span>
        )}
        {messages.map((m, i) =>
          m.by === "system" ? (
            <button
              className="system link"
              key={i}
              disabled={!find(m.post || "")}
              onClick={() => open("post", m.post)}
            >
              {m.post ? <Camera size={17} /> : <UsersRound size={17} />}
              {m.text}
              {find(m.post || "") ? " · Ver post" : ""}
            </button>
          ) : (
            <div className={"message" + (m.by === "me" ? " mine" : "")} key={i}>
              {m.by !== "me" && (
                <button onClick={() => profile(m.by)}>
                  <Avatar id={m.by} size={30} />
                </button>
              )}
              <div className="bubble">
                {r && m.by !== "me" && <b>{first(people[m.by])}</b>}
                {m.story && <img className="replypic" src={m.story} alt="Resposta ao story" />}
                {m.photo && (
                  <a href={m.photo} target="_blank" rel="noreferrer">
                    <img
                      className="chatPhoto"
                      src={m.photo}
                      alt="Foto enviada"
                      onLoad={() => {
                        const box = scroller.current;
                        if (box && i === messages.length - 1) box.scrollTop = box.scrollHeight;
                      }}
                    />
                  </a>
                )}
                {m.post && (
                  <button
                    className="shared"
                    disabled={!find(m.post)}
                    onClick={() => open("post", m.post)}
                  >
                    {find(m.post)?.photos[0] && (
                      <img className="replypic" src={find(m.post)!.photos[0]} alt="Post" />
                    )}
                    {find(m.post) ? "Ver publicação" : "Post indisponível"}
                  </button>
                )}
                <Text text={m.text} />
                {m.deal && <DealBox id={id} m={m} />}
                <time>{clock(m.time)}</time>
              </div>
              <button
                aria-label={m.pin ? "Esquecer mensagem" : "Guardar na memória"}
                title={m.pin ? "Esquecer mensagem" : "Guardar na memória"}
                onClick={() => pin(i)}
                className={"pin" + (m.pin ? " marked" : "")}
              >
                <Pin size={15} fill={m.pin ? "currentColor" : "none"} />
              </button>
            </div>
          ),
        )}
        {isActive && (
          <div className="typing">
            <Avatar id={busy[id]} size={27} />
            {first(people[busy[id]])} está digitando…
          </div>
        )}
        {r?.ended && (
          <div className="ended">
            <strong>Cena encerrada</strong>
            <p>{r.memory}</p>
            {r.post && find(r.post) && (
              <button className="soft" onClick={() => open("post", r.post)}>
                Ver publicação
              </button>
            )}
            <button className="link" onClick={() => go("mensagens", who)}>
              Conversar com {first(people[who])}
            </button>
          </div>
        )}
      </div>
      {!r?.ended && (
        <div className="composer">
          {r && !r.group && !messages.some((m) => m.by === "me") && (
            <div className="choices">
              {r.scene.choices.map((c) => (
                <button
                  onClick={() => {
                    void send(id, c);
                  }}
                  key={c}
                >
                  {c}
                </button>
              ))}
            </div>
          )}
          {emoji && <Emoji add={(v) => write((d) => d + v)} />}
          {attached && (
            <div className="attach">
              <img src={attached} alt="Prévia da foto" />
              <button className="icon" onClick={() => attach("")} aria-label="Retirar foto">
                <X size={18} />
              </button>
            </div>
          )}
          <div className="sendline">
            <input ref={picker} hidden type="file" accept="image/*" onChange={addPhoto} />
            <button
              className="icon"
              aria-label="Escolher foto do dispositivo"
              disabled={posting}
              onClick={() => picker.current?.click()}
            >
              {posting && !isActive ? (
                <LoaderCircle className="spin" size={20} />
              ) : (
                <ImagePlus size={21} />
              )}
            </button>
            <button className="icon" aria-label="Emoji" onClick={() => setEmoji(!emoji)}>
              <Smile size={21} />
            </button>
            <textarea
              rows={1}
              ref={field}
              maxLength={1500}
              placeholder={r && !r.group ? "Escreva uma fala ou *ação*…" : "Escreva uma mensagem…"}
              value={draft}
              onChange={(e) => write(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  submit();
                }
              }}
            />
            <button
              aria-label="Enviar mensagem"
              className="send primary"
              disabled={posting || isActive || (!draft.trim() && !attached)}
              onClick={submit}
            >
              <Send size={18} />
            </button>
          </div>
          <div className="modebar">
            {(!r && people[id].human) || (r && r.people.every((k) => people[k].human)) ? (
              <small>Conversa entre jogadores</small>
            ) : (
              <button onClick={() => open("ia")}>
                <Bot size={16} /> {aiLabel} <ChevronDown size={14} />
              </button>
            )}
            {r ? (
              r.group ? (
                <small>Grupo · {r.people.length + 1} participantes</small>
              ) : (
                <button disabled={!r.leader} onClick={() => open("mode", id)}>
                  <Camera size={15} /> {modes[r.mode]} <ChevronDown size={14} />
                </button>
              )
            ) : (
              <button onClick={() => open("eventpick", id)}>
                <CalendarDays size={15} /> Criar evento
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
function Emoji({ add }: { add: (e: string) => void }) {
  return (
    <div className="emoji">
      {[
        "❤️",
        "🥹",
        "😍",
        "🫶",
        "😂",
        "👀",
        "😳",
        "💜",
        "🤍",
        "🌷",
        "🫠",
        "😭",
        "😌",
        "😅",
        "🤭",
        "✨",
      ].map((em) => (
        <button key={em} onClick={() => add(em)}>
          {em}
        </button>
      ))}
    </div>
  );
}

function Overlay() {
  const { panel, close, toast } = useApp(),
    box = useRef<HTMLDialogElement>(null);
  const { kind, id = "", who = "" } = panel!;
  useEffect(() => {
    const d = box.current;
    if (!d) return;
    d.showModal();
    return () => d.close();
  }, []);
  const content = () => {
    switch (kind) {
      case "compose":
      case "newstory":
      case "flash":
        return <Compose story={kind === "newstory"} pulse={kind === "flash"} />;
      case "privacy":
        return <Privacy />;
      case "friends":
        return <Friends />;
      case "bonds":
        return <Bonds />;
      case "group":
      case "add":
        return <Group id={id} />;
      case "spin":
        return <SpinScene />;
      case "look":
        return <Design />;
      case "fame":
        return <Fame />;
      case "highlight":
      case "showhigh":
        return <Highlight id={id} who={who} display={kind === "showhigh"} />;
      case "blog":
        return <BlogEdit />;

      case "post":
        return <PostView id={id} />;
      case "story":
        return <StoryView id={id} />;
      case "event":
        return <EventForm id={id} who={who} />;
      case "edit":
      case "bot":
        return <EditProfile own={kind === "edit"} />;
      case "list":
      case "share":
        return <People id={id} share={kind === "share"} />;
      case "options":
      case "confirm":
        return <Options id={id} confirm={kind === "confirm"} />;
      case "settings":
      case "ia":
        return <Preferences settings={kind === "settings"} />;
      case "eventpick":
        return <EventPick id={id} />;
      case "end":
      case "mode":
        return <Finish id={id} ending={kind === "end"} />;
      case "memory":
        return <Memory id={id} />;
    }
  };
  return (
    <dialog
      ref={box}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close();
      }}
      onCancel={close}
      className={"modal modal-" + kind}
      aria-label="Starligth"
    >
      <div className="inside">
        <button className="icon dismiss" aria-label="Fechar" onClick={close}>
          <X size={21} />
        </button>
        {content()}
        {toast && (
          <p className="modalToast" role="status">
            {toast}
          </p>
        )}
      </div>
    </dialog>
  );
}
function Title({ children }: { children: ReactNode }) {
  return <h2 className="modaltitle">{children}</h2>;
}
function PhotoPicker({
  photos,
  set,
  max = 1,
  avatar = false,
}: {
  photos: string[];
  set: (v: string[]) => void;
  max?: number;
  avatar?: boolean;
}) {
  const { notify } = useApp();
  const input = useRef<HTMLInputElement>(null),
    [uploading, busy] = useState(false),
    [choose, expand] = useState(false);
  async function select(e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []).slice(0, max === 1 ? 1 : max - photos.length);
    if (!files.length) return;
    busy(true);
    try {
      const urls = await Promise.all(files.map(upload));
      set(max === 1 ? urls : photos.concat(urls));
      expand(false);
    } catch {
      notify("Não consegui enviar a foto. Tente uma imagem JPG, PNG ou WebP.");
    } finally {
      busy(false);
      if (input.current) input.current.value = "";
    }
  }
  const full = max > 1 && photos.length >= max;
  return (
    <div className={"picker" + (avatar ? " avatarpicker" : "")}>
      <input
        type="file"
        accept="image/png,image/jpeg,image/webp,image/avif"
        onChange={select}
        ref={input}
        hidden
        multiple={max > 1}
      />
      {photos.length > 0 && (
        <div className="previews">
          {photos.map((src, i) => (
            <div key={i}>
              <img src={src} alt={"Foto " + (i + 1)} />
              {!avatar && (
                <button
                  type="button"
                  className="remove"
                  aria-label="Retirar foto"
                  onClick={() => set(photos.filter((_, idx) => i !== idx))}
                >
                  <X size={15} />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
      {!full && (
        <div className="pick-buttons">
          <button
            type="button"
            className="soft"
            disabled={uploading}
            onClick={() => input.current?.click()}
          >
            {uploading ? <LoaderCircle className="spin" size={18} /> : <ImagePlus size={18} />}
            {uploading
              ? "Enviando…"
              : avatar
                ? "Trocar foto"
                : photos.length
                  ? "Adicionar foto"
                  : "Enviar foto"}
          </button>
          <button type="button" className="link" onClick={() => expand(!choose)}>
            {choose ? "Fechar galeria" : "Usar galeria"}
          </button>
        </div>
      )}
      {choose && (
        <div className="gallery">
          {(avatar ? Array.from({ length: 16 }, (_, i) => pic("a" + i)) : gallery).map((src) => (
            <button
              className={photos.includes(src) ? "picked" : ""}
              key={src}
              type="button"
              onClick={() => {
                if (photos.includes(src) && max > 1) set(photos.filter((s) => s !== src));
                else if (!full) {
                  set(max === 1 ? [src] : [...photos, src]);
                  if (max === 1 || photos.length + 1 === max) expand(false);
                }
              }}
            >
              <img src={src} alt={"Foto da galeria " + src.split("/").at(-1)?.split(".")[0]} />
              {photos.includes(src) && <Check size={20} />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
function Compose({ story, pulse }: { story: boolean; pulse: boolean }) {
  const { change, close, go, notify, me, setFollowing, w, open, panel } = useApp();
  const [audience, target] = useState<Audience>(me.private ? "followers" : "save"),
    [busy, setBusy] = useState(false),
    [priority, boost] = useState(false);
  const [friends, pick] = useState(w.close);
  const saving = useRef(false);

  const [photos, set] = useState<string[]>([]),
    [caption, type] = useState(pulse ? panel?.who || "" : ""),
    [place, locate] = useState("");
  async function publish(e: FormEvent) {
    e.preventDefault();
    if (!photos.length && (story || !caption.trim())) return;
    if (saving.current) return;
    saving.current = true;
    setBusy(true);
    try {
      if (audience === "close" && !(await change("privacy", { close: friends })).success) return;
      const res = story
        ? await change("story", { text: caption, photo: photos[0], audience })
        : await change("publish", { photos, caption, location: place, pulse, audience, priority });
      if (res.success) {
        close();
        go(pulse ? "flashes" : "inicio");
        setFollowing(false);
      }
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }

  return (
    <form onSubmit={publish}>
      <Title>{story ? "Seu story" : pulse ? "Novo flash" : "Criar post"}</Title>
      <div className="bodyform">
        <div className="typeTabs">
          <button type="button" aria-pressed={!story && !pulse} onClick={() => open("compose")}>
            <Images size={17} />
            Post
          </button>
          <button type="button" aria-pressed={story} onClick={() => open("newstory")}>
            <Camera size={17} />
            Story
          </button>
          <button type="button" aria-pressed={pulse} onClick={() => open("flash")}>
            <Zap size={17} />
            Flash
          </button>
        </div>

        <div className="row">
          <Avatar id="me" size={41} />
          <span className="userlines">
            <Name id="me" />
            <small>{story ? "Visível por 24 horas" : "@" + me.handle}</small>
          </span>
        </div>
        <textarea
          autoFocus
          rows={3}
          maxLength={story ? 140 : pulse ? 280 : 1600}
          placeholder={story ? "Escreva algo sobre a foto…" : "O que está acontecendo?"}
          value={caption}
          onChange={(e) => type(e.target.value)}
        />
        <PhotoPicker photos={photos} set={set} max={story || pulse ? 1 : 5} />
        {!story && !pulse && (
          <label className="fieldicon">
            <MapPin size={19} />
            <input
              maxLength={70}
              placeholder="Adicionar localização"
              value={place}
              onChange={(e) => locate(e.target.value)}
            />
          </label>
        )}
        <AudiencePick value={audience} set={target} />
        {audience === "close" && (
          <>
            <small>Close Friends · {friends.length} selecionados</small>
            <Roster selected={friends} select={pick} friends />
          </>
        )}
        {story && w.stories.some((s) => s.by === "me") && (
          <small>Este story substitui seu story atual.</small>
        )}
        {me.verified && !story && (
          <button
            type="button"
            className="settingrow"
            role="switch"
            aria-checked={priority}
            onClick={() => boost(!priority)}
          >
            <Crown size={19} />
            Priorizar por 24 h<span className={"switch" + (priority ? " on" : "")} />
          </button>
        )}
        <button
          className="primary"
          disabled={
            busy ||
            (!photos.length && (story || !caption.trim())) ||
            (audience === "close" && !friends.length)
          }
        >
          {busy ? "Publicando…" : story ? "Publicar story" : pulse ? "Publicar flash" : "Publicar"}
        </button>
      </div>
    </form>
  );
}
function PostView({ id }: { id: string }) {
  const { find, profile, people, change } = useApp();
  const [text, write] = useState(""),
    [emoji, setEmoji] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  const post = find(id);
  if (!post) return <Title>Publicação indisponível</Title>;
  async function submit(e: FormEvent) {
    e.preventDefault();
    const msg = text.trim();
    if (!msg || !post) return;
    if (!(await change("reply", { id, text: msg })).success) return;

    write("");
    setEmoji(false);
    list.current?.scrollTo(0, 0);
  }
  return (
    <>
      <Title>{post.pulse ? "Flash" : "Publicação"}</Title>
      <div className="postview">
        <PostCard p={post} detail />
        <div className="discussion">
          <h3>
            {post.pulse ? "Respostas" : "Comentários"} <small>{post.comments.length}</small>
          </h3>
          <div className="commentlist" ref={list}>
            {post.comments.map((c, i) => (
              <div className="comment" key={i}>
                <button onClick={() => profile(c.by)}>
                  <Avatar size={34} id={c.by} />
                </button>
                <p>
                  <button onClick={() => profile(c.by)}>
                    <b>{people[c.by].handle}</b>
                  </button>{" "}
                  <Text text={c.text} />
                  {c.sticker && <img className="meme" src={c.sticker} alt="Figurinha" />}
                </p>
                <button
                  className={c.liked ? "liked" : ""}
                  aria-label="Curtir comentário"
                  onClick={() => change("heartReply", { id: post.id, who: c.id })}
                >
                  <Heart size={16} fill={c.liked ? "currentColor" : "none"} />
                </button>
              </div>
            ))}
          </div>
          {emoji && <Emoji add={(v) => write(text + v)} />}
          <form className="sendline" onSubmit={submit}>
            <button type="button" className="icon" aria-label="Emoji" onClick={() => setEmoji(!emoji)}>
              <Smile size={20} />
            </button>
            <input
              id="write-comment"
              value={text}
              placeholder={post.pulse ? "Escreva sua resposta…" : "Adicione um comentário…"}
              maxLength={500}
              onChange={(e) => write(e.target.value)}
            />
            <button className="link" disabled={!text.trim()}>
              Enviar
            </button>
          </form>
        </div>
      </div>
    </>
  );
}
function Options({ id, confirm }: { id: string; confirm: boolean }) {
  const { find, change, open, close, notify, w, follow, people, profile } = useApp();
  const post = find(id);
  if (!post) return <Title>Publicação indisponível</Title>;
  const own = post.by === "me";
  async function remove() {
    if (!(await change("delete", { id })).success) return;

    close();
    notify(own ? "Publicação excluída" : "Ocultado no feed");
  }
  return (
    <>
      <Title>{confirm ? "Excluir publicação?" : "Opções"}</Title>
      {confirm ? (
        <div className="bodyform">
          <p>A publicação e os comentários vão sair do seu perfil e do feed.</p>
          <button className="primary dangerbg" onClick={remove}>
            Excluir publicação
          </button>
          <button className="link" onClick={close}>
            Cancelar
          </button>
        </div>
      ) : (
        <div className="menu">
          <button onClick={() => profile(post.by)}>
            <UserRound size={19} />
            Ver perfil
          </button>
          <button onClick={() => open("share", id)}>
            <Send size={19} />
            Enviar por mensagem
          </button>
          {!own && (
            <button
              onClick={() => {
                follow(post.by);
                close();
              }}
            >
              <UserRoundPlus size={19} />
              {w.following.includes(post.by) ? "Deixar de seguir" : "Seguir"} {first(people[post.by])}
            </button>
          )}
          <button className="danger" onClick={() => (own ? open("confirm", id) : remove())}>
            {own ? <Trash2 size={19} /> : <EyeOff size={19} />}
            {own ? "Excluir publicação" : "Ocultar no feed"}
          </button>
        </div>
      )}
    </>
  );
}
function StoryView({ id }: { id: string }) {
  const { w, people, now, change, open, close, send, dm } = useApp();
  const [paused, pause] = useState(false),
    [text, write] = useState("");
  const items = w.stories.filter((s) => s.by !== "me" || s.time + 86400000 > now);
  const idx = items.findIndex((s) => s.by === id),
    story = items[idx];
  function step(dir: number) {
    if (items[idx + dir]) open("story", items[idx + dir].by);
    else close();
  }
  useEffect(() => {
    if (id !== "me" && story && !story.seen) void change("readStory", { id });
  }, [id]);
  useEffect(() => {
    if (!paused) {
      const timer = setTimeout(() => step(1), 8500);
      return () => clearTimeout(timer);
    }
  }, [paused, id]);
  if (!story) return <Title>Esse story expirou</Title>;
  return (
    <div className="storyviewer">
      <img src={story.photo} alt={story.text || "Story"} />
      <div className="storyshade" />
      <div className="progress">
        <span style={{ animationPlayState: paused ? "paused" : "running" }} />
      </div>
      <div className="row">
        <Avatar id={id} size={38} />
        <Name id={id} />
        <small>{when(story.time, now)}</small>
        {story.audience === "close" && (
          <Star className="cfstar" size={22} fill="white" aria-label="Melhores amigos" />
        )}
        <button
          className="icon"
          aria-label={paused ? "Reproduzir" : "Pausar"}
          onClick={() => pause(!paused)}
        >
          {paused ? <Play size={18} /> : <Pause size={18} />}
        </button>
      </div>
      {idx > 0 && (
        <button aria-label="Story anterior" className="step prev" onClick={() => step(-1)}>
          <ChevronLeft size={18} />
        </button>
      )}
      {idx < items.length - 1 && (
        <button aria-label="Próximo story" className="step next" onClick={() => step(1)}>
          <ChevronRight size={18} />
        </button>
      )}
      {story.text && <p>{story.text}</p>}
      {id === "me" && (
        <div className="reactionLine">
          {story.audience && audienceName[story.audience]} · <Heart fill="white" size={14} />
          {story.reactions?.length ? story.reactions.map((k) => first(people[k])).join(", ") : "0"}
        </div>
      )}
      {id === "me" ? (
        <div className="ownStory">
          <button className="delstory" onClick={() => open("highlight", "story")}>
            <Star size={18} />
            Destacar
          </button>
          <button
            className="delstory"
            onClick={() => {
              void change("removeStory");

              close();
            }}
          >
            <Trash2 size={18} /> Remover story
          </button>
        </div>
      ) : (
        <form
          className="sendline"
          onSubmit={(e) => {
            e.preventDefault();
            if (!text.trim()) return;
            void send(id, text, { story: story.photo });
            dm(id);
          }}
        >
          <input
            maxLength={350}
            placeholder={"Responder a " + first(people[id]) + "…"}
            value={text}
            onChange={(e) => write(e.target.value)}
            onFocus={() => pause(true)}
          />
          <button
            type="button"
            aria-label={story.liked ? "Descurtir story" : "Curtir story"}
            aria-pressed={!!story.liked}
            onClick={() => change("heartStory", { id })}
          >
            <Heart
              size={22}
              color={story.liked ? "#ff4380" : "white"}
              fill={story.liked ? "#ff4380" : "none"}
            />
          </button>
          <button disabled={!text.trim()} aria-label="Responder">
            <Send size={20} />
          </button>
        </form>
      )}
    </div>
  );
}
function EditProfile({ own }: { own: boolean }) {
  const { me, people, change, notify, profile, close } = useApp();
  const [p, edit] = useState<Person>(
    own
      ? me
      : { name: "", bio: "", handle: "", photo: pic("a14"), voice: "", followers: 0, online: true },
  );
  const taken = Object.entries(people).some(
    ([k, a]) => (!own || k !== "me") && a.handle.toLowerCase() === p.handle.toLowerCase(),
  );
  const valid = p.name.trim() && p.handle.length >= 2 && !taken && (own || p.voice.trim());
  async function save(e: FormEvent) {
    e.preventDefault();
    if (!valid) return;
    const result = await change(own ? "profile" : "bot", { ...p });
    if (!result.success) return;
    const key = result.id || "me";

    close();
    profile(key);
    notify(own ? "Perfil atualizado" : "Personagem criado! Já dá pra conversar.");
  }
  return (
    <form onSubmit={save}>
      <Title>{own ? "Editar perfil" : "Criar personagem"}</Title>
      <div className="bodyform">
        <PhotoPicker avatar photos={[p.photo]} set={(photos) => edit({ ...p, photo: photos[0] })} />
        <label>
          Nome
          <input
            required
            maxLength={32}
            placeholder="Nome de exibição"
            value={p.name}
            onChange={(e) => edit({ ...p, name: e.target.value })}
          />
        </label>
        <label>
          Usuário
          <div className="fieldicon">
            <AtSign size={17} />
            <input
              required
              maxLength={26}
              placeholder="usuario"
              value={p.handle}
              onChange={(e) =>
                edit({ ...p, handle: e.target.value.toLowerCase().replace(/[^a-z0-9_.]/g, "") })
              }
            />
          </div>
          {taken && <small className="danger">Esse nome de usuário já está em uso.</small>}
        </label>
        <label>
          Bio
          <textarea
            rows={2}
            maxLength={200}
            placeholder="Uma frase para o perfil…"
            value={p.bio}
            onChange={(e) => edit({ ...p, bio: e.target.value })}
          />
        </label>
        {!own && (
          <label>
            Personalidade e história
            <textarea
              required
              rows={3}
              maxLength={600}
              placeholder="Ex. tímido, adora música e sempre escreve em minúsculas…"
              value={p.voice}
              onChange={(e) => edit({ ...p, voice: e.target.value })}
            />
          </label>
        )}
        <button className="primary" disabled={!valid}>
          {own ? "Salvar alterações" : "Criar personagem"}
        </button>
      </div>
    </form>
  );
}
function People({ id, share }: { id: string; share: boolean }) {
  const { bots, people, w, dm, send, open, profile, busy } = useApp();
  const [term, set] = useState("");
  const ids = (id === "following" ? w.following : bots).filter((k) =>
    norm(people[k].name + " " + people[k].handle).includes(norm(term.replace(/^@/, ""))),
  );
  function contact(k: string) {
    if (share) void send(k, "", { post: id });
    dm(k);
  }
  return (
    <>
      <Title>
        {share
          ? "Enviar post"
          : id === "following"
            ? "Seguindo"
            : id === "chat"
              ? "Nova conversa"
              : "Personagens"}
      </Title>
      <div className="bodyform">
        <div className="search">
          <Search size={19} />
          <input value={term} placeholder="Buscar personagem" onChange={(e) => set(e.target.value)} />
        </div>
        {!share && id !== "following" && (
          <button className="soft" onClick={() => open("bot")}>
            <UserRoundPlus size={18} />
            Criar personagem
          </button>
        )}
        {ids.map((k) => (
          <UserRow key={k} id={k} onClick={share || id === "chat" ? () => contact(k) : () => profile(k)}>
            {share || id === "chat" ? (
              <button className="follow" disabled={share && !!busy[k]} onClick={() => contact(k)}>
                {share ? "Enviar" : "Conversar"}
              </button>
            ) : (
              <Follow id={k} />
            )}
          </UserRow>
        ))}
        {!ids.length && <p>Nenhum personagem por aqui.</p>}
      </div>
    </>
  );
}

function ModeSelect({ value, set }: { value: Mode; set: (m: Mode) => void }) {
  return (
    <div className="modeselect">
      <strong>Publicação da cena</strong>
      <div className="tabs">
        {(Object.keys(modes) as Mode[]).map((m) => (
          <button key={m} type="button" className={m === value ? "current" : ""} onClick={() => set(m)}>
            {modes[m]}
          </button>
        ))}
      </div>
      <small>
        {value === "never"
          ? "A cena fica só no chat e nas memórias."
          : value === "after"
            ? "Um bot publica uma lembrança quando você encerrar a cena."
            : "O primeiro bot a responder publica uma vez durante a cena."}
      </small>
    </div>
  );
}
function EventPick({ id }: { id: string }) {
  const { open, people, w } = useApp();
  return (
    <>
      <Title>Convidar {first(people[id])}</Title>
      <div className="bodyform">
        {[...w.plans, ...scenes].map((s) => (
          <button className="row threadbtn" key={s.id} onClick={() => open("event", s.id, id)}>
            <img src={s.photo} alt="" />
            <span className="userlines">
              <strong>{s.title}</strong>
              <small>{s.place}</small>
            </span>
            <ChevronRight size={19} />
          </button>
        ))}
        <button className="soft" onClick={() => open("event", "custom", id)}>
          <Plus size={18} /> Criar outro cenário
        </button>
      </div>
    </>
  );
}
function EventForm({ id, who }: { id: string; who: string }) {
  const { w, bots, people, start } = useApp();
  const rp = id === "rp",
    custom = id === "custom" || rp,
    base = [...w.plans, ...scenes].find((s) => s.id === id) || scenes[0];
  const [guests, pick] = useState<string[]>(who ? [who] : [rp ? w.cast[0] : base.guests[0]]),
    [mode, set] = useState<Mode>(rp ? "never" : w.postMode),
    [title, name] = useState(""),
    [place, placeSet] = useState(""),
    [setting, write] = useState(""),
    [photo, image] = useState<string[]>([]),
    [all, expand] = useState(false);
  const ids = [
    ...new Set(
      [
        who,
        ...guests,
        ...bots.filter((k) => people[k].human),
        ...(custom ? w.following : base.guests),
        ...bots,
      ].filter(Boolean),
    ),
  ];
  function begin(e: FormEvent) {
    e.preventDefault();
    if (!guests.length) return;
    const scene = custom
      ? {
          id: uid(),
          title: title.trim(),
          place: place.trim() || title.trim(),
          photo: photo[0] || pic("e3"),
          setting: setting.trim(),
          open: "*Olho em volta e aceno pra você.* Aí está você! Como a gente começa essa história?",
          guests,
          choices: ["*Aceno de volta*", "Que bom te ver!", "Vamos dar uma volta?"],
          prompts: [
            "*Me aproximo e falo baixinho.* O que você imaginou que ia acontecer quando chegasse aqui?",
            "*Paro alguns segundos pra olhar em volta.* Se a gente pudesse mudar uma coisa aqui, o que você escolheria?",
            "*Estendo a mão, sorrindo.* Quer me mostrar o que tem do outro lado?",
          ],
          moment: "nosso encontro em " + (place.trim() || title.trim()),
          ending: "Não vou esquecer esse passeio.",
        }
      : base;
    start(scene, guests, mode, rp);
  }
  return (
    <form onSubmit={begin}>
      <Title>{rp ? "RP livre" : custom ? "Criar evento" : base.title}</Title>
      <div className="bodyform">
        {custom ? (
          <>
            <label>
              {rp ? "Nome da cena" : "Nome do evento"}
              <input
                value={title}
                onChange={(e) => name(e.target.value)}
                maxLength={45}
                placeholder={rp ? "Ex. Conversa no quarto" : "Ex. Baile de máscaras"}
                required
              />
            </label>
            <label>
              Local
              <input
                value={place}
                onChange={(e) => placeSet(e.target.value)}
                maxLength={55}
                placeholder="Onde a cena acontece?"
              />
            </label>
            <label>
              Cenário do RP
              <textarea
                required
                rows={3}
                maxLength={600}
                value={setting}
                onChange={(e) => write(e.target.value)}
                placeholder="Descreva o começo da história…"
              />
            </label>
            <PhotoPicker photos={photo} set={image} />
          </>
        ) : (
          <>
            <div className="sceneintro">
              <img src={base.photo} alt="" />
              <strong>
                <MapPin size={16} />
                {base.place}
              </strong>
            </div>
            <p>{base.setting}</p>
          </>
        )}
        <div className="section-heading">
          <strong>
            Quem vai com você? <small>{guests.length}/12</small>
          </strong>
          <button type="button" className="link" onClick={() => expand(!all)}>
            {all ? "Ver menos" : "Ver todos"}
          </button>
        </div>
        <div className="guestlist">
          {ids.slice(0, all ? ids.length : 6).map((k) => (
            <button
              type="button"
              key={k}
              className={guests.includes(k) ? "picked" : ""}
              aria-pressed={guests.includes(k)}
              disabled={guests.length >= 12 && !guests.includes(k)}
              onClick={() => pick(guests.includes(k) ? guests.filter((h) => h !== k) : [...guests, k])}
            >
              <Avatar id={k} size={50} />
              <span>
                {first(people[k])}
                {people[k].human ? " ★" : ""}
              </span>
              {guests.includes(k) && (
                <i>
                  <Check size={12} />
                </i>
              )}
            </button>
          ))}
        </div>
        {guests.some((k) => !people[k].human) ? (
          <ModeSelect value={mode} set={set} />
        ) : (
          <small>Cena entre jogadores. Adicione um bot para gerar publicações.</small>
        )}
        <button
          className="primary"
          disabled={!guests.length || (custom && (!title.trim() || !setting.trim()))}
        >
          <MessageCircle size={19} />
          {rp ? "Iniciar cena" : "Iniciar evento"}
        </button>
      </div>
    </form>
  );
}
function Finish({ id, ending }: { id: string; ending: boolean }) {
  const { people, room, change, close, notify } = useApp(),
    r = room(id)!;
  const [mode, set] = useState<Mode>(r.mode);
  const hasReply = r.chat.some((m) => m.by === "me" || people[m.by]?.human);
  async function finish() {
    if (!(await change(ending ? "finish" : "mode", { id, mode })).success) return;

    close();
    notify(ending ? "Cena encerrada" + (hasReply ? " · Memória criada" : "") : "Preferência salva");
  }
  return (
    <>
      <Title>{ending ? "Encerrar cena?" : "Publicação da cena"}</Title>
      <div className="bodyform">
        {ending && (
          <p>
            {hasReply
              ? "Você poderá rever a conversa. Os participantes vão se lembrar dessa cena."
              : "Você ainda não enviou uma mensagem. O chat será arquivado sem publicar no feed."}
          </p>
        )}
        {r.post ? (
          <p>A cena já apareceu na rede. O personagem só publica uma vez.</p>
        ) : (
          (!ending || hasReply) && <ModeSelect value={mode} set={set} />
        )}
        <button className="primary" onClick={finish}>
          {ending ? "Encerrar cena" : "Salvar"}
        </button>
        <button className="link" onClick={close}>
          Voltar ao chat
        </button>
      </div>
    </>
  );
}
function Memory({ id }: { id: string }) {
  const { w, people, go, open, change } = useApp();
  const rooms = w.rooms.filter((r) => r.people.includes(id));
  const pins = [{ id, chat: w.dms[id] || [] }, ...rooms]
    .flatMap((r) => r.chat.map((m, i) => ({ id: r.id, m, i })))
    .filter((p) => p.m.pin);
  const done = rooms.filter((r) => !r.group && r.chat.some((m) => m.by === "me"));
  return (
    <>
      <Title>Memórias de {first(people[id])}</Title>
      <div className="bodyform">
        {done.map((r) => (
          <button className="memcard" key={r.id} onClick={() => go("eventos", r.id)}>
            <img src={r.scene.photo} alt="" />
            <span>
              <strong>{r.scene.title}</strong>
              <small>
                {new Date(r.time).toLocaleDateString("pt-BR")} · {r.ended ? "Encerrado" : "Em andamento"}
              </small>
              <p>{r.memory || recap(r)}</p>
            </span>
          </button>
        ))}
        {pins.length > 0 && <strong>Mensagens guardadas</strong>}
        {pins.map((p) => (
          <div className="row pinned" key={p.id + p.i}>
            <span>{p.m.text}</span>
            <button
              className="icon"
              aria-label="Esquecer mensagem"
              onClick={() => change("pin", { id: p.id, mid: p.m.id })}
            >
              <PinOff size={17} />
            </button>
          </div>
        ))}
        {!done.length && !pins.length && (
          <p>
            Participe de um evento ou toque no alfinete de uma mensagem. Os momentos guardados podem
            voltar nas próximas conversas.
          </p>
        )}
        <button className="soft" disabled={w.ban.includes(id)} onClick={() => open("eventpick", id)}>
          <CalendarPlus size={18} />
          Convidar para um encontro
        </button>
      </div>
    </>
  );
}
function Preferences({ settings }: { settings: boolean }) {
  const { w, change, dark, setDark, ai, open, exit, go } = useApp();
  return (
    <>
      <Title>{settings ? "Configurações" : "Personagens e IA"}</Title>
      <div className="bodyform">
        {settings ? (
          <>
            <UserRow id="me">
              <button className="follow" onClick={() => open("edit")}>
                Editar
              </button>
            </UserRow>
            <button className="settingrow" onClick={exit}>
              <LibraryBig size={21} />
              Início · Meus saves
              <ChevronRight size={19} />
            </button>
            <ProfileLinks />
            <button
              className="settingrow"
              onClick={() => {
                setDark(!dark);
                try {
                  localStorage.setItem("orbita-dark", String(!dark));
                } catch {}
              }}
            >
              {dark ? <Sun size={21} /> : <Moon size={21} />}Tema escuro
              <span className={"switch" + (dark ? " on" : "")} />
            </button>
            <button className="settingrow" onClick={() => open("ia")}>
              <Bot size={21} />
              Personagens e IA <ChevronRight size={19} />
            </button>
            <button className="settingrow" onClick={() => open("bot")}>
              <UserRoundPlus size={21} />
              Criar personagem
              <ChevronRight size={19} />
            </button>
            <button className="settingrow" onClick={() => go("salvos")}>
              <Bookmark size={21} />
              Publicações salvas
              <ChevronRight size={19} />
            </button>
            <ModeSelect value={w.postMode} set={(m) => change("privacy", { mode: m })} />
            <strong className="row">
              <LockKeyhole size={18} />
              Sobre a Starligth
            </strong>
            <p>
              Cada save é uma rede de ficção com jogadores e personagens simulados. Convites, fotos e
              mensagens ficam neste site. Nada é enviado para outras redes sociais.
            </p>
          </>
        ) : (
          <>
            <strong className="row">
              <MessageCircleMore size={20} />
              Modo leve {ai.status !== "ready" && "· Ativo"}
            </strong>
            <p>
              Os personagens usam respostas guiadas pelo assunto, pelo cenário e pelas memórias. Você
              pode começar a conversar agora.
            </p>
            <strong className="row">
              <Bot size={20} />
              IA no dispositivo {ai.status === "ready" && "· Ativa"}
            </strong>
            <p>
              O modelo Qwen3 0.6B cria respostas para as conversas e os eventos no navegador. O primeiro
              uso baixa cerca de 600 MB do Hugging Face. Pode demorar e a qualidade varia. As mensagens
              não são enviadas ao provedor do modelo.
            </p>
            {ai.status === "failed" && (
              <p className="danger">
                Não foi possível usar a IA neste navegador. O modo leve continua disponível.
              </p>
            )}
            {ai.status === "loading" && (
              <>
                <progress max="100" value={ai.progress} />
                <p>{ai.progress < 100 ? "Preparando IA… " + ai.progress + "%" : "Carregando modelo…"}</p>
              </>
            )}
            {ai.status === "ready" || ai.status === "loading" ? (
              <button className="soft" onClick={ai.stop}>
                {ai.status === "loading" ? "Cancelar download" : "Usar modo leve"}
              </button>
            ) : (
              <button className="primary" onClick={ai.start}>
                Baixar e ativar IA
              </button>
            )}
          </>
        )}
      </div>
    </>
  );
}
function prioritize(a: Post, b: Post) {
  const hot = (p: Post) => Number(!!p.priority && p.time + 86400000 > Date.now());
  return hot(b) - hot(a);
}
function Flashes() {
  const { w, me, change, open, profile } = useApp();
  const [following, filter] = useState(false),
    [text, write] = useState(""),
    [sending, busy] = useState(false);
  const posts = w.posts
    .filter(
      (p) =>
        p.pulse &&
        !w.muted.includes(p.id) &&
        (!following || p.by === "me" || w.following.includes(p.by)),
    )
    .sort(prioritize);
  return (
    <>
      <header className="page-heading">
        <h1>Flashes</h1>
        <div className="tabs">
          <button className={!following ? "current" : ""} onClick={() => filter(false)}>
            Para você
          </button>
          <button className={following ? "current" : ""} onClick={() => filter(true)}>
            Seguindo
          </button>
        </div>
      </header>
      <form
        className="card microWrite"
        onSubmit={async (e) => {
          e.preventDefault();
          if (sending || !text.trim()) return;
          busy(true);
          const sent = await change("publish", {
            caption: text,
            pulse: true,
            audience: me.private ? "followers" : "save",
          });
          if (sent.success) write("");
          busy(false);
        }}
      >
        <button type="button" aria-label="Meu perfil nos Flashes" onClick={() => profile("me")}>
          <Avatar id="me" size={44} />
        </button>
        <div>
          <textarea
            value={text}
            onChange={(e) => write(e.target.value)}
            placeholder="O que está rolando?"
            maxLength={280}
            rows={2}
          />
          <div className="microActions">
            <button
              type="button"
              className="link"
              title="Foto, visibilidade e prioridade"
              aria-label="Flash com foto ou público personalizado"
              onClick={() => open("flash", undefined, text)}
            >
              <ImagePlus size={21} />
              {me.verified && <Crown size={16} />}
              {me.private ? <LockKeyhole size={15} /> : <Globe size={15} />}{" "}
              {me.private ? "Seguidores" : "Todo o save"}
              <ChevronDown size={14} />
            </button>
            <small>{text.length}/280</small>
            <button className="primary small" disabled={sending || !text.trim()}>
              Publicar
            </button>
          </div>
        </div>
      </form>
      <div className="postlist microFeed">
        {posts.map((p) => (
          <PostCard key={p.id} p={p} />
        ))}
        {!posts.length && (
          <Empty
            title="Sem flashes por aqui"
            info="Siga mais perfis para ver o que estão comentando."
            icon={<Zap />}
          />
        )}
      </div>
    </>
  );
}
function ProfileLinks() {
  const { w, open } = useApp();
  return (
    <div className="profileLinks">
      <button onClick={() => open("look")}>
        <Palette size={16} />
        Aparência
      </button>
      <button onClick={() => open("privacy")}>
        <LockKeyhole size={15} />
        Privacidade{w.pending.length ? " (" + w.pending.length + ")" : ""}
      </button>
      <button onClick={() => open("friends")}>
        <Star size={15} />
        Melhores amigos
      </button>
      <button onClick={() => open("bonds")}>
        <HeartHandshake size={16} />
        Relações
      </button>
    </div>
  );
}
function Requests() {
  const { w, change } = useApp();
  if (!w.pending.length) return null;
  return (
    <>
      <h3>Solicitações para seguir · {w.pending.length}</h3>
      {w.pending.map((id) => (
        <UserRow key={id} id={id}>
          <div className="reqActions">
            <button className="follow" onClick={() => change("request", { id, accept: true })}>
              Aceitar
            </button>
            <button
              aria-label="Recusar"
              title="Recusar"
              className="icon"
              onClick={() => change("request", { id, accept: false })}
            >
              <X size={18} />
            </button>
          </div>
        </UserRow>
      ))}
    </>
  );
}
function Privacy() {
  const { w, me, change } = useApp();
  return (
    <>
      <Title>Privacidade</Title>
      <div className="bodyform">
        <button
          className="settingrow"
          role="switch"
          aria-checked={!!me.private}
          onClick={() => change("privacy", { private: !me.private })}
        >
          <LockKeyhole size={19} />
          Perfil privado
          <span className={"switch" + (me.private ? " on" : "")} />
        </button>
        <p>
          {me.private
            ? "Só seguidores aprovados veem seus posts, flashes, blog e stories. Ao tornar o perfil público, os pedidos pendentes serão aceitos."
            : "Qualquer personagem deste save pode seguir você. Ao ativar o perfil privado, os seguidores atuais continuam e novos perfis precisam da sua aprovação."}
        </p>
        <Requests />
        <h3>Seguidores do save · {w.fans.length}</h3>
        <small>
          A lista mostra os personagens com perfil. O total também inclui seguidores simulados.
        </small>
        {w.fans.map((id) => (
          <UserRow key={id} id={id}>
            <button className="follow" onClick={() => change("request", { id, remove: true })}>
              Remover
            </button>
          </UserRow>
        ))}
      </div>
    </>
  );
}
function Roster({
  selected,
  select,
  exclude = [],
  friends = false,
}: {
  selected: string[];
  select: (ids: string[]) => void;
  exclude?: string[];
  friends?: boolean;
}) {
  const { w, me, bots, people } = useApp();
  const [q, search] = useState("");
  const ids = bots
    .filter(
      (k) =>
        !w.ban.includes(k) &&
        !exclude.includes(k) &&
        (!friends || !me.private || w.fans.includes(k)) &&
        norm(people[k].name + " " + people[k].handle).includes(norm(q).replace(/^@/, "")),
    )
    .sort((a, b) => Number(!!people[b].human) - Number(!!people[a].human));
  return (
    <div className="roster">
      <div className="search">
        <Search size={18} />
        <input value={q} placeholder="Buscar no save" onChange={(e) => search(e.target.value)} />
      </div>
      <div className="rosterBody">
        {ids.map((k) => (
          <button
            key={k}
            type="button"
            className="row"
            aria-pressed={selected.includes(k)}
            onClick={() =>
              select(selected.includes(k) ? selected.filter((t) => t !== k) : [...selected, k])
            }
          >
            <Avatar size={35} id={k} />
            <span className="userlines">
              <Name id={k} />
              <small>
                {people[k].human ? "Jogador" : people[k].page ? "Página" : "Personagem"} · @
                {people[k].handle}
              </small>
            </span>
            <span className="rosterCheck">{selected.includes(k) && <Check size={15} />}</span>
          </button>
        ))}
        {!ids.length && (
          <small>
            {me.private && friends && !w.fans.length
              ? "Aceite um seguidor para adicioná-lo aqui."
              : "Nenhum resultado."}
          </small>
        )}
      </div>
    </div>
  );
}
function Friends() {
  const { w, me, change, close, notify } = useApp();
  const [ids, set] = useState(w.close.filter((k) => !me.private || w.fans.includes(k)));
  return (
    <>
      <Title>Melhores amigos</Title>
      <div className="bodyform">
        <p>
          Só quem estiver nesta lista poderá ver as publicações para Melhores amigos.{" "}
          {me.private && "Seu perfil é privado, então só aparecem seguidores aprovados."}
        </p>
        <Roster selected={ids} select={set} friends />
        <button
          className="primary"
          onClick={async () => {
            if ((await change("privacy", { close: ids })).success) {
              close();
              notify("Lista atualizada");
            }
          }}
        >
          Salvar lista · {ids.length}
        </button>
      </div>
    </>
  );
}
function Bonds() {
  const { w, people, change, bots, dm } = useApp();
  const order = bots
    .filter((k) => !people[k].human && !people[k].page)
    .sort((a, b) => Math.abs(w.bonds[b] || 0) - Math.abs(w.bonds[a] || 0));
  return (
    <>
      <Title>Relações</Title>
      <div className="bodyform">
        <button
          className="settingrow"
          role="switch"
          aria-checked={w.affects}
          onClick={() => change("privacy", { affects: !w.affects })}
        >
          <HeartHandshake size={20} />
          Alterar afinidade
          <span className={"switch" + (w.affects ? " on" : "")} />
        </button>
        <p>
          Curtidas, encontros e respostas podem aproximar vocês ou gerar tensão. Repetir a mesma
          interação não rende pontos extras. Desative para manter a afinidade atual.
        </p>
        {order.map((k) => (
          <UserRow key={k} id={k}>
            <button className="bond" onClick={() => dm(k)}>
              {level(w.bonds[k])} · {w.bonds[k] || 0}
            </button>
          </UserRow>
        ))}
      </div>
    </>
  );
}
function Group({ id }: { id: string }) {
  const { change, go, room, close } = useApp();
  const current = room(id);
  const [title, name] = useState(""),
    [guests, select] = useState<string[]>([]),
    [busy, working] = useState(false);
  const needs = current ? 1 : 2;
  return (
    <>
      <Title>{current ? "Adicionar participantes" : "Novo grupo"}</Title>
      <div className="bodyform">
        {!current && (
          <label>
            Nome do grupo
            <input
              maxLength={55}
              value={title}
              placeholder="Ex. Comissão do cosplay"
              onChange={(e) => name(e.target.value)}
            />
          </label>
        )}
        <p>
          {current
            ? "Quem entrar terá acesso às mensagens e fotos anteriores desta conversa."
            : "Escolha pelo menos duas pessoas. Os jogadores que entraram no save aparecem primeiro."}
        </p>
        <Roster selected={guests} select={select} exclude={current?.people} />
        <button
          className="primary"
          disabled={busy || guests.length < needs || (!current && !title.trim())}
          onClick={async () => {
            working(true);
            const r = await change(current ? "add" : "start", {
              id,
              guests,
              title,
              group: true,
              photo: pic("b3"),
            });
            working(false);
            if (!r.success) return;
            if (current) close();
            else go("mensagens", r.id);
          }}
        >
          {current ? "Adicionar" : "Criar grupo"} · {guests.length}
        </button>
      </div>
    </>
  );
}
function SpinScene() {
  const { change, open } = useApp();
  const [topic, write] = useState(""),
    [busy, working] = useState(false);
  return (
    <>
      <Title>Sortear evento</Title>
      <form
        className="bodyform"
        onSubmit={async (e) => {
          e.preventDefault();
          if (busy) return;
          working(true);
          const r = await change("draw", { topic });
          working(false);
          if (r.id) open("event", r.id);
        }}
      >
        <p>
          Os personagens combinam um encontro nos Flashes. Deixe o tema em branco para usar a lore e os
          últimos posts do save.
        </p>
        <label>
          Tema · opcional
          <input
            value={topic}
            maxLength={80}
            onChange={(e) => write(e.target.value)}
            placeholder="Cosplay, festival, faculdade…"
          />
        </label>
        <div className="themes">
          {["Cosplay", "Show", "Café", "Magia", "Torneio", "Praia", "Live"].map((s) => (
            <button key={s} className="soft" type="button" onClick={() => write(s)}>
              {s}
            </button>
          ))}
        </div>
        <button className="primary" disabled={busy}>
          <Dice5 size={18} />
          Sortear convite
        </button>
      </form>
    </>
  );
}
function AudiencePick({ value, set }: { value: Audience; set: (a: Audience) => void }) {
  const { me } = useApp();
  return (
    <div className="audience">
      <label htmlFor="audience">Quem pode ver</label>
      <select id="audience" value={value} onChange={(e) => set(e.target.value as Audience)}>
        {!me.private && <option value="save">Todo o save</option>}
        <option value="followers">Seguidores</option>
        <option value="close">Melhores amigos</option>
        <option value="only">Só eu</option>
      </select>
    </div>
  );
}
function War({ p }: { p: Post }) {
  const { change } = useApp();
  return (
    <div className="war">
      <b>
        <Flame size={17} /> {p.war === 1 ? "Briga de fandoms" : "O fandom pediu uma revisão"}
      </b>
      <p>
        {p.war === 1
          ? "Sem Filtro está atacando seus fãs. Como você reage?"
          : "O mutirão dos fãs esquentou a briga. A moderação do save pode suspender o bot."}
      </p>
      <div>
        <button className="soft" onClick={() => change("war", { id: p.id })}>
          Pedir calma
        </button>
        <button className="link" onClick={() => change("war", { id: p.id, escalate: true })}>
          {p.war === 1 ? "Entrar na treta" : "Pedir revisão"}
        </button>
      </div>
    </div>
  );
}
function DealBox({ id, m }: { id: string; m: Msg }) {
  const { change } = useApp(),
    d = m.deal!,
    leak = d.kind === "leak";
  return (
    <div className="deal">
      {d.status ? (
        <b>{d.status}</b>
      ) : (
        <>
          <small>Simulação do save · Não envie dados reais.</small>
          <div>
            <button className="soft" onClick={() => change("deal", { id, mid: m.id, accept: false })}>
              {leak ? "Ocultar local" : "Recusar"}
            </button>
            <button className="link" onClick={() => change("deal", { id, mid: m.id, accept: true })}>
              {leak ? "Liberar assim" : "Aceitar no jogo"}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
function Fame() {
  const { w, me, open, dm } = useApp();
  return (
    <>
      <Title>{me.verified ? "Painel de verificado" : "Rumo a 1 milhão"}</Title>
      <div className="bodyform">
        <strong className="row">
          <BadgeCheck color={me.color || "var(--brand)"} />
          {fmt(me.followers)} seguidores
        </strong>
        <progress max={million} value={me.followers} />
        {me.verified ? (
          <>
            <p>
              Você desbloqueou 20% a mais de seguidores, posts prioritários por 24 horas, cores
              exclusivas e um blog.
            </p>
            <div className="themes">
              <button className="soft" onClick={() => open("look")}>
                Cores e banner
              </button>
              <button className="soft" onClick={() => open("blog")}>
                Editar blog
              </button>
            </div>
            <h3>Parcerias e alertas</h3>
            <p>
              {w.deals} parcerias · {w.strikes} incidentes simulados
            </p>
            {Object.entries(w.dms)
              .filter(([, a]) => a.some((m) => m.deal))
              .map(([id, a]) => (
                <UserRow key={id} id={id}>
                  <button className="follow" onClick={() => dm(id)}>
                    {a.some((m) => m.deal && !m.deal.status) ? "Analisar" : "Ver conversa"}
                  </button>
                </UserRow>
              ))}
          </>
        ) : (
          <p>
            Publique fotos e Flashes para todo o save. Ao chegar a 1 milhão, você ganha um selo com cor
            personalizável, bônus de 20%, posts prioritários, parcerias e um blog pessoal.
          </p>
        )}
        <small>
          Marcas, golpes e vazamentos são fictícios. Não coloque senhas, endereços ou códigos reais nas
          conversas.
        </small>
      </div>
    </>
  );
}
function Design() {
  const { me, change, close } = useApp(),
    [color, badge] = useState(me.color || "#ed367a"),
    [bg, back] = useState(me.bg || "#ffc2e1"),
    [photos, set] = useState(me.banner ? [me.banner] : []);
  return (
    <>
      <Title>Aparência do perfil</Title>
      <div className="bodyform">
        <h3>Banner dos Flashes</h3>
        <img className="coverPreview" src={photos[0] || pic("horizon")} alt="Prévia da capa" />
        <PhotoPicker photos={photos} set={set} />
        {me.verified ? (
          <>
            <div className="swatch" style={{ background: bg + "55" }}>
              <BadgeCheck color={color} />
              Cor do selo
              <input
                type="color"
                aria-label="Cor do selo"
                value={color}
                onChange={(e) => badge(e.target.value)}
              />
            </div>
            <div className="swatch">
              Fundo do perfil
              <input
                type="color"
                aria-label="Fundo do perfil"
                value={bg}
                onChange={(e) => back(e.target.value)}
              />
            </div>
          </>
        ) : (
          <small>As cores do selo e do fundo são liberadas com 1 milhão de seguidores.</small>
        )}
        <button
          className="primary"
          onClick={async () => {
            if ((await change("design", { photo: photos[0], color, bg })).success) close();
          }}
        >
          Salvar aparência
        </button>
      </div>
    </>
  );
}
function Highlight({ id, who, display }: { id: string; who: string; display: boolean }) {
  const { w, people, me, change, close } = useApp();
  const s = id === "story" ? w.stories.find((s) => s.by === "me") : null;
  const [title, name] = useState(""),
    [photos, set] = useState<string[]>(s ? [s.photo] : []),
    [audience, target] = useState<Audience>(s?.audience || (me.private ? "followers" : "save"));
  if (display) {
    const h = people[id].highlights?.[Number(who)];
    return (
      <>
        <Title>{h?.title || "Destaque"}</Title>
        <div className="bodyform">
          {h && (
            <>
              <img className="highPhoto" alt={h.title} src={h.photo} />
              <small>{audienceName[h.audience]}</small>
              {id === "me" && (
                <button
                  className="link"
                  onClick={async () => {
                    if ((await change("highlight", { remove: true, index: Number(who) })).success)
                      close();
                  }}
                >
                  Remover destaque
                </button>
              )}
            </>
          )}
        </div>
      </>
    );
  }
  return (
    <>
      <Title>Novo destaque</Title>
      <div className="bodyform">
        <label>
          Nome do destaque
          <input
            maxLength={25}
            placeholder="Ex. Minha primeira live"
            value={title}
            onChange={(e) => name(e.target.value)}
          />
        </label>
        <PhotoPicker photos={photos} set={set} />
        <AudiencePick value={audience} set={target} />
        <button
          className="primary"
          disabled={!photos.length || !title.trim()}
          onClick={async () => {
            if ((await change("highlight", { photo: photos[0], title, audience })).success) close();
          }}
        >
          Adicionar destaque
        </button>
      </div>
    </>
  );
}
function BlogView({ id }: { id: string }) {
  const { people, open } = useApp(),
    b = people[id].blog;
  return (
    <article className="card blog">
      <div className="section-heading">
        <h2>Blog de {first(people[id])}</h2>
        {id === "me" && (
          <button className="soft" onClick={() => open("blog")}>
            <PenLine size={16} />
            Editar blog
          </button>
        )}
      </div>
      {b ? (
        <>
          {b.favorite && (
            <p>
              <b>Cor favorita</b>
              {b.favorite}
            </p>
          )}
          {b.likes && (
            <p>
              <b>Do que eu gosto</b>
              {b.likes}
            </p>
          )}
          {b.story && (
            <p>
              <b>Minha história</b>
              {b.story}
            </p>
          )}
          {b.photos.map((src) => (
            <img src={src} key={src} alt="Foto do blog" />
          ))}
          {b.video && <video controls playsInline preload="metadata" src={b.video} />}
        </>
      ) : (
        <p>Nenhuma entrada ainda.</p>
      )}
    </article>
  );
}
function BlogEdit() {
  const { me, change, close, notify } = useApp(),
    b = me.blog;
  const [favorite, paint] = useState(b?.favorite || ""),
    [likes, describe] = useState(b?.likes || ""),
    [story, write] = useState(b?.story || ""),
    [photos, set] = useState<string[]>(b?.photos || []),
    [clip, add] = useState(b?.video || ""),
    [busy, wait] = useState(false);
  const f = useRef<HTMLInputElement>(null);
  return (
    <>
      <Title>Blog pessoal</Title>
      <div className="bodyform">
        <p>Os personagens com acesso ao seu perfil podem lembrar do que você escrever aqui.</p>
        <label>
          Cor favorita
          <input maxLength={80} value={favorite} onChange={(e) => paint(e.target.value)} />
        </label>
        <label>
          Do que eu gosto
          <textarea rows={2} maxLength={400} value={likes} onChange={(e) => describe(e.target.value)} />
        </label>
        <label>
          Minha história
          <textarea
            rows={6}
            maxLength={4000}
            value={story}
            placeholder="Como foi sua primeira live? O que mudou com a fama?"
            onChange={(e) => write(e.target.value)}
          />
        </label>
        <PhotoPicker photos={photos} set={set} max={6} />
        <input
          hidden
          type="file"
          accept="video/mp4,video/webm"
          ref={f}
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            wait(true);
            try {
              add(await video(file));
            } catch (err) {
              notify(err instanceof Error ? err.message : "Vídeo inválido");
            } finally {
              wait(false);
            }
          }}
        />
        {clip ? (
          <>
            <video controls width="100%" src={clip} />
            <button className="link" onClick={() => add("")}>
              Retirar vídeo
            </button>
          </>
        ) : (
          <button className="soft" disabled={busy} onClick={() => f.current?.click()}>
            <Film size={17} />
            {busy ? "Enviando…" : "Vídeo · MP4 ou WebM até 24 MB"}
          </button>
        )}
        <button
          disabled={busy}
          className="primary"
          onClick={async () => {
            if ((await change("blog", { favorite, likes, story, photos, video: clip })).success) {
              close();
              notify("Blog atualizado");
            }
          }}
        >
          Salvar blog
        </button>
      </div>
    </>
  );
}

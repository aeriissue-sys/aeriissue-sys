import {
  seed,
  uid,
  pic,
  cut,
  first,
  norm,
  scenes,
  million,
  timeGap,
  type Game,
  type Person,
  type Personal,
  type View,
  type Scene,
  type World,
  type Club,
  type Msg,
  type Post,
  type Story,
  type Audience,
  type Result,
  type Deal,
} from "../world";
import { makeEventPost, recall, recap, reply, welcome, subject } from "../engine";
export class Rule extends Error {}
export function must(v: unknown, msg = "Essa opção não está disponível."): asserts v {
  if (!v) throw new Rule(msg);
}
export const str = (v: unknown, n = 90) => (typeof v === "string" ? v.trim().slice(0, n) : "");
const unique = (a: string[]) => [...new Set(a)];
const arr = (v: unknown) => (Array.isArray(v) ? unique(v.filter((k) => typeof k === "string")) : []);
const pick = <T>(a: T[]) => a[Math.floor(Math.random() * a.length)];
const mode = (m: any) => (m === "never" || m === "during" ? m : "after");
function set(a: string[], k: string, on = true) {
  if (on && !a.includes(k)) a.unshift(k);
  if (!on && a.includes(k)) a.splice(a.indexOf(k), 1);
}
const pages = [
  ["veneno", "Veneno Rosa", "Meu trabalho é dar contexto pra quem pediu só a fofoca."],
  ["radar", "Radar do Caos", "Quem precisa de fonte quando todo mundo tem print?"],
  ["notas", "Notas da Madrugada", "Microcrônicas de quem devia estar dormindo."],
  ["surtos", "Central de Surtos", "Eu só queria dez minutos de paz e uma figurinha."],
  ["rede", "Abraço na Rua", "Rede de voluntários do bairro. Doações e mutirões de inverno."],
  ["lovers", "Luna Lovers", "Fã-clube da Luna Park, com ou sem filtro."],
  ["gg", "Save Infinito", "Jogos, streams e as piores opiniões do servidor."],
  ["praca", "Boca de Urna", "Política da cidade fictícia. Perguntamos o que ninguém quer responder."],
  ["studio", "Estúdio Rosé", "Campanhas e parcerias com criadores."],
  ["cortes", "Cortes da Fama", "Edits e notícias sobre quem está no topo."],
  ["hate", "Sem Filtro", "Crítica cultural, com péssima vontade."],
  ["press", "Plantão Digital", "Notícias e segurança de perfis."],
  ["clube", "Clube dos Favs", "Conta de fãs. Meu fav nunca errou, e se errou eu tava offline."],
  ["lances", "Lances VIP", "Oportunidades imperdíveis!!!"],
];
const topics = [
  [
    "cosplay|anime|peruca|convencao|manga",
    "desfile de cosplay",
    "Pavilhão Sakura",
    "b0",
    "montar uma dupla e ensaiar a entrada",
    "cosplay",
  ],
  [
    "stream|live|game|jogo|gamer|twitch|ranked|jogar",
    "torneio de streamers",
    "Arena Pixel",
    "b2",
    "abrir uma live em dupla e testar o jogo novo",
    "streaming",
  ],
  [
    "castelo|magia|reino|bruxa|vampir|feitic|elfo|princesa",
    "baile do castelo",
    "Jardim da Lua",
    "b1",
    "descobrir quem mandou o convite sem assinatura",
    "fantasia",
  ],
  [
    "show|cant|musica|kpop|idol|banda|disco|artista",
    "show acústico",
    "Loja de discos",
    "b2",
    "ensaiar um dueto surpresa",
    "música",
  ],
  [
    "cafe|gato|comida|chuva|bolo|cozinha",
    "café com gatos",
    "Café Neko",
    "e1",
    "inventar uma receita pro cardápio",
    "gastronomia",
  ],
  [
    "escola|turma|faculdade|curso|biblioteca|universidade",
    "festival da faculdade",
    "Pátio central",
    "e3",
    "organizar a barraca da turma",
    "vida universitária",
  ],
  [
    "foto|modelo|camera|pintura|moda|roupa|maquiagem",
    "ensaio de moda",
    "Estúdio Flor",
    "p0",
    "fotografar os looks à luz do dia",
    "moda",
  ],
  [
    "festa|praia|ilha|mar |verao|fogos",
    "festival de verão",
    "Praia das Conchas",
    "b3",
    "achar um lugar pra ver os fogos",
    "viagens",
  ],
  [
    "caridade|voluntari|doacao|abraco",
    "mutirão solidário",
    "Praça das Flores",
    "e3",
    "separar os agasalhos e montar as cestas",
    "voluntariado",
  ],
  [
    "politic|partido|eleicao|debate",
    "debate da cidade",
    "Auditório da praça",
    "e0",
    "preparar perguntas sobre o bairro",
    "política local",
  ],
  [
    "cidade|rooftop|amigos|balada|danca",
    "encontro no terraço",
    "Cobertura 17",
    "e0",
    "montar uma playlist pro pôr do sol",
    "vida noturna",
  ],
];
const match = (s: string) => topics.find((t) => new RegExp(t[0]).test(norm(s)));
function spin(g: Game, text: string, reason: string, phase = "", guest = ""): Scene {
  const opt = match(text) || match(g.lore) || pick(topics);
  const [, theme, place, img, goal] = opt;
  const part =
    phase ||
    pick([
      "Antes do",
      "Bastidores do",
      "Depois do",
      "Noite do",
      "Esquenta do",
      "Reencontro depois do",
      "Preparativos do",
    ]);
  const next = part.includes("epois");
  const pool = Object.keys(g.people).filter(
    (k) => !g.people[k].human && !g.people[k].page && !g.ban.includes(k),
  );
  const actor = pool.includes(guest)
    ? guest
    : pick(g.cast.filter((k) => pool.includes(k))) || pick(pool);
  const second = pick(pool.filter((k) => k !== actor)),
    guests = [actor, second, pick(pool.filter((k) => k !== actor && k !== second))];
  const action = next ? "rever as fotos e decidir se a gente repete a dose" : goal;
  const twist = pick([
    "Sobrou um ingresso com um nome riscado.",
    "Uma pessoa que ninguém esperava acaba de chegar.",
    "Alguém largou um bilhete na sua bolsa.",
    "O grupo se separou na entrada.",
    "Faltam dez minutos e uma pessoa ainda não apareceu.",
    "Começou a chover e só temos um guarda-chuva.",
    "Alguém postou uma foto de vocês antes da hora.",
  ]);
  const title = part + " " + theme;
  return {
    id: uid(),
    title,
    place,
    photo: pic(img),
    guests,
    reason,
    topic: theme,
    setting: [cut(g.lore.split(/[.!?\n]/)[0], 110), "O plano da turma é " + action + ".", twist]
      .filter(Boolean)
      .join(" "),
    open: "*Faço sinal pra você se aproximar.* A gente ainda vai " + action + ", né? " + twist,
    choices: ["*Chego mais perto*", "Me conta o que aconteceu.", "Bora, eu topo!"],
    prompts: [
      "*Te olho de lado.* E agora, qual é o plano?",
      "*Dou risada.* Você sempre tem essas ideias?",
      "*Pego o celular.* Quer que eu avise o resto da turma?",
    ],
    moment: "nosso encontro em " + place,
    ending: "Quando a gente repete?",
  };
}
function note(u: Personal, by: string, what: string, post?: string, event?: string) {
  u.notes.unshift({ by, what, post, event, time: Date.now() });
  if (u.notes.length > 150) u.notes.pop();
}
function message(u: Personal, by: string, text: string, extra: Partial<Msg> = {}) {
  (u.dms[by] ??= []).push({ id: uid(), by, text, time: Date.now(), ...extra });
  set(u.unread, by);
}
function comment(by: string, text: string, sticker?: string) {
  return { by, text, sticker, id: uid() };
}
function post(
  g: Game,
  by: string,
  caption: string,
  pulse = true,
  photo = "",
  fields: Partial<Post> = {},
) {
  const p: Post = {
    by,
    caption,
    pulse,
    photos: photo ? [photo] : [],
    id: uid(),
    time: Date.now(),
    location: "",
    likes: Math.floor(Math.random() * 123) + 8,
    comments: [],
    ...fields,
  };
  g.posts.unshift(p);
  return p;
}
function plan(
  g: Game,
  pid: string,
  text: string,
  reason: string,
  phase = "",
  guest = "",
  hidden = false,
) {
  const s = spin(g, text, reason, phase, guest),
    u = g.heroes[pid],
    by = s.guests[0],
    a = hidden ? u.plans : g.plans;
  a.unshift(s);
  if (a.length > 12) a.pop();
  const goal = s.setting.split("O plano da turma é ").pop()?.split(".")[0];
  const line =
    pick([
      "Quem topa " + goal + " comigo?",
      "Alguém livre pra " + goal + "?",
      "Bora " + goal + "? Preciso de companhia.",
    ]) +
    " É pro " +
    s.topic +
    ". 📍" +
    s.place;
  if (!hidden)
    post(g, by, line, true, "", {
      plan: s.id,
      comments: [comment(s.guests[1], "eu vou! bora chegar antes pra tirar foto?")],
    });
  message(u, by, line);
  note(u, by, "te chamou para " + s.title + ".", undefined, s.id);
  return s;
}
function personal(w: World, cast: string[], old = false): Personal {
  const dms = old
    ? w.dms
    : Object.fromEntries(Object.entries(w.dms).filter(([id]) => cast.includes(id)));
  return {
    dms,
    following: old ? w.following : [...cast],
    notes: old ? w.notes : [],
    postMode: w.postMode,
    muted: w.muted,
    unread: old ? w.unread : Object.keys(dms).slice(0, 2),
    fans: old ? ["maya", "noah"] : [],
    close: [],
    pending: [],
    blocked: [],
    bonds: {},
    affects: true,
    pins: [],
    likes: [],
    saved: [],
    seen: [],
    awards: [],
    plans: [],
    strikes: 0,
    deals: 0,
    last: Date.now(),
  };
}
function person(g: Game, b: any, except = ""): Person {
  const name = str(b.name, 32),
    handle = str(b.handle, 26).toLowerCase().replace(/^@/, "");
  must(
    name && /^[a-z0-9_][a-z0-9_.]{1,25}$/.test(handle),
    "Escolha nome e @usuário com ao menos duas letras ou números.",
  );
  must(
    !Object.entries(g.people).some(([k, p]) => k !== except && p.handle.toLowerCase() === handle),
    "Este @usuário já existe no save.",
  );
  return {
    name,
    handle,
    bio: str(b.bio, 200),
    photo: b.photo || pic("a0"),
    followers: 0,
    human: true,
    voice: "",
  };
}
export function create(g: Game, pid: string, b: any) {
  g.people[pid] = person(g, b);
  const u = (g.heroes[pid] = personal(seed(), g.cast));
  for (const a of Object.values(u.dms)) for (const m of a) m.id = uid();
  if (g.plans[0])
    note(u, g.plans[0].guests[0], "te chamou para " + g.plans[0].title + ".", undefined, g.plans[0].id);
}
const jokes = [
  [
    "hoje vi meu primo e fiz ele me comer. no xadrez, gente. perdi a última torre",
    "ai tudo, delícia. xeque-mate no almoço de família",
    "n0",
  ],
  [
    "meu ex falou que eu nunca vou achar ninguém igual a ele. porra, esse é o plano",
    "amg isso é uma ameaça ou uma promessa?",
    "n3",
  ],
  [
    "meu salário passa na minha conta igual meu pai na minha vida. só de visita",
    "KKKKKK cadê o aviso de gatilho financeiro",
    "n4",
  ],
  [
    "o bonito quer exclusividade e nem o desodorante dele é de uso diário",
    "ai divo que fase insalubre",
    "n1",
  ],
  [
    "ele disse ‘vem deitar comigo’. fui. tinha um boleto no outro travesseiro",
    "pqp que ménage caro",
    "n8",
  ],
];
function meme(g: Game, i: number) {
  const [a, b, s] = jokes[i % jokes.length],
    sticker = pic(s);
  post(g, pick(["surtos", "notas", "veneno"]), a, true, "", {
    sticker,
    comments: [
      comment(pick(["bella", "maya", "yumi"]), b, sticker),
      comment("leo", "mds KKKKKK", sticker),
    ],
  });
}
export function init(pid: string, b: any, old?: World) {
  const w = old || seed(),
    { me, ...people } = w.people;
  const cast = arr(b.cast)
    .filter((k) => Object.hasOwn(people, k))
    .slice(0, 15);
  const g: Game = {
    people,
    cast: cast.length ? cast : ["kai", "luna", "bella", "noah", "yumi", "leo"],
    lore: str(b.lore, 4000),
    heroes: {},
    rooms: [],
    posts: w.posts,
    stories: w.stories,
    plans: [],
    media: {},
    turn: 0,
    ban: [],
    questions: [],
  };
  pages.forEach(([k, name, bio], i) => {
    g.people[k] = {
      name,
      handle: k + ".ofc",
      photo: "/img/page" + i + ".svg",
      voice: bio,
      bio,
      followers: 13400 + i * 765,
      verified: k !== "lances" && k !== "hate",
      page: true,
      banner: pic(["b0", "b3", "b2", "horizon"][i % 4]),
    };
  });
  g.people[pid] = old ? { ...me, human: true } : person(g, b);
  const u = (g.heroes[pid] = personal(w, g.cast, !!old));
  const id = (k: string) => (k === "me" ? pid : k);
  const migrate = (m: Msg) => {
    m.by = id(m.by);
    m.id = uid();
    if (m.pin) u.pins.push(m.id);
    return m;
  };
  for (const list of Object.values(u.dms)) list.forEach(migrate);
  g.rooms = w.rooms.map((r) => ({ ...r, chat: r.chat.map(migrate), members: [pid], creator: pid }));
  for (const p of g.posts) {
    p.by = id(p.by);
    if (p.liked) u.likes.push(p.id);
    if (p.saved) u.saved.push(p.id);
    for (const c of p.comments) {
      c.id = uid();
      c.by = id(c.by);
      if (c.liked) u.likes.push(c.id);
    }
  }
  for (const s of g.stories) {
    s.by = id(s.by);
    if (s.seen) u.seen.push(s.by + s.time);
  }
  post(
    g,
    "veneno",
    "O casal que jurou que era ‘só amizade’ já divide uma playlist e uma planta. A planta foi a última a saber.",
  );
  post(g, "gg", "Se a partida era amistosa por que eu tô suando e com uma amizade a menos?");
  post(g, "lovers", "Luna tirou 200 fotos pra postar 3. eu faria um álbum com as outras 197, fds.");
  post(
    g,
    "praca",
    "No debate de hoje, quem vocês seguem do Partido Maré e da Frente Aurora? Os dois partidos são daqui da cidade.",
  );
  post(
    g,
    "rede",
    "Sábado tem mutirão de agasalhos na praça. Quem ajuda a separar os casacos?",
    false,
    pic("p5"),
  );
  meme(g, 0);
  meme(g, 2);
  const s = plan(
    g,
    pid,
    g.lore || "cosplay",
    g.lore ? "Inspirado na lore" : "Convite da turma",
    "Antes do",
  );
  if (!old) {
    post(
      g,
      "radar",
      "Só pra decidir o horário de “" + s.title + "” já criaram três grupos. A democracia respira.",
      false,
      s.photo,
      { plan: s.id },
    );
    const i = g.posts.findIndex((p) => p.by === "luna");
    if (i >= 0) g.posts.unshift(...g.posts.splice(i, 1));
  }
  return g;
}
export function visible(g: Game, k: string, p: { by: string; audience?: Audience; tagged?: string[] }) {
  if (p.by === k) return true;
  if (p.tagged?.some((i) => i !== k && g.people[i]?.private && !g.heroes[i].fans.includes(k)))
    return false;
  const u = g.heroes[p.by];
  if (!u) return true;
  if (p.audience === "only" || (p.audience === "close" && !u.close.includes(k))) return false;
  return !(g.people[p.by].private || p.audience === "followers") || u.fans.includes(k);
}
export function view(g: Game, pid: string, saveTitle = ""): View {
  const u = g.heroes[pid],
    id = (k: string) => (k === pid ? "me" : k);
  const people = Object.fromEntries(
    Object.entries(g.people).map(([k, p]) => [
      id(k),
      {
        ...p,
        blog: visible(g, pid, { by: k }) ? p.blog : undefined,
        highlights: p.highlights?.filter((h) => visible(g, pid, { by: k, audience: h.audience })),
      },
    ]),
  );
  const posts = g.posts
    .filter((p) => visible(g, pid, p))
    .map((p) => ({
      ...p,
      tagged: p.tagged?.map(id),
      by: id(p.by),
      likes:
        p.likes +
        Object.entries(g.heroes).filter(([k, a]) => k !== pid && a.likes.includes(p.id)).length,
      liked: u.likes.includes(p.id),
      saved: u.saved.includes(p.id),
      earned: p.by === pid ? p.earned : undefined,
      comments: p.comments.map((c) => ({ ...c, by: id(c.by), liked: u.likes.includes(c.id || "") })),
    }));
  const stories = g.stories
    .filter((s) => visible(g, pid, s) && (!g.heroes[s.by] || s.time + 86400000 > Date.now()))
    .map((s) => ({
      ...s,
      by: id(s.by),
      seen: u.seen.includes(s.by + s.time),
      liked: u.likes.includes(s.by + s.time),
      reactions: s.by === pid ? s.reactions : undefined,
    }));
  const convert = (m: Msg) => ({ ...m, by: id(m.by), pin: u.pins.includes(m.id || "") });
  const dms = Object.fromEntries(Object.entries(u.dms).map(([k, a]) => [k, a.map(convert)]));
  const rooms = g.rooms
    .filter((r) => r.members.includes(pid))
    .map(({ members, creator, ...r }) => ({
      ...r,
      leader: pid === creator,
      people: [...r.people, ...members.filter((k) => k !== pid)],
      chat: r.chat.map(convert),
    }));
  return {
    ...u,
    dms,
    people,
    rooms,
    stories,
    posts,
    notes: u.notes.map((n) => ({ ...n, by: id(n.by) })),
    plans: [...u.plans, ...g.plans],
    lore: g.lore,
    cast: g.cast,
    latest: Date.now(),
    requested: Object.keys(g.heroes).filter((k) => g.heroes[k].pending.includes(pid)),
    saveTitle,
    ban: g.ban,
  };
}

function request(g: Game, pid: string) {
  const u = g.heroes[pid];
  for (const k of unique([...g.cast, ...Object.keys(g.people)])
    .filter(
      (k) =>
        !g.people[k].human &&
        !g.people[k].page &&
        !u.fans.includes(k) &&
        !u.pending.includes(k) &&
        !u.blocked.includes(k) &&
        !g.ban.includes(k),
    )
    .slice(0, u.pending.length ? 1 : 3)) {
    set(u.pending, k);
    note(u, k, "pediu para seguir você.");
  }
}
function bond(g: Game, pid: string, k: string, op: string, amount: number) {
  const u = g.heroes[pid];
  if (!u.affects || g.people[k]?.human || g.people[k]?.page || !amount || u.awards.includes(op)) return;
  set(u.awards, op);
  const n = u.bonds[k] || 0;
  u.bonds[k] = Math.min(100, Math.max(-50, n + amount));
  if (n < 4 && u.bonds[k] >= 4) plan(g, pid, g.lore, "Afinidade com " + first(g.people[k]), "", k, true);
  return "Afinidade com " + first(g.people[k]) + " " + (amount > 0 ? "+" : "") + amount;
}
function offer(g: Game, pid: string, kind: Deal["kind"]) {
  const u = g.heroes[pid],
    by = kind === "brand" ? "studio" : kind === "scam" ? "lances" : "press";
  const text =
    kind === "brand"
      ? "Oi! A gente quer seu jeito de contar histórias na campanha do Estúdio Rosé. Topa uma publicação em parceria?"
      : kind === "scam"
        ? "Última vaga pra uma publi milionária! A gente precisa do seu código de acesso em cinco minutos."
        : "Uma foto de bastidor mostra a localização da sua casa no reflexo. Você quer tirar esse detalhe antes de liberar o material?";
  message(u, by, text, { deal: { kind } });
  note(u, by, "mandou uma proposta na sua caixa de mensagens.");
}
function growth(g: Game, pid: string, text: string, base: number) {
  const u = g.heroes[pid],
    me = g.people[pid];
  if (me.private) {
    request(g, pid);
    return 0;
  }
  const n = Math.round(base * (me.verified ? 1.2 : 1));
  if (!n) return 0;
  const already = me.verified;
  me.followers += n;
  const niche =
    (match(text) || match(me.bio + " " + (me.blog?.likes || "")))?.[5] ||
    me.niche ||
    match(g.lore)?.[5] ||
    "lifestyle";
  me.niche = niche;
  const k = uid(),
    serial = Object.keys(g.people).length,
    number = serial % 9;
  const star = me.followers >= 250000 || serial % 4 === 0;
  const name =
    ["Sol", "Bento", "Liz", "Jin", "Isa", "Caio", "Aki", "Allan", "Malu"][number] +
    " " +
    pick([
      "Nunes",
      "Choi",
      "Lee",
      "Campos",
      "Melo",
      "Sá",
      "Kim",
      "Félix",
      "Vale",
      "Tanaka",
      "Dias",
      "Tavares",
      "Moon",
      "Costa",
    ]);
  const bio =
    (star
      ? niche === "streaming"
        ? "Streamer de variedades"
        : "Criador de conteúdo"
      : "Fã de " + niche) +
    " • " +
    niche +
    " • " +
    pick([
      "caos e café",
      "sempre online",
      "sem filtro",
      "eu vim pelo drama",
      "postando meus bastidores",
    ]);
  g.people[k] = {
    name,
    handle: norm(name).replace(" ", ".") + k.slice(0, 5),
    bio,
    photo: pic("n" + number),
    banner: pic("b" + (serial % 4)),
    followers: star ? million + serial * 7433 : 100 + serial,
    verified: star,
    voice: bio + ". Fala com gírias, faz piadas e quer conhecer gente de " + niche,
    niche,
  };
  set(u.fans, k);
  note(u, k, "e mais " + (n - 1).toLocaleString("pt-BR") + " perfis começaram a seguir você.");
  if (!already && me.followers >= million) {
    me.verified = true;
    me.color = "#ef3380";
    note(u, "press", "confirmou seu verificado! Abra o painel no seu perfil.");
    offer(g, pid, "brand");
    offer(g, pid, "scam");
    offer(g, pid, "leak");
  }
  if (me.verified) {
    if (already && serial % 3 === 0) offer(g, pid, pick(["brand", "scam", "leak"]));
    const tag = "@" + me.handle;
    const latest = g.posts.find((p) => p.by === pid && p.photos.length && p.audience === "save");
    const page = post(
      g,
      "cortes",
      pick([
        "EDIT ✧ " +
          tag +
          " em sua era de " +
          niche +
          ". quem viu desde o começo sabe o que esse momento significa.",
        tag + " entrou pros assuntos mais comentados de " + niche + " hoje. Um edit pra comemorar!",
        "Do primeiro post ao milhão. Os fãs de " + tag + " pediram e a gente fez esse edit.",
      ]),
      false,
      latest?.photos[0] || me.photo,
      { tagged: [pid], edit: me.handle },
    );
    page.comments.push(comment("clube", "meu fav no topo, como tem que ser 💋"));
    note(u, "cortes", "fez um edit seu.", page.id);
    if (already && serial % 2 === 1) {
      post(
        g,
        "clube",
        "compilado de momentos de " + tag + " que curaram minha semana. cadê o resto do fandom?",
        true,
        "",
        { tagged: [pid], comments: [comment("bella", "amg o último me destruiu 😭")] },
      );
      return n;
    }
    const war = post(
      g,
      "clube",
      tag +
        " passou de " +
        me.followers.toLocaleString("pt-BR") +
        " seguidores. cadê quem disse que era só hype? 👀",
      true,
      "",
      { tagged: [pid], war: 1, rival: "hate" },
    );
    war.comments = [
      comment("hate", "até um cone com wi-fi entrega mais. fãs de merda, vão arrumar o que fazer."),
      comment("clube", "vai se foder, fiscal de talento. teu fav não lota nem o elevador."),
    ];
    if (g.ban.includes("hate")) {
      war.comments = [comment("clube", "agora sim, paz no fandom!")];
      delete war.war;
    }
    note(u, "clube", "marcou você nos Flashes.", war.id);
  }
  return n;
}
function questions(g: Game, pid: string) {
  const q = post(
    g,
    "praca",
    "@" +
      g.people[pid].handle +
      " quem você segue do Partido Maré ou da Frente Aurora? Vale dizer que não acompanha nenhum.",
    true,
    "",
    { tagged: [pid] },
  );
  g.questions.push({ pid, post: q.id, time: Date.now() });
  note(g.heroes[pid], "praca", "te fez uma pergunta sobre a política do save.", q.id);
}
function ambient(g: Game) {
  const pages: Record<string, string[]> = {
    rede: [
      "Sábado vai ter leitura pras crianças na praça. Quem empresta um livro?",
      "Conseguimos separar 124 casacos. Faltam só duas mãos pra levar as caixas. Quem vem?",
      "A gente precisa de voluntários no café solidário. Bora fazer um turno com a turma?",
    ],
    gg: [
      "desinstalei o jogo pra cuidar da saúde mental. reinstalando aqui, faltam 7 min.",
      "hoje tem live dos devs! se anunciarem outra skin antes de arrumar o servidor eu surto.",
      "mds NÃO DÁ pra jogar ranqueada em paz nesse jogo",
    ],
    lovers: [
      "Luna aparece 2 segundos no fundo de uma live e eu já tenho 16 prints. bom dia.",
      "vou fazer um edit da Luna com essa música, aceito sugestões de cenas",
      "a diva postou foto no café, acabou meu expediente",
    ],
    notas: [
      "sabe o que ia cair bem agora? a internet de umas cinco pessoas.",
      "queria ter duas vidas pra poder dormir uma inteira.",
      "o grupo tá quieto demais. já fizeram merda né kkk",
    ],
  };
  const page = pick(Object.keys(pages));
  const t = pick(pages[page]);
  post(g, page, t, true, "", {
    comments: [
      comment(
        pick(["yumi", "noah", "bella"]),
        page === "rede" ? "eu ajudo! me chama no grupo" : "KKKKKK eu tava pensando nisso agora",
      ),
    ],
  });
}
export function tick(g: Game, pid: string, now = Date.now()) {
  let changed = false;
  const u = g.heroes[pid];
  if (now - u.last >= 1200000) {
    u.last = now;
    changed = true;
    if (Math.random() < 0.48) meme(g, Math.floor(Math.random() * jokes.length));
    else ambient(g);
    if (Math.random() < 0.38) plan(g, pid, g.lore, "Novo convite");
  }
  g.questions = g.questions.filter((q) => {
    if (q.pid !== pid || now - q.time < 600000) return true;
    const p = g.posts.find((p) => p.id === q.post);
    if (p && !p.comments.some((c) => c.by === pid) && !g.people[pid].private) {
      p.comments.unshift(
        comment("radar", "eita, o silêncio… vai deixar a pergunta no vácuo mesmo?"),
        comment("maya", "gente, às vezes a pessoa só não quer falar de política kkk"),
      );
      note(g.heroes[pid], "radar", "perguntou por que você não respondeu.", p.id);
    }
    changed = true;
    return false;
  });
  return changed;
}
function buzz(g: Game, pid: string, p: Post) {
  const u = g.heroes[pid],
    me = g.people[pid],
    open = !me.private && p.audience === "save";
  if (p.audience === "only") return "Publicado só para você.";
  const gain = open
    ? growth(
        g,
        pid,
        p.caption,
        Math.min(
          180000,
          Math.floor(
            900 +
              me.followers * 0.36 +
              Math.random() * 1750 +
              p.photos.length * 700 +
              (p.priority ? 6000 : 0),
          ),
        ),
      )
    : 0;
  if (me.private) request(g, pid);
  const pool = unique([...u.fans, ...g.cast, ...Object.keys(g.people)]).filter(
    (k) => !g.people[k].human && !g.people[k].page && !g.ban.includes(k) && visible(g, k, p),
  );
  const lines: Record<string, string> = {
    streaming: "amg bora fazer uma live em dupla? meu chat ia surtar",
    cosplay: "me chama pra dupla! eu levo a peruca e a coragem",
    gastronomia: "pfvr me leva pra comer aí tbm",
    música: "manda o link da playlist, nunca te pedi nada",
  };
  p.likes = open ? Math.floor(gain * 0.7) : pool.length;
  p.earned = gain;
  pool.slice(0, 2).forEach((k, i) => {
    p.comments.push(
      comment(
        k,
        (!i && lines[me.niche || ""]) ||
          pick([
            "vc sabe q arrasou né?",
            "foi só eu piscar e perdi os bastidores, aff",
            "o algoritmo me trouxe e eu vou ficar",
            "KKKKKK eu preciso de contexto",
            "mds amei, faz de novo",
          ]),
      ),
    );
    note(u, k, "comentou no seu post.", p.id);
  });
  if (open) {
    const tag = "@" + me.handle;
    if (match(p.caption) || g.turn % 3 === 0)
      plan(g, pid, p.caption, "Depois do post de " + first(me), "Antes do", u.fans[0]);
    post(
      g,
      pick(["veneno", "radar"]),
      tag +
        " " +
        (p.caption ? "postou “" + cut(p.caption, 59) + "”." : "postou uma foto.") +
        " " +
        pick([
          "O comitê que jura não se importar já convocou uma reunião de emergência.",
          "O fandom fez uma tese em 8 minutos. O TCC continua na introdução.",
          "Duas certezas na vida. A morte e o print antes de apagar.",
        ]),
      true,
      "",
      { tagged: [pid] },
    );
    if (g.posts.filter((x) => x.by === pid && x.audience === "save").length % 5 === 0) questions(g, pid);
    if (u.fans[0])
      post(
        g,
        u.fans[0],
        me.niche === "streaming"
          ? "bora de live hoje? @" + me.handle + " cola no lobby mais tarde!"
          : "cheguei pela bolha de " + me.niche + " e já sei de toda a fofoca kkkkk",
      );
  }
  return gain
    ? "Publicado! +" +
        gain.toLocaleString("pt-BR") +
        " seguidores" +
        (me.verified ? " · Verificado ✦" : "")
    : "Publicado para o público escolhido.";
}
function eventPost(g: Game, pid: string, r: Club, actor: string) {
  if (r.group || r.mode === "never" || r.post || !r.people.length) return;
  const author = r.chat.find((m) => r.members.includes(m.by))?.by;
  if (!author) return;
  const w = view(g, author),
    ev = w.rooms.find((x) => x.id === r.id)!;
  const p = makeEventPost(w, ev, actor, Date.now());
  p.tagged = [...r.members];
  p.comments = p.comments
    .filter((c) => g.people[c.by] && !g.people[c.by].human && visible(g, c.by, p))
    .map((c) => ({ ...c, id: uid() }));
  if (r.rp) {
    p.pulse = true;
    p.photos = [];
    p.caption =
      "aquela conversa com @" +
      g.people[author].handle +
      " em “" +
      r.scene.title +
      "” ainda tá na minha cabeça. " +
      (r.scene.topic
        ? "nunca mais vou olhar pra " + r.scene.topic + " do mesmo jeito."
        : "tem dias que mudam tudo.");
  }
  g.posts.unshift(p);
  r.post = p.id;
  r.chat.push({
    id: uid(),
    by: "system",
    text: first(g.people[actor]) + " publicou sobre a cena",
    time: Date.now(),
    post: p.id,
  });
  for (const k of r.members)
    if (visible(g, k, p)) note(g.heroes[k], actor, "marcou você em " + r.scene.title + ".", p.id);
  if (!r.members.some((k) => g.people[k].private)) {
    const other = g.cast.find((k) => k !== actor);
    if (other) {
      p.comments.push(
        comment(other, "pera aí, vcs se viram e ninguém me contou?"),
        comment(actor, "eu conto no próximo rolê kkk"),
      );
      message(
        g.heroes[author],
        other,
        first(g.people[actor]) + " me falou de “" + r.scene.title + "”. E aí, como foi?",
      );
    }
    if (g.people[author].verified)
      post(
        g,
        "veneno",
        "FLAGRANTE • @" +
          g.people[author].handle +
          " em “" +
          r.scene.title +
          "”. A assessoria vai precisar de café.",
        true,
        "",
        { tagged: [...r.members] },
      );
  }
}
export function apply(g: Game, pid: string, op: string, b: any, host = false): Partial<Result> {
  const me = g.people[pid],
    u = g.heroes[pid],
    id = str(b.id, 90),
    time = Date.now(),
    text = str(b.text, 1500);
  tick(g, pid, time);
  const valid = (k: string) => k !== pid && Object.hasOwn(g.people, k) && !g.ban.includes(k);
  const guests = arr(b.guests).filter(valid).slice(0, 24);
  const audience: Audience = ["close", "followers", "only"].includes(b.audience)
    ? b.audience
    : me.private
      ? "followers"
      : "save";
  const check = () => {
    if (audience === "close")
      must(
        u.close.some((k) => !me.private || u.fans.includes(k)),
        "Adicione um amigo autorizado à lista.",
      );
  };
  const r = g.rooms.find((r) => r.id === id && r.members.includes(pid)),
    p = g.posts.find((p) => p.id === id && visible(g, pid, p));
  const out: Partial<Result> = {};
  const mood = /odeio|idiota|chato|ridicul|detesto|horrivel|porcaria|foder/.test(norm(text))
    ? -3
    : /amei|lind|perfeit|incrivel|adoro|amo|saudade|💕|❤/.test(norm(text))
      ? 3
      : text.length > 6
        ? 1
        : 0;
  function affect(k: string, key: string, n: number) {
    out.msg = bond(g, pid, k, key, n) || out.msg;
  }
  switch (op) {
    case "tick":
      break;
    case "lore":
      must(host);
      g.lore = str(b.lore, 4000);
      break;
    case "profile":
      Object.assign(me, { ...person(g, b, pid), followers: me.followers });
      break;
    case "bot": {
      const key = uid();
      g.people[key] = {
        ...person(g, b),
        human: false,
        voice: str(b.voice, 600),
        online: true,
        followers: 1,
      };
      set(g.cast, key);
      set(u.following, key);
      out.id = key;
      break;
    }
    case "design": {
      me.banner = b.photo;
      if (me.verified) {
        if (/^#[0-9a-f]{6}$/i.test(b.color)) me.color = b.color;
        if (/^#[0-9a-f]{6}$/i.test(b.bg)) me.bg = b.bg;
      }
      break;
    }
    case "blog":
      must(me.verified);
      me.blog = {
        favorite: str(b.favorite, 80),
        likes: str(b.likes, 400),
        story: str(b.story, 4000),
        photos: arr(b.photos).slice(0, 6),
        video: b.video || "",
      };
      break;
    case "highlight": {
      me.highlights ??= [];
      if (b.remove) {
        must(Number.isInteger(b.index) && b.index >= 0);
        me.highlights.splice(b.index, 1);
        break;
      }
      must(b.photo && str(b.title, 25));
      check();
      me.highlights.unshift({ title: str(b.title, 25), photo: b.photo, audience });
      break;
    }
    case "deal": {
      const d = u.dms[id]?.find((m) => m.id === b.mid)?.deal;
      must(me.verified && d && !d.status);
      if (!b.accept)
        d.status = d.kind === "brand" ? "Proposta recusada" : "Risco evitado. Nada foi exposto.";
      else if (d.kind === "brand") {
        const n = growth(g, pid, me.niche || "", 18000);
        u.deals++;
        d.status = "Parceria fechada! +" + n.toLocaleString("pt-BR") + " seguidores.";
        if (!me.private)
          post(
            g,
            "studio",
            "Nossa nova campanha com @" + me.handle + " acaba de sair! #publi",
            false,
            me.photo,
            { tagged: [pid] },
          );
      } else {
        u.strikes++;
        const count = Math.min(4500, me.followers);
        me.followers -= count;
        d.status =
          (d.kind === "scam" ? "A proposta era um golpe." : "A localização fictícia vazou.") +
          " −" +
          count +
          " seguidores. Nenhum dado real foi usado.";
        note(u, "press", d.status);
      }
      out.msg = d.status;
      break;
    }
    case "privacy": {
      if (typeof b.private === "boolean") {
        me.private = b.private;
        if (me.private) request(g, pid);
        else {
          for (const k of u.pending) {
            if (!u.fans.includes(k)) {
              set(u.fans, k);
              me.followers++;
              if (g.heroes[k]) set(g.heroes[k].following, pid);
            }
          }
          u.pending = [];
        }
      }
      if (Array.isArray(b.close)) u.close = arr(b.close).filter(valid);
      if (typeof b.affects === "boolean") u.affects = b.affects;
      if (b.mode) u.postMode = mode(b.mode);
      break;
    }
    case "request": {
      must(valid(id));
      if (b.remove) {
        must(u.fans.includes(id));
        set(u.fans, id, false);
        set(u.close, id, false);
        me.followers = Math.max(0, me.followers - 1);
        if (g.heroes[id]) set(g.heroes[id].following, pid, false);
      } else {
        must(u.pending.includes(id));
        set(u.pending, id, false);
        if (b.accept) {
          set(u.fans, id);
          me.followers++;
          if (g.heroes[id]) set(g.heroes[id].following, pid);
          note(u, id, "agora segue você.");
        } else set(u.blocked, id);
      }
      break;
    }
    case "follow": {
      must(valid(id));
      const h = g.heroes[id];
      if (h?.pending.includes(pid)) {
        set(h.pending, pid, false);
        break;
      }
      const on = !u.following.includes(id);
      if (on && h && g.people[id].private) {
        set(h.pending, pid);
        note(h, pid, "pediu para te seguir.");
        out.msg = "Solicitação enviada";
        break;
      }
      set(u.following, id, on);
      g.people[id].followers = Math.max(0, g.people[id].followers + (on ? 1 : -1));
      if (h) {
        set(h.fans, pid, on);
        if (on) note(h, pid, "começou a seguir você.");
      }
      break;
    }
    case "notes":
      u.notes.forEach((n) => (n.read = true));
      break;
    case "publish": {
      const photos = arr(b.photos).slice(0, b.pulse ? 1 : 5),
        caption = str(b.caption, b.pulse ? 280 : 1600);
      must(photos.length || caption);
      check();
      g.turn++;
      const item: Post = {
        by: pid,
        id: uid(),
        time,
        caption,
        photos,
        audience,
        pulse: !!b.pulse,
        priority: !!b.priority && me.verified,
        location: str(b.location, 65),
        likes: 0,
        comments: [],
      };
      out.msg = buzz(g, pid, item);
      out.id = item.id;
      if (g.turn % 2 === 0) meme(g, g.turn);
      if (g.turn % 3 === 0) ambient(g);
      g.posts.unshift(item);
      break;
    }
    case "story": {
      must(b.photo);
      check();
      const s: Story = { by: pid, time, photo: b.photo, text: str(text, 140), audience, reactions: [] };
      g.stories = [s, ...g.stories.filter((x) => x.by !== pid)];
      const k = pick(
        Object.keys(g.people).filter(
          (x) => !g.people[x].human && !g.people[x].page && !g.ban.includes(x) && visible(g, x, s),
        ),
      );
      if (k) {
        s.reactions = [k];
        note(u, k, "curtiu seu story.");
        if (s.text || audience === "close")
          message(
            u,
            k,
            audience === "close"
              ? "nos melhores amigos?? agora me senti importante 🥹"
              : "amei o story, quero os bastidores kkk",
            { story: b.photo },
          );
      }
      out.msg = "Story publicado por 24 horas";
      break;
    }
    case "removeStory":
      g.stories = g.stories.filter((s) => s.by !== pid);
      break;
    case "readStory":
    case "heartStory": {
      const s = g.stories.find(
        (x) => x.by === id && visible(g, pid, x) && (!g.heroes[id] || x.time + 86400000 > time),
      );
      must(s && valid(id));
      const key = id + s.time;
      set(u.seen, key);
      if (op === "heartStory") {
        const on = !u.likes.includes(key);
        set(u.likes, key, on);
        s.reactions ??= [];
        set(s.reactions, pid, on);
        if (on) {
          affect(id, "story" + key, 1);
          if (g.heroes[id]) note(g.heroes[id], pid, "curtiu seu story.");
        }
      }
      break;
    }
    case "mark":
    case "delete":
    case "heart":
    case "heartReply":
    case "reply":
    case "war": {
      must(p, "Publicação indisponível.");
      const h = g.heroes[p.by];
      if (op === "mark") {
        set(u.saved, id, !u.saved.includes(id));
        break;
      }
      if (op === "delete") {
        if (p.by === pid) g.posts = g.posts.filter((x) => x.id !== id);
        else set(u.muted, id);
        break;
      }
      if (op === "heart") {
        const on = !!b.force || !u.likes.includes(id);
        if (on === u.likes.includes(id)) break;
        set(u.likes, id, on);
        if (on) {
          affect(p.by, "heart" + id, 1);
          if (h && p.by !== pid) note(h, pid, "curtiu seu post.", id);
        }
        break;
      }
      if (op === "heartReply") {
        const c = p.comments.find((c) => c.id === b.who);
        must(c?.id);
        set(u.likes, c.id, !u.likes.includes(c.id));
        break;
      }
      if (op === "war") {
        must(p.war && p.war < 4 && p.tagged?.includes(pid) && p.rival === "hate");
        if (!b.escalate) {
          p.war = 4;
          p.comments.unshift(
            comment("clube", "o fav pediu paz. baixando as armas e silenciando a thread."),
          );
        } else if (p.war === 1) {
          p.war = 2;
          p.comments.unshift(
            comment("clube", "pqp, que inferno. mutirão do fandom pra pedir revisão dessa conta!"),
            comment("hate", "vão escutar aquele álbum de merda do seu fav e me esquecer."),
          );
        } else {
          p.war = 4;
          set(g.ban, "hate");
          p.comments.unshift(
            comment(
              "press",
              "O perfil Sem Filtro foi suspenso neste save após revisão dos ataques repetidos.",
            ),
          );
          note(u, "press", "suspendeu Sem Filtro na simulação.", id);
        }
        break;
      }
      must(text);
      const add = [comment(pid, cut(text, 500))];
      if (h) {
        if (p.by !== pid) note(h, pid, "respondeu ao seu post.", id);
      } else if (!g.ban.includes(p.by)) {
        affect(p.by, "comment" + id, mood);
        const a =
          p.by === "praca"
            ? "resposta anotada, valeu por não deixar a gente no vácuo!"
            : g.people[p.by].page
              ? pick([
                  "a redação agradece sua colaboração. a terapia nem tanto 💋",
                  "amg isso vai render KKKKK",
                  "ai tudo, delícia",
                ])
              : mood < 0
                ? "ei, pegou pesado. o que aconteceu?"
                : pick([
                    "adorei kkkk me conta mais",
                    "mds vc leu minha mente",
                    "da próxima vez vc vem tbm!",
                  ]);
        add.push(comment(p.by, "@" + me.handle + " " + a, p.sticker));
        note(u, p.by, "respondeu ao seu comentário.", id);
        if (match(text) && !me.private) plan(g, pid, text, "Depois de uma resposta", "Antes do", p.by);
      }
      p.comments.unshift(...add);
      break;
    }

    case "draw": {
      const latest = g.posts.find((x) => x.by === pid && x.audience === "save" && !me.private);
      out.id = plan(g, pid, str(b.topic, 100) || latest?.caption || g.lore, "Sorteado neste save").id;
      break;
    }
    case "start": {
      const group = !!b.group,
        rp = !!b.rp;
      must(guests.length >= (group ? 2 : 1), "Escolha participantes.");
      const bots = guests.filter((k) => !g.people[k].human),
        members = [pid, ...guests.filter((k) => g.people[k].human)];
      const chosen = [...scenes, ...g.plans, ...u.plans].find((s) => s.id === id);
      const title = str(b.title, 55),
        setting = str(b.setting, 650),
        place = str(b.place, 55) || title;
      must(chosen || (title && (group || setting)), "Dê um nome à cena e descreva o lugar.");
      const scene: Scene = chosen || {
        id: uid(),
        title,
        place,
        setting: setting || "Conversa em grupo",
        photo: b.photo || pic(rp ? "b2" : "e3"),
        reason: rp ? "Cena livre" : "Personalizado",
        guests,
        open: "*Olho na sua direção.* Que bom que você chegou. O que tá passando pela sua cabeça?",
        choices: ["*Me sento ao seu lado.*", "Queria falar com você…", "*Sorrio de leve.*"],
        prompts: [
          "*Te escuto com atenção.* O que aconteceu depois?",
          "*Chego um pouco mais perto.* Você podia ter me contado antes.",
          "*Deixo o celular de lado.* Tô aqui. Pode falar.",
        ],
        moment: "nossa conversa em " + place,
        ending: "Ainda tô pensando no que aconteceu.",
      };
      const actor = bots[0],
        memory = members.length === 1 && actor ? recall(view(g, pid), actor) : "";
      const chat: Msg[] = [
        {
          by: actor || "system",
          time,
          id: uid(),
          text: actor
            ? group
              ? "oi gente! quem mais vem?"
              : (memory ? "Lembra da última vez? " + memory + "\n" : "") + scene.open
            : first(me) + " iniciou " + title,
        },
      ];
      const club: Club = {
        id: uid(),
        scene,
        people: bots,
        creator: pid,
        members,
        group,
        rp,
        mode: group || !bots.length ? "never" : mode(b.mode),
        chat,
        time,
      };
      g.rooms.unshift(club);
      out.id = club.id;
      for (const k of members.slice(1)) {
        set(g.heroes[k].unread, club.id);
        note(g.heroes[k], pid, "te adicionou a " + scene.title + ".", undefined, club.id);
      }
      if (
        !rp &&
        !group &&
        !chosen &&
        match(title + " " + setting) &&
        club.mode !== "never" &&
        !members.some((k) => g.people[k].private)
      )
        plan(g, pid, title + " " + setting, "Combinando " + title, "Antes do", actor);
      break;
    }
    case "add": {
      must(r && r.creator === pid && !r.ended);
      for (const k of guests) {
        if (r.people.includes(k) || r.members.includes(k)) continue;
        if (g.people[k].human) {
          r.members.push(k);
          set(g.heroes[k].unread, id);
          note(g.heroes[k], pid, "te adicionou a " + r.scene.title + ".", undefined, id);
        } else r.people.push(k);
        r.chat.push({ id: uid(), by: "system", time, text: g.people[k].name + " entrou na conversa." });
      }
      break;
    }
    case "read": {
      must(valid(id) || r);
      set(u.unread, id, false);
      if (!r && !u.dms[id] && !g.people[id].human)
        u.dms[id] = [{ by: id, id: uid(), time, text: welcome(view(g, pid), id) }];
      break;
    }
    case "message": {
      must((valid(id) || r) && !r?.ended);
      const post = g.posts.find((p) => p.id === b.post && visible(g, pid, p));
      if (post) must(!r && visible(g, id, post), "Esse perfil não pode ver o post.");
      const story =
        b.story && !r
          ? g.stories.find(
              (x) => x.by === id && visible(g, pid, x) && (!g.heroes[id] || x.time + 86400000 > time),
            )
          : null;
      if (b.story) must(story);
      must(b.photo || text || post);
      const chat = r ? r.chat : (u.dms[id] ??= []),
        prev = chat.at(-1),
        n = chat.filter((m) => g.people[m.by]?.human).length;
      const msg: Msg = {
        by: pid,
        id: uid(),
        time,
        text,
        photo: b.photo || undefined,
        post: post?.id,
        story: story?.photo,
      };
      chat.push(msg);
      if (r) {
        for (const k of r.members) if (k !== pid) set(g.heroes[k].unread, id);
        if (r.rp && match(text)) r.scene.topic = match(text)?.[5];
      } else if (g.heroes[id]) {
        (g.heroes[id].dms[pid] ??= []).push(msg);
        set(g.heroes[id].unread, pid);
      }
      if (story) affect(id, "replystory" + id + story.time, mood);
      const bots = r?.people.filter((k) => !g.ban.includes(k)) || [];
      const bot = r
        ? bots.find((k) => norm(text).includes("@" + norm(g.people[k].handle))) || bots[n % bots.length]
        : g.people[id].human
          ? undefined
          : id;
      if (bot) {
        out.bot = bot;
        out.ticket = msg.id;
        msg.waiting = bot;
        if (
          prev &&
          prev.by !== "system" &&
          !g.people[prev.by]?.human &&
          time - prev.time >= 900000 &&
          (r || chat.length > 2)
        )
          out.delay = timeGap(time - prev.time);
      }
      break;
    }
    case "answer": {
      if (r?.ended) break;
      const a = r?.chat || u.dms[id],
        m = a?.find((m) => m.id === b.ticket && m.by === pid);
      const by = m?.waiting;
      if (!m || !by || g.people[by].human) break;
      delete m.waiting;
      a.push({ by, time, id: uid(), text: str(text, 1300) || "Me conta mais?" });
      if (r?.mode === "during") eventPost(g, pid, r, by);
      if (!r && !b.read) set(u.unread, id);
      if (r) for (const k of r.members) if (k !== pid) set(g.heroes[k].unread, id);
      break;
    }
    case "pin": {
      const m = (r?.chat || u.dms[id])?.find((m) => m.id === b.mid);
      must(m?.id);
      set(u.pins, m.id, !u.pins.includes(m.id));
      break;
    }
    case "finish":
    case "mode": {
      must(r && !r.ended && !r.group && r.creator === pid);
      r.mode = r.people.length ? mode(b.mode) : "never";
      const actor = [...r.chat].reverse().find((m) => r.people.includes(m.by))?.by || r.people[0];
      if (op === "mode") {
        if (r.mode === "during") eventPost(g, pid, r, actor);
        break;
      }
      r.ended = time;
      const author = r.chat.find((m) => r.members.includes(m.by))?.by;
      if (!author) break;
      eventPost(g, pid, r, actor);
      r.memory = recap(view(g, author).rooms.find((x) => x.id === id)!);
      for (const k of r.members) {
        for (const by of r.people) bond(g, k, by, "room" + id, 3);
        if (actor)
          message(
            g.heroes[k],
            actor,
            (r.rp ? "Ainda tô pensando na nossa conversa. " : "Cheguei em casa e ainda tô sorrindo. ") +
              (r.members.length > 1 ? "Adorei ver a turma em “" + r.scene.title + "”." : r.memory),
          );
      }
      const quiet = r.mode === "never" || r.members.some((k) => g.people[k].private);
      plan(
        g,
        pid,
        r.scene.topic || r.scene.title + " " + r.scene.setting,
        "Continuação · " + r.scene.title,
        "Depois do",
        actor,
        quiet,
      );
      out.msg = "Cena guardada nas memórias";
      break;
    }
    default:
      throw new Rule("Ação desconhecida.");
  }
  for (const k of Object.keys(g.heroes))
    if (g.people[k].followers >= million && !g.people[k].verified) {
      g.people[k].verified = true;
      offer(g, k, "brand");
      offer(g, k, "scam");
      offer(g, k, "leak");
    }
  return out;
}

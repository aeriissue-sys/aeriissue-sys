export type Person = {
  human?: boolean;
  page?: boolean;
  private?: boolean;
  banner?: string;
  color?: string;
  bg?: string;
  highlights?: Highlight[];
  blog?: Blog;
  niche?: string;
  name: string;
  handle: string;
  photo: string;
  bio: string;
  voice: string;
  followers: number;
  verified?: boolean;
  online?: boolean;
};
export type Reply = { id?: string; sticker?: string; by: string; text: string; liked?: boolean };
export type Post = {
  audience?: Audience;
  pulse?: boolean;
  plan?: string;
  tagged?: string[];
  sticker?: string;
  priority?: boolean;
  war?: number;
  rival?: string;
  edit?: string;
  id: string;
  by: string;
  photos: string[];
  caption: string;
  location: string;
  time: number;
  likes: number;
  liked?: boolean;
  saved?: boolean;
  comments: Reply[];
  event?: string;
  earned?: number;
};
export type Msg = {
  id?: string;
  photo?: string;
  waiting?: string;
  deal?: Deal;
  by: string;
  text: string;
  time: number;
  post?: string;
  pin?: boolean;
  story?: string;
};
export type Story = {
  audience?: Audience;
  liked?: boolean;
  reactions?: string[];
  by: string;
  photo: string;
  text: string;
  time: number;
  seen?: boolean;
};
export type Notice = {
  by: string;
  what: string;
  time: number;
  post?: string;
  read?: boolean;
  event?: string;
};
export type Mode = "during" | "after" | "never";
export type Scene = {
  reason?: string;
  topic?: string;
  id: string;
  title: string;
  place: string;
  photo: string;
  setting: string;
  open: string;
  guests: string[];
  choices: string[];
  prompts: string[];
  moment: string;
  ending: string;
};
export type Session = {
  group?: boolean;
  leader?: boolean;
  rp?: boolean;
  id: string;
  scene: Scene;
  people: string[];
  time: number;
  chat: Msg[];
  mode: Mode;
  ended?: number;
  post?: string;
  memory?: string;
};
export type World = {
  people: Record<string, Person>;
  following: string[];
  posts: Post[];
  stories: Story[];
  rooms: Session[];
  dms: Record<string, Msg[]>;
  unread: string[];
  notes: Notice[];
  postMode: Mode;
  muted: string[];
  latest: number;
};
export const pic = (name: string) => "/img/" + name + ".webp";
export const uid = () => crypto.randomUUID();
export const personas = [
  ["me", "Mika Aoki", "mika.aoki", "Entre fotos, músicas e uns capítulos que ainda não escrevi. ♡", ""],
  [
    "kai",
    "Kai Nakamura",
    "kainaka",
    "Guardo em filme as coisas que não sei dizer. 📷",
    "Reservado, sensível e observador. Fotógrafo de rua. Fala pouco e adora provocações sutis.",
  ],
  [
    "bella",
    "Bella Costa",
    "bellacosta",
    "Sol, limão e três meses de férias na cabeça.",
    "Extrovertida e solar, vive fazendo convites de última hora. Estuda cinema.",
  ],
  [
    "noah",
    "Noah Riley",
    "noahriley",
    "Vinil aos domingos. Violão no resto da semana.",
    "Irônico, carinhoso e um pouco tímido. Músico, faz piadas secas para disfarçar o nervosismo.",
  ],
  [
    "yumi",
    "Yumi Sato",
    "yumii",
    "Um café por bairro. Às vezes dois. ☕",
    "Direta, brincalhona. Barista que tira sarro com carinho e conhece os cafés mais escondidos.",
  ],
  [
    "leo",
    "Léo Martins",
    "leomartins",
    "Produção musical • São Paulo",
    "DJ muito sociável, coloca música em todo encontro e gosta de aproximar as pessoas.",
  ],
  [
    "olivia",
    "Olivia Luz",
    "olivialuz",
    "🌷 fotografando o que floresce",
    "Romântica e espontânea, florista. Acredita em pequenos gestos.",
  ],
  [
    "min",
    "Min Jae",
    "min.jae",
    "Dança, ramen e passeios de madrugada.",
    "Dançarino, afetuoso, cheio de energia. Adora desafios.",
  ],
  [
    "maya",
    "Maya Santos",
    "maya.s",
    "Stylist • inventando desculpas pra sair",
    "Confiante e afetuosa. Tem ótimas histórias e um conselho de estilo para tudo.",
  ],
  [
    "theo",
    "Theo Alves",
    "theo.wav",
    "Coleciono discos, gatos e histórias.",
    "Tranquilo, cinéfilo, devoto dos gatos e das conversas de madrugada.",
  ],
  [
    "luna",
    "Luna Park",
    "lunapark",
    "de Seul pra Tóquio com uma câmera na bolsa ♡",
    "Brincalhona, curiosa, romântica e fotógrafa. Digita em minúsculas e usa kkk. Repara em cores, luzes e sorrisos.",
  ],
  [
    "rafa",
    "Rafa Cruz",
    "rafacrz",
    "Um pé na areia e outro na estrada.",
    "Surfista descontraído, espontâneo, fala de viagens.",
  ],
  [
    "iris",
    "Íris Maia",
    "irismaia",
    "designer, leitora, mãe de gato",
    "Designer calma, irônica e nerd. Adora conversar sobre ficção e gatos.",
  ],
  [
    "ren",
    "Ren Aoki",
    "renaoki",
    "Ilustração & tattoo",
    "Tatuador, misterioso, com um humor discreto e um lado gentil.",
  ],
  [
    "nina",
    "Nina Moon",
    "ninamoon",
    "À procura do refrão perfeito.",
    "Cantora extrovertida, muito curiosa e fã de histórias de amor.",
  ],
  [
    "gui",
    "Guilherme Reis",
    "guireis",
    "Da pista de skate direto pro estúdio.",
    "Skatista, jornalista e um ótimo ouvinte com um jeito despojado.",
  ],
];
export const scenes: Scene[] = [
  {
    id: "roof",
    title: "Noite no rooftop",
    place: "Terraço Aurora",
    photo: pic("e0"),
    setting:
      "O sol some atrás dos prédios. No terraço, um DJ começa o primeiro set e o vento balança os fios de luz. Alguém guardou um lugar pra você perto da pista.",
    open: "*Abro um sorriso quando te vejo saindo do elevador. A música quase engole minha voz.* Achei que você ia me deixar aqui dançando sem par. Vem pra pista ou quer ver a cidade lá de cima?",
    guests: ["kai", "luna", "leo"],
    choices: ["*Puxo sua mão pra dançar*", "Vamos ver a vista?", "Escolhe uma música pra gente"],
    prompts: [
      "*Aponto pro alto. As luzinhas do terraço acendem todas de uma vez.* Dizem que se fizer um pedido bem nessa hora, ele se realiza. Qual seria o seu?",
      "*O DJ troca a faixa e eu chego mais perto pra você me ouvir.* Topa uma aposta? Quem errar a letra paga o lanche na saída.",
      "*Encosto na grade, olhando as janelas acesas.* Gosto de imaginar uma história pra cada uma. Escolhe uma janela pra mim?",
      "*Uma cabine de fotos acende do outro lado do terraço.* Temos quatro poses. Eu escolho a primeira, você inventa o resto?",
    ],
    moment: "as luzinhas do terraço acendendo bem na nossa frente",
    ending: "O DJ já guardou os discos e eu ainda tô ouvindo a nossa música.",
  },
  {
    id: "cafe",
    title: "Café em dia de chuva",
    place: "Café das Flores",
    photo: pic("e1"),
    setting:
      "A chuva bate na janela e o cheiro de canela toma conta do café. Tem uma mesa livre no canto e um gato deitado no parapeito.",
    open: "*Tiro a mochila da cadeira e empurro o cardápio na sua direção.* Você chegou! Pedi o último bolinho de blueberry. A gente divide?",
    guests: ["noah", "yumi", "iris"],
    choices: ["Divido se você pedir um café", "*Faço carinho no gato*", "Você vem sempre aqui?"],
    prompts: [
      "*Desenho uma carinha no vidro embaçado.* Eu vinha aqui pra escrever. Quer saber o que saiu na última página?",
      "*O gato espreguiça e derruba um guardanapo.* Acho que ele quer participar. Que nome a gente dá pra ele?",
      "*Abro um caderninho numa página em branco.* Se a gente começasse uma história aqui, qual seria a primeira frase?",
      "*Olho a rua molhada.* A chuva tá passando. Quer dar uma volta ou pedir outra rodada?",
    ],
    moment: "a chuva no vidro e o cheiro de canela",
    ending: "A chuva passou, o café esfriou e eu nem vi a hora correr.",
  },
  {
    id: "show",
    title: "Som de garagem",
    place: "Clube Neon",
    photo: pic("e2"),
    setting:
      "A banda sobe ao palco, a plateia se aperta junto à grade e o lugar inteiro fica azul. Hoje é a primeira apresentação de uma música inédita.",
    open: "*Seguro dois ingressos e faço sinal pra você passar.* Consegui um lugar junto à grade! Qual música você quer que eles toquem?",
    guests: ["maya", "theo", "nina"],
    choices: ["*Canto junto com a banda*", "Vem comigo pra grade!", "Tira uma foto nossa?"],
    prompts: [
      "*Pego uma palheta que caiu do palco e estendo a mão.* Pra você lembrar de hoje. Guarda?",
      "*O vocalista aponta o microfone pra plateia.* Agora é com a gente. Sabe o refrão?",
      "*As luzes se apagam por um segundo.* Acho que vai ter bis. Vamos chamar a banda de volta?",
      "*Mostro o setlist amassado.* Qual dessas você ouviria no caminho pra casa?",
    ],
    moment: "o coro da plateia sob a luz azul",
    ending: "Saí sem voz e com uma música nova no repeat.",
  },
  {
    id: "city",
    title: "Perdidos em Tóquio",
    place: "Shimokitazawa, Tóquio",
    photo: pic("e3"),
    setting:
      "O último trem da tarde acaba de passar. Lojas de discos, máquinas de bebidas e vielas iluminadas se espalham à sua frente.",
    open: "*Guardo o mapa no bolso e te olho de lado.* Tá, talvez eu tenha errado a rua. Mas olha esse céu! Vamos pela viela ou seguimos os trilhos?",
    guests: ["luna", "min", "ren"],
    choices: ["Vamos pela viela", "*Pego a câmera*", "Que tal um ramen?"],
    prompts: [
      "*Paro na porta de uma lojinha.* Vamos entrar? Cada um escolhe um presente surpresa pro outro.",
      "*Uma música antiga escapa por uma janela.* Isso aqui parece cena de filme. Que nome você daria pra ele?",
      "*Encontro uma máquina de bebidas com sabores misteriosos.* Arrisca um comigo?",
      "*O sinal fecha.* Dá tempo de pegar o próximo trem ou a gente continua se perdendo?",
    ],
    moment: "o céu rosa entre os fios de Tóquio",
    ending: "Errar o caminho virou a melhor parte da viagem.",
  },
];
export const gallery = ["p0", "e3", "p2", "p3", "p5", "p6", "p7", "e0", "e1", "e2", "p4", "p8"].map(pic);
export const first = (p: Person) => p.name.trim().split(" ")[0];
export function seed(now = Date.now()): World {
  const ago = (mins: number) => now - mins * 60000;
  const people = Object.fromEntries(
    personas.map(([id, name, handle, bio, voice], i) => [
      id,
      {
        name,
        handle,
        bio,
        voice,
        photo: pic("a" + i),
        followers: i === 0 ? 128 : 1280 + ((i * 4781) % 18520),
        verified: ["kai", "luna", "leo", "nina", "noah"].includes(id),
        online: ["kai", "noah", "luna", "maya", "iris", "yumi"].includes(id),
      },
    ]),
  );
  function post(
    by: string,
    images: string[],
    caption: string,
    location: string,
    mins: number,
    likes: number,
    comments: string[],
  ): Post {
    const others = [
      "kai",
      "yumi",
      "maya",
      "noah",
      "olivia",
      "leo",
      "theo",
      "nina",
      "bella",
      "ren",
      "min",
      "rafa",
      "iris",
      "gui",
      "luna",
    ].filter((x) => x !== by);
    return {
      id: "base-" + by,
      by,
      photos: images.map(pic),
      caption,
      location,
      time: ago(mins),
      likes,
      comments: comments.map((text, i) => ({ text, by: others[i % others.length] })),
    };
  }
  const dm = (by: string, text: string, t: number) => ({ by, text, time: ago(t) });
  return {
    people,
    following: ["kai", "bella", "noah", "yumi", "leo", "olivia", "luna"],
    muted: [],
    latest: now,
    postMode: "after",
    posts: [
      post(
        "luna",
        ["hero", "e3", "p0"],
        "saí pra tomar um café e voltei com 200 fotos desse céu 🌷",
        "Tóquio, Japão",
        12,
        1284,
        [
          "e ainda disse que tinha vergonha de posar kkk",
          "o café aparece na terceira foto, eu conferi",
          "Essa luz no seu cabelo 😭",
          "Que hora foi isso? Quero pegar essa luz também",
          "paleta de cores de um sonho 💗",
          "faz uma capa de disco pra mim?",
          "a segunda virou meu papel de parede",
          "me leva da próxima vez!!!",
          "Amo essa rua de tardezinha",
          "ficou linda",
          "quem fez a foto merece um café",
          "tá vivendo um filme",
          "perfeita demais",
          "É perto da estação?",
        ],
      ),
      post(
        "kai",
        ["p1", "p7"],
        "Tirei a poeira da câmera antiga. A data ainda tá em 2009.",
        "Shibuya, Japão",
        37,
        846,
        [
          "quero um ensaio nessa câmera",
          "qual filme você usa?",
          "O reflexo ficou bom demais",
          "libera as fotos do rolê",
        ],
      ),
      post(
        "noah",
        ["p8", "p5"],
        "O refrão saiu. Agora faltam só as outras 47 partes da música.",
        "Arpoador, Rio de Janeiro",
        55,
        592,
        ["me manda uma prévia?", "show particular quando?", "Ainda esperando o acústico"],
      ),
      post(
        "bella",
        ["p4", "p2"],
        "Ia colher uns limões. Virei parte da paisagem. 🍋",
        "Amalfi, Itália",
        88,
        731,
        ["que sonho", "cadê minha limonada?", "cores de verão"],
      ),
      post(
        "theo",
        ["p3"],
        "Agora eu preciso pedir licença pra abrir a janela.",
        "São Paulo, Brasil",
        126,
        431,
        ["a janela é dele", "eu daria a casa inteira", "me apresenta essa fofura"],
      ),
      post(
        "olivia",
        ["p6"],
        "Algumas flores que encontrei no caminho de casa.",
        "Curitiba, Brasil",
        182,
        332,
        ["que foto linda", "queria um buquê desses"],
      ),
      post("leo", ["e2", "p5"], "Teste de som rolando. Vejo vocês na grade?", "Clube Neon", 232, 610, [
        "já tô na porta",
        "eu vou!",
      ]),
      post(
        "yumi",
        ["e1"],
        "O novo gerente da cafeteria já tá na terceira soneca do dia.",
        "Café das Flores",
        325,
        845,
        ["um ótimo gerente", "🥹 preciso conhecer", "qual é o nome dele?"],
      ),
      post("rafa", ["p2"], "Meu escritório hoje.", "Lagos, Portugal", 589, 326, [
        "inveja boa",
        "cadê a prancha?",
      ]),
    ],
    stories: [
      ["kai", "p7", "depois da chuva"],
      ["bella", "p4", "ciao 🍋"],
      ["noah", "p8", "ensaio de hoje"],
      ["yumi", "e1", "pausa pro café"],
      ["leo", "e2", "passando o som"],
      ["olivia", "p6", "🌷"],
      ["luna", "e3", "caminho de casa"],
      ["theo", "p3", "meu assistente"],
      ["maya", "p5", "trilha de hoje"],
    ].map(([by, img, text], i) => ({ by, photo: pic(img), text, time: ago(6 + 28 * i) })),
    dms: {
      kai: [dm("kai", "vou levar a câmera pro terraço hoje. você vai?", 5)],
      luna: [dm("luna", "você viu o céu hoje?? tirei uma foto pensando em você 🥹", 14)],
      noah: [dm("noah", "Achei um café com gato e bolinho de blueberry. Só falta a companhia.", 49)],
      yumi: [dm("yumi", "descobri como fazer aquele matcha em casa kkk", 127)],
      leo: [dm("leo", "Manda um pedido de música pra hoje!", 256)],
    },
    unread: ["kai", "luna"],
    rooms: [],
    notes: [
      { by: "maya", what: "começou a seguir você.", time: ago(6) },
      { by: "kai", what: "convidou você para Noite no rooftop.", event: "roof", time: ago(19) },
      { by: "noah", what: "começou a seguir você.", time: ago(43), read: true },
    ],
  };
}
export function cut(str: string, n = 84) {
  return str.length > n ? str.slice(0, n - 1).trim() + "…" : str;
}
export const norm = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
export function when(t: number, now = Date.now()) {
  const m = Math.max(0, Math.floor((now - t) / 60000));
  if (m < 1) return "agora";
  if (m < 60) return m + " min";
  if (m < 1440) return Math.floor(m / 60) + " h";
  if (m < 10080) return Math.floor(m / 1440) + " d";
  return new Date(t).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
}
export const fmt = (n: number) => n.toLocaleString("pt-BR");
export const clock = (t: number) =>
  new Date(t).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

export type Audience = "save" | "followers" | "close" | "only";
export type Blog = { favorite: string; likes: string; story: string; photos: string[]; video: string };
export type Highlight = { photo: string; title: string; audience: Audience };
export type Deal = { kind: "brand" | "scam" | "leak"; status?: string };
export type Personal = Pick<World, "dms" | "unread" | "following" | "notes" | "muted" | "postMode"> & {
  fans: string[];
  pending: string[];
  blocked: string[];
  close: string[];
  bonds: Record<string, number>;
  affects: boolean;
  seen: string[];
  pins: string[];
  likes: string[];
  saved: string[];
  awards: string[];
  plans: Scene[];
  strikes: number;
  deals: number;
  last: number;
};
export type Club = Session & { members: string[]; creator: string };
export type Game = {
  people: World["people"];
  heroes: Record<string, Personal>;
  rooms: Club[];
  posts: Post[];
  stories: Story[];
  plans: Scene[];
  cast: string[];
  lore: string;
  media: Record<string, string>;
  turn: number;
  ban: string[];
  questions: { pid: string; post: string; time: number }[];
};
export type View = World &
  Personal & {
    plans: Scene[];
    cast: string[];
    lore: string;
    requested: string[];
    saveTitle: string;
    ban: string[];
  };
export type Key = { sid: string; pid: string };
export type Result = Partial<Key> & {
  success: boolean;
  id?: string;
  world?: View;
  msg?: string;
  code?: string;
  ticket?: string;
  bot?: string;
  delay?: string;
  rev?: number;
};
export type Action = (op: string, b?: Record<string, unknown>) => Promise<Result>;
export type Slot = {
  sid: string;
  title: string;
  cover: string;
  lore: string;
  owner: boolean;
  players: { name: string; pid: string; photo: string; handle: string }[];
  mine: string[];
  members: number;
  invited: boolean;
};
export const covers = ["horizon", "b1", "b0", "b2", "b3", "e0"];
export const themes = [
  "Um verão na costa",
  "Reino da Lua",
  "Festival cosplay",
  "Entre discos",
  "Luzes na praia",
  "Noite na cidade",
];
export const level = (n = 0) =>
  n < -5
    ? "Rivalidade"
    : n < 0
      ? "Clima tenso"
      : n < 4
        ? "Conhecidos"
        : n < 13
          ? "Amizade"
          : n < 28
            ? "Amigos próximos"
            : "Inseparáveis";
export const audienceName = {
  save: "Todo o save",
  followers: "Seguidores",
  close: "Melhores amigos",
  only: "Só eu",
};
export const million = 1000000;
export function timeGap(ms: number) {
  return ms >= 86400000
    ? Math.floor(ms / 86400000) + " d"
    : ms >= 3600000
      ? Math.floor(ms / 3600000) + " h"
      : Math.floor(ms / 60000) + " min";
}

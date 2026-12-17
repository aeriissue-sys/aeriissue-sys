import {
  type World,
  type Session,
  type Msg,
  type Post,
  type Person,
  first,
  norm,
  cut,
  uid,
} from "./world";
const one = (list: string[], k: number) => list[k % list.length];
const clip = (t: string) =>
  cut(
    t
      .replace(/[\n*"“”]/g, " ")
      .replace(/\s+/g, " ")
      .trim(),
    90,
  );
const upper = (s: string) => s.slice(0, 1).toUpperCase() + s.slice(1);
function catName(r: Session) {
  const lines = r.chat.filter((m) => m.by === "me");
  if (!lines.some((m) => subject(m.text) === "gato") && r.scene.id !== "cafe") return "";
  for (const { text } of [...lines].reverse()) {
    const match = text.match(
      /(?:cham(?:ar|o|amos|aria|ando)(?: o gato| a gata| o gatinho| a gatinha| ele| ela)? de|(?:nome (?:dele|dela|do gato|da gata)|se chama|batizo(?: o gato| a gata)? de)(?: é| vai ser)?|que tal o nome)\s+["“']?([\p{L}]{2,24})/iu,
    );
    if (
      match &&
      !/^(aquela|aquele|esse|essa|algum|sair|voce|nos|gente|dar|um|uma|ele|ela|com|ir|ja|que)$/.test(
        norm(match[1]),
      )
    )
      return upper(match[1]);
  }
  return "";
}
function songTitle(r: Session) {
  for (const m of r.chat.filter((m) => m.by === "me").reverse()) {
    const match = m.text.match(
      /(?:música|musica|play em|toc(?:a|ar|ando)|ouvir|cantar|canto|dançar ao som de)\s+["“']([^"”'\n]{2,52})["'”]/iu,
    );
    if (match) return clip(match[1]);
  }
  return "";
}
function memoryDetail(r: Session) {
  const cat = catName(r),
    song = songTitle(r);
  if (cat) return "A gente batizou o gato de " + cat + " e ele agiu como se já soubesse o nome dele.";
  if (song) return "A nossa trilha sonora foi “" + song + "”.";
  const lines = r.chat.filter((m) => m.by === "me");
  const kind =
    lines
      .map((m) => subject(m.text))
      .filter(Boolean)
      .at(-1) || "";
  const map: Record<string, string> = {
    pista: "Você me chamou pra dançar e eu quase errei o primeiro passo.",
    foto: "A gente quis guardar aquele momento numa foto.",
    cafe: "A gente ficou escolhendo o que pedir no café.",
    gato: "Aquele gato roubou toda a nossa atenção.",
    som: "A gente ficou escolhendo uma trilha sonora.",
    hug: "Ainda lembro daquele abraço.",
    hand: "Até hoje lembro do toque da sua mão.",
    vista: "A gente parou pra admirar a vista.",
    kiss: "Aquele frio na barriga ficou comigo.",
    chuva: "Ainda consigo ouvir a chuva lá fora.",
    flor: "A gente ficou falando de flores.",
    praia: "Fiquei com vontade de ir pra praia com você.",
    comer: "A gente começou a pensar em comida e me deu uma fome!",
  };
  return map[kind] || "";
}
export function anchoredReply(w: World, id: string, txt: string, r?: Session) {
  const clean = norm(txt),
    last = recall(w, id, txt, r?.id);
  if (
    /lembra|recorda|nosso encontro|ultima vez|aquele dia|qual (?:era )?o nome do gat/.test(clean) &&
    last
  )
    return "Claro que lembro! " + last + " O que você mais gostou daquele dia?";
  if (r) {
    const cat = catName(r);
    if (cat && norm(txt).includes(norm(cat)))
      return (
        "*Faço um carinho atrás da orelha dele.* " +
        cat +
        " combina demais! Olha, ele até virou a cabeça quando você chamou. Será que já sabe que é o nome dele?"
      );
    if (cat && /nome.*gat|chama.*gat|gat.*chama/.test(clean))
      return "*Aponto pro nosso companheiro de mesa.* É o " + cat + "! Você escolheu o nome, lembra?";
    if (/muito aqui|sempre aqui|vem aqui|costuma vir/.test(clean) && r.scene.id === "cafe")
      return "*Giro a colher na xícara.* Toda quinta, depois da aula. O pessoal já sabe meu pedido. Hoje eu vim um pouco mais cedo pra pegar essa mesa pra gente.";
  }
  return "";
}
export function recap(r: Session) {
  const lines = r.chat.filter((m) => m.by === "me");
  const quote =
    r.chat.find((m) => m.pin) ||
    lines.find((m) => /\*|\b(amo|adoro|prefiro|prometo|vamos|quero|gosto)\b/i.test(m.text)) ||
    lines[0];
  const detail = memoryDetail(r);
  if (detail) return detail;
  return quote
    ? "Você lembra disso? “" + clip(quote.text) + "”"
    : "Ainda lembro de tudo que aconteceu em " + r.scene.place + ".";
}
export function recall(w: World, id: string, txt = "", exclude = "") {
  const rooms = w.rooms.filter(
    (r) => r.id !== exclude && r.people.includes(id) && r.chat.some((m) => m.by === "me"),
  );
  const keys = norm(txt)
    .split(/\W+/)
    .filter(
      (s) =>
        s.length > 3 &&
        ![
          "voce",
          "lembra",
          "quando",
          "aquele",
          "nosso",
          "como",
          "sobre",
          "gente",
          "nosso",
          "lembra",
          "encontro",
        ].includes(s),
    );
  const score = (s: string) => keys.reduce((n, k) => n + (norm(s).includes(k) ? 1 : 0), 0);
  const r = rooms
    .map((r) => ({
      r,
      s: score(r.scene.title + " " + r.scene.place + " " + r.chat.map((m) => m.text).join(" ")),
    }))
    .sort((a, b) => b.s - a.s)[0]?.r;
  if (!r) return "";
  const hit = r.chat
    .filter((m) => m.by === "me" && score(m.text) > 0)
    .sort((a, b) => score(b.text) - score(a.text))[0];
  const msg = memoryDetail(r) || (hit ? "Você disse “" + clip(hit.text) + "”" : r.memory || recap(r));
  return "Foi em “" + r.scene.title + "”. " + msg;
}
export function welcome(w: World, id: string) {
  const last = recall(w, id);
  if (last) return "Tô lembrando do nosso encontro. " + last + " Vamos marcar outro? 💭";
  const p = w.people[id];
  return (
    "Oi, " +
    first(w.people.me) +
    "! " +
    (id === "theo"
      ? "Meu gato acabou de dormir em cima do meu braço. Manda ajuda kkk"
      : id === "maya"
        ? "Preciso de uma segunda opinião sobre um look. Posso te mostrar?"
        : p.bio + " E você, o que tá curtindo fazer ultimamente?")
  );
}
export function subject(txt: string) {
  const s = norm(txt);
  if (/foto|camera|selfie|retrato|fotograf/.test(s)) return "foto";
  if (/danc|pista|bail/.test(s)) return "pista";
  if (/gato|gata\b|gatinh|miau|felino|missa/.test(s)) return "gato";
  if (/ceu|estrela|vista|paisagem|paisagen|por do sol|cidade|horizonte|lua\b/.test(s)) return "vista";
  if (/cafe|bolin|croiss|capuc|bolo|blueberry|cappuc|matcha|latte|chocolate/.test(s)) return "cafe";
  if (/musica|cant|tocar|guitarra|violao|playlist|banda|dj\b|cancao|re[fv]rao|som\b/.test(s))
    return "som";
  if (/abrac|colo\b|abracinho/.test(s)) return "hug";
  if (/mao\b|maos|dedos/.test(s)) return "hand";
  if (/chuva|chove|garoa/.test(s)) return "chuva";
  if (/beij|selinho/.test(s)) return "kiss";
  if (/praia|mar\b|onda|verao|sol\b/.test(s)) return "praia";
  if (/flor|buque|rosa/.test(s)) return "flor";
  if (/ramen|lamen|fome|comer|pizza|jantar|almoco|comida/.test(s)) return "comer";
  return "";
}
const moments: Record<string, string> = {
  foto: "aquela ideia de tirar uma foto",
  pista: "a vontade de dançar mais uma música",
  gato: "a nossa conversa sobre gatos",
  vista: "a vista que fez a gente perder a noção do tempo",
  cafe: "aquela pausa pro café",
  som: "a música que ficou na cabeça",
  hug: "aquele abraço",
  hand: "o toque das nossas mãos",
  chuva: "o barulhinho da chuva",
  kiss: "as borboletas no estômago",
  praia: "a conversa sobre o mar",
  flor: "as flores",
  comer: "os planos de sair pra comer",
};
const responses: Record<string, string[]> = {
  foto: [
    "*Ajusto a câmera e dou dois passos pra trás.* Olha pra mim um segundinho… Pronto. Agora quero uma com nós dois. Vale fazer careta?",
    "*Mostro a tela da câmera.* Essa ficou tão a nossa cara que eu queria imprimir duas. Uma pra cada um.",
  ],
  pista: [
    "*Entro no ritmo e estendo a mão, já errando o primeiro passo.* Promete que vai rir comigo se eu pisar no seu pé?",
    "*Dou uma volta meio desajeitada e acabo rindo.* Você me ensina esse passo de novo, bem devagar?",
  ],
  gato: [
    "*Estendo a mão pro gato cheirar. Ele começa a ronronar.* Acho que a gente acabou de ganhar companhia. Como vamos chamar ele?",
    "*Faço carinho atrás da orelhinha dele.* Você também tem um em casa?",
  ],
  vista: [
    "*Fico ao seu lado em silêncio por um instante.* Eu ia tirar uma foto, mas acho que vou guardar isso aqui só pra mim. Você gosta mais daqui de cima ou lá de baixo?",
    "*Aponto uma luz pequenininha ao longe.* Tá vendo ali? É o meu lugar favorito na cidade. Quero te levar um dia.",
  ],
  cafe: [
    "*Pego o cardápio e chego um pouquinho mais perto.* Pra mim é café forte e bolo de blueberry. Qual é o seu pedido de sempre?",
    "*Faço sinal pra quem tá atendendo.* Fechado. Só vou pedir duas colheres porque quero provar um pouquinho também.",
  ],
  som: [
    "*Pego o celular e dou play em uma faixa da minha playlist.* Que tal “Million Dollar Man”? Quero saber se ela combina com a gente.",
    "*Canto bem baixinho o comecinho da letra.* Sua vez. Qual música te leva de volta pra um dia bom?",
  ],
  hug: [
    "*Retribuo o abraço devagar, deixando o mundo ficar em silêncio por uns segundos.* Tava precisando disso. Você tá bem?",
    "*Sorrio e abro os braços.* Aqui sempre cabe mais um.",
  ],
  hand: [
    "*Entrelaço meus dedos nos seus com cuidado e sorrio de canto.* Assim tá bom pra você?",
    "*Aperto sua mão de leve.* Então você escolhe o caminho e eu vou junto.",
  ],
  chuva: [
    "*Olho as primeiras gotas escorrerem pelo vidro.* Eu só trouxe um guarda-chuva. Topa dividir comigo?",
    "*Escuto o som da chuva.* Parece que a gente ganhou uma desculpa pra ficar mais um pouco.",
  ],
  kiss: [
    "*Fico perto, tentando esconder um sorriso.* Posso te dar um beijo também?",
    "*Meu rosto esquenta e eu abaixo os olhos por um segundo.* Você sempre me deixa assim sem palavras.",
  ],
  praia: [
    "*Procuro no celular uma foto do mar.* Um dia a gente podia ver o sol nascer na areia. Você toparia acordar tão cedo?",
  ],
  flor: [
    "*Aponto um pequeno buquê na vitrine.* Quais flores eu deveria levar da próxima vez que a gente se encontrar?",
  ],
  comer: [
    "*Meu estômago ronca e eu caio na risada.* Ainda bem que você falou. Conheço um lugar virando a esquina. A gente divide um prato?",
  ],
};
const msgResponses: Record<string, string> = {
  foto: "a gente podia montar um álbum só com as nossas fotos mais espontâneas. qual ia pra capa?",
  pista: "vou te avisando que eu sou péssimo com coreografia kkk me ensina?",
  gato: "preciso de nome, idade e uma foto desse felino imediatamente 🥹",
  vista: "a melhor vista daqui é a do terraço Aurora. topa ir comigo um dia desses?",
  cafe: "café forte ou daqueles que parecem sobremesa? preciso saber pra quando eu for te encontrar",
  som: "me manda uma música e eu te mando outra de volta. vamos montar uma playlist nossa?",
  hug: "mandando um abraço daqui 🫂 quer conversar um pouquinho?",
  hand: "agora deu vontade de te encontrar de novo",
  chuva: "chuva me dá uma vontade absurda de ficar na janela ouvindo música. você também?",
  kiss: "olha você me fazendo sorrir pra tela do celular…",
  praia: "amo o mar no fim da tarde. você prefere entrar na água ou ficar na areia?",
  flor: "qual a sua flor favorita? quero guardar essa informação 👀",
  comer: "eu topo comer alguma coisa! que tal a gente combinar lá no café?",
};
export function reply(w: World, id: string, txt: string, thread: Msg[], r?: Session) {
  const s = norm(txt),
    p = w.people[id],
    name = first(w.people.me),
    count = thread.filter((m) => m.by === "me").length - 1;
  const last = recall(w, id, txt, r?.id),
    kind = subject(txt);
  const earlier = thread.slice(0, -1).filter((m) => m.by === "me"),
    lastBot =
      thread
        .slice(0, -1)
        .reverse()
        .find((m) => m.by === id)?.text || "";
  const anchor = anchoredReply(w, id, txt, r);
  if (anchor) return anchor;
  const intro = r ? "*Sorrio de lado.* " : "";
  const pinned = [...(w.dms[id] || []), ...(r?.chat || [])].filter((m) => m.pin && m.by === "me").at(-1);
  let line = "";
  if (/lembra|lembranc|saudade|recorda|aquele dia|nosso encontro|ultima vez/.test(s)) {
    line = last
      ? "Claro que lembro! " +
        last +
        ". Foi a parte que mais ficou comigo. O que você mais gostou daquele dia?"
      : pinned
        ? "Eu guardei o que você me disse, “" + clip(pinned.text) + "”. É disso que você tá falando?"
        : earlier.length
          ? "Eu lembro quando você me disse “" +
            clip(earlier.at(-1)!.text) +
            "”. O que te fez pensar nisso?"
          : "A gente ainda tá criando nossas primeiras memórias. Qual lugar você quer conhecer comigo?";
  } else if (/(nao quero|nao gosto|pare\b|para com|sai daqui|me deixa|nao mesmo|^nao[.!, ]*$)/.test(s)) {
    line =
      (r ? "*Dou um passo pra trás.* " : "") +
      "Tudo bem. Sem pressão. Quer fazer outra coisa ou prefere um pouco de espaço?";
  } else if (
    /(triste|ansios|depre|muito mal|to mal|choro|chorar|chorando|pessim|cansad|dia ruim)/.test(s)
  ) {
    line =
      (r ? "*Deixo o celular de lado pra te ouvir melhor.* " : "") +
      "Ei, " +
      name +
      ". Quer me contar o que houve ou só ficar aqui em silêncio um pouco? Eu fico com você.";
  } else if (
    /(?:seu nome|quem (e voce|e vc|voce e|vc e)|se apresenta|me fala sobre voce|o que voce faz)/.test(s)
  ) {
    line =
      "Eu sou " +
      p.name +
      ". " +
      p.bio +
      " E se você tivesse uma linha só pra se apresentar, qual seria?";
  } else if (/(meu nome|como eu me chamo)/.test(s))
    line = "É " + name + ", né? Ou tem algum apelido que você prefere?";
  else if (
    /(te amo|gosto de voce|gosto de vc|bonit[oa]|lind[oa]|fof[oa]|maravilhos[oa])\b/.test(s) &&
    !kind
  )
    line =
      intro +
      "Você sempre fala assim ou tá tentando me fazer perder a linha de raciocínio de propósito?";
  else if (
    /(bom dia|boa tarde|boa noite|^oi+\b|^oie+|^ola|^ei\b|^e ai|tudo bem|td bem|como (vc|voce) (ta|esta))/.test(
      s,
    ) &&
    !kind
  ) {
    line =
      (/bom dia/.test(s) ? "Bom dia" : /boa noite/.test(s) ? "Boa noite" : "Oii") +
      ", " +
      name +
      "! " +
      (r
        ? "Já tava de olho na entrada te esperando. " + r.scene.prompts[0]
        : last
          ? "Tava aqui pensando na última vez que a gente se viu. " + last + ". Como você tá?"
          : one(
              [
                "Tô bem, melhor agora. O que tá fazendo de bom?",
                "Eu ia te chamar agora mesmo kkk como foi seu dia?",
                "Tudo certo por aqui. Qual é a boa de hoje?",
              ],
              Math.max(0, count),
            ));
  } else if (/(tchau|vou dormir|ate logo|ate mais|vou embora)/.test(s))
    line = "Se cuida, " + name + ". Depois me conta como foi o resto do seu dia, tá?";
  else if (/(vamos|bora|topo|sim|claro|pode|quero|vamo)\b/.test(s) && /beijo/.test(lastBot))
    line =
      "*Me aproximo e te dou um beijo suave. Quando me afasto, não consigo esconder o sorriso.* Agora a minha vez de ficar sem jeito.";
  else if (kind && r) {
    const used = earlier.filter((m) => subject(m.text) === kind).length;
    line = responses[kind][used] || "";
  } else if (kind)
    line =
      msgResponses[kind] === lastBot.toLowerCase()
        ? "Me conta mais. Como você começou a gostar disso?"
        : msgResponses[kind];
  else if (/(obrigad|valeu)/.test(s))
    line = intro + "Imagina! Mas vou cobrar a próxima história em troca, hein?";
  else if (/(kkkk|haha|rio\b|sorrio|risada)/.test(s))
    line =
      (r ? "*Acabo rindo junto.* " : "kkk ") +
      "Ah, pronto. Agora quero saber o que passou na sua cabeça.";
  else if (/(segredo|conto algo|contar uma coisa)/.test(s))
    line =
      (r ? "*Me inclino um pouco na sua direção.* " : "") + "Pode me contar. Prometo ouvir até o fim.";
  else if (!r && /(encontr|sair|vamos|bora|topo|claro|combinado|sim\b)/.test(s))
    line = "Bora! Você escolhe o lugar dessa vez. Me chama pelo botão de evento aqui na conversa 💜";
  else if (!r && /(post|publiquei|feed|postei)/.test(s)) {
    const post = w.posts.find((p) => p.by === "me");
    line = post
      ? "Vi seu último post" +
        (post.caption ? " sobre “" + clip(post.caption) + "”" : "") +
        "! O que aconteceu depois?"
      : "Tô de olho no seu perfil. Quero ver o que você vai publicar primeiro!";
  }
  if (!line && r) {
    const opts = r.scene.prompts.filter((q) => !thread.some((m) => m.text.includes(q)));
    line =
      opts[0] ||
      one(
        [
          "*Olho pra você e guardo esse instante na memória.* Se pudesse voltar pro comecinho dessa noite, o que faria diferente?",
          "*Confiro a hora, sem vontade de ir embora.* E se a gente esticasse o passeio? Você escolhe o próximo lugar.",
          "*Me viro pra te ouvir melhor.* Quero entender essa parte. O que você sentiu na hora?",
          "*Abro um sorriso de canto.* Temos tempo pra mais uma coisa juntos. O que vai ser?",
        ],
        count,
      );
  } else if (!line) {
    const detail = s.match(/(?:gosto de|adoro|amo|prefiro|queria|quero)\s+(.{2,55})/);
    const options = [
      last
        ? last + " Já tô pensando no nosso próximo encontro. Onde seria?"
        : "Eu tava justamente pensando em você hoje. Como estão as coisas por aí?",
      p.bio + " Mas hoje queria fazer algo diferente. Alguma sugestão?",
      "Se você pudesse estar em qualquer lugar agora, onde estaria?",
      "Me conta uma coisa que pouca gente sabe sobre você? Depois eu te conto uma minha.",
      "Acho que essa conversa merecia um café. Quando a gente se vê?",
    ];
    line = detail
      ? "Quero entender essa história de " +
        cut(detail[1], 40).replace(/[?.!]+$/, "") +
        ". O que mais te chama atenção nisso?"
      : s.includes("?")
        ? "Boa pergunta. " +
          one(
            [
              "Meu primeiro impulso é dizer sim, mas quero saber o que você acha também.",
              "Depende do dia. Hoje eu escolheria fazer o que me dá um friozinho na barriga. E você?",
              "Tenho uma teoria, mas antes me conta por que você perguntou 👀",
            ],
            count,
          )
        : one(options, Math.max(0, count));
  }
  if (!r && /minúscula|brincalhon|descontraído/.test(p.voice))
    return line[0].toLowerCase() + line.slice(1);
  if (!r && /Reservado/.test(p.voice))
    return line.replace("Oii", "Oi").replace("kkk ", "").replaceAll("!", ".");
  return line;
}
export function makeEventPost(w: World, r: Session, by: string, time: number): Post {
  const lines = r.chat.filter((m) => m.by === "me");
  const kind = lines
    .map((m) => subject(m.text))
    .filter(Boolean)
    .at(-1);
  const detail = kind ? moments[kind] : r.scene.moment;
  const tag = "@" + w.people.me.handle;
  const title = r.scene.title;
  const photo = r.scene.photo;
  const named = catName(r),
    song = songTitle(r);
  const others = r.people.filter((p) => p !== by).map((k) => "@" + w.people[k].handle);
  const group = [tag, ...others].join(" e ");
  const captions: Record<string, string> = {
    pista:
      "Era só pra ver a vista. Aí " +
      tag +
      " me chamou pra dançar e eu esqueci que não sei os passos 🪩",
    gato:
      "A gente veio pelo café e ficou pelo gato. Acho que ele gostou mais de " +
      tag +
      " do que de mim 🐾",
    vista: "O céu fez questão de caprichar hoje. Ainda bem que " + tag + " tava aqui pra ver também.",
    foto: "Mais uma pro álbum com " + tag + ". Dessa vez a gente até tentou fazer uma pose séria 📷",
    cafe: "Entre um gole e outro, perdi a noção da hora. A culpa é da companhia de " + tag + " ☕",
    som: "Preciso transformar esse encontro com " + tag + " numa playlist.",
    hand: "Teve um momento em que o resto do mundo ficou em silêncio. " + tag + " sabe qual. 🤍",
    hug: "Tem abraço que melhora o dia inteiro. Valeu por hoje, " + tag + " 💜",
    chuva: "Ainda bem que choveu. Ganhei mais um tempinho com " + tag + " ☔",
  };
  const final = named
    ? "A gente piscou e já tava escolhendo nome pro gato. " +
      tag +
      " sugeriu " +
      named +
      " e agora ele só atende assim 🐾"
    : song
      ? "“" +
        song +
        "” virou a trilha sonora desse encontro com " +
        group +
        ". Não vou conseguir ouvir sem lembrar de hoje."
      : (kind && captions[kind]) ||
        (r.ended
          ? one(
              [
                "Ainda pensando em " + detail + ". Amei a companhia, " + group + " 💜",
                upper(detail) + ". Foi a minha parte favorita de hoje. " + group + ", quero repetir!",
                "Hoje teve “" + title + "” com " + group + ". " + r.scene.ending,
              ],
              by.length,
            )
          : "Rolando agora com " +
            group +
            " 💜 Já tenho um motivo pra guardar esse momento na memória. " +
            upper(detail) +
            ".");
  const other = Object.keys(w.people).find((x) => x !== by && x !== "me" && !r.people.includes(x))!;
  return {
    id: uid(),
    by,
    location: r.scene.place,
    caption: final,
    photos: photo ? [photo] : [],
    time,
    likes: 23 + lines.length * 7,
    event: r.id,
    comments: [{ by: other, text: "na próxima me chama também! 💜" }],
  };
}
export function shareMemory(w: World, r: Session, by: string, time: number) {
  if (r.post || r.mode === "never" || !r.chat.some((m) => m.by === "me")) return;
  const post = makeEventPost(w, r, by, time);
  r.post = post.id;
  w.posts.unshift(post);
  r.chat.push({
    by: "system",
    text: first(w.people[by]) + " publicou sobre o encontro",
    time,
    post: post.id,
  });
  w.notes.unshift({
    by,
    what: "marcou você em uma publicação de " + r.scene.title + ".",
    time,
    post: post.id,
  });
}
export function endSession(w: World, r: Session, time: number) {
  if (r.ended) return;
  r.ended = time;
  r.memory = recap(r);
  const id = [...r.chat].reverse().find((m) => r.people.includes(m.by))?.by || r.people[0];
  shareMemory(w, r, id, time);
  if (r.chat.some((m) => m.by === "me")) {
    const line = "Cheguei em casa e ainda tô sorrindo. " + r.memory + " Quando a gente se vê de novo?";
    (w.dms[id] ??= []).push({ by: id, time, text: line });
    if (!w.unread.includes(id)) w.unread.push(id);
  }
}
export function engagement(w: World, post: Post) {
  const kind = subject(post.caption);
  const comments: Record<string, string> = {
    foto: "quero saber quem tá por trás dessa câmera 👀",
    pista: "agora quero ver os passos ao vivo kkk",
    gato: "essa fofura merece um perfil só dela 🐾",
    vista: "tem coisa melhor que parar só pra olhar o céu?",
    cafe: "já sei com quem vou tomar meu próximo café ☕",
    som: "me manda a playlist inteira por favor!",
    praia: "já quero meu pé na areia também",
    chuva: "faltou só o cobertor e o filme",
    flor: "agora fiquei com vontade de comprar flores pra mim",
    comer: "e o convite pra comer junto? kkk",
  };
  const count = w.posts.filter((p) => p.by === "me").length;
  const bots = [...new Set([...w.following, ...Object.keys(w.people)])].filter((x) => x !== "me");
  const a = bots[count % bots.length],
    b = bots[(count + 3) % bots.length];
  const gain =
    3 +
    Math.min(12, post.photos.length * 4 + Math.floor(post.caption.length / 35)) +
    (post.location ? 2 : 0) +
    ((count * 7) % 5);
  const l = 4 * gain + 9;
  post.likes = l;
  post.earned = gain;
  w.people.me.followers += gain;
  post.comments.push(
    {
      by: a,
      text:
        comments[kind] ||
        one(
          [
            "amo quando você aparece por aqui ♡",
            "eu tava precisando ver isso hoje 💜",
            "tá, agora quero saber a história toda",
            "mais posts assim, por favor!",
          ],
          count,
        ),
    },
    {
      by: b,
      text: post.location
        ? "me leva pra " + post.location + " da próxima vez?"
        : one(
            ["já salvei nos favoritos", "adorei demais 🫶", "eu aqui curtindo em tempo recorde kkk"],
            count,
          ),
    },
  );
  w.notes.unshift(
    {
      by: a,
      what: "e mais " + (gain - 1) + " pessoas começaram a seguir você.",
      time: post.time,
      post: post.id,
    },
    { by: b, what: "comentou na sua publicação.", time: post.time, post: post.id },
    { by: a, what: "e mais " + (l - 1) + " pessoas curtiram seu post.", time: post.time, post: post.id },
  );
}
export function promptFor(w: World, person: Person, id: string, thread: Msg[], r?: Session) {
  const memories = w.rooms
    .filter((x) => x.id !== r?.id && x.people.includes(id) && x.chat.some((m) => m.by === "me"))
    .slice(0, 4)
    .map((x) => x.scene.title + ": " + (x.memory || recap(x)));
  const pins = [
    ...(w.dms[id] || []),
    ...w.rooms.filter((x) => x.people.includes(id)).flatMap((x) => x.chat),
  ]
    .filter((m) => m.pin)
    .slice(-4)
    .map((m) => w.people[m.by]?.name + ": " + clip(m.text));
  const user = first(w.people.me);
  const sys =
    "Você é " +
    first(person) +
    ". " +
    person.voice +
    " Você conversa com " +
    user +
    " em português brasileiro, em tom casual. " +
    (r
      ? "Vocês estão em " +
        r.scene.place +
        ". " +
        r.scene.setting +
        " Escreva uma ação entre asteriscos e uma fala curta."
      : "Escreva como numa troca de mensagens entre amigos.") +
    ([...(memories || []), ...pins].length
      ? " Lembre do que viveram juntos. " + [...memories, ...pins].join(" ")
      : "") +
    " Responda diretamente em uma ou duas frases. /no_think";
  const history = thread
    .filter((m) => m.by !== "system")
    .slice(-6)
    .map((m) => ({
      role: m.by === id ? "assistant" : "user",
      content:
        m.by !== id && m.by !== "me"
          ? w.people[m.by].name + " disse “" + cut(m.text, 240) + "”"
          : cut(m.text || "Te mandei uma foto!", 340),
    }));
  const turns: { role: string; content: string }[] = [];
  for (const m of history) {
    if (turns.at(-1)?.role === m.role) turns.at(-1)!.content += "\n" + m.content;
    else if (turns.length || m.role === "user") turns.push(m);
  }
  return [
    { role: "system", content: sys },
    { role: "user", content: "Achei que você não vinha hoje." },
    {
      role: "assistant",
      content: r
        ? "*Sorrio de canto.* Eu ia perder a chance de te ver? Nem pensar!"
        : "eu jamais ia perder a chance de te ver kkk",
    },
    ...turns,
  ];
}

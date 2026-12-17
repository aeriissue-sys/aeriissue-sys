# Starligth

Rede social de roleplay em português. Crie personagens em saves separados, convide amigos e converse com personagens que lembram dos encontros. O jogo inclui posts, stories, Flashes, grupos, a aba História e a progressão de fama.

![Céu do Starligth](public/img/horizon.webp)

## O que vem nesta edição

O projeto inclui o jogo, a arte, o servidor e os testes. A publicação roda em um Cloudflare Worker. O D1 guarda contas e saves. O R2 guarda as fotos e os vídeos enviados pelos jogadores. O repositório serve para manter o código sob seu controle.

**A instalação começa vazia.** A edição anterior continua com os saves e as mídias dela. A mesma pessoa terá um identificador novo aqui. Para preservar histórias antigas, mantenha a versão original acessível até ter uma cópia autorizada dos dados, conferir os arquivos de mídia e confirmar a correspondência entre as contas. Nunca envie bancos, chaves pessoais ou conversas para o GitHub.

## Publicar pela sua conta

1. Use um repositório **privado** no GitHub. Se recebeu o projeto em ZIP, extraia-o e envie o conteúdo da pasta `starligth`. O arquivo `package.json` precisa aparecer na raiz, ao lado de `app`, `public` e `worker`.
2. No [painel da Cloudflare](https://dash.cloudflare.com/), confira o plano e os [valores do R2](https://developers.cloudflare.com/r2/pricing/). O armazenamento de mídias usa uma [assinatura do R2](https://developers.cloudflare.com/r2/get-started/), com franquia mensal e cobrança por uso excedente. Só ative o serviço se aceitar as condições. Mantenha o armazenamento privado.
3. Em **Workers & Pages**, selecione **Create application** e **GitHub**. Conceda acesso apenas ao repositório do jogo. Escolha o projeto e confira os campos abaixo.
4. Selecione **Save and Deploy** e abra o endereço `workers.dev` gerado. O Wrangler solicita os recursos na primeira publicação. Confira os vínculos **DB** com D1 e **BUCKET** com R2 nas configurações do Worker. A primeira chamada do jogo cria as tabelas que ainda não existem.
5. Crie uma conta, guarde o código pessoal e crie um save. Saia e entre novamente. Em uma janela privativa, crie outra conta, use um convite e confirme que só o save compartilhado aparece. Envie uma foto pequena e teste quem pode vê-la antes de distribuir o link.

| Campo | Valor |
| --- | --- |
| Nome do Worker | `starligth` |
| Pasta do projeto | Raiz do repositório |
| Branch de produção | `main` |
| Versão do Node | 24 |
| Comando de build | `npm run build` |
| Comando de deploy | `npm run deploy` |

Use a [integração do GitHub com Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/) para publicar mudanças da branch de produção. Mantenha as prévias de outras branches desativadas se elas compartilhariam a base real de jogadores. Antes de mudar o nome do Worker, verifique a conta, o domínio e os vínculos com o banco e o armazenamento. Faça backups privados do D1 e dos objetos do R2 antes de migrar.

## Entrar e convidar

- Abra **Entrar ou criar conta** e escolha **Criar conta**. Use uma chave de acesso do aparelho ou opte por uma conta só com código pessoal. O jogo funciona sem uma conta de desenvolvedor.
- Guarde o código pessoal em um gerenciador de senhas. Ele abre todos os seus saves. Se perder seus métodos de entrada, não há recuperação por e-mail. Enquanto ainda estiver na conta, o ícone de chave em **Meus saves** permite renovar o código e encerrar as outras sessões. Antes de trocar de domínio, confirme que guardou o código, pois a chave de acesso fica vinculada ao domínio.
- Para chamar uma pessoa, use **Convidar** na tela do save. Esse convite vale 24 horas, pode ser cancelado e funciona uma vez. Ao gerar outro, você substitui o convite pendente. Envie só o link do convite.
- A IA local é opcional e baixa o modelo no dispositivo quando ativada. As respostas guiadas funcionam sem o download. A instalação não exige chaves de API de IA.

## Rodar em um computador

Com [Node.js 24](https://nodejs.org/) instalado, abra o terminal na pasta do projeto e execute uma linha por vez.

```sh
npm ci
npm run check
npm run dev
```

O último comando abre o servidor local. Use o endereço exibido no terminal com `localhost` para testar chaves de acesso. O armazenamento de desenvolvimento fica em `.wrangler`. Os testes usam contas fictícias e uma instância descartável do Worker. O comando `check` faz uma simulação de deploy sem publicar.

Se preferir publicar pelo terminal, depois de verificar a conta e os custos, execute `npx wrangler login` e `npm run publish:worker`. O [provisionamento do Wrangler](https://developers.cloudflare.com/changelog/post/2025-10-24-automatic-resource-provisioning/) pode preencher os identificadores dos recursos no arquivo de configuração. Preserve os vínculos em publicações futuras.

## Onde editar

| Área | Caminho |
| --- | --- |
| Entrada, login e escolha dos saves | `app/home.tsx`, `app/access.tsx` |
| Feed, mensagens, perfis e História | `app/orbita.tsx` |
| Aparência e imagens | `app/globals.css`, `public/img` |
| Personagens, memória e fama | `app/world.ts`, `app/engine.ts`, `app/api/game.ts` |
| Sessões, arquivos e acesso aos saves | `app/api`, `worker/index.ts` |
| Tabelas e publicação | `drizzle`, `wrangler.jsonc` |
| Verificações do jogo e do servidor | `scripts` |

O servidor aceita imagens JPEG convertidas pelo cliente de até 3,8 MB e vídeos MP4 ou WebM de até 24 MB. O limite do documento de um save é 1,9 MB antes das mídias externas. Acompanhe o consumo de requisições, banco e armazenamento ao aumentar o número de jogadores. As licenças da fonte e das bibliotecas de IA ficam ao lado dos arquivos correspondentes em `public`.

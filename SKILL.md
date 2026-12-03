---
name: criador-de-carrosseis-simples
description: >
  Cria os CARROSSÉIS do Instagram do Coletivo Emaús (@coletivo_emaus), em 3:4
  (1080x1440), do pedido à entrega: as perguntas do carrossel (fotos enviadas ou
  geradas no Higgsfield, quantos slides, texto ou não, fonte por tipo de post,
  animar um slide ou tudo), cenas no mundo da marca (azul ultramar + luz de
  ouro), copy no tom da marca, e a entrega em PSD ÚNICO SEM CORTE (largura =
  1080 × nº de slides) com cada foto e cada texto em camada própria (texto
  editável em Helvetica Neue ou nas fontes da marca) e linhas-guia nas divisas;
  ou, se for animado, MP4 1080x1440 por slide (e um único, se pedir), sem PSD.
  Também faz a versão em HTML com estratégia, estrutura em 6 posições, crítica
  com notas e o carrossel vivo. Use SEMPRE que pedirem carrossel, "post em
  carrossel", "slides pro Instagram", "monta o PSD", "põe legenda/texto nas
  fotos", "anima esse slide", "carrossel animado", "capa de carrossel",
  "legenda pro carrossel", ou quiserem revisar um carrossel pronto, mesmo sem
  citar a skill. NÃO use para roteiro de vídeo, thumbnail do YouTube nem motion
  de vídeo longo.
---

# Criador de carrosséis · Coletivo Emaús

Esta skill é da marca **Coletivo Emaús** (streetwear cristão, `@coletivo_emaus`, `coletivoemaus.com`). O que a conta faz, o tom, o mundo das imagens, a gramática do texto e qual fonte usar em cada tipo de post estão em `references/11-marca-emaus.md`: leia antes de tudo. O `MARCA.md` da conta já vem preenchido em `assets/templates/MARCA.md`.

Duas entregas, escolhidas pelas perguntas do carrossel:
- **PSD** (padrão): um arquivo só, sem corte, 1080 × nº de slides por 1440; uma pasta por slide com a foto, a sombra de leitura e cada texto numa camada de texto editável; linhas-guia em cada divisa. `node scripts/psd.mjs carrossel.json`.
- **Animado** (um slide, alguns ou todos): MP4 1080x1440 por slide, e um MP4 único se pedir. Sem PSD (nos slides animados). `node scripts/animar.mjs carrossel.json [--slides 1,3 | --todos] [--junto]`.

O roteiro dos dois é o mesmo `carrossel.json` (modelo em `assets/templates/carrossel-exemplo.json`). A rota em HTML (passos 5 a 8 abaixo) continua disponível para carrosséis desenhados slide a slide.

Um carrossel não é um recipiente de informação. É uma máquina de querer: a capa faz a pessoa querer algo que não queria cinco segundos antes, o slide 2 paga essa promessa, o meio segura, a virada muda o sentido do que veio antes e o último slide pede o próximo passo. Tudo nesta skill serve a isso.

A gramática de estrutura e copy (`references/01` a `06`) foi destilada de carrosséis virais de terceiros; os slides originais não vêm com a skill. Pegue a gramática, nunca o conteúdo, as cenas ou a marca de outra conta. O visual é sempre o da Emaús.

## As três camadas (leia antes de decidir qualquer coisa)

| Camada | O que é | Peso |
|---|---|---|
| **1. Invariantes** | O que faz qualquer carrossel funcionar, em qualquer estilo. São as seis perguntas das posições, uma ideia por frase, capa legível em miniatura, CTA como continuação. | Sempre. É a régua da crítica. |
| **2. Padrão-base** | O ponto de partida: fórmulas de capa, slide 2, slide de regra, virada, CTA, legenda, dispositivos, anatomia fixa, duas fontes, uma cor de destaque. | Ponto de partida quando o pedido não diz outra coisa. Funcionou; não é obrigação. |
| **3. Variações** | Quando sair do padrão (arquétipo, tom, marca, público, formato) e como derivar uma fórmula nova a partir do mecanismo, não da frase. | Só com motivo nomeado no BRIEF. Variar sem motivo vira genérico. |

Referências, na ordem em que você vai precisar:
- `references/01-invariantes.md` · camada 1, as seis perguntas e os portões.
- `references/02-padrao-base.md` · camada 2 visual e estrutural: anatomia, tipografia, cor, catálogo de dispositivos, arquétipos, layouts de capa, regras premium.
- `references/03-copy.md` · camadas 2 e 3 da copy: voz, fórmulas por posição (mecanismo → forma-base → quando trocar → como variar), legenda, anti-padrões, adaptação pro português.
- `references/04-variacoes.md` · camada 3: sinais de troca por arquétipo, tom, marca e formato.
- `references/05-capa.md` · os cinco passos da capa, os dois testes, a fórmula de prompt de imagem, as três rotas de elenco (sem rosto, foto de referência, Soul).
- `references/06-critica.md` · a rubrica de notas, o teste de miniatura, o checklist anti-aislop.
- `references/07-exemplos.md` · como usar os acervos: o da marca (`assets/acervo/`, cenas e carrosséis aprovados da Emaús, vai junto) e o de estudo (`assets/exemplos/todos/`, só local), com o que cada destaque ensina.
- `references/08-carrossel-vivo.md` · a passagem pra versão em movimento: catálogo de movimento por tipo de slide, som, música, storyboard, as ferramentas (`scripts/vivo.sh`) e os testes de diferença zero.
- `references/09-referencia.md` · quando o pedido traz uma referência (post, capturas, vídeo): a referência manda no visual inteiro. Guardar, medir com `scripts/periciar.py`, desmontar em 12 dimensões no `docs/guia-de-estilo.md` (fonte, cor, grade, espaçamento, preenchimento, hierarquia, imagens e como são feitas, formas, textura, ritmo, movimento), ligar no motor e testar contra ela em número e no olho.
- `references/10-atlas-de-fontes.md` · identificar a fonte da referência pelos recortes e achar a equivalente livre (Google Fonts, Fontshare); `scripts/fontes.py` baixa.
- `references/11-marca-emaus.md` · **a marca**: o que performa na conta, tom, imagem, gramática do texto, fonte por tipo de post, licenças e entregas.

## As perguntas do carrossel (sempre, numa mensagem só, antes de começar)

Todo carrossel novo começa com estas perguntas, juntas, numa mensagem curta. Pule só a que o pedido já respondeu.

1. **Fotos:** você vai enviar as fotos ou eu gero no Higgsfield?
   - Se enviar: mande na ordem dos slides (os `hf_...png` do Higgsfield vêm em 9:16; eu reenquadro em 3:4 deixando o excesso fora do canvas). Tento achar o original no Higgsfield pelo id do nome; se não der, uso o enviado.
   - Se gerar: **quantas** imagens e **quais referências** (fotos da peça, do personagem, de cena). Mostro a lista de cenas com o custo em créditos antes de gerar.
2. **Quantos slides?** (a largura do PSD é 1080 × esse número).
3. **Quer texto nas imagens?** Se sim: me passe o texto ou o tema, e eu escrevo a copy no tom da marca.
4. **Qual fonte no carrossel inteiro?** Uma só: Helvetica Neue (a família inteira, com peso por texto), Jimmy, Skribblugh ou Avera. Sugiro pelo tipo de post (`11-marca-emaus.md` §5): história/testemunho/promoção → Helvetica; reflexão → Jimmy; lançamento/palavra de ordem → Skribblugh; versículo/citação → Avera.
5. **Quer o logo?** Se sim: em quais slides (todos, só a capa, capa e final) e onde (topo ou pé; centro, esquerda ou direita). Eu escolho preto ou branco pelo contraste.
6. **Quer animar?** Nenhum slide (só PSD), um ou alguns (quais? esses saem em MP4 e o resto no PSD), ou o carrossel todo (só MP4, sem PSD; diga se quer também um vídeo único).

Regras fixas (não pergunte): **todo carrossel é artístico**: o texto é composto à mão em cada slide, olhando a arte, e vai apertado (entrelinha 0.9 a 1.0, de borda a borda, linhas quase se tocando, enchendo o vazio da arte; ver `11-marca-emaus.md`); texto claro é sempre branco puro; o destaque `[[assim]]` sai na cor mais forte das imagens (`"destaque": "auto"`); a fonte compõe a imagem (texto grande, no espaço que a cena deixa, alinhado às linhas dela), nunca uma legenda jogada em cima. Estilo da casa (`11-marca-emaus.md`, "Pray and destroy"): título manuscrito sobre faixa de pincel vermelho (`"faixa": true`), corpo em Helvetica pequena (nunca justificada) com a expressão-chave em Bold. **Não centralize tudo:** cada bloco vai pro vazio da arte e se alinha ao lado em que está (esquerda, direita ou centro), alternando no slide; use `"lugar": "auto"` e confira o preview. Lockup de escalas (palavra-chave enorme, ligações pequenas) com `{2.4|PALAVRA}`, sublinhado de pincel `__x__` e faixa de trecho `==x==`; texto preto no fundo claro com `"cor": "auto"`. Pra compor, separe o título em linhas ou palavras (`"separar"`) e mexa em cada peça (`"ajustes"`: tamanho, rotação, posição).

Infira o resto e registre como "assumido": tema e frase única (do pedido), arquétipo (pelo resultado: reflexão → share/comentário; lançamento → clique no site; testemunho → follow), tom e elenco do `MARCA.md`, português do Brasil. Teto de créditos do Higgsfield sem perguntar: 30; acima disso, mostre a lista com o custo.

Depois das respostas, preencha `carrossel.json` (um item por slide: `foto`, `ajuste`, `sombra`, `textos` com `peso` (na Helvetica), `tamanho`, posição e `[[destaque]]`; `animar`, `movimento`, `video` para os animados; no topo `fonte`, `destaque` e `logo`) e mostre a copy antes de gerar os arquivos. Para a cena se mexer de verdade (cabelo, luz, pessoa andando), anime a imagem no Higgsfield (imagem → vídeo, 3:4 ou 9:16) e ponha o clipe em `"video"` do slide.

## A rota rápida (fotos + texto → PSD ou MP4)
1. Respostas das perguntas → `carrossel.json` (copy no tom da marca, fonte pelo tipo de post, ouro numa expressão por slide, margem 64, cabeçalho de três pontas se for editorial).
2. **Parada:** mostre a copy slide a slide e a fonte escolhida; espere o OK.
3. `node scripts/psd.mjs carrossel.json` → `resultados/carrossel.psd` + `_preview.jpg`. Olhe o preview de verdade (Read) antes de entregar. Se o aviso de fonte de reserva aparecer, faltam os arquivos em `assets/fonts/marca/`: avise.
4. Animados: `node scripts/animar.mjs carrossel.json --slides N` (ou `--todos`, `--junto`) → `resultados/animado/slide-NN.mp4` (e `carrossel.mp4`). Confira três quadros de cada (início, meio, fim).
5. Entregue: o PSD (ou os MP4), o preview e a legenda do post no tom da marca.

## O fluxo (cada passo tem uma parada ou um portão)

### 0. Referência (só se veio uma)
Tudo como manda `09-referencia.md`: guarde em `refs/` (link do Instagram: `python3 scripts/baixar-ig.py URL --nome x`, baixa post, carrossel ou reel com os cookies do Chrome logado; nunca diga que o link não abre sem rodar o script); rode `python3 scripts/periciar.py refs/referencia-x --nome x`; abra a folha com as medidas e os recortes `tipo-*` de verdade; identifique a fonte pelo atlas (`10`) e baixe com `scripts/fontes.py`; escreva `docs/guia-de-estilo.md` nas doze dimensões, cada uma com número e com o jeito de reproduzir no motor, fechando com 5 a 7 mecanismos verificáveis; ligue os valores em `src/kit/marca.css` e `fontes.css`. A referência manda no que é visível; estratégia, estrutura, copy e crítica continuam das camadas 1 e 3. O BRIEF ganha a seção 1b com a tabela "da referência / do MARCA / do padrão-base".

### 1. Estratégia (10 linhas, no BRIEF.md)
Resultado → arquétipo. Sentimento em uma palavra (calmo, urgente, certo). A frase única que o carrossel defende. O teste de tema antes de qualquer copy: alguém procuraria isso daqui a um ano, e alguém mandaria um slide pra um amigo? Se a resposta honesta é não, diga à pessoa antes de continuar. Estrutura não salva tema fraco.

### 2. Estrutura (o mapa de slides)
Uma linha por slide com a posição que ocupa (open, hold, spine, rhythm, turn, payoff) e o dispositivo. Rode o teste de ordem: se dois slides do meio podem trocar de lugar, não há história (listicle é a exceção declarada). Marque onde está a virada e que forma ela tem.

### 3. Copy
Escreva todos os slides e a legenda seguindo `03-copy.md`. A capa se escreve por último, com a linha mais forte do carrossel. Passe pelos portões de copy de `01-invariantes.md` antes de mostrar. **Parada: mostre BRIEF.md com estrutura e copy e espere o OK.**

### 4. Capa e cenas (Higgsfield)
Mundo → sujeito → contraste e profundidade → prova na cena → tipo por último (`05-capa.md`). Com elenco ou cena: escreva no BRIEF as cenas (capa, a foto da prova em par, o CTA) com lugar, luz, pose, prova no quadro e onde fica o espaço do texto; gere no Higgsfield pelo MCP, pela rota de elenco do MARCA (foto de referência ou Soul), duas variações por cena, 1K ou 2K, nunca pedindo texto; escolha a limpa, regere só o que vier com rosto diferente, faça upscale do que vier mole; gere o recorte sem fundo e o fundo limpo quando houver vivo. Salve em `assets/` com nomes claros e mostre a folha de contato das escolhidas. Anote os créditos gastos. Sem Higgsfield ou sem créditos: capa tipográfica sobre o azul Emaús. Rode os dois testes da capa (miniatura a 128 px na grade; "serviria pra outro tema?").

### 5. Design em código
Crie a pasta do projeto com `scripts/novo-projeto.py` (copia o motor `src/kit/` com os dispositivos, as fontes, os scripts e os templates). Um HTML por slide em `src/slides/slide-NN.html` (modelos: `slide-template.html` e, pro cartão editorial, `slide-layout-template.html`), texto desenhado pelo código, fotos como camadas. Tokens da marca em `src/kit/kit.css` (já com a Emaús; `K.marca({...})` no slide pro handle e rodapé). Toda palavra gigante passa por `K.fit` e toda linha é posicionada pela base com `K.place`. Antes de desenhar cada slide, abra 3 a 6 exemplos da mesma posição e fundo nos acervos (`assets/acervo/indice.md` e, se existir, `assets/exemplos/indice.md` → `todos/`), como manda `07-exemplos.md`, e tire um atributo de cada. **Com referência dada, os exemplos a abrir são os quadros dela (`refs/frames/ref-x-NN.png`) e os tokens vêm do guia (`marca.css`, `fontes.css`); o acervo entra só pro que a referência não mostra.** Siga a anatomia e o catálogo de dispositivos de `02-padrao-base.md`, alternando o fundo a cada slide. Respeite a margem de 72 px e os dois cantos do Instagram (contador no superior direito, som no inferior direito). Renderize com `node scripts/render.mjs stills` → `resultados/estatico/slide-NN.png`, depois `python3 scripts/folha.py` (folha de contato + teste de miniatura) e `python3 scripts/preview.py`. Compare com `assets/exemplos/aprovado/emaus-psd-com-texto.jpg` e o acervo da marca antes da crítica.

### 6. Crítica
Olhe a folha e a miniatura de verdade. Dê nota de 1 a 10 em cada item de `06-critica.md` (gancho na capa, slide 2 paga a capa, espinha, ritmo, virada, payoff, copy, leitura em miniatura, paleta e fontes, anti-aislop). Corrija os três piores problemas, renderize de novo, repita até toda nota ser 8 ou mais. Mostre a tabela por rodada. Com referência: some a linha "semelhança com a referência" (os mecanismos do guia) e rode `periciar.py` nos nossos PNGs + `comparar-pericia.py` contra a perícia dela; cada REVISAR é um lugar pra olhar. **Parada: folha de contato final + legenda; espere o OK.**

### 7. Entrega A (estático)
Na pasta do projeto: `BRIEF.md`, `docs/copy.md`, `resultados/estatico/slide-NN.png`, `folha.png`, `miniatura.png`, `legenda.txt`, `preview.html`, mais o relatório (notas por rodada, créditos gastos). Diga em três linhas o que melhoraria em seguida. **Se a entrega inclui o vivo: parada aqui, espere o OK dos PNGs.**

### 8. Entrega B (vivo, só se pedido)
Depois do OK: `STORYBOARD.md` na grade de 120 BPM a partir do catálogo de movimento de `08-carrossel-vivo.md` (capa e CTA 8 s, cartões 6 s), uma linha por batida com o som; mostre e espere o OK. Depois: `seek(t)` em cada slide com os acertos declarados em `K.slide({cues})`, `zsh scripts/vivo.sh` (beats → música → MP4 → folhas por batida → testes → preview). Entregue `resultados/slide-NN.mp4`, as folhas, os testes (quadro 0 = PNG com diferença zero, loop, som), a tabela de notas e os créditos. Régua: "o movimento serve à ideia do slide ou é enfeite?"

## Regras que não mudam com a camada
- Uma pasta por carrossel. Nunca leia nem sobrescreva o que está fora dela, a não ser as referências desta skill.
- Texto é texto de verdade: camada de texto editável no PSD ou texto desenhado pelo código, nunca imagem de texto. Nunca peça texto pra IA de imagem.
- PSD: um arquivo só, sem corte, uma pasta por slide, cada foto e cada texto em camada própria, linhas-guia em cada divisa. Sem texto pedido = só as fotos.
- Uma fonte alta e uma quieta (ou dois pesos da mesma). Uma cor principal e uma de destaque por slide. Paleta de 3 ou 4 cores travada no `MARCA.md`.
- Sem referência, o visual É o da marca (`11-marca-emaus.md`: Helvetica Neue + uma voz manuscrita da marca por carrossel, azul Emaús, ouro como único acento, creme, papel, cenas ilustradas em azul ultramar com luz de ouro). Só saia dela se o `MARCA.md` da conta definir outra identidade, o pedido mandar, **ou se veio uma referência: aí a referência manda no visual inteiro e o teste de aceite é contra ela** (`09-referencia.md`). O teste de aceite visual é pôr o slide ao lado de um exemplo da mesma posição (do acervo, ou da referência quando houver): se não parece da mesma família, não está pronto.
- Proibido: texto em degradê, brilho, neon, degradê de tela cheia, texto em cor de destaque abaixo de 90 px, logo de plataforma ou @ dentro da arte, mais de uma palavra gigante por slide.
- "Salve este post" é fraco. CTA é uma palavra-chave que é o tema do post, com entregável de duas ou três partes nomeadas. Exceção: listicle puro pede SAVE e SHARE.
- Sem HyperFrames, sem Remotion, sem Canva. Código puro, Playwright, ffmpeg.
- Prefira a prova em par (ruim × bom, antes × depois) construída com a MESMA cena mudando uma variável. É a prova mais barata e mais forte.
- Paleta bonitinha com imagem fraca vira "aislop". A força da Emaús está na cena (azul + luz de ouro, a peça como ponto mais claro), uma cor de acento, contraste e espaço. O portão de qualidade fica na imagem, não na fonte.
- As fontes Jimmy, Skribblugh e Avera têm licença pessoal/não comercial: em post de venda ou anúncio, avise antes de usar.

## Exemplo rápido de como as camadas decidem

Pedido: "carrossel da história de Gadara pra lançar a oversized Freedom, 6 slides, gera no Higgsfield, com texto, capa animada". Perguntas já respondidas: gerar (6 cenas; peço a foto da estampa e a referência do personagem), 6 slides, com texto, anima o slide 1. Falta só a fonte: história → sugiro Helvetica Neue (editorial), com Skribblugh só no "FREEDOM" do slide 5. Camada 1: seis posições (capa com a pergunta, o jovem acorrentado, a virada quando o barco encosta, o encontro, a peça como consequência, o convite). Camada 2: título embaixo sobre sombra de leitura, ouro numa expressão por slide, cabeçalho de três pontas. Camada 3: CTA da marca ("manda pra aquele amigo que precisa ser encontrado" + site) em vez de "comenta PALAVRA". Entrega: PSD de 6480x1440 com os 6 slides em camadas e `slide-01.mp4` animado (texto palavra por palavra sobre zoom lento). Aviso: Skribblugh tem licença não comercial e isto é lançamento.

# criador-de-carrosseis-simples · Coletivo Emaús

Skill do Claude Code que monta os carrosséis do Instagram do **Coletivo Emaús** ([@coletivo_emaus](https://www.instagram.com/coletivo_emaus/)) em 3:4, 1080x1440.

Cada carrossel começa com as mesmas perguntas: vai enviar as fotos ou gerar no Higgsfield (quantas, com quais referências)? Quantos slides? Quer texto nas imagens? Que tipo de post é, e qual fonte (Helvetica Neue ou uma das três da marca)? Quer animar um slide, alguns ou o carrossel todo?

E entrega:
- **PSD único, sem corte**: largura = 1080 × nº de slides, altura 1440; uma pasta por slide com a foto, a sombra de leitura e **cada texto numa camada de texto editável**; linhas-guia em cada divisa. `node scripts/psd.mjs carrossel.json`
- **Animado**: MP4 1080x1440 por slide (texto entrando palavra por palavra ou subindo, câmera lenta na foto ou o clipe animado no Higgsfield como fundo) e, se pedir, um MP4 único. Sem PSD. `node scripts/animar.mjs carrossel.json [--slides 1,3 | --todos] [--junto]`

O roteiro dos dois é o mesmo `carrossel.json` (modelo em `assets/templates/carrossel-exemplo.json`). A marca inteira (o que performa na conta, tom, imagens, gramática do texto, fonte por tipo de post) está em `references/11-marca-emaus.md`.

| PSD com texto em camadas | Animado (quadros) |
|---|---|
| ![](assets/exemplos/aprovado/emaus-psd-com-texto.jpg) | ![](assets/exemplos/aprovado/emaus-animado-palavra.jpg) |

## Instalar

```bash
git clone https://github.com/coletivoemaus/criador-de-carrosseis-simples.git ~/.claude/skills/criador-de-carrosseis-simples
cd ~/.claude/skills/criador-de-carrosseis-simples && npm i
```

Depois ponha a família Helvetica Neue e as três fontes da marca em `assets/fonts/marca/` (veja `assets/fonts/marca/LEIA.md`; elas não vão pro git). Pronto: é só pedir um carrossel no Claude Code (ou chamar `/criador-de-carrosseis-simples`).

## Fontes

| Chave | Fonte | Onde |
|---|---|---|
| `helvetica` (pesos por texto: ultraleve, fina, leve, regular, media, negrito, pesada, black, e `-italica`) | Helvetica Neue | `assets/fonts/marca/` |
| `jimmy` | TC Jimmy Sans Pro Bold | `assets/fonts/marca/` |
| `skribblugh` | Skribblugh | `assets/fonts/marca/` |
| `avera` | Avera Sans TC Brush | `assets/fonts/marca/` |

Uma fonte por carrossel (`"fonte"` no carrossel.json). O PSD chama cada fonte pelo nome PostScript (`assets/engine/fontes-marca.json`); o Photoshop redesenha as camadas de texto ao abrir. Atenção: Skribblugh é freeware não comercial e as da Tom Chalky têm licença pessoal; para post de venda, confirme a licença comercial.

## Dependências

- Node 18+ com `npm i` na pasta da skill (ag-psd, sharp, playwright, gsap) e o Chromium do Playwright.
- Animação: [HyperFrames](https://github.com/heygen-com/hyperframes) (`npx hyperframes`, baixado sozinho na primeira vez), Chrome e ffmpeg.
- Python 3 com Pillow (folha de contato e teste de miniatura).
- Pro carrossel vivo em HTML: Python com numpy, scipy e Pillow; opencv-python só pro `fundo-limpo.py`.
- Higgsfield (opcional) pra gerar e animar as cenas.

## O que não está no repositório

As fontes com licença pessoal (`assets/fonts/marca/*.otf`) e qualquer acervo de estudo de terceiros (`assets/exemplos/todos/`). A skill funciona sem eles: o preview cai na fonte de reserva e avisa.

## Estrutura

```
SKILL.md                 as perguntas do carrossel, a rota rápida (PSD/MP4), o fluxo completo em HTML, regras
references/01..11        invariantes · padrão-base · copy · variações · capa e cenas · crítica · exemplos · carrossel vivo · referência dada · atlas de fontes · marca Emaús
assets/engine/           fontes-marca.json (chave → nome PostScript) · kit.js · anim.js · kit.css (tokens da Emaús) · dispositivos/ · templates de slide
assets/templates/        carrossel-exemplo.json · MARCA.md (Emaús preenchido) · BRIEF.md · STORYBOARD.md · guia-de-estilo-exemplo-referencia-diferente.md · STORYBOARD-exemplo.md
assets/fonts/            Geist · Geist Mono · DM Serif Display (OFL, reserva) · marca/ (as três da marca, só local)
assets/acervo/           cenas e carrosséis aprovados da Emaús
assets/exemplos/aprovado exemplos de entrega (PSD com texto, animado, carrossel de 16 cenas)
scripts/                 psd.mjs (PSD com camadas) · animar.mjs (MP4) · carrossel-lib.mjs · novo-projeto.py · render.mjs · folha.py · preview.py
                         baixar-ig.py · periciar.py · comparar-pericia.py · fontes.py · musica.py · vivo.sh · testes-vivo.py · fundo-limpo.py · acervo.mjs · ocr.swift
evals/                   quatro casos de teste
```

Base: fork de [Felpborges/criador-de-carrosseis-simples](https://github.com/Felpborges/criador-de-carrosseis-simples), adaptado para a marca Coletivo Emaús.

## Carrossel vivo

Depois do estático aprovado: storyboard na grade de 120 BPM, `seek(t)` em cada slide com os acertos declarados, e `zsh scripts/vivo.sh` faz o resto: beats → música sintetizada em numpy (uma só, a editorial: nesta versão não há escolha de estilo) (-14 LUFS, loop circular) → MP4 por slide (quadros direto no ffmpeg) → folhas por batida → testes (quadro 0 = PNG com diferença zero, último quadro = quadro 0, som na emenda) → preview.

Rota: código puro. Sem HyperFrames, sem Remotion, sem Canva.

## Referência dada

Sem referência a skill entrega o padrão-base. Com referência (post, capturas, vídeo), a referência manda no visual inteiro: `scripts/baixar-ig.py URL --nome x` baixa o post do Instagram (precisa de `python3 -m pip install --user gallery-dl` e do Chrome logado no Instagram); `scripts/periciar.py` mede paleta, texto (tamanhos, níveis, alinhamento, margem, entrelinha), preenchimento, área e luz das imagens, textura, formas e anatomia fixa, com as medidas desenhadas por cima dos quadros e recortes das maiores linhas pra identificar a fonte (`references/10-atlas-de-fontes.md`); `scripts/fontes.py` baixa a equivalente livre; `src/kit/marca.css` e `fontes.css` ligam tudo no motor sem reescrever o kit; `scripts/comparar-pericia.py` mede os nossos PNGs contra ela e diz onde olhar; `folha.py --lado refs/frames` põe os dois lado a lado. O protocolo das doze dimensões está em `references/09-referencia.md`, e um guia real de uma referência de outro estilo em `assets/templates/guia-de-estilo-exemplo-referencia-diferente.md`.

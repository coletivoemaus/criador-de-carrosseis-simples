# Exemplos: o acervo da marca primeiro, a gramática de terceiros só como estudo

## Acervo da marca (`assets/acervo/`, vai junto com a skill)
As cenas e os carrosséis aprovados do Coletivo Emaús: `assets/acervo/emaus/cena-NN.jpg`, `assets/acervo/indice.md` (posição, fundo, onde cabe o texto) e `assets/acervo/licoes.md` (o que cada um ensina). Os carrosséis inteiros ficam em `assets/exemplos/aprovado/emaus-*.jpg`. Antes de entregar, compare com eles: é a mesma família (azul ultramar + luz de ouro, Helvetica + uma voz manuscrita)? Quando um carrossel novo passar na crítica, acrescente-o com `node scripts/acervo.mjs add <pasta-do-projeto> --post NNN --titulo "…" --posicoes capa,slide2,regra,…` e preencha `indice.md` e `licoes.md`.

## Acervo de estudo (`assets/exemplos/todos/`, só local, opcional)
Os slides que deram origem à gramática-base são de terceiros e não vão no repositório. Se a pasta existir na máquina, as tabelas abaixo dizem o que cada destaque ensina; se não existir, siga as tabelas como texto e o acervo da marca como imagem. O teste de aceite visual é sempre contra o acervo da marca.

## Como usar antes de desenhar
1. Pra cada slide, abra 3 a 6 exemplos da **mesma posição e do mesmo fundo** (acervo da marca primeiro). Olhe de verdade (Read na imagem).
2. Tire **uma coisa de cada referência**: a escala de uma, a grade de outra, o cabeçalho de outra. Seis referências, seis atributos.
3. Pegue a gramática (grade, escala, dispositivo, ritmo), nunca o conteúdo, a cena, o rosto ou a marca de outra conta.
4. Copie o princípio da alternância de fundos, não a sequência.

## Capas (`capa-*`)
| Arquivo | O que ensina |
|---|---|
| capa-02-s01 | Capa de revista: cabeçalho com data · nome · título; três vozes (itálica leve / GIGANTE / bold menor); ele como personagem numa cena (rede de tênis); capas antigas como props 3D. |
| capa-04-s01 | Mundo que não ilustra o tema (pinguim lendo jornal na Antártida pra um post sobre imagem); rodapé em trio; serifa gigante branca. |
| capa-10-s01 | Três camadas (papoulas desfocadas na frente, ele deitado com a ovelha, céu chapado); uma palavra em laranja; rodapé "5 RULES. ONE IMAGE. 97,800 LIKES." |
| capa-16-s01 | "steal my carousel layouts": prova na cena (as capas antigas espalhadas no chão com sombra real). |
| capa-20-s01 | Astronauta abraçando a Terra num campo de flores: sujeito reconhecível, sentimento antes do tema; título cruza o sujeito. |
| capa-22-s01 | O viral (97,9k): "best font Pairings" com o "Pa" em quadrado de tabela periódica; borrow (Breaking Bad). Título simples, prova pela cena. |
| capa-24-s01 | Capa com BLUR: quatro capas desfocadas em primeiro plano (a resposta está ali e você não pode ter); rodapé "4 posts · 1 idea · 12000 SAVES". |
| capa-26-s01 | Carro em chamas no deserto, ele numa cadeira de camping: a cena da "tensão"; duas capas antigas em pé. |
| capa-28-s01 | Binário "cheap v/s expensive" com setas desenhadas à mão e os dois cartões lado a lado. |
| capa-34-s01 | "brand WORLD": palavra gigante em caps na cor de destaque, serifa itálica branca em cima, astronauta em lótus. |
| capa-36-s01 | Intruso: um tomate em cima da TV antiga no deserto; "attention isn't won. it's re-won". |

## Slide 2 (`slide2-*`)
| Arquivo | O que ensina |
|---|---|
| slide2-10-s02 | Tese + "nobody teaches this" + índice de 5 pílulas numeradas. |
| slide2-20-s02 | "Emotion is the story" + 2 parágrafos + grade 3×2 de caixas brancas com borda laranja + ferroada final. |
| slide2-24-s02 | Paga a capa: as 4 capas agora nítidas, conectadas por linhas, com os saves de cada uma e o total. |
| slide2-26-s02 | Tese + grade de 6 caixas conectadas + 3 capas-exemplo embaixo. |
| slide2-28-s02 | Diagnóstico sem insulto: "Two people post the same idea…" + dois mockups de iPhone. |

## Slides de regra (`regra-*`)
| Arquivo | O que ensina |
|---|---|
| regra-20-s03 / s06 | O template de regra: etiqueta laranja inclinada com número por extenso sobre a palavra gigante; definição itálica; par ✗/✓ com a MESMA sala mudando uma variável; rótulos de uma palavra; linha de leitura. Fundo linho × preto. |
| regra-16-s02 | Círculo numerado + nome + três linhas separadas por fio + barra laranja de veredito; a mesma capa re-diagramada à esquerda. |
| regra-06-s02 | Listicle de estéticas: a mesma capa em outro look + "use quando / pule quando" + termo de busca. |
| regra-14-s04 | Tabela de 2 colunas com cabeçalho laranja + frase de escolha. |
| regra-28-s05 | "locked palette": prova com três capas em cores erradas × três na paleta travada. |
| regra-08-s02 | GRADE ONE: mesma foto, uma variável (a luz), par com legenda de leitura. |
| regra-18-s03 | Ficha técnica: FONT PAIRINGS / COLOURS com hex / USE CASES. |
| regra-10-s05 | Checklist com ✓ ao lado da capa + fecho em caixa. |
| regra-26-s04 | Número vertical na margem + nome + "Wins saves and authority" + capa anotada com as partes nomeadas. |

## Listicle (`listicle-*`)
| Arquivo | O que ensina |
|---|---|
| listicle-22-s02 | O par de fontes É o design: a palavra de cima numa fonte, a de baixo na outra, foto de mundo atrás, 3 palavras. |
| listicle-12-s05 | A mesma ideia um mês depois, com pílula branca de rótulo. |
| listicle-17-s04 | Dois cartões de cor com nome e hex ocupando o slide inteiro. |

## Virada (`virada-*`)
| Arquivo | O que ensina |
|---|---|
| virada-20-s09 | Foto grande (Homem-Aranha na rede) + "Don't ask 'does it look good.'" Nenhum dispositivo. |
| virada-26-s09 | "You don't have a content problem" + diagrama radial com o resultado no centro. |
| virada-28-s08 / s09 | "You don't need a designer or a budget" sobre silhueta em movimento; depois o slide só texto em papel: "Expensive was never money or talent." |

## CTA (`cta-*`)
| Arquivo | O que ensina |
|---|---|
| cta-02-s09 | A cena recorrente do CTA (praia + quiosque neon), cantos com nome e bordão, "comment UNCOPY" gigante, "must be following" pequeno. |
| cta-28-s10 | Retrato com prisma + "comment PREMIUM for the checklist" + a nota "'Save this' is weak. 'Comment PREMIUM' is strong." |
| cta-14-s09 | O CTA de listicle: SAVE / SHARE, sem palavra-chave. |

## Referência dada (`assets/exemplos/referencia-dada/`, só local)

Exemplo de ponta a ponta da rota de `09-referencia.md` numa referência de outro estilo (o carrossel "Flowpilot": SaaS claro, UI desenhada, Switzer + serifa itálica): a folha da perícia com as medidas desenhadas (`flowpilot-folha-pericia.jpg`), a perícia em números (`flowpilot-pericia.md`), o lado a lado nosso × referência (`flowpilot-lado-a-lado.png`) e a comparação numérica (`flowpilot-comparacao.md`). Mais a perícia de um post do padrão-base (`folha-pericia.jpg`) pra ver a ferramenta no padrão-base. O guia escrito a partir disso está em `assets/templates/guia-de-estilo-exemplo-referencia-diferente.md`.

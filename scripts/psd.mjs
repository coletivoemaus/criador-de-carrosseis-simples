// Monta o carrossel inteiro num PSD só, sem corte (largura = 1080 × nº de slides, altura 1440),
// com uma pasta por slide: a foto numa camada, a sombra de leitura (opcional) noutra e cada texto
// numa CAMADA DE TEXTO EDITÁVEL (fonte da marca pelo nome PostScript). Linhas-guia em cada divisa.
//
//   node scripts/psd.mjs carrossel.json [saida.psd]
//
// Formato do carrossel.json: assets/templates/carrossel-exemplo.json (o mesmo arquivo serve ao animar.mjs).
// [[palavra]] = trecho na cor de destaque. \n = quebra de linha. tracking em milésimos de em (igual ao Photoshop).
// Sem "textos" no slide = só a foto (o PSD clássico, sem texto).
// O preview usa as fontes instaladas na máquina ou os arquivos de assets/fonts/marca/;
// sem elas usa a reserva e avisa. O Photoshop redesenha as camadas de texto ao abrir com a fonte de verdade.
import fs from 'node:fs'; import path from 'node:path';
import { SW, SH, pega, lerSpec, carregaFontes, hex, trechos, estiloTexto, htmlTexto, medeLinhas, medeDecor, htmlDecor, corAuto, limpa, htmlBandas, caixaBandas, FILTRO_FAIXA, abrePagina, separaTexto, posiciona, fonteCarregou, DESTAQUE, normaliza, corDestaque, baseSlide, logoNoSlide, escolheLogo, LOGOS } from './carrossel-lib.mjs';

const { writePsdBuffer } = pega('ag-psd'); const sharp = pega('sharp'); const { chromium } = pega('playwright');
const [arqSpec, arqSaida] = process.argv.slice(2);
if (!arqSpec) { console.log('uso: node scripts/psd.mjs carrossel.json [saida.psd]'); process.exit(1); }
const { spec, rel } = lerSpec(arqSpec);
const N = spec.slides.length, W = SW * N, H = SH;
let saida = rel(arqSaida || spec.saida || 'resultados/carrossel.psd');
if (W > 30000) saida = saida.replace(/\.psd$/i, '.psb'); // o Photoshop só abre acima de 30000 px como PSB
const { FONTES, css } = carregaFontes(spec, rel);
const PS_ALIN = { esquerda: 'left', centro: 'center', direita: 'right' };
const raw = async (img) => { const { data, info } = await img.ensureAlpha().raw().toBuffer({ resolveWithObject: true }); return { width: info.width, height: info.height, data: new Uint8ClampedArray(data.buffer, data.byteOffset, data.length) }; };

const { browser, page } = await abrePagina(chromium, css);
const faltando = new Set();
async function rasterHtml(est, html, folga = 0) {
  const r = await page.evaluate(async ({ est, html, folga }) => {
    document.body.innerHTML = ''; const e = document.createElement('div'); e.className = 't'; Object.assign(e.style, est); e.innerHTML = html; document.body.appendChild(e);
    await document.fonts.ready; const b = e.getBoundingClientRect(); const f = folga * parseFloat(est.fontSize);
    return { x: Math.floor(b.left - f), y: Math.floor(b.top - f), w: Math.ceil(b.width + 2 * f), h: Math.ceil(b.height + 2 * f) };
  }, { est, html, folga });
  const x0 = Math.max(0, r.x), y0 = Math.max(0, r.y), w = Math.min(SW, r.x + r.w) - x0, h = Math.min(SH, r.y + r.h) - y0;
  const png = await page.screenshot({ omitBackground: true, clip: { x: x0, y: y0, width: w, height: h } });
  return { png, x: x0, y: y0, w, h };
}
async function rasterTexto(tx) {
  const ras = await rasterHtml(estiloTexto(tx, FONTES), htmlTexto(tx));
  if (!(await fonteCarregou(page, tx.fonte))) faltando.add(`${tx.fonte} (${FONTES[tx.fonte].ps})`);
  return ras;
}
// a pincelada atrás das linhas (camada de imagem logo abaixo do texto)
async function rasterFaixa(tx) {
  const est = estiloTexto(tx, FONTES), html = htmlTexto(tx);
  const L = await medeLinhas(page, est, html); const dec = /data-[ub]=/.test(html) ? await medeDecor(page, est, html) : [];
  if (!tx.faixa && !dec.length) return null;
  const c = caixaBandas(L, { ...tx, tamanho: Math.max(tx.tamanho, ...dec.map((r) => r.fs)) });
  await page.evaluate((h) => { document.body.innerHTML = h; }, `${FILTRO_FAIXA}<div style="position:absolute;left:0;top:0;width:${SW}px;height:${SH}px;filter:url(#pincel)">${tx.faixa ? htmlBandas(L, tx) : ''}${htmlDecor(dec, tx)}</div>`);
  const x0 = Math.max(0, Math.floor(c.x)), y0 = Math.max(0, Math.floor(c.y)), w = Math.min(SW, Math.ceil(c.x1)) - x0, h = Math.min(SH, Math.ceil(c.y1)) - y0;
  return { png: await page.screenshot({ omitBackground: true, clip: { x: x0, y: y0, width: w, height: h } }), x: x0, y: y0 };
}

// camada de texto editável (ag-psd): caixa de texto com a fonte pelo nome PostScript
function camadaTexto(tx, ras, left) {
  const f = FONTES[tx.fonte]; const partes = trechos(tx.texto).map((p) => ({ ...p, t: p.t.replace(/\r?\n/g, '\r') }));
  const base = { font: { name: f.ps }, fontSize: tx.tamanho, autoLeading: false, leading: Math.round(tx.tamanho * (tx.entrelinha || 1.1) * 100) / 100, tracking: tx.tracking || 0, fillColor: hex(tx.cor) };
  const estilo = (p) => { let st = p.k === 1 ? base : { ...base, fontSize: Math.round(tx.tamanho * p.k * 10) / 10, leading: Math.round(tx.tamanho * p.k * (tx.entrelinha || 1.1) * 100) / 100 };
    if (p.d) st = tx.negrito ? { ...st, font: { name: FONTES[tx.negrito].ps } } : { ...st, fillColor: hex(tx.destaque || DESTAQUE) }; return st; };
  return {
    name: tx.nome || limpa(tx.texto).replace(/\s+/g, ' ').slice(0, 40),
    left: left + ras.x, top: ras.y,
    text: {
      text: partes.map((p) => p.t).join(''), transform: (() => { const r = ((tx.rotacao || 0) * Math.PI) / 180; return [Math.cos(r), Math.sin(r), -Math.sin(r), Math.cos(r), left + tx.x, tx.y]; })(), antiAlias: 'smooth', shapeType: 'box',
      boxBounds: [0, 0, tx.largura || 936, Math.ceil(ras.h + tx.tamanho * 0.6)],
      style: base, styleRuns: partes.map((p) => ({ length: p.t.length, style: estilo(p) })),
      paragraphStyle: { justification: PS_ALIN[tx.alinhamento || 'esquerda'] },
    },
  };
}

const destaque = await corDestaque(spec, rel, sharp);
console.error(`fonte do carrossel: ${spec.fonte || 'helvetica'} · destaque: ${destaque}`);
const filhos = [], compostos = [];
for (let i = 0; i < N; i++) {
  const s = spec.slides[i]; const left = i * SW; const pasta = { name: `Slide ${String(i + 1).padStart(2, '0')}`, opened: true, children: [] };
  const base = await baseSlide(s, rel, sharp); const comp = [{ input: base.png, left: 0, top: 0 }];
  for (const p of base.pecas) pasta.children.push({ name: p.nome, left: left + p.x, top: p.y, imageData: await raw(sharp(p.png)) });
  if (s.foto) console.error(`slide ${i + 1}: ${path.basename(s.foto)}`);
  const pecasTexto = [];
  const lg0 = logoNoSlide(spec, i + 1); const textos = await posiciona(spec, s, base.png, page, FONTES, destaque, sharp, lg0 ? [{ x: lg0.x, y: lg0.y, w: lg0.t, h: lg0.t }] : []);
  for (const t0 of textos) pecasTexto.push(...(await separaTexto(page, normaliza(spec, t0.cor === 'auto' ? { ...t0, cor: await corAuto(base.png, t0, sharp) } : t0, FONTES, destaque), FONTES)));
  for (const tx of pecasTexto) { // pinceladas primeiro (faixas, sublinhados): nenhuma cobre o texto vizinho
    const fx = await rasterFaixa(tx); if (!fx) continue; pasta.children.push({ name: `Pincel · ${tx.nome || 'texto'}`, left: left + fx.x, top: fx.y, imageData: await raw(sharp(fx.png)) }); comp.push({ input: fx.png, left: fx.x, top: fx.y });
  }
  for (const tx of pecasTexto) {
    const ras = await rasterTexto(tx);
    const L = camadaTexto(tx, ras, left); L.imageData = await raw(sharp(ras.png)); pasta.children.push(L);
    comp.push({ input: ras.png, left: ras.x, top: ras.y });
  }
  const lg = logoNoSlide(spec, i + 1);
  if (lg) {
    const v = await escolheLogo(base.png, lg, sharp); const png = await sharp(LOGOS[v]).resize(lg.t, lg.t).png().toBuffer();
    pasta.children.push({ name: `Logo (${v})`, left: left + lg.x, top: lg.y, imageData: await raw(sharp(png)) }); comp.push({ input: png, left: lg.x, top: lg.y });
  }
  const png = await sharp({ create: { width: SW, height: SH, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 1 } } }).composite(comp).png().toBuffer();
  compostos.push({ input: png, left, top: 0 }); filhos.push(pasta);
}
await browser.close();

const composto = await sharp({ create: { width: W, height: H, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 1 } } }).composite(compostos).png().toBuffer();
const psd = {
  width: W, height: H, children: filhos, imageData: await raw(sharp(composto)),
  imageResources: {
    resolutionInfo: { horizontalResolution: 72, horizontalResolutionUnit: 'PPI', widthUnit: 'Inches', verticalResolution: 72, verticalResolutionUnit: 'PPI', heightUnit: 'Inches' },
    gridAndGuidesInformation: { guides: Array.from({ length: N + 1 }, (_, k) => ({ location: k * SW, direction: 'vertical' })) },
  },
};
fs.mkdirSync(path.dirname(saida), { recursive: true });
fs.writeFileSync(saida, Buffer.from(writePsdBuffer(psd, { invalidateTextLayers: true, noBackground: true, psb: W > 30000 })));
const prev = saida.replace(/\.ps[db]$/i, '') + '_preview.jpg';
await sharp(composto).resize(Math.round(W / 2), Math.round(H / 2)).jpeg({ quality: 85 }).toFile(prev);
console.log('ok', saida, `${W}x${H}`, `${N} slides`, `${filhos.reduce((a, p) => a + p.children.length, 0)} camadas`);
console.log('preview', prev);
if (W > 30000) console.log('aviso: passou de 30000 px de largura (mais de 27 slides): o Photoshop exige PSB; salvo no formato grande');
if (faltando.size) console.log('aviso: o preview usou a fonte de reserva em', [...faltando].join(', '), '→ no Photoshop, com a fonte instalada, a camada usa a fonte certa');

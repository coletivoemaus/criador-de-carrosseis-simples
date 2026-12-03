// Monta o carrossel inteiro num PSD só, sem corte (largura = 1080 × nº de slides, altura 1440),
// com uma pasta por slide: a foto numa camada, a sombra de leitura (opcional) noutra e cada texto
// numa CAMADA DE TEXTO EDITÁVEL (fonte da marca pelo nome PostScript). Linhas-guia em cada divisa.
//
//   node scripts/psd.mjs carrossel.json [saida.psd]
//
// Formato do carrossel.json: assets/templates/carrossel-exemplo.json (o mesmo arquivo serve ao animar.mjs).
// [[palavra]] = trecho na cor de destaque. \n = quebra de linha. tracking em milésimos de em (igual ao Photoshop).
// Sem "textos" no slide = só a foto (o PSD clássico, sem texto).
// O preview usa as fontes instaladas na máquina (Adobe Fonts ativas) ou os .otf de assets/fonts/marca/;
// sem elas usa a reserva e avisa. O Photoshop redesenha as camadas de texto ao abrir com a fonte de verdade.
import fs from 'node:fs'; import path from 'node:path';
import { SW, SH, pega, lerSpec, carregaFontes, hex, trechos, estiloTexto, htmlTexto, abrePagina, fonteCarregou, DESTAQUE } from './carrossel-lib.mjs';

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
async function rasterTexto(tx) {
  const r = await page.evaluate(async ({ est, html }) => {
    document.body.innerHTML = ''; const e = document.createElement('div'); e.className = 't'; Object.assign(e.style, est); e.innerHTML = html; document.body.appendChild(e);
    await document.fonts.ready; const b = e.getBoundingClientRect();
    return { x: Math.floor(b.left), y: Math.floor(b.top), w: Math.ceil(b.width), h: Math.ceil(b.height) };
  }, { est: estiloTexto(tx, FONTES), html: htmlTexto(tx) });
  if (!(await fonteCarregou(page, tx.fonte))) faltando.add(`${tx.fonte} (${FONTES[tx.fonte].ps})`);
  const x0 = Math.max(0, r.x), y0 = Math.max(0, r.y), w = Math.min(SW, r.x + r.w) - x0, h = Math.min(SH, r.y + r.h) - y0;
  const png = await page.screenshot({ omitBackground: true, clip: { x: x0, y: y0, width: w, height: h } });
  return { png, x: x0, y: y0, w, h };
}

// camada de texto editável (ag-psd): caixa de texto com a fonte pelo nome PostScript
function camadaTexto(tx, ras, left) {
  const f = FONTES[tx.fonte]; const partes = trechos(tx.texto).map((p) => ({ ...p, t: p.t.replace(/\r?\n/g, '\r') }));
  const base = { font: { name: f.ps }, fontSize: tx.tamanho, autoLeading: false, leading: Math.round(tx.tamanho * (tx.entrelinha || 1.1) * 100) / 100, tracking: tx.tracking || 0, fillColor: hex(tx.cor) };
  return {
    name: tx.nome || tx.texto.replace(/\[\[|\]\]/g, '').replace(/\s+/g, ' ').slice(0, 40),
    left: left + ras.x, top: ras.y,
    text: {
      text: partes.map((p) => p.t).join(''), transform: [1, 0, 0, 1, left + tx.x, tx.y], antiAlias: 'smooth', shapeType: 'box',
      boxBounds: [0, 0, tx.largura || 936, Math.ceil(ras.h + tx.tamanho * 0.6)],
      style: base, styleRuns: partes.map((p) => ({ length: p.t.length, style: p.d ? { ...base, fillColor: hex(tx.destaque || DESTAQUE) } : base })),
      paragraphStyle: { justification: PS_ALIN[tx.alinhamento || 'esquerda'] },
    },
  };
}

function svgSombra(sb, altura) {
  const c = sb.cor || '#0B0B12';
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${SW}" height="${altura}"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c}" stop-opacity="0"/><stop offset="1" stop-color="${c}" stop-opacity="${sb.opacidade ?? 0.85}"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/></svg>`);
}

const filhos = [], compostos = [];
for (let i = 0; i < N; i++) {
  const s = spec.slides[i]; const left = i * SW; const pasta = { name: `Slide ${String(i + 1).padStart(2, '0')}`, opened: true, children: [] };
  const comp = [];
  if (s.fundo) { // cor chapada (slide só texto)
    const png = await sharp({ create: { width: SW, height: SH, channels: 4, background: { ...hex(s.fundo), alpha: 1 } } }).png().toBuffer();
    pasta.children.push({ name: 'Fundo', left, top: 0, imageData: await raw(sharp(png)) }); comp.push({ input: png, left: 0, top: 0 });
  }
  if (s.foto) {
    const meta = await sharp(rel(s.foto)).rotate().metadata();
    const [mw, mh] = (meta.orientation || 1) >= 5 ? [meta.height, meta.width] : [meta.width, meta.height];
    const k = (s.ajuste || 'largura') === 'cobrir' ? Math.max(SW / mw, SH / mh) : SW / mw;
    const lw = Math.round(mw * k), lh = Math.round(mh * k);
    const buf = await sharp(rel(s.foto)).rotate().resize(lw, lh, { kernel: 'lanczos3' }).ensureAlpha().png().toBuffer();
    const top = Math.round((SH - lh) / 2) + (s.desloca_y || 0), dx = Math.round((SW - lw) / 2);
    pasta.children.push({ name: 'Foto', left: left + dx, top, imageData: await raw(sharp(buf)) }); // o excesso fica fora do canvas pra reenquadrar
    const vx = Math.max(0, -dx), vy = Math.max(0, -top), vw = Math.min(lw - vx, SW - Math.max(0, dx)), vh = Math.min(lh - vy, SH - Math.max(0, top));
    comp.push({ input: await sharp(buf).extract({ left: vx, top: vy, width: vw, height: vh }).png().toBuffer(), left: Math.max(0, dx), top: Math.max(0, top) });
    console.error(`slide ${i + 1}: ${path.basename(s.foto)} ${mw}x${mh} → ${lw}x${lh}`);
  }
  if (s.sombra) {
    const y0 = Math.round(SH * (s.sombra.de ?? 0.5)), y1 = Math.round(SH * (s.sombra.ate ?? 1));
    const png = await sharp(svgSombra(s.sombra, y1 - y0)).png().toBuffer();
    pasta.children.push({ name: 'Sombra', left, top: y0, imageData: await raw(sharp(png)) }); comp.push({ input: png, left: 0, top: y0 });
  }
  for (const tx of s.textos || []) {
    const ras = await rasterTexto(tx);
    const L = camadaTexto(tx, ras, left); L.imageData = await raw(sharp(ras.png)); pasta.children.push(L);
    comp.push({ input: ras.png, left: ras.x, top: ras.y });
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
await sharp(composto).resize(Math.round(W / 4), Math.round(H / 4)).jpeg({ quality: 85 }).toFile(prev);
console.log('ok', saida, `${W}x${H}`, `${N} slides`, `${filhos.reduce((a, p) => a + p.children.length, 0)} camadas`);
console.log('preview', prev);
if (W > 30000) console.log('aviso: passou de 30000 px de largura (mais de 27 slides): o Photoshop exige PSB; salvo no formato grande');
if (faltando.size) console.log('aviso: o preview usou a fonte de reserva em', [...faltando].join(', '), '→ no Photoshop, com a Adobe Fonts ativa, a camada usa a fonte certa');

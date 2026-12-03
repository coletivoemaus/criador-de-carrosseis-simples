// Peças comuns ao psd.mjs e ao animar.mjs: dependências, fontes da marca, leitura do carrossel.json e o texto em HTML.
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { createRequire } from 'node:module';

export const SW = 1080, SH = 1440;
const AQUI = path.dirname(new URL(import.meta.url).pathname);
export const SKILL = process.env.SKILL_DIR || path.resolve(AQUI, '..');
const BASES = [process.cwd(), SKILL, process.env.PLAYWRIGHT_DIR, path.join(os.homedir(), '.claude/skills/criador-de-carrosseis-simples')].filter(Boolean);

export function pega(nome) {
  for (const b of BASES) { try { return createRequire(path.join(b, 'package.json'))(nome); } catch {} }
  try { return createRequire(import.meta.url)(nome); } catch {}
  console.error(`falta o pacote "${nome}": rode  npm i  na pasta da skill (${SKILL})`); process.exit(1);
}

export function lerSpec(arq) {
  const spec = JSON.parse(fs.readFileSync(arq, 'utf8'));
  const dir = path.dirname(path.resolve(arq));
  const rel = (p) => (path.isAbsolute(p) ? p : path.resolve(dir, p.replace(/^~(?=\/)/, os.homedir())));
  return { spec, rel };
}

// ---------- fontes ----------
export function carregaFontes(spec, rel) {
  const json = [path.join(process.cwd(), 'src/kit/fontes-marca.json'), path.join(SKILL, 'assets/engine/fontes-marca.json')].find((f) => fs.existsSync(f));
  const FONTES = JSON.parse(fs.readFileSync(json, 'utf8')); delete FONTES._leia;
  const pasta = [spec.fontes_dir && rel(spec.fontes_dir), process.env.FONTES_MARCA, path.join(process.cwd(), 'assets/fonts/marca'), path.join(SKILL, 'assets/fonts/marca')]
    .filter(Boolean).find((d) => fs.existsSync(d));
  const css = Object.entries(FONTES).map(([k, f]) => {
    const src = f.locais.map((n) => `local('${n}')`);
    if (f.arquivo && pasta && fs.existsSync(path.join(pasta, f.arquivo)))
      src.push(`url('data:font/otf;base64,${fs.readFileSync(path.join(pasta, f.arquivo)).toString('base64')}')`);
    return `@font-face{font-family:'${familia(k)}';src:${src.join(',')};font-weight:${f.peso};font-style:${f.estilo};}`;
  }).join('\n');
  return { FONTES, css };
}
export const familia = (k) => `M-${k}`;

// ---------- texto ----------
export const hex = (c) => { const m = (c || '#ffffff').replace('#', ''); const v = m.length === 3 ? m.split('').map((x) => x + x).join('') : m; return { r: parseInt(v.slice(0, 2), 16), g: parseInt(v.slice(2, 4), 16), b: parseInt(v.slice(4, 6), 16) }; };
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export const ALIN = { esquerda: 'left', centro: 'center', direita: 'right' };
export const DESTAQUE = '#E8B04F';

// marcações dentro do texto (podem se aninhar):
//   [[palavra]] = destaque (cor ou negrito) · {2.2|PALAVRA} = escala (2,2× o tamanho do texto, na mesma caixa e camada)
//   __palavra__ = sublinhado de pincel · ==palavra== = faixa de pincel só atrás desse trecho
// devolve [{t, d, k, u, b}]
const MARCAS = [['[[', ']]', 'd'], ['__', '__', 'u'], ['==', '==', 'b']];
export function trechos(texto, st = { d: false, k: 1, u: false, b: false }) {
  const out = []; let i = 0;
  while (i < texto.length) {
    let m = null;
    for (const [a, z, key] of MARCAS) { const j = texto.indexOf(a, i); if (j >= 0 && (!m || j < m.j)) m = { j, a, z, key }; }
    const re = /\{(\d+(?:[.,]\d+)?)\|/g; re.lastIndex = i; const r = re.exec(texto);
    if (r && (!m || r.index < m.j)) m = { j: r.index, a: r[0], z: '}', key: 'k', v: parseFloat(r[1].replace(',', '.')) };
    if (!m) { out.push({ t: texto.slice(i), ...st }); break; }
    const ini = m.j + m.a.length; let fim;
    if (m.key === 'k') { let dep = 1; for (fim = ini; fim < texto.length; fim++) { if (texto[fim] === '{') dep++; else if (texto[fim] === '}' && !--dep) break; } if (fim >= texto.length) fim = -1; }
    else fim = texto.indexOf(m.z, ini);
    if (fim < 0) { out.push({ t: texto.slice(i), ...st }); break; }
    if (m.j > i) out.push({ t: texto.slice(i, m.j), ...st });
    out.push(...trechos(texto.slice(ini, fim), { ...st, [m.key]: m.key === 'k' ? st.k * m.v : true }));
    i = fim + m.z.length;
  }
  return out.filter((p) => p.t);
}
export const limpa = (texto) => trechos(texto).map((p) => p.t).join('');
// remonta a marcação de uma parte (pra separar palavras sem perder o estilo)
export const marca = (p, t) => { let s = t; if (p.d) s = `[[${s}]]`; if (p.u) s = `__${s}__`; if (p.b) s = `==${s}==`; return s; };

// estilo CSS de um texto do carrossel.json
export function estiloTexto(tx, FONTES) {
  const f = FONTES[tx.fonte]; if (!f) throw new Error(`fonte "${tx.fonte}" não existe em fontes-marca.json (opções: ${Object.keys(FONTES).join(', ')})`);
  return {
    left: tx.x + 'px', top: tx.y + 'px', width: (tx.largura || 936) + 'px', fontFamily: `'${familia(tx.fonte)}', ${f.reserva}`, fontWeight: String(f.peso), fontStyle: f.estilo,
    fontSize: tx.tamanho + 'px', lineHeight: String(tx.entrelinha || 1.1), letterSpacing: ((tx.tracking || 0) / 1000) + 'em', color: tx.cor || '#fff', textAlign: ALIN[tx.alinhamento] || 'left',
    ...(tx.rotacao ? { transform: `rotate(${tx.rotacao}deg)`, transformOrigin: '0 0' } : {}),
  };
}
export const estiloDestaque = (tx) => (tx.negrito ? `font-family:'${familia(tx.negrito)}';font-weight:700` : `color:${tx.destaque || DESTAQUE}`);
export function estiloParte(tx, p) { const st = []; if (p.d) st.push(estiloDestaque(tx)); if (p.k !== 1) st.push(`font-size:${+p.k.toFixed(3)}em`); return st.join(';'); }
export const atrParte = (p) => (p.u ? ' data-u="1"' : '') + (p.b ? ' data-b="1"' : '');
export const htmlTexto = (tx) => trechos(tx.texto).map((p) => { const st = estiloParte(tx, p), at = atrParte(p); return st || at ? `<span${at} style="${st}">${esc(p.t)}</span>` : esc(p.t); }).join('');

// sublinhados (__x__) e faixas de trecho (==x==): mede cada pedaço na página e desenha pinceladas
export async function medeDecor(page, est, html) {
  return page.evaluate(async ({ est, html }) => {
    document.body.innerHTML = ''; const e = document.createElement('div'); e.className = 't'; Object.assign(e.style, est); e.style.transform = 'none'; e.innerHTML = html; document.body.appendChild(e);
    await document.fonts.ready; const out = [];
    for (const s of e.querySelectorAll('[data-u],[data-b]')) { const fs = parseFloat(getComputedStyle(s).fontSize); for (const r of s.getClientRects()) out.push({ u: !!s.dataset.u, b: !!s.dataset.b, x: r.left, y: r.top, w: r.width, h: r.height, fs }); }
    return out;
  }, { est, html });
}
export function htmlDecor(dec, tx) {
  const cb = tx.faixa || tx.faixa_trecho || FAIXA, cu = tx.traco || tx.destaque || DESTAQUE;
  const b = dec.map((r, i) => {
    if (r.b) { const h = r.fs * 1.0, e = r.fs * 0.25; return `<div style="position:absolute;left:${(r.x - e).toFixed(1)}px;top:${(r.y + r.h / 2 - h / 2 + r.fs * 0.04).toFixed(1)}px;width:${(r.w + 2 * e).toFixed(1)}px;height:${h.toFixed(1)}px;background:${cb}"></div>`; }
    const h = Math.max(5, r.fs * 0.11), e = r.fs * 0.12, rot = [-1.2, 0.8, -0.5][i % 3];
    return `<div style="position:absolute;left:${(r.x - e).toFixed(1)}px;top:${(r.y + r.h * 0.86).toFixed(1)}px;width:${(r.w + 2 * e).toFixed(1)}px;height:${h.toFixed(1)}px;background:${cu};transform:rotate(${rot}deg)"></div>`;
  }).join('');
  return tx.rotacao ? `<div style="position:absolute;left:0;top:0;width:100%;height:100%;transform-origin:${tx.x}px ${tx.y}px;transform:rotate(${tx.rotacao}deg)">${b}</div>` : b;
}

// página em branco transparente 1080x1440 com as fontes da marca
export async function abrePagina(chromium, cssFontes) {
  const browser = await chromium.launch({ args: ['--force-color-profile=srgb', '--font-render-hinting=none', '--disable-lcd-text'] });
  const page = await browser.newPage({ viewport: { width: SW, height: SH }, deviceScaleFactor: 1 });
  await page.setContent(`<!doctype html><html><head><meta charset="utf-8"><style>${cssFontes}
    html,body{margin:0;background:transparent;width:${SW}px;height:${SH}px;overflow:hidden;position:relative}
    .t{position:absolute;white-space:pre-wrap;-webkit-font-smoothing:antialiased;font-kerning:normal;text-rendering:geometricPrecision}
    .sombra{position:absolute;left:0;width:${SW}px}</style></head><body></body></html>`);
  return { browser, page };
}

// confere se a fonte de verdade carregou (senão o preview usou a reserva)
export async function fonteCarregou(page, chave) {
  return page.evaluate(async (fam) => { await document.fonts.ready; return [...document.fonts].some((ff) => ff.family.replace(/['"]/g, '') === fam && ff.status === 'loaded'); }, familia(chave));
}

// ---------- regras da marca (dez/2026) ----------
// UMA fonte por carrossel: spec.fonte = helvetica | jimmy | skribblugh | avera. Na Helvetica, cada texto escolhe "peso".
export const PESOS = ['ultraleve', 'fina', 'leve', 'regular', 'media', 'negrito', 'pesada', 'black'];
export function chaveFonte(spec, tx, FONTES) {
  let fam = spec.fonte || 'helvetica';
  // texto de apoio (corpo) fica na Helvetica quando a fonte do carrossel é manuscrita, como no post "Pray and destroy"
  if (fam !== 'helvetica' && tx.apoio && (spec.apoio || 'helvetica') === 'helvetica') fam = 'helvetica';
  if (fam !== 'helvetica') {
    if (!FONTES[fam]) throw new Error(`fonte do carrossel "${fam}" não existe (opções: helvetica, jimmy, skribblugh, avera)`);
    return fam;
  }
  if (tx.fonte && tx.fonte.startsWith('helvetica') && FONTES[tx.fonte]) return tx.fonte; // compatível com o formato antigo
  let p = (tx.peso || 'regular').toLowerCase(); const it = p.endsWith('-italica') || tx.italica; p = p.replace(/-italica$/, '');
  if (!PESOS.includes(p)) throw new Error(`peso "${p}" não existe (opções: ${PESOS.join(', ')})`);
  const k = 'helvetica' + (p === 'regular' ? '' : '-' + p) + (it ? '-italica' : '');
  return FONTES[k] ? k : 'helvetica' + (p === 'regular' ? '' : '-' + p);
}
// texto claro é sempre branco puro
export function corTexto(c) {
  if (!c) return '#FFFFFF';
  const { r, g, b } = hex(c); const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  return lum > 0.6 ? '#FFFFFF' : c;
}
// normaliza um texto do carrossel.json: fonte do carrossel, cor, destaque
// "cor": "auto" → preto ou branco pelo fundo embaixo da caixa do texto (texto escuro no pergaminho claro, branco no escuro)
export async function corAuto(basePng, tx, sharp) {
  const x = Math.max(0, Math.min(SW - 2, tx.x)), y = Math.max(0, Math.min(SH - 2, tx.y)); const w = Math.max(2, Math.min(SW - x, tx.largura || 936)), h = Math.max(2, Math.min(SH - y, Math.round(tx.tamanho * 2.5)));
  const { data } = await sharp(basePng).extract({ left: x, top: y, width: w, height: h }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  let s = 0; for (let i = 0; i < data.length; i += 3) s += 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
  return s / (data.length / 3) / 255 > 0.55 ? '#141110' : '#FFFFFF';
}
// faixa: pincelada atrás de cada linha (o título manuscrito sobre a faixa vermelha). Na faixa, o texto sai na cor de destaque.
export const FAIXA = '#6B1111';
export function normaliza(spec, tx, FONTES, destaque) {
  const d = tx.destaque && tx.destaque !== 'auto' ? tx.destaque : destaque;
  const fonte = chaveFonte(spec, tx, FONTES);
  const faixa = tx.faixa ? (typeof tx.faixa === 'string' ? tx.faixa : spec.faixa_cor || FAIXA) : null;
  const estilo = tx.destaque_estilo || spec.destaque_estilo || 'cor';
  // destaque em negrito: na Helvetica o trecho [[...]] vira Bold e mantém a cor do texto
  const negrito = estilo === 'negrito' && fonte.startsWith('helvetica') ? (fonte.includes('italica') ? 'helvetica-negrito-italica' : 'helvetica-negrito') : null;
  return { ...tx, fonte, cor: tx.cor ? corTexto(tx.cor) : faixa ? d : '#FFFFFF', destaque: negrito ? null : d, negrito, faixa };
}
// filtro SVG da pincelada (borda rasgada + fiapos de pincel seco); determinístico (seed fixa)
export const FILTRO_FAIXA = `<svg width="0" height="0" style="position:absolute"><filter id="pincel" x="-15%" y="-60%" width="130%" height="220%" color-interpolation-filters="sRGB">
<feTurbulence type="fractalNoise" baseFrequency="0.018 0.11" numOctaves="3" seed="4" result="n"/>
<feDisplacementMap in="SourceGraphic" in2="n" scale="20" xChannelSelector="R" yChannelSelector="G" result="d"/>
<feTurbulence type="fractalNoise" baseFrequency="0.004 0.3" numOctaves="2" seed="9" result="s"/>
<feColorMatrix in="s" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -4 3.1" result="m"/>
<feComposite in="d" in2="m" operator="in"/></filter></svg>`;
// mede as linhas do texto como o navegador quebrou (pra desenhar uma pincelada por linha)
export async function medeLinhas(page, est, html) {
  return page.evaluate(async ({ est, html }) => {
    document.body.innerHTML = ''; const e = document.createElement('div'); e.className = 't'; Object.assign(e.style, est); e.style.transform = 'none'; e.innerHTML = html; document.body.appendChild(e);
    await document.fonts.ready; const rs = []; const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) { const n = w.currentNode; for (let i = 0; i < n.length; i++) { if (/\s/.test(n.data[i])) continue; const r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + 1); for (const q of r.getClientRects()) rs.push(q); } }
    const L = [];
    for (const q of rs) { const l = L.find((x) => Math.abs(x.cy - (q.top + q.height / 2)) < q.height * 0.4); if (l) { l.x0 = Math.min(l.x0, q.left); l.x1 = Math.max(l.x1, q.right); } else L.push({ cy: q.top + q.height / 2, x0: q.left, x1: q.right }); }
    return L.sort((a, b) => a.cy - b.cy);
  }, { est, html });
}
// uma faixa por linha: um pouco mais larga que o texto, com as pontas desencontradas (como pincel na mão)
export function htmlBandas(linhas, tx) {
  const t = tx.tamanho, h = t * (tx.faixa_altura || 1.0), ext = t * 0.38, jit = [0, 0.18, -0.12, 0.22, -0.06, 0.1];
  const b = linhas.map((l, i) => { const j = jit[i % jit.length] * t, k = jit[(i + 3) % jit.length] * t;
    return `<div style="position:absolute;left:${(l.x0 - ext + j).toFixed(1)}px;top:${(l.cy - h / 2 + t * 0.04).toFixed(1)}px;width:${(l.x1 - l.x0 + 2 * ext - j + k).toFixed(1)}px;height:${h.toFixed(1)}px;background:${tx.faixa}"></div>`; }).join('');
  return tx.rotacao ? `<div style="position:absolute;left:0;top:0;width:100%;height:100%;transform-origin:${tx.x}px ${tx.y}px;transform:rotate(${tx.rotacao}deg)">${b}</div>` : b;
}
export const caixaBandas = (linhas, tx) => { const t = tx.tamanho * (tx.rotacao ? 2.5 : 1); return { x: Math.min(...linhas.map((l) => l.x0)) - t, y: linhas[0].cy - t, x1: Math.max(...linhas.map((l) => l.x1)) + t, y1: linhas.at(-1).cy + t }; };

// a cor de mais destaque das imagens do carrossel (saturada e presente), pros trechos [[...]]
export async function corDestaque(spec, rel, sharp) {
  if (spec.destaque && spec.destaque !== 'auto') return spec.destaque;
  const fotos = spec.slides.map((s) => s.foto).filter(Boolean);
  if (!fotos.length) return DESTAQUE;
  const caixas = new Map(); // matiz em 24 faixas
  for (const f of fotos) {
    const { data } = await sharp(rel(f)).rotate().resize(96, 128, { fit: 'cover' }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    for (let i = 0; i < data.length; i += 3) {
      const r = data[i] / 255, g = data[i + 1] / 255, b = data[i + 2] / 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
      const s = mx ? d / mx : 0, v = mx; if (s < 0.4 || v < 0.35) continue;
      let h = d === 0 ? 0 : mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h * 60 + 360) % 360;
      const k = Math.floor(h / 15); const c = caixas.get(k) || { w: 0, r: 0, g: 0, b: 0 }; const w = s * v * v;
      c.w += w; c.r += data[i] * w; c.g += data[i + 1] * w; c.b += data[i + 2] * w; caixas.set(k, c);
    }
  }
  if (!caixas.size) return DESTAQUE;
  // a cor que SALTA, não a que domina: tira a matiz dominante (e as vizinhas, ±45°) e pega a mais clara e presente das outras,
  // pra o destaque ler sobre a foto. Sem outra matiz forte, usa a dominante clareada.
  const ord = [...caixas.entries()].sort((a, b) => b[1].w - a[1].w); const dom = ord[0][0];
  const lum = (c) => (0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b) / c.w / 255;
  const dist = (k) => Math.min(Math.abs(k - dom), 24 - Math.abs(k - dom));
  const cand = ord.filter(([k, c]) => dist(k) >= 3 && c.w > ord[0][1].w * 0.03 && lum(c) > 0.45).sort((a, b) => b[1].w * lum(b[1]) ** 2 - a[1].w * lum(a[1]) ** 2);
  const m = (cand[0] || ord[0])[1];
  const k2 = cand[0] ? 1 : Math.max(1, 0.75 / Math.max(lum(m), 0.05)); // clareia a dominante se for escura
  const to = (x) => Math.min(255, Math.round((x / m.w) * k2)).toString(16).padStart(2, '0');
  return `#${to(m.r)}${to(m.g)}${to(m.b)}`.toUpperCase();
}

// a base do slide (fundo + foto + sombra) num PNG 1080x1440, e as peças pra camadas do PSD
export async function baseSlide(s, rel, sharp) {
  const pecas = []; const comp = [];
  if (s.fundo) { const png = await sharp({ create: { width: SW, height: SH, channels: 4, background: { ...hex(s.fundo), alpha: 1 } } }).png().toBuffer(); pecas.push({ nome: 'Fundo', png, x: 0, y: 0 }); comp.push({ input: png, left: 0, top: 0 }); }
  if (s.foto) {
    const meta = await sharp(rel(s.foto)).metadata();
    const [mw, mh] = (meta.orientation || 1) >= 5 ? [meta.height, meta.width] : [meta.width, meta.height];
    const k = (s.ajuste || 'largura') === 'cobrir' ? Math.max(SW / mw, SH / mh) : SW / mw;
    const lw = Math.round(mw * k), lh = Math.round(mh * k);
    const png = await sharp(rel(s.foto)).rotate().resize(lw, lh, { kernel: 'lanczos3' }).ensureAlpha().png().toBuffer();
    const top = Math.round((SH - lh) / 2) + (s.desloca_y || 0), dx = Math.round((SW - lw) / 2);
    pecas.push({ nome: 'Foto', png, x: dx, y: top, w: lw, h: lh }); // o excesso fica fora do canvas pra reenquadrar
    const vx = Math.max(0, -dx), vy = Math.max(0, -top), vw = Math.min(lw - vx, SW - Math.max(0, dx)), vh = Math.min(lh - vy, SH - Math.max(0, top));
    comp.push({ input: await sharp(png).extract({ left: vx, top: vy, width: vw, height: vh }).png().toBuffer(), left: Math.max(0, dx), top: Math.max(0, top) });
  }
  if (s.sombra) {
    const y0 = Math.round(SH * (s.sombra.de ?? 0.5)), y1 = Math.round(SH * (s.sombra.ate ?? 1)); const c = s.sombra.cor || '#0B0B12';
    const svg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${SW}" height="${y1 - y0}"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c}" stop-opacity="0"/><stop offset="1" stop-color="${c}" stop-opacity="${s.sombra.opacidade ?? 0.85}"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/></svg>`);
    const png = await sharp(svg).png().toBuffer(); pecas.push({ nome: 'Sombra', png, x: 0, y: y0 }); comp.push({ input: png, left: 0, top: y0 });
  }
  const png = await sharp({ create: { width: SW, height: SH, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 1 } } }).composite(comp).png().toBuffer();
  return { png, pecas };
}

// logo: preto ou branco, o que der mais contraste com o que está embaixo dele
export const LOGOS = { branco: path.join(SKILL, 'assets/marca/logo-branco.png'), preto: path.join(SKILL, 'assets/marca/logo-preto.png') };
export function logoNoSlide(spec, n) {
  const L = spec.logo; if (!L || L.usar === false) return null;
  const sl = L.slides ?? 'todos'; const N = spec.slides.length;
  const ok = sl === 'todos' || (sl === 'capa' && n === 1) || (sl === 'capa-e-final' && (n === 1 || n === N)) || (Array.isArray(sl) && sl.includes(n));
  if (!ok) return null;
  const t = L.tamanho || 110, m = L.margem ?? 56; const pos = L.posicao || 'topo-centro';
  const x = pos.endsWith('esq') ? m : pos.endsWith('dir') ? SW - m - t : Math.round((SW - t) / 2);
  const y = pos.startsWith('base') ? SH - m - t - 40 : m; // no pé, sobe 40 px pra fugir do ícone de som
  return { x, y, t, versao: L.versao || 'auto' };
}
export async function escolheLogo(basePng, lg, sharp) {
  if (lg.versao !== 'auto') return lg.versao;
  const { data } = await sharp(basePng).extract({ left: lg.x, top: lg.y, width: lg.t, height: lg.t }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  let s = 0; for (let i = 0; i < data.length; i += 3) s += 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
  return s / (data.length / 3) / 255 > 0.55 ? 'preto' : 'branco';
}

// "separar": "palavras" | "linhas": cada palavra (ou linha) vira um texto próprio, no lugar exato em que o navegador a pôs,
// pra compor a imagem mexendo em cada uma. "ajustes": { "2": {dx, dy, tamanho, rotacao}, "TREVAS": {...} } (por posição, a partir de 1, ou pela palavra).
export async function separaTexto(page, tx, FONTES) {
  if (!tx.separar) return [tx];
  const pecas = await page.evaluate(async ({ est, partes, modo }) => {
    document.body.innerHTML = ''; const e = document.createElement('div'); e.className = 't'; Object.assign(e.style, est); e.style.transform = 'none'; document.body.appendChild(e);
    const sp = [];
    for (const p of partes) for (const tok of p.t.split(/(\s+)/)) {
      if (!tok) continue; if (/^\s+$/.test(tok)) { e.appendChild(document.createTextNode(tok)); continue; }
      const s = document.createElement('span'); s.textContent = tok; if (p.k !== 1) s.style.fontSize = p.k + 'em'; e.appendChild(s); sp.push({ s, p });
    }
    await document.fonts.ready;
    const out = sp.map(({ s, p }) => { const r = s.getBoundingClientRect(); return { t: s.textContent, p, x: r.left, cy: r.top + r.height / 2, w: r.width }; });
    if (modo !== 'linhas') return out;
    const L = []; for (const o of out) { const l = L.find((q) => Math.abs(q.cy - o.cy) < 4); if (l && JSON.stringify(l.p) === JSON.stringify(o.p)) { l.t += ' ' + o.t; l.w = o.x + o.w - l.x; } else L.push({ ...o }); }
    return L;
  }, { est: estiloTexto(tx, FONTES), partes: trechos(tx.texto), modo: tx.separar });
  const aj = tx.ajustes || {};
  return pecas.map((p, i) => {
    const a = aj[String(i + 1)] || aj[p.t] || {}; const tam0 = Math.round(tx.tamanho * p.p.k), tam = a.tamanho || tam0;
    return { ...tx, separar: null, alinhamento: 'esquerda', nome: `${tx.nome || 'Texto'} · ${p.t}`, texto: marca(p.p, p.t), tamanho: tam,
      x: Math.round(p.x + (a.dx || 0)), y: Math.round(p.cy - (tam0 * (tx.entrelinha || 1.1)) / 2 + (a.dy || 0)), largura: Math.ceil(p.w * (tam / tam0)) + tam,
      rotacao: a.rotacao ?? tx.rotacao, ordem: i };
  });
}

// ---------- lugar e tamanho automáticos: o texto vai pro vazio da arte, grande ----------
export const precisaTamanho = (t) => t.tamanho == null || t.tamanho === 'auto';
// Texto com "lugar": "auto" (ou "topo" | "meio" | "base", e opcional "lado": "esquerda" | "centro" | "direita"):
// mede a caixa do texto, varre o slide e escolhe onde há menos detalhe (não cobre rosto, mãos, objeto) e mais contraste
// pra cor do texto; o alinhamento acompanha o lado escolhido (encostado na esquerda = esquerda, na direita = direita).
// Textos com x/y fixos e o logo entram como áreas ocupadas.
export async function posiciona(spec, s, basePng, page, FONTES, destaque, sharp, ocupado = []) {
  let textos = s.textos || [];
  // "tamanho": "auto" (ou sem tamanho): a fonte cresce até a linha mais longa ocupar a largura do bloco, como nas referências da casa
  if (textos.some(precisaTamanho)) {
    const out = [];
    for (const t0 of textos) {
      if (!precisaTamanho(t0)) { out.push(t0); continue; }
      const larg = t0.largura || (t0.lugar ? 700 : 952);
      const tx = normaliza(spec, { ...t0, tamanho: 100, x: 0, y: 0, largura: 4000 }, FONTES, destaque);
      const w = await page.evaluate(async ({ est, html }) => { document.body.innerHTML = ''; const e = document.createElement('div'); e.className = 't'; Object.assign(e.style, est); e.style.transform = 'none'; e.style.whiteSpace = 'pre'; e.style.width = 'auto'; e.innerHTML = html; document.body.appendChild(e); await document.fonts.ready;
        const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect().width; }, { est: estiloTexto(tx, FONTES), html: htmlTexto(tx) });
      const tam = Math.max(28, Math.min(t0.tamanho_max || 240, Math.floor((100 * larg * 0.97) / Math.max(1, w))));
      console.error(`  tamanho "${t0.nome || limpa(t0.texto).slice(0, 20)}": ${tam} px`);
      out.push({ ...t0, tamanho: tam, largura: larg, tamanho_auto: true });
    }
    textos = out;
  }
  if (!textos.some((t) => t.lugar)) return textos;
  const G = 8, gw = SW / G, gh = SH / G; // grade de 8 px
  const { data } = await sharp(basePng).resize(gw, gh).greyscale().raw().toBuffer({ resolveWithObject: true });
  const lum = (x, y) => data[y * gw + x] / 255;
  // detalhe = gradiente local; integral pra somar caixas rápido
  const I = (f) => { const a = new Float64Array((gw + 1) * (gh + 1)); for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) a[(y + 1) * (gw + 1) + x + 1] = f(x, y) + a[y * (gw + 1) + x + 1] + a[(y + 1) * (gw + 1) + x] - a[y * (gw + 1) + x]; return a; };
  const det = I((x, y) => (x + 1 < gw && y + 1 < gh ? Math.abs(lum(x + 1, y) - lum(x, y)) + Math.abs(lum(x, y + 1) - lum(x, y)) : 0));
  const clr = I(lum);
  // detalhe em blocos de 48 px: o pico dentro da caixa pega rosto/mão mesmo quando a média da caixa é baixa
  const B = 6, bw = Math.ceil(gw / B), bh = Math.ceil(gh / B), blo = new Float64Array(bw * bh);
  for (let by = 0; by < bh; by++) for (let bx = 0; bx < bw; bx++) { let t = 0, n = 0; for (let y = by * B; y < Math.min(gh - 1, by * B + B); y++) for (let x = bx * B; x < Math.min(gw - 1, bx * B + B); x++) { t += Math.abs(lum(x + 1, y) - lum(x, y)) + Math.abs(lum(x, y + 1) - lum(x, y)); n++; } blo[by * bw + bx] = n ? t / n : 0; }
  const pico = (x0, y0, x1, y1) => { let m = 0; for (let by = Math.max(0, Math.floor(y0 / G / B)); by < Math.min(bh, Math.ceil(y1 / G / B)); by++) for (let bx = Math.max(0, Math.floor(x0 / G / B)); bx < Math.min(bw, Math.ceil(x1 / G / B)); bx++) m = Math.max(m, blo[by * bw + bx]); return m; };
  const soma = (a, x0, y0, x1, y1) => { x0 = Math.max(0, Math.floor(x0 / G)); y0 = Math.max(0, Math.floor(y0 / G)); x1 = Math.min(gw, Math.ceil(x1 / G)); y1 = Math.min(gh, Math.ceil(y1 / G)); const n = Math.max(1, (x1 - x0) * (y1 - y0)); return (a[y1 * (gw + 1) + x1] - a[y0 * (gw + 1) + x1] - a[y1 * (gw + 1) + x0] + a[y0 * (gw + 1) + x0]) / n; };
  const caixas = [...ocupado]; const M = 64, out = []; let ultimoLado = null;
  for (const t0 of textos) if (!t0.lugar) caixas.push({ x: t0.x, y: t0.y, w: t0.largura || 936, h: t0.tamanho * (t0.entrelinha || 1.1) * (t0.texto.split('\n').length + 0.5) });
  for (const t0 of textos) {
    if (!t0.lugar) { out.push(t0); continue; }
    const lados = t0.lado ? [t0.lado] : ['esquerda', 'centro', 'direita'];
    let melhor = null;
    // texto de tamanho automático pode encolher um pouco (até 85%) se, grande, só couber em cima do sujeito
    const escalas = t0.tamanho_auto ? [1, 0.85] : [1];
    for (const esc of escalas) for (const lado of lados) {
      const tx = normaliza(spec, { ...t0, x: 0, y: 0, alinhamento: lado, largura: Math.round((t0.largura || 620) * esc), tamanho: Math.round(t0.tamanho * esc) }, FONTES, destaque);
      const m = await page.evaluate(async ({ est, html }) => { document.body.innerHTML = ''; const e = document.createElement('div'); e.className = 't'; Object.assign(e.style, est); e.style.transform = 'none'; e.innerHTML = html; document.body.appendChild(e); await document.fonts.ready;
        const r = document.createRange(); r.selectNodeContents(e); const b = r.getBoundingClientRect(); return { w: Math.ceil(b.width), h: Math.ceil(e.getBoundingClientRect().height) }; }, { est: estiloTexto(tx, FONTES), html: htmlTexto(tx) });
      const W = tx.largura, w = Math.min(W, m.w), h = m.h;
      const bx = lado === 'esquerda' ? M : lado === 'direita' ? SW - M - W : Math.round((SW - W) / 2);
      const ix = lado === 'esquerda' ? bx : lado === 'direita' ? bx + W - w : bx + (W - w) / 2; // onde a tinta fica de fato
      const faixaY = { topo: [M, SH * 0.42], meio: [SH * 0.25, SH * 0.75], base: [SH * 0.5, SH - M - 40] }[t0.lugar] || [M, SH - M - 40];
      const claro = t0.cor === 'auto' ? null : (hex(tx.cor).r + hex(tx.cor).g + hex(tx.cor).b) / 765 > 0.5;
      for (let y = Math.round(faixaY[0]); y + h <= faixaY[1]; y += 16) {
        const pad = 16, d = soma(det, ix - pad, y - pad, ix + w + pad, y + h + pad), L = soma(clr, ix, y, ix + w, y + h);
        const vis = tx.faixa ? 0 : claro === null ? 0.5 - Math.abs(L - 0.5) : claro ? L : 1 - L; // fundo ruim pra ler (a faixa já garante contraste)
        let sc = d * 6 + pico(ix, y, ix + w, y + h) * 7 + vis * 0.8 + (1 - esc) * 2;
        // o sujeito costuma estar no miolo: cobrir o centro custa um pouco; repetir o lado do texto anterior também (a referência alterna)
        const cx = Math.max(0, Math.min(ix + w, SW * 0.7) - Math.max(ix, SW * 0.3)) / w, cy = Math.max(0, Math.min(y + h, SH * 0.85) - Math.max(y, SH * 0.15)) / h;
        sc += 0.12 * cx * cy + (ultimoLado && ultimoLado !== 'centro' && lado === ultimoLado ? 0.3 : 0); // em cima à esquerda → embaixo à direita (e vice-versa)
        for (const c of caixas) { const ox = Math.max(0, Math.min(ix + w, c.x + c.w) - Math.max(ix, c.x)), oy = Math.max(0, Math.min(y + h, c.y + c.h + 24) - Math.max(y, c.y - 24)); if (ox * oy > 0) sc += 5; }
        if (!melhor || sc < melhor.sc) melhor = { sc, x: bx, y, lado, W, ix, w, h, tam: tx.tamanho };
      }
    }
    if (!melhor) { out.push({ ...t0, x: t0.x ?? M, y: t0.y ?? M }); continue; }
    caixas.push({ x: melhor.ix, y: melhor.y, w: melhor.w, h: melhor.h }); ultimoLado = melhor.lado;
    out.push({ ...t0, x: melhor.x, y: melhor.y, largura: melhor.W, alinhamento: melhor.lado, tamanho: melhor.tam });
    console.error(`  lugar "${t0.nome || limpa(t0.texto).slice(0, 20)}": ${melhor.lado}, y=${melhor.y}, ${melhor.tam} px`);
  }
  return out;
}

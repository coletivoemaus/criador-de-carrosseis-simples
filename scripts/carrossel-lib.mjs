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

// [[palavra]] vira trecho de destaque: [{t, d}]
export function trechos(texto) {
  const out = []; const re = /\[\[(.+?)\]\]/gs; let i = 0, m;
  while ((m = re.exec(texto))) { if (m.index > i) out.push({ t: texto.slice(i, m.index), d: false }); out.push({ t: m[1], d: true }); i = m.index + m[0].length; }
  if (i < texto.length) out.push({ t: texto.slice(i), d: false });
  return out;
}

// estilo CSS de um texto do carrossel.json
export function estiloTexto(tx, FONTES) {
  const f = FONTES[tx.fonte]; if (!f) throw new Error(`fonte "${tx.fonte}" não existe em fontes-marca.json (opções: ${Object.keys(FONTES).join(', ')})`);
  return {
    left: tx.x + 'px', top: tx.y + 'px', width: (tx.largura || 936) + 'px', fontFamily: `'${familia(tx.fonte)}', ${f.reserva}`, fontWeight: String(f.peso), fontStyle: f.estilo,
    fontSize: tx.tamanho + 'px', lineHeight: String(tx.entrelinha || 1.1), letterSpacing: ((tx.tracking || 0) / 1000) + 'em', color: tx.cor || '#fff', textAlign: ALIN[tx.alinhamento || 'esquerda'],
  };
}
export const htmlTexto = (tx) => trechos(tx.texto).map((p) => (p.d ? `<span style="color:${tx.destaque || DESTAQUE}">${esc(p.t)}</span>` : esc(p.t))).join('');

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

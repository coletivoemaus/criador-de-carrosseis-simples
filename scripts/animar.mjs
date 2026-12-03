// Anima um slide, alguns ou o carrossel inteiro a partir do MESMO carrossel.json do psd.mjs.
// Motor: HyperFrames (HTML + GSAP renderizado quadro a quadro, determinístico). Entrega MP4 1080x1440 por slide
// e, com --junto, um MP4 único com os slides em sequência (transição "push" de 0,3 s). Sem PSD.
//
//   node scripts/animar.mjs carrossel.json                 -> anima os slides com "animar": true (ou todos, se nenhum marcado)
//   node scripts/animar.mjs carrossel.json --slides 1,4    -> só esses
//   node scripts/animar.mjs carrossel.json --todos --junto -> todos + resultados/animado/carrossel.mp4
//   --rascunho  render rápido (qualidade draft) pra conferir o ritmo
//
// Estilo (ver references/08): grade de 120 BPM, entradas rápidas com mola e depois o texto PARADO.
//   Por texto, "entrada": auto (padrão) | "letra" | "palavra" | "linha" | "aparece" | "nenhuma" · "atraso": 0.5 (s)
//     auto: título grande e curto (>=100 px) = letra (tracking fecha + desfoque), título (>=48) = palavra com mola,
//           corpo = linha (sobe de dentro de uma máscara), cabeçalho (<=24) = aparece.
//   [[destaque]] chega branco e "acende" na cor de destaque com um pulso.
//   Por slide: "duracao" (s) · "movimento": "assenta" (padrão: a foto chega com zoom+desfoque e para) | "parado"
//     · "video": "assets/geradas/01.mp4" (clipe do Higgsfield no lugar da foto)
// Mesmas regras do PSD: uma fonte no carrossel, texto claro em branco puro, destaque auto, logo pelo contraste.
import fs from 'node:fs'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
import { SW, SH, SKILL, pega, lerSpec, carregaFontes, trechos, estiloTexto, htmlTexto, medeLinhas, medeDecor, htmlDecor, corAuto, limpa, estiloParte, htmlBandas, FILTRO_FAIXA, abrePagina, separaTexto, posiciona, precisaTamanho, estiloDestaque, normaliza, corDestaque, baseSlide, logoNoSlide, escolheLogo, LOGOS, familia } from './carrossel-lib.mjs';

const sharp = pega('sharp');
const args = process.argv.slice(2); const arqSpec = args.find((a) => !a.startsWith('--') && a.endsWith('.json'));
if (!arqSpec) { console.log('uso: node scripts/animar.mjs carrossel.json [--slides 1,3 | --todos] [--junto] [--rascunho]'); process.exit(1); }
const opt = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
const { spec, rel } = lerSpec(arqSpec);
const { FONTES, css: cssFontes } = carregaFontes(spec, rel);
const { chromium } = pega('playwright'); let pagina = null; // só abre o navegador se algum texto tiver faixa
const OUT = rel(spec.saida_animado || 'resultados/animado'); fs.mkdirSync(OUT, { recursive: true });
const HF = process.env.HYPERFRAMES || 'hyperframes@0.10.10';
const BEAT = 0.5; // 120 BPM

const N = spec.slides.length;
let alvo;
if (opt('--slides')) alvo = opt('--slides').split(',').map((s) => parseInt(s, 10));
else if (args.includes('--todos') || spec.animar === 'todos') alvo = [...Array(N).keys()].map((i) => i + 1);
else { alvo = spec.slides.map((s, i) => (s.animar ? i + 1 : 0)).filter(Boolean); if (!alvo.length) alvo = [...Array(N).keys()].map((i) => i + 1); }
const junto = args.includes('--junto') || spec.junto === true;
const pad = (n) => String(n).padStart(2, '0');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const css = (o) => Object.entries(o).map(([k, v]) => `${k.replace(/[A-Z]/g, (m) => '-' + m.toLowerCase())}:${v}`).join(';');

// GSAP local (o CDN padrão do HyperFrames pode estar bloqueado)
const require_ = (await import('node:module')).createRequire(path.join(SKILL, 'package.json'));
let GSAP; for (const b of [SKILL, process.cwd(), process.env.PLAYWRIGHT_DIR].filter(Boolean)) { try { GSAP = (await import('node:module')).createRequire(path.join(b, 'package.json')).resolve('gsap/dist/gsap.min.js'); break; } catch {} }
if (!GSAP) { try { GSAP = require_.resolve('gsap/dist/gsap.min.js'); } catch { console.error('falta o pacote "gsap": rode  npm i  na pasta da skill'); process.exit(1); } }

// ---------- texto em peças animáveis ----------
function modo(tx) {
  const e = tx.entrada || 'auto';
  if (e === 'sobe') return 'linha'; if (e !== 'auto') return e;
  const len = limpa(tx.texto).length;
  if (tx.tamanho >= 100 && len <= 30) return 'letra';
  if (tx.tamanho <= 24) return 'aparece';
  if (tx.tamanho >= 48) return 'palavra';
  return 'linha';
}
// palavras (ou letras) em spans; [[destaque]] marcado com .d; quebras e espaços preservados
function htmlAnimavel(tx, m) {
  let h = ''; let nw = 0, nc = 0;
  for (const p of trechos(tx.texto)) {
    for (const tok of p.t.split(/(\s+)/)) {
      if (!tok) continue;
      if (/^\s+$/.test(tok)) { h += esc(tok); continue; }
      const cls = p.d ? ' d' : ''; const ep = estiloParte(tx, p); const sd = ep ? ` style="${ep}"` : '';
      if (m === 'letra') { h += `<span class="w${cls}"${sd}>` + [...tok].map((c) => (nc++, `<span class="c">${esc(c)}</span>`)).join('') + '</span>'; nw++; }
      else if (m === 'linha') { h += `<span class="m"${sd}><span class="w i${cls}">${esc(tok)}</span></span>`; nw++; }
      else { h += `<span class="w${cls}"${sd}>${esc(tok)}</span>`; nw++; }
    }
  }
  return { h, nw, nc };
}

// ---------- uma composição por slide ----------
async function compSlide(i, destaque) {
  const s = spec.slides[i - 1]; const dir = path.join(OUT, '.comp', `slide-${pad(i)}`);
  fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(path.join(dir, 'assets/fonts'), { recursive: true });
  fs.copyFileSync(GSAP, path.join(dir, 'assets/gsap.min.js'));
  const base = await baseSlide(s, rel, sharp);
  const camadas = []; const tl = [];
  const mov = s.movimento && ['parado', 'assenta'].includes(s.movimento) ? s.movimento : 'assenta';

  // fundo: foto (assenta) ou vídeo do Higgsfield, sombra por cima
  if (s.video) {
    fs.copyFileSync(rel(s.video), path.join(dir, 'assets/fundo' + path.extname(s.video)));
    camadas.push(`<video id="fundo" class="clip" data-start="0" data-duration="__D__" data-track-index="0" muted playsinline src="assets/fundo${path.extname(s.video)}" style="position:absolute;inset:0;width:${SW}px;height:${SH}px;object-fit:cover"></video>`);
  }
  for (const p of base.pecas) {
    if (s.video && p.nome === 'Foto') continue;
    const f = `assets/${p.nome.toLowerCase()}.png`; fs.writeFileSync(path.join(dir, f), p.png);
    const id = p.nome.toLowerCase();
    camadas.push(`<img id="${id}" class="peca" src="${f}" style="left:${p.x}px;top:${p.y}px">`);
  }
  if (base.pecas.some((p) => p.nome === 'Foto') && !s.video && mov === 'assenta')
    tl.push(`tl.fromTo('#foto',{scale:1.12,filter:'blur(14px)'},{scale:1,filter:'blur(0px)',duration:1.4,ease:'expo.out'},0);`);
  if (base.pecas.some((p) => p.nome === 'Sombra')) tl.push(`tl.fromTo('#sombra',{opacity:0},{opacity:1,duration:.6,ease:'power2.out'},0.1);`);

  // textos
  const fontesUsadas = new Set(); let cursor = 0.35, fimTexto = 0.35; let k = 0;
  let textos = s.textos || [];
  if (textos.some((t) => t.lugar || precisaTamanho(t))) { if (!pagina) pagina = await abrePagina(chromium, cssFontes); const lg0 = logoNoSlide(spec, i); textos = await posiciona(spec, s, base.png, pagina.page, FONTES, destaque, sharp, lg0 ? [{ x: lg0.x, y: lg0.y, w: lg0.t, h: lg0.t }] : []); }
  for (const t0 of textos) {
    const tx0 = normaliza(spec, t0.cor === 'auto' ? { ...t0, cor: await corAuto(base.png, t0, sharp) } : t0, FONTES, destaque);
    let tFaixa = 0; const base0 = cursor + (t0.atraso || 0);
    const temDecor = trechos(tx0.texto).some((p) => p.u || p.b);
    if (tx0.faixa || tx0.separar || temDecor) { if (!pagina) pagina = await abrePagina(chromium, cssFontes); }
    const grupo = tx0.separar ? await separaTexto(pagina.page, tx0, FONTES) : [tx0];
    if (tx0.faixa) { // pincelada por linha (ou por peça separada): cada faixa "pinta" da esquerda pra direita antes do texto chegar
      const fid = `f${k}`; let bandas = '', nb = 0;
      for (const p of grupo) { const L = await medeLinhas(pagina.page, estiloTexto(p, FONTES), htmlTexto(p)); nb += L.length; bandas += htmlBandas(L, p).replace(/<div style="position:absolute;left:(?!0;)/g, '<div class="b" style="position:absolute;left:'); }
      camadas.push(`<div id="${fid}" class="faixa">${bandas}</div>`);
      tl.push(`tl.fromTo('#${fid} .b',{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0 0% 0 0)',duration:.32,ease:'power3.inOut',stagger:.08},${base0});`);
      tFaixa = 0.2 + 0.08 * (nb - 1);
    }
    if (temDecor) { // sublinhados e faixas de trecho: pintam logo depois das palavras chegarem
      const gid = `g${k}`; let dec = '';
      for (const p of grupo) dec += htmlDecor(await medeDecor(pagina.page, estiloTexto(p, FONTES), htmlTexto(p)), p).replace(/<div style="position:absolute;left:(?!0;)/g, '<div class="b" style="position:absolute;left:');
      camadas.push(`<div id="${gid}" class="faixa">${dec}</div>`);
      tl.push(`tl.fromTo('#${gid} .b',{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0 0% 0 0)',duration:.28,ease:'power3.inOut',stagger:.1},${(base0 + tFaixa + 0.35).toFixed(2)});`);
    }
    let fimGrupo = 0; const sep = grupo.length > 1;
    for (const tx of grupo) {
    fontesUsadas.add(tx.fonte); if (tx.negrito) fontesUsadas.add(tx.negrito);
    const m = modo(sep ? { ...tx, texto: tx0.texto } : tx); const { h, nw, nc } = htmlAnimavel(tx, m); const id = `t${k++}`;
    const est = estiloTexto(tx, FONTES);
    camadas.push(`<div id="${id}" class="t" style="${css(est)}">${h}</div>`);
    const D = tx.destaque || destaque;
    const solto = m === 'aparece' && tx.tamanho <= 24; // cabeçalhos entram juntos no começo, sem empurrar o resto
    let t = (solto ? 0.15 : base0) + tFaixa + (sep ? tx.ordem * (m === 'letra' ? 0.16 : 0.09) : 0); let dur;
    if (m === 'nenhuma') { dur = 0; }
    else if (m === 'aparece') { dur = 0.5; tl.push(`tl.fromTo('#${id}',{opacity:0,filter:'blur(6px)'},{opacity:1,filter:'blur(0px)',duration:.5,ease:'power2.out'},${t});`); }
    else if (m === 'palavra') {
      const st = Math.max(0.06, Math.min(0.1, 0.9 / nw)); dur = 0.45 + st * (nw - 1);
      tl.push(`tl.fromTo('#${id} .w',{opacity:0,y:40,scale:.85,filter:'blur(6px)'},{opacity:1,y:0,scale:1,filter:'blur(0px)',duration:.45,ease:'back.out(1.7)',stagger:${st}},${t});`);
    } else if (m === 'linha') {
      const st = Math.max(0.02, Math.min(0.05, 0.6 / nw)); dur = 0.5 + st * (nw - 1);
      tl.push(`tl.fromTo('#${id} .i',{yPercent:110},{yPercent:0,duration:.5,ease:'expo.out',stagger:${st}},${t});`);
    } else if (m === 'letra') {
      const st = Math.max(0.025, Math.min(0.04, 0.7 / nc)); dur = 0.6 + st * (nc - 1);
      const ls = ((tx.tracking || 0) / 1000);
      tl.push(`tl.fromTo('#${id}',{letterSpacing:'${(ls + 0.45).toFixed(3)}em'},{letterSpacing:'${ls}em',duration:${dur.toFixed(2)},ease:'expo.out'},${t});`);
      tl.push(`tl.fromTo('#${id} .c',{opacity:0,filter:'blur(10px)'},{opacity:1,filter:'blur(0px)',duration:.5,ease:'expo.out',stagger:${st}},${t});`);
      tl.push(`tl.fromTo('#${id}',{scale:1.05},{scale:1,duration:.35,ease:'power3.out'},${(t + dur - 0.05).toFixed(2)});`); // pancada ao assentar
    }
    // destaque acende depois que a palavra chega
    if (h.includes(' d') && m !== 'nenhuma' && !tx.negrito) {
      const ta = (t + dur * 0.75).toFixed(2);
      tl.push(`tl.fromTo('#${id} .d',{color:'#FFFFFF'},{color:'${D}',duration:.25,ease:'power2.out'},${ta});`);
      if (m !== 'letra') tl.push(`tl.fromTo('#${id} .d',{scale:1},{scale:1.08,duration:.12,ease:'power2.out',yoyo:true,repeat:1},${ta});`);
    }
    if (!solto) fimGrupo = Math.max(fimGrupo, t + dur);
    }
    if (fimGrupo) { cursor = Math.ceil((fimGrupo + 0.2) / (BEAT / 2)) * (BEAT / 2); fimTexto = Math.max(fimTexto, fimGrupo); }
  }

  // logo pelo contraste, entra no primeiro tempo
  const lg = logoNoSlide(spec, i);
  if (lg) {
    const v = await escolheLogo(base.png, lg, sharp);
    fs.writeFileSync(path.join(dir, 'assets/logo.png'), await sharp(LOGOS[v]).resize(lg.t, lg.t).png().toBuffer());
    camadas.push(`<img id="logo" class="peca" src="assets/logo.png" style="left:${lg.x}px;top:${lg.y}px;width:${lg.t}px;height:${lg.t}px">`);
    tl.push(`tl.fromTo('#logo',{opacity:0,scale:.9,filter:'blur(8px)'},{opacity:1,scale:1,filter:'blur(0px)',duration:.5,ease:'expo.out'},0.05);`);
  }

  // fontes: só o arquivo da fonte usada, copiado pra dentro do projeto
  const pasta = [spec.fontes_dir && rel(spec.fontes_dir), process.env.FONTES_MARCA, path.join(process.cwd(), 'assets/fonts/marca'), path.join(SKILL, 'assets/fonts/marca')].filter(Boolean).find((d) => fs.existsSync(d));
  const faces = [...fontesUsadas].map((kf) => {
    const f = FONTES[kf]; const src = f.locais.map((n) => `local('${n}')`);
    if (pasta && fs.existsSync(path.join(pasta, f.arquivo))) { fs.copyFileSync(path.join(pasta, f.arquivo), path.join(dir, 'assets/fonts', f.arquivo)); src.unshift(`url('assets/fonts/${f.arquivo}')`); }
    else console.error(`aviso: ${f.arquivo} não está em assets/fonts/marca: o vídeo usa a fonte de reserva`);
    return `@font-face{font-family:'${familia(kf)}';src:${src.join(',')};font-weight:${f.peso};font-style:${f.estilo};}`;
  }).join('\n');

  const D = s.duracao || spec.duracao_slide || Math.max(4, Math.ceil((fimTexto + 2.25) / BEAT) * BEAT);
  const html = `<!doctype html>
<html lang="pt-BR"><head><meta charset="UTF-8"><meta name="viewport" content="width=${SW}, height=${SH}">
<script src="assets/gsap.min.js"></script>
<style>${faces}
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:${SW}px;height:${SH}px;overflow:hidden;background:#000}
#root{position:relative;width:${SW}px;height:${SH}px;overflow:hidden}
.peca{position:absolute;display:block;max-width:none}
#foto{transform-origin:${SW / 2}px ${SH / 2}px}
.t{position:absolute;white-space:pre-wrap;-webkit-font-smoothing:antialiased;font-kerning:normal;text-rendering:geometricPrecision}
.w,.c{display:inline-block}
.d{display:inline-block}
.faixa{position:absolute;left:0;top:0;width:${SW}px;height:${SH}px;filter:url(#pincel)}
.m{display:inline-block;overflow:hidden;vertical-align:top;padding:.1em .06em .18em;margin:-.1em -.06em -.18em}
</style></head><body>
<div id="root" data-composition-id="slide${pad(i)}" data-start="0" data-duration="${D}" data-width="${SW}" data-height="${SH}" data-fps="30">
${FILTRO_FAIXA}
<div id="cena" class="clip" data-start="0" data-duration="${D}" data-track-index="1" style="position:absolute;inset:0">
${camadas.join('\n').replace(/__D__/g, D)}
</div></div>
<script>
const tl = gsap.timeline({ paused: true });
${tl.join('\n')}
tl.set({}, {}, ${D});
window.__timelines["slide${pad(i)}"] = tl;
tl.seek(0);
</script></body></html>`;
  fs.writeFileSync(path.join(dir, 'index.html'), html);
  fs.writeFileSync(path.join(dir, 'hyperframes.json'), JSON.stringify({ paths: { assets: 'assets' } }, null, 1));
  return { dir, D };
}

function roda(cmd, a, cwd) {
  const r = spawnSync(cmd, a, { cwd, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, HYPERFRAMES_NO_TELEMETRY: '1' }, encoding: 'utf8', maxBuffer: 64 << 20 });
  if (r.status !== 0) { console.error(r.stdout?.slice(-3000), r.stderr?.slice(-3000)); throw new Error(`${cmd} ${a.join(' ')} falhou`); }
  return r.stdout;
}

const destaque = await corDestaque(spec, rel, sharp);
console.error(`fonte do carrossel: ${spec.fonte || 'helvetica'} · destaque: ${destaque} · slides: ${alvo.join(', ')}`);
const feitos = [];
for (const i of alvo) {
  const { dir, D } = await compSlide(i, destaque);
  const mp4 = path.join(OUT, `slide-${pad(i)}.mp4`);
  roda('npx', ['--yes', HF, 'render', '.', '-o', mp4, '--quality', args.includes('--rascunho') ? 'draft' : 'delivery', '--quiet'], dir);
  console.log('ok', mp4, `${D}s`); feitos.push({ mp4, D });
}

if (pagina) await pagina.browser.close();
// vídeo único: slides em sequência com "push" lateral de 0,3 s (como o arrastar do carrossel)
if (junto && feitos.length > 1) {
  const T = 0.3; const ent = feitos.flatMap((f) => ['-i', f.mp4]);
  let fil = ''; let ant = '[0:v]'; let off = 0;
  feitos.slice(1).forEach((f, k) => {
    off += feitos[k].D - T; const o = k === feitos.length - 2 ? '[v]' : `[x${k}]`;
    fil += `${ant}[${k + 1}:v]xfade=transition=slideleft:duration=${T}:offset=${off.toFixed(3)}${o};`; ant = o;
  });
  const out = path.join(OUT, 'carrossel.mp4');
  roda('ffmpeg', ['-y', '-v', 'error', ...ent, '-filter_complex', fil.replace(/;$/, ''), '-map', '[v]', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '17', '-movflags', '+faststart', out]);
  console.log('ok', out);
}

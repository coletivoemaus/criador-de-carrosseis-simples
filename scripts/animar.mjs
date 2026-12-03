// Anima um slide, alguns ou o carrossel inteiro a partir do MESMO carrossel.json do psd.mjs.
// Entrega MP4 1080x1440 (3:4) por slide e, se pedir, um MP4 único com todos em sequência. Sem PSD.
//
//   node scripts/animar.mjs carrossel.json                 -> anima os slides marcados com "animar": true (ou todos, se nenhum marcado)
//   node scripts/animar.mjs carrossel.json --slides 1,4    -> só esses
//   node scripts/animar.mjs carrossel.json --todos --junto -> todos + resultados/animado/carrossel.mp4
//
// Por slide (opcional): "duracao": 6 · "movimento": "zoom-in" | "zoom-out" | "sobe" | "desce" | "parado"
//   · "video": "assets/geradas/01.mp4" (clipe animado no Higgsfield; substitui a foto como fundo, em loop)
// Por texto (opcional): "entrada": "sobe" | "aparece" | "palavra" | "nenhuma" · "atraso": 0.4 (s)
// Fundo: ffmpeg (foto com movimento de câmera, vídeo ou cor). Por cima: sombra + textos desenhados no Chromium
// com as fontes da marca, quadro a quadro, com transparência. Sem áudio (a música entra no Instagram).
import fs from 'node:fs'; import path from 'node:path'; import { spawn } from 'node:child_process';
import { SW, SH, pega, lerSpec, carregaFontes, trechos, estiloTexto, abrePagina, fonteCarregou, DESTAQUE } from './carrossel-lib.mjs';

const { chromium } = pega('playwright');
const args = process.argv.slice(2); const arqSpec = args.find((a) => !a.startsWith('--') && a.endsWith('.json'));
if (!arqSpec) { console.log('uso: node scripts/animar.mjs carrossel.json [--slides 1,3 | --todos] [--junto]'); process.exit(1); }
const opt = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
const { spec, rel } = lerSpec(arqSpec);
const { FONTES, css } = carregaFontes(spec, rel);
const FPS = 30;
const OUT = rel(spec.saida_animado || 'resultados/animado'); fs.mkdirSync(OUT, { recursive: true });

const N = spec.slides.length;
let alvo;
if (opt('--slides')) alvo = opt('--slides').split(',').map((s) => parseInt(s, 10));
else if (args.includes('--todos') || spec.animar === 'todos') alvo = [...Array(N).keys()].map((i) => i + 1);
else { alvo = spec.slides.map((s, i) => (s.animar ? i + 1 : 0)).filter(Boolean); if (!alvo.length) alvo = [...Array(N).keys()].map((i) => i + 1); }
const junto = args.includes('--junto') || spec.junto === true;
const pad = (n) => String(n).padStart(2, '0');

// ---------- fundo no ffmpeg ----------
function entradaFundo(s, D) {
  const nf = Math.round(D * FPS);
  if (s.video) return { input: ['-stream_loop', '-1', '-i', rel(s.video)], filtro: `scale=${SW}:${SH}:force_original_aspect_ratio=increase,crop=${SW}:${SH},fps=${FPS},setsar=1` };
  if (s.foto) {
    const m = s.movimento || 'zoom-in'; const A = 0.08;
    const z = { 'zoom-in': `1+${A}*on/${nf}`, 'zoom-out': `${1 + A}-${A}*on/${nf}`, sobe: `${1 + A}`, desce: `${1 + A}`, parado: '1' }[m] || `1+${A}*on/${nf}`;
    const y = { sobe: `(ih-ih/zoom)*(1-on/${nf})`, desce: `(ih-ih/zoom)*on/${nf}` }[m] || 'ih/2-(ih/zoom/2)';
    return { input: ['-loop', '1', '-framerate', String(FPS), '-i', rel(s.foto)],
      filtro: `scale=${SW * 2}:${SH * 2}:force_original_aspect_ratio=increase,crop=${SW * 2}:${SH * 2},zoompan=z='${z}':x='iw/2-(iw/zoom/2)':y='${y}':d=1:s=${SW}x${SH}:fps=${FPS},setsar=1` };
  }
  return { input: ['-f', 'lavfi', '-i', `color=c=${(s.fundo || '#0A2A7A').replace('#', '0x')}:s=${SW}x${SH}:r=${FPS}`], filtro: 'setsar=1' };
}

// ---------- camada de cima (sombra + textos) no Chromium ----------
const { browser, page } = await abrePagina(chromium, css);
const faltando = new Set();
async function montaCamada(s, D) {
  const textos = (s.textos || []).map((tx, i) => ({
    est: estiloTexto(tx, FONTES), entrada: tx.entrada || 'sobe', atraso: tx.atraso ?? 0.3 + i * 0.25,
    partes: trechos(tx.texto).map((p) => ({ ...p, cor: p.d ? tx.destaque || DESTAQUE : null })),
  }));
  await page.evaluate(({ textos, sombra }) => {
    document.body.innerHTML = '';
    if (sombra) {
      const e = document.createElement('div'); e.className = 'sombra'; const y0 = 1440 * (sombra.de ?? 0.5), y1 = 1440 * (sombra.ate ?? 1);
      const c = sombra.cor || '#0B0B12'; const a = sombra.opacidade ?? 0.85;
      Object.assign(e.style, { top: y0 + 'px', height: (y1 - y0) + 'px', background: `linear-gradient(to bottom, ${c}00, ${c}${Math.round(a * 255).toString(16).padStart(2, '0')})` });
      document.body.appendChild(e);
    }
    window.__t = textos.map((tx) => {
      const e = document.createElement('div'); e.className = 't'; Object.assign(e.style, tx.est);
      const pecas = [];
      for (const p of tx.partes) {
        // por palavra (pra entrada "palavra"); espaços e quebras ficam como texto
        for (const tok of p.t.split(/(\s+)/)) {
          if (!tok) continue;
          if (/^\s+$/.test(tok)) { e.appendChild(document.createTextNode(tok)); continue; }
          const sp = document.createElement('span'); sp.textContent = tok; sp.style.display = 'inline-block'; if (p.cor) sp.style.color = p.cor;
          e.appendChild(sp); pecas.push(sp);
        }
      }
      document.body.appendChild(e);
      return { e, pecas, entrada: tx.entrada, atraso: tx.atraso };
    });
    const ease = (x) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
    window.quadro = (t) => {
      for (const tx of window.__t) {
        if (tx.entrada === 'nenhuma') continue;
        if (tx.entrada === 'palavra') {
          tx.pecas.forEach((sp, i) => { const k = ease((t - tx.atraso - i * 0.07) / 0.45); sp.style.opacity = k; sp.style.transform = `translateY(${(1 - k) * 18}px)`; });
        } else {
          const k = ease((t - tx.atraso) / 0.7); tx.e.style.opacity = k;
          tx.e.style.transform = tx.entrada === 'sobe' ? `translateY(${(1 - k) * 40}px)` : 'none';
        }
      }
    };
  }, { textos, sombra: s.sombra || null });
  for (const tx of s.textos || []) if (!(await fonteCarregou(page, tx.fonte))) faltando.add(`${tx.fonte} (${FONTES[tx.fonte].ps})`);
  // a partir daqui nada mais se mexe: reaproveita o último quadro
  const fim = Math.max(0, ...textos.map((tx, i) => tx.atraso + (tx.entrada === 'palavra' ? tx.partes.reduce((a, p) => a + p.t.split(/\s+/).filter(Boolean).length, 0) * 0.07 + 0.45 : 0.7)));
  return Math.min(D, fim + 1 / FPS);
}

async function renderSlide(n) {
  const s = spec.slides[n - 1]; const D = s.duracao || spec.duracao || 6; const nf = Math.round(D * FPS);
  const fundo = entradaFundo(s, D); const mp4 = path.join(OUT, `slide-${pad(n)}.mp4`);
  const ff = spawn('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', ...fundo.input, '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'png', '-i', '-',
    '-filter_complex', `[0:v]${fundo.filtro}[bg];[bg][1:v]overlay=0:0:format=auto:eof_action=repeat,format=yuv420p[v]`, '-map', '[v]',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-r', String(FPS), '-t', String(D), '-movflags', '+faststart', mp4]);
  let erro = ''; ff.stderr.on('data', (d) => (erro += d));
  const acabou = new Promise((ok, ruim) => ff.on('close', (c) => (c === 0 ? ok() : ruim(new Error(erro)))));
  const parado = await montaCamada(s, D); let ultimo = null;
  for (let i = 0; i < nf; i++) {
    const t = i / FPS;
    if (t <= parado || !ultimo) { await page.evaluate((tt) => window.quadro(tt), t); ultimo = await page.screenshot({ omitBackground: true }); }
    if (!ff.stdin.write(ultimo)) await new Promise((ok) => ff.stdin.once('drain', ok));
  }
  ff.stdin.end(); await acabou;
  console.log('ok', mp4, `${D}s`);
  return mp4;
}

const feitos = [];
const fila = junto ? [...Array(N).keys()].map((i) => i + 1) : alvo; // no vídeo único, os não animados entram parados
for (const n of fila) {
  if (!alvo.includes(n)) { const s = spec.slides[n - 1]; spec.slides[n - 1] = { ...s, movimento: 'parado', textos: (s.textos || []).map((t) => ({ ...t, entrada: 'nenhuma' })) }; }
  feitos.push(await renderSlide(n));
}
await browser.close();
if (junto) {
  const lista = path.join(OUT, 'lista.txt'); fs.writeFileSync(lista, feitos.map((f) => `file '${f.replace(/'/g, "'\\''")}'`).join('\n'));
  const out = path.join(OUT, 'carrossel.mp4');
  await new Promise((ok, ruim) => spawn('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', lista, '-c', 'copy', '-movflags', '+faststart', out]).on('close', (c) => (c ? ruim(new Error('concat falhou')) : ok())));
  fs.rmSync(lista); console.log('ok', out);
}
if (faltando.size) console.log('aviso: usei a fonte de reserva em', [...faltando].join(', '), '→ ative a fonte (Adobe Fonts) ou ponha o .otf em assets/fonts/marca/ e rode de novo');

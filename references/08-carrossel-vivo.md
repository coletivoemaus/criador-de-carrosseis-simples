# Carrossel vivo: do estático aprovado ao MP4 em loop

## Rota rápida da Emaús: `scripts/animar.mjs` (sem HTML por slide)
Quando o Tom pede "anima esse slide" ou "o carrossel todo animado", a entrega é MP4, sem PSD nos slides animados. O roteiro é o mesmo `carrossel.json` do PSD:
- `node scripts/animar.mjs carrossel.json --slides 1` → `resultados/animado/slide-01.mp4`; `--todos` anima todos; `--junto` faz também `carrossel.mp4` (os não animados entram parados).
- Fundo por slide: `"movimento"` (`zoom-in`, `zoom-out`, `sobe`, `desce`, `parado`) sobre a foto, ou `"video"` com o clipe animado no Higgsfield (imagem → vídeo; a cena se mexe de verdade e o texto entra por cima), ou `"fundo"` com uma cor.
- Texto por camada: `"entrada"` (`sobe`, `aparece`, `palavra`, `nenhuma`) e `"atraso"` em segundos. Duração padrão 6 s (`"duracao"`).
- 1080x1440, 30 fps, H.264. Sem áudio: a música entra no Instagram. Confira três quadros de cada MP4 antes de entregar.
A rota completa abaixo (HTML + `seek(t)` + música + testes de loop) continua valendo para carrosséis desenhados slide a slide.

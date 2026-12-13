/* Piloto automático: joga uma partida pela interface (gestos simulados por flags), tira capturas e relata.
   uso: NODE_PATH=$(npm root -g) node testes/piloto.js [segundos] [pote] [pipa] [pe|cel|pc]   (servidor na porta 8765) */
const { chromium } = require('playwright');
(async () => {
  const seg = +process.argv[2] || 90, pote = process.argv[3] || 'poliester-10', pipa = process.argv[4] || 'curica', disp = process.argv[5] || 'cel';
  const vp = disp === 'pc' ? { width: 1280, height: 720 } : disp === 'pe' ? { width: 390, height: 780 } : { width: 800, height: 360 };
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ viewport: vp, hasTouch: true, isMobile: disp !== 'pc' });
  const pg = await ctx.newPage(); const erros = [];
  pg.on('pageerror', e => erros.push(e.message)); pg.on('console', m => { if (m.type() === 'error') erros.push(m.text()); });
  await pg.goto('http://localhost:8765/jogos/pipa-combate/index.html'); await pg.waitForTimeout(800);
  await pg.evaluate(([p, k]) => { PIPA.estado.pote = p; PIPA.estado.pipa = k; }, [pote, pipa]);
  await pg.tap('#bt-jogar'); await pg.waitForTimeout(1200); await pg.waitForTimeout(1500); await pg.tap('.t-emp'); await pg.waitForTimeout(1200); await pg.tap('#bt-linha'); await pg.waitForTimeout(800); await pg.tap('#bt-comecar'); await pg.waitForTimeout(9000);
  await pg.evaluate(() => {
    const E = PIPA.Entrada, st = { t0: performance.now(), ult: 0, ultP: 0, ultS: 0, quadros: 0, cmd: { d: 0, s: 0, p: 0 }, minAlt: 1e9 };
    window.__bot = st;
    (function loop() {
      const p = PIPA.estado.partida; if (!p) return requestAnimationFrame(loop);
      st.quadros++; const eu = p.eu, rb = p.robo && p.robo.c, e = E.e, t = (performance.now() - st.t0) / 1000;
      if (eu.estado !== 'voando') { if (!st.caiuEm) st.caiuEm = t; if (t - st.caiuEm > 1.5) { e.relancar = true; st.caiuEm = 0; } }
      else {
        const tl = eu.telemetria(); st.minAlt = Math.min(st.minAlt, tl.altura);
        if (tl.linha < 70 && t - st.ultS > 2.5 && tl.altura < 70) { e.soltar = true; st.ultS = t; st.cmd.s++; }
        if (rb) {
          const dx = rb.pipa.p[0] - eu.pipa.p[0], dz = rb.pipa.p[2] - eu.pipa.p[2], d = Math.hypot(dx, dz);
          E.teclas.KeyD = dx > 6 && t > 20; E.teclas.KeyA = dx < -6 && t > 20;
          if (d < 40 && t - st.ult > 0.4) { e.desbicar = true; st.ult = t; st.cmd.d++; }
          if (d < 25 && t - st.ultP > 3) { e.puxar = true; st.ultP = t; st.cmd.p++; }
        }
      }
      requestAnimationFrame(loop);
    })();
  });
  const t0 = Date.now(); let n = 0;
  while ((Date.now() - t0) / 1000 < seg) {
    await pg.waitForTimeout(Math.min(15000, seg * 1000 - (Date.now() - t0)));
    await pg.screenshot({ path: `/tmp/claude-0/shots/piloto_${disp}_${n++}.png` });
  }
  const r = await pg.evaluate(() => { const p = PIPA.estado.partida, s = window.__bot; return { placar: p.placar, t: +p.t.toFixed(0), quadros: s.quadros, cmds: s.cmd, minAlt: Math.round(s.minAlt), estado: p.eu.estado, robo: p.robo && p.robo.pote.id }; });
  console.log(JSON.stringify(r), 'fps~', (r.quadros / seg).toFixed(1), 'erros:', erros.length ? erros.slice(0, 4) : 'nenhum');
  await b.close();
})();

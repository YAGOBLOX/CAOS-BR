/* Teste no navegador (Playwright): menu → escolha → partida; tira capturas em /tmp/claude-0/shots.
   Precisa do servidor: cd <raiz do repositório> && python3 -m http.server 8765 */
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  fs.mkdirSync('/tmp/claude-0/shots', { recursive: true });
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const erros = []; pg.on('pageerror', e => erros.push(e.message)); pg.on('console', m => { if (m.type() === 'error') erros.push(m.text()); });
  await pg.goto('http://localhost:8765/jogos/pipa-combate/index.html'); await pg.waitForTimeout(1200);
  await pg.screenshot({ path: '/tmp/claude-0/shots/1-menu.png' });
  await pg.click('[data-ir="escolha"]'); await pg.waitForTimeout(400);
  await pg.screenshot({ path: '/tmp/claude-0/shots/2-escolha.png' });
  await pg.click('#bt-comecar'); await pg.waitForTimeout(2500);
  await pg.screenshot({ path: '/tmp/claude-0/shots/3-jogo.png' });
  await pg.evaluate(() => { PIPA.estado.partida.jog.pitch = 0.12; }); await pg.waitForTimeout(500);
  await pg.screenshot({ path: '/tmp/claude-0/shots/3b-horizonte.png' });
  await pg.evaluate(() => { PIPA.estado.partida.jog.yaw = 0.55; PIPA.estado.partida.jog.pitch = 0.1; }); await pg.waitForTimeout(500);
  await pg.screenshot({ path: '/tmp/claude-0/shots/3c-robo.png' });
  await pg.evaluate(() => { PIPA.estado.partida.olharPara(PIPA.estado.partida.eu.pipa.p); });
  await pg.keyboard.press('Space'); await pg.waitForTimeout(150);
  await pg.screenshot({ path: '/tmp/claude-0/shots/4-puxao.png' });
  await pg.keyboard.press('KeyC'); await pg.waitForTimeout(800);
  await pg.screenshot({ path: '/tmp/claude-0/shots/5-terceira.png' });
  console.log('erros:', erros.length ? erros : 'nenhum');
  await b.close();
})();

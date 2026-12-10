/* Teste no navegador: abre cada tela, captura erros do console e tira capturas. Rode: node testes/navegador.js [saida] */
const { chromium } = require('playwright');
const saida = process.argv[2] || '/tmp/claude-0/shots';
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  const pg = await ctx.newPage(); const erros = [];
  pg.on('pageerror', e => erros.push('PAGEERROR ' + e.message + ' @' + (e.stack || '').split('\n')[1]));
  pg.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') erros.push(m.type() + ': ' + m.text()); });
  await pg.goto('http://localhost:8765/jogos/pipa-combate/index.html');
  await pg.waitForTimeout(1500);
  await pg.screenshot({ path: saida + '/1-menu.png' });
  await pg.click('[data-ir=config]'); await pg.waitForTimeout(400); await pg.screenshot({ path: saida + '/2-config.png' });
  await pg.click('#bt-comecar'); await pg.waitForTimeout(4000); await pg.screenshot({ path: saida + '/3-jogo.png' });
  await pg.keyboard.down('KeyW'); await pg.keyboard.down('ShiftLeft'); await pg.waitForTimeout(1500); await pg.keyboard.up('KeyW'); await pg.keyboard.up('ShiftLeft');
  await pg.keyboard.press('Space'); await pg.waitForTimeout(1200); await pg.screenshot({ path: saida + '/4-jogo-puxao.png' });
  const info = await pg.evaluate(() => { const p = PIPA.estado.partida; const t = p.eu.telemetria(); return { t: p.t.toFixed(1), alt: t.altura.toFixed(0), tens: t.tensao.toFixed(1), estado: p.eu.estado, jog: [p.jog.x.toFixed(1), p.jog.z.toFixed(1)], linhas: p.mundo.linhas.length }; });
  console.log('jogo:', JSON.stringify(info));
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(400); await pg.screenshot({ path: saida + '/5-pausa.png' });
  await pg.click('#bt-sair'); await pg.waitForTimeout(300);
  await pg.click('[data-ir=lab]'); await pg.waitForTimeout(5000); await pg.screenshot({ path: saida + '/6-lab.png' });
  const lab = await pg.evaluate(() => ({ res: document.getElementById('lab-res').textContent, t: document.getElementById('lab-tempo').textContent }));
  console.log('lab:', JSON.stringify(lab));
  await pg.click('[data-ir=matriz]'); await pg.waitForTimeout(500); await pg.screenshot({ path: saida + '/7-matriz.png' });
  await pg.click('#tela-matriz [data-ir=lab]'); await pg.click('#lab-painel ~ * , body', { trial: true }).catch(()=>{});
  await pg.evaluate(() => PIPA.ir('menu')); await pg.click('[data-ir=potes]'); await pg.waitForTimeout(500); await pg.screenshot({ path: saida + '/8-potes.png' });
  console.log('erros:', erros.length ? '\n' + erros.join('\n') : 'nenhum');
  await b.close();
})().catch(e => { console.error('FALHA', e.message); process.exit(1); });

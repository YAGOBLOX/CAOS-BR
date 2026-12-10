/* PIPA · principal: telas, laço do jogo, laboratório e menu de fundo. */
(function () {
  var P = window.PIPA, UI = P.UI;
  var $ = function (id) { return document.getElementById(id); };
  var canvas = $('tela');
  var estado = { modo: 'menu', partida: null, lab: null, fundo: null, ultimo: 0, cfg: null, seletor: null };

  /* ───── telas ───── */
  function ir(nome) {
    var anterior = estado.modo;
    Array.prototype.forEach.call(document.querySelectorAll('.tela'), function (t) { t.classList.remove('ativa'); });
    var t = $('tela-' + nome); if (t) t.classList.add('ativa');
    estado.modo = nome;
    document.body.classList.toggle('jogando', nome === 'jogo' || nome === 'pausa');
    P.Entrada.ativo = (nome === 'jogo');
    // dentro do site: esconde a barra do site durante a partida e mostra o botão de voltar no menu
    try { if (parent !== window) { parent.postMessage({ caos: 'partida', on: nome === 'jogo' || nome === 'pausa' }, '*'); var sb = $('bt-sair-site'); if (sb) sb.style.display = ''; } } catch (e) {}
    if (nome !== 'jogo') P.Entrada.liberarPonteiro();
    if (nome === 'lab' || nome === 'matriz') { if (!estado.lab) estado.lab = new P.Laboratorio(canvas, $('lab-painel')); if (nome === 'lab' && anterior !== 'matriz') labRodar(); }
    if (nome === 'potes') UI.montarCatalogo($('catalogo'), $('filtros-potes'));
    if (nome === 'matriz') montarMatriz();
    if (nome === 'config') atualizarResumo();
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-ir]') : null;
    if (b) { if (estado.modo === 'pausa' || estado.modo === 'jogo') estado.partida = null; ir(b.getAttribute('data-ir')); }
  });

  /* ───── configuração da partida ───── */
  function lerCfg() {
    var pote = estado.seletor.pegar(), metrosMax = Math.floor(P.Linhas.metros(pote));
    return {
      pote: pote, vento: (+$('c-vento').value) / 3.6, rajada: (+$('c-rajada').value) / 100, umidade: (+$('c-umid').value) / 100,
      metros: Math.min(+$('c-metros').value, metrosMax),
      robo: $('c-robo').checked ? { pote: P.Linhas.por($('c-robo-pote').value) } : null
    };
  }
  function atualizarResumo() {
    $('v-vento').textContent = $('c-vento').value + ' km/h'; $('v-rajada').textContent = $('c-rajada').value + '%';
    $('v-umid').textContent = $('c-umid').value + '%'; $('v-metros').textContent = $('c-metros').value + ' m';
    var pote = estado.seletor.pegar(), n = P.Linhas.notas(pote);
    $('resumo-escolha').innerHTML = '<b>' + pote.nome + '</b><br>Ruptura ' + pote.fb + ' kgf · Ø ' + pote.d.toFixed(2) + ' mm · pote de ' + Math.round(P.Linhas.metros(pote)) + ' m' +
      (pote.fb < 8 ? '<br>⚠ Linha fraca: cuidado com vento forte.' : '') +
      (+$('c-vento').value > 28 ? '<br>⚠ Vento forte: a tensão na linha sobe muito.' : '');
  }
  function iniciarPartida() {
    estado.cfg = lerCfg();
    estado.partida = new P.Partida(canvas, estado.cfg);
    estado.partida.aoPausa = function (p) { ir(p ? 'pausa' : 'jogo'); };
    P.Entrada.consumir();
    ir('jogo');
    try { canvas.requestPointerLock && !('ontouchstart' in window) && canvas.requestPointerLock(); } catch (e) {}
  }

  /* ───── laboratório ───── */
  function labRodar() {
    var lab = estado.lab; if (!lab) return;
    lab.iniciar({ A: $('lab-a').value, B: $('lab-b').value, tensao: (+$('l-tensao').value) / 100, pressao: (+$('l-pressao').value) / 10, umidade: (+$('l-umid').value) / 100 });
    $('lab-pausa').textContent = '⏸ Pausar';
  }
  function montarMatriz() {
    var dados = estado.matriz || (P.Matriz ? { ids: P.Matriz.ids, res: descompactar(P.Matriz), ms: 0 } : null);
    var info = $('matriz-info');
    if (dados) {
      UI.montarMatriz(dados, $('ranking'), $('tabela-matriz'));
      info.textContent = 'Cada duelo: duas linhas com ' + Math.round((P.Matriz ? P.Matriz.tensao : 0.25) * 100) + '% da resistência de tensão, uma serrando a outra por até ' + (P.Matriz ? P.Matriz.tMax : 30) + ' s. Verde = a linha da esquerda cortou a de cima (tempo em segundos); vermelho = foi cortada; cinza = ninguém cortou. V/E/D = vitórias, empates e derrotas.';
    } else info.textContent = 'Clique em Recalcular.';
  }
  function descompactar(M) {
    var r = {};
    M.ids.forEach(function (a) { r[a] = {}; M.ids.forEach(function (b) { var s = M.res[a][b]; r[a][b] = s === '-' ? { perdedor: null, t: null } : { perdedor: s.charAt(0), t: parseFloat(s.slice(1)) }; }); });
    return r;
  }

  /* ───── laço principal ───── */
  var fundoCtx = null;
  function criarFundo() {
    var m = new P.Mundo({ vento: { vel: 6, dir: 0.6, rajada: 0.3, seed: 2 } });
    m.vento.dx = Math.sin(0.6); m.vento.dz = Math.cos(0.6);
    var c = new P.Combatente(m, { id: 1, pote: P.Linhas.por('vera-cruz-10'), mao: [0, 1.5, 0], metros: 70, elevacao: 0.6 });
    estado.fundo = { m: m, c: c, cena: new P.Cena({ seed: 11 }), cam: new P.Camera(), t: 0 };
  }
  function desenharFundo(dt) {
    var f = estado.fundo; if (!f) return;
    f.m.avancar(dt); f.t += dt;
    var cv = canvas, dpr = Math.min(window.devicePixelRatio || 1, 2) * (P.escalaRes || 1), w = cv.clientWidth, h = cv.clientHeight;
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    var ctx = cv.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var cam = f.cam; cam.pos = [0, 1.65, 0]; cam.yaw = 0.6 + Math.sin(f.t * 0.12) * 0.12; cam.pitch = 0.5; cam.fov = 70 * Math.PI / 180; cam.atualizar(w, h);
    f.cena.desenhar(ctx, cam, f.m, { dt: dt });
  }

  function quadro(ts) {
    var bruto = (ts - estado.ultimo) / 1000 || 0.016;
    var dt = Math.min(0.05, bruto); estado.ultimo = ts;
    // resolução dinâmica: se os quadros demoram, desenha em menos pixels (e volta ao normal quando sobra folga)
    estado.mediaQ = (estado.mediaQ || 0.016) * 0.95 + Math.min(bruto, 0.2) * 0.05;
    if (ts - (estado.ultAjuste || 0) > 1500) {
      estado.ultAjuste = ts; var esc = P.escalaRes || 1;
      if (estado.mediaQ > 0.034 && esc > 0.5) P.escalaRes = Math.max(0.5, esc - 0.125);
      else if (estado.mediaQ < 0.020 && esc < 1) P.escalaRes = Math.min(1, esc + 0.125);
    }
    var modo = estado.modo;
    if ((modo === 'jogo') && estado.partida) { estado.partida.passo(dt); estado.partida.desenhar(dt); }
    else if (modo === 'pausa' && estado.partida) { estado.partida.desenhar(0); }
    else if (modo === 'lab' && estado.lab) { estado.lab.passo(dt); estado.lab.desenhar(dt); }
    else desenharFundo(dt);
    requestAnimationFrame(quadro);
  }

  /* ───── ligações ───── */
  function iniciar() {
    P.Entrada.ligar(canvas, $('toque'));
    document.body.classList.toggle('toque', 'ontouchstart' in window || navigator.maxTouchPoints > 0);
    estado.seletor = UI.montarSeletor($('escolha-pote'), 'vera-cruz-10', atualizarResumo);
    UI.preencherSelect($('c-robo-pote'), 'chilena');
    UI.preencherSelect($('lab-a'), 'vera-cruz-10'); UI.preencherSelect($('lab-b'), 'chilena');
    ['c-vento', 'c-rajada', 'c-umid', 'c-metros'].forEach(function (id) { $(id).oninput = atualizarResumo; });
    $('bt-comecar').onclick = iniciarPartida;
    $('bt-continuar').onclick = function () { estado.partida.pausado = false; ir('jogo'); };
    $('bt-reiniciar').onclick = function () { estado.partida.reiniciar(); estado.partida.pausado = false; ir('jogo'); };
    $('bt-sair').onclick = function () { estado.partida = null; ir('menu'); };
    $('lab-rodar').onclick = labRodar;
    $('lab-pausa').onclick = function () { var l = estado.lab; l.rodando = !l.rodando; this.textContent = l.rodando ? '⏸ Pausar' : '▶ Continuar'; };
    var vels = [1, 2, 4, 8], vi = 0;
    $('lab-vel').onclick = function () { vi = (vi + 1) % vels.length; estado.lab.vel = vels[vi]; this.textContent = vels[vi] + '×'; };
    $('lab-alterna').onclick = function () { $('lab-painel').classList.toggle('fechado'); };
    ['lab-a', 'lab-b'].forEach(function (id) { $(id).onchange = labRodar; });
    $('l-tensao').oninput = function () { $('lv-tensao').textContent = this.value + '%'; };
    $('l-pressao').oninput = function () { $('lv-pressao').textContent = (this.value / 10).toFixed(1) + ' m'; };
    $('l-umid').oninput = function () { $('lv-umid').textContent = this.value + '%'; };
    ['l-tensao', 'l-pressao', 'l-umid'].forEach(function (id) { $(id).onchange = labRodar; });
    $('matriz-recalc').onclick = function () {
      var bt = this; bt.disabled = true;
      P.Laboratorio.matriz(30, function (f) { $('matriz-prog').textContent = ' calculando… ' + Math.round(f * 100) + '%'; }, function (d) {
        bt.disabled = false; $('matriz-prog').textContent = ' pronto em ' + (d.ms / 1000).toFixed(1) + ' s'; estado.matriz = d; montarMatriz();
      });
    };
    window.addEventListener('resize', function () { /* o redimensionamento é feito a cada quadro */ });
    criarFundo();
    P.estado = estado; P.ir = ir;
    requestAnimationFrame(quadro);
  }
  iniciar();
})();

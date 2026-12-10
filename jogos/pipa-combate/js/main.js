/* PIPA · principal: telas (menu → escolha → partida), laço do jogo e fundo animado do menu. */
(function () {
  var P = window.PIPA;
  var $ = function (id) { return document.getElementById(id); };
  var canvas = $('tela');
  var estado = { modo: 'menu', partida: null, fundo: null, ultimo: 0, cfg: null, pote: 'vera-cruz-10', corPipa: 0 };
  var ROT = { comum: 'comum', incomum: 'incomum', rara: 'rara', 'muito rara': 'muito rara', lendaria: 'lendária' };

  /* ───── telas ───── */
  function ir(nome) {
    Array.prototype.forEach.call(document.querySelectorAll('.tela'), function (t) { t.classList.remove('ativa'); });
    var t = $('tela-' + nome); if (t) t.classList.add('ativa');
    estado.modo = nome;
    document.body.classList.toggle('jogando', nome === 'jogo' || nome === 'pausa');
    P.Entrada.ativo = (nome === 'jogo');
    // dentro do site: esconde a barra do site durante a partida e mostra o botão de voltar no menu
    try { if (parent !== window) { parent.postMessage({ caos: 'partida', on: nome === 'jogo' || nome === 'pausa' }, '*'); var sb = $('bt-sair-site'); if (sb) sb.style.display = ''; } } catch (e) {}
    if (nome !== 'jogo') P.Entrada.liberarPonteiro();
    if (nome !== 'jogo' && P.Som && P.Som.serrando) P.Som.serrando(0);
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-ir]') : null;
    if (b) { if (estado.modo === 'pausa' || estado.modo === 'jogo') estado.partida = null; ir(b.getAttribute('data-ir')); }
  });

  /* ───── escolha do pote e da pipa (sem detalhes, só a lista) ───── */
  function montarEscolha() {
    var lp = $('lista-potes'), ordem = P.Linhas.ORDEM_RARIDADE;
    var lista = P.Linhas.lista.slice().sort(function (a, b) { return ordem[a.raridade] - ordem[b.raridade] || a.preco - b.preco; });
    lp.innerHTML = '';
    lista.forEach(function (p) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'pt' + (p.id === estado.pote ? ' sel' : ''); b.setAttribute('data-id', p.id);
      b.innerHTML = '<i style="background:' + p.cor + ';color:' + p.cor + '"></i><span>' + p.nome + '<br><em>' + (ROT[p.raridade] || p.raridade) + '</em></span>';
      b.onclick = function () { estado.pote = p.id; Array.prototype.forEach.call(lp.children, function (c) { c.classList.toggle('sel', c === b); }); };
      lp.appendChild(b);
    });
    var li = $('lista-pipas'); li.innerHTML = '';
    P.Pipas.variantes.forEach(function (v, i) {
      var c = v.cores, b = document.createElement('button'); b.type = 'button'; b.className = 'pp' + (i === estado.corPipa ? ' sel' : '');
      b.innerHTML = '<svg viewBox="0 0 26 30"><polygon points="13,1 25,13 13,13" fill="' + c[0] + '"/><polygon points="25,13 13,29 13,13" fill="' + c[1] + '"/><polygon points="13,29 1,13 13,13" fill="' + c[2] + '"/><polygon points="1,13 13,1 13,13" fill="' + c[3] + '"/></svg>' + v.nome;
      b.onclick = function () { estado.corPipa = i; Array.prototype.forEach.call(li.children, function (x) { x.classList.toggle('sel', x === b); }); };
      li.appendChild(b);
    });
  }

  function iniciarPartida() {
    var pote = P.Linhas.por(estado.pote);
    // vento, rajadas e metros de linha são fixos (vento ~22 km/h)
    estado.cfg = { pote: pote, corPipa: estado.corPipa, metros: Math.min(80, Math.floor(P.Linhas.metros(pote))), robo: true };
    P.Som.ligar();
    estado.partida = new P.Partida(canvas, estado.cfg);
    estado.partida.aoPausa = function (p) { ir(p ? 'pausa' : 'jogo'); };
    P.Entrada.consumir();
    ir('jogo');
    try { canvas.requestPointerLock && !('ontouchstart' in window) && canvas.requestPointerLock(); } catch (e) {}
  }

  /* ───── fundo do menu ───── */
  function criarFundo() {
    var m = new P.Mundo({ vento: { vel: 6, dir: 0.6, rajada: 0.25, seed: 2 } });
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
    f.cena.desenhar(ctx, cam, f.m, { dt: dt, coresPipa: { 1: P.Pipas.variantes[estado.corPipa].cores } });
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
    if (modo === 'jogo' && estado.partida) { estado.partida.passo(dt); estado.partida.desenhar(dt); }
    else if (modo === 'pausa' && estado.partida) { estado.partida.desenhar(0); }
    else desenharFundo(dt);
    requestAnimationFrame(quadro);
  }

  function iniciar() {
    P.Entrada.ligar(canvas, $('toque'));
    document.body.classList.toggle('toque', 'ontouchstart' in window || navigator.maxTouchPoints > 0);
    montarEscolha();
    $('bt-comecar').onclick = iniciarPartida;
    $('bt-continuar').onclick = function () { estado.partida.pausado = false; ir('jogo'); };
    $('bt-reiniciar').onclick = function () { estado.partida.reiniciar(); estado.partida.pausado = false; ir('jogo'); };
    $('bt-sair').onclick = function () { estado.partida = null; ir('menu'); };
    criarFundo();
    P.estado = estado; P.ir = ir;
    requestAnimationFrame(quadro);
  }
  iniciar();
})();

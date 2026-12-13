/* PIPA · principal: telas (menu → escolha → partida), laço do jogo e fundo animado do menu. */
(function () {
  var P = window.PIPA;
  var $ = function (id) { return document.getElementById(id); };
  var canvas = $('tela');
  var estado = { modo: 'menu', partida: null, fundo: null, ultimo: 0, cfg: null, pote: 'vera-cruz-10', pipa: 'curica', corPipa: 0, viewer: null };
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
    if (nome === 'pipa') requestAnimationFrame(function () { atualizarPipa(); desenharMiniaturasPipas(); });
    if (nome === 'linha' && !estado.viewer) { requestAnimationFrame(function () { estado.viewer = P.Pote3D.criar($('pote-view')); atualizarPote(); }); }
    if (nome !== 'jogo' && P.Som && P.Som.serrando) P.Som.serrando(0);
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-ir]') : null;
    if (b) {
      if (estado.emJogo && estado.partida && b.getAttribute('data-ir') === 'menu') { estado.emJogo = false; ir('jogo'); return; }   // voltar da escolha de pipa dentro do jogo
      if (estado.modo === 'pausa' || estado.modo === 'jogo') estado.partida = null; ir(b.getAttribute('data-ir'));
    }
  });

  /* ───── escolha da pipa (retrato realista) e da linha (pote 3D) ───── */
  var NOTAS = [['agilidade', 'Agilidade'], ['estabilidade', 'Estabilidade'], ['tracao', 'Tração'], ['velocidade', 'Velocidade']];
  function barras(el, lista) {
    el.innerHTML = lista.map(function (n) { return '<div class="nota"><b>' + n[0] + '</b><i><u style="width:' + Math.round(Math.max(0.05, Math.min(1, n[1])) * 100) + '%"></u></i></div>'; }).join('');
  }
  function defPipa() { return P.Pipas.por(estado.pipa) || P.Pipas.lista[0]; }
  function montarPipas() {
    var li = $('lista-pipas'); li.innerHTML = '';
    P.Pipas.lista.forEach(function (d) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'cartao' + (d.id === estado.pipa ? ' sel' : ''); b.setAttribute('data-id', d.id);
      b.innerHTML = '<canvas></canvas><span>' + d.nome + '</span>';
      b.onclick = function () { estado.pipa = d.id; Array.prototype.forEach.call(li.children, function (c) { c.classList.toggle('sel', c === b); }); atualizarPipa(); };
      li.appendChild(b);
    });
    atualizarPipa(); desenharMiniaturasPipas();
  }
  function desenharMiniaturasPipas() {
    var li = $('lista-pipas');
    Array.prototype.forEach.call(li.children, function (b) {
      var d = P.Pipas.por(b.getAttribute('data-id')), cv = b.firstChild; if (!cv.clientWidth) return;
      P.Retrato.pipa(cv, d, P.Pipas.variantes[estado.corPipa].cores, 0);
    });
  }
  function atualizarPipa() {
    var d = defPipa();
    $('pp-nome').textContent = d.nome + (d.origem ? ' · ' + d.origem : ''); $('pp-desc').textContent = d.descricao || '';
    barras($('pp-notas'), NOTAS.map(function (n) { return [n[1], (d.notas || {})[n[0]] || 0.5]; }));
    var c = $('pp-cores'); c.innerHTML = '';
    P.Pipas.variantes.forEach(function (v, i) {
      var b = document.createElement('button'); b.type = 'button'; b.title = v.nome; b.className = i === estado.corPipa ? 'sel' : '';
      b.style.background = 'conic-gradient(' + v.cores[0] + ' 0 25%,' + v.cores[1] + ' 0 50%,' + v.cores[2] + ' 0 75%,' + v.cores[3] + ' 0)';
      b.onclick = function () { estado.corPipa = i; Array.prototype.forEach.call(c.children, function (x, k) { x.classList.toggle('sel', k === i); }); desenharMiniaturasPipas(); };
      c.appendChild(b);
    });
  }
  function potesOrdenados() {
    var ordem = P.Linhas.ORDEM_RARIDADE;
    return P.Linhas.lista.slice().sort(function (a, b) { return ordem[a.raridade] - ordem[b.raridade] || a.preco - b.preco; });
  }
  function montarPotes() {
    var lp = $('lista-potes'); lp.innerHTML = ''; var fila = [];
    potesOrdenados().forEach(function (p) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'cartao' + (p.id === estado.pote ? ' sel' : ''); b.setAttribute('data-id', p.id);
      var rc = P.Linhas.COR_RARIDADE[p.raridade] || '#ccc';
      b.innerHTML = '<i class="rar" style="background:' + rc + ';color:' + rc + '"></i><img alt="" width="96" height="96"><span>' + p.nome.replace(/\s*\(.*\)/, '') + '</span>';
      b.onclick = function () { estado.pote = p.id; Array.prototype.forEach.call(lp.children, function (c) { c.classList.toggle('sel', c === b); }); atualizarPote(); };
      lp.appendChild(b); fila.push([b.querySelector('img'), p]);
    });
    // miniaturas 3D geradas aos poucos para não travar a tela
    var k = 0; (function passo() { for (var n = 0; n < 3 && k < fila.length; n++, k++) { var u = P.Pote3D.disponivel() ? P.Pote3D.miniatura(fila[k][1], 150) : null; if (u) fila[k][0].src = u; else fila[k][0].style.background = fila[k][1].cor; } if (k < fila.length) requestAnimationFrame(passo); })();
    atualizarPote();
  }
  function atualizarPote() {
    var p = P.Linhas.por(estado.pote), n = P.Linhas.notas(p);
    $('pt-nome').textContent = p.nome; $('pt-sub').textContent = p.raridade.toUpperCase() + ' · ' + p.origem + ' · ' + p.d.toFixed(2).replace('.', ',') + ' mm · ' + p.fb + ' kgf';
    $('pt-nome').style.color = P.Linhas.COR_RARIDADE[p.raridade] || '#fff';
    barras($('pt-notas'), [['Corte', n.corte / 10], ['Força', n.forca / 10], ['Durabilidade', n.durabilidade / 10], ['Leveza', n.leveza / 10]]);
    if (estado.viewer) estado.viewer.definir(p);
  }

  function cfgAtual() {
    var pote = P.Linhas.por(estado.pote), def = defPipa();
    // vento, rajadas e metros de linha são fixos (vento ~22 km/h)
    return { pote: pote, pipa: def, cores: P.Pipas.variantes[estado.corPipa].cores, corPipa: estado.corPipa, metros: Math.min(80, Math.floor(P.Linhas.metros(pote))), robo: true };
  }
  /* JOGAR: entra no parque sem pipa (câmera livre); a pipa é escolhida dentro do jogo */
  function entrarNoParque() {
    estado.cfg = cfgAtual(); estado.emJogo = false;
    P.Som.ligar();
    estado.partida = new P.Partida(canvas, estado.cfg);
    estado.partida.aoPausa = function (p) { ir(p ? 'pausa' : 'jogo'); };
    estado.partida.aoEmpinar = function () { estado.emJogo = true; P.Entrada.consumir(); setTimeout(function () { if (estado.emJogo) ir('pipa'); }, 380); };   // espera o 'click' do toque passar para não acionar o botão da tela seguinte
    P.Entrada.consumir();
    ir('jogo');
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
    if (modo === 'jogo' && estado.partida) { P.Entrada.livre = !estado.partida.eu; estado.partida.passo(dt); estado.partida.desenhar(dt); }
    else if (modo === 'pausa' && estado.partida) { estado.partida.desenhar(0); }
    else desenharFundo(dt);
    if (modo === 'pipa') P.Retrato.pipa($('retrato'), defPipa(), P.Pipas.variantes[estado.corPipa].cores, ts / 1000);
    if (modo === 'linha' && estado.viewer) estado.viewer.quadro(dt);
    requestAnimationFrame(quadro);
  }

  function iniciar() {
    P.Entrada.ligar(canvas, $('toque'));
    document.body.classList.toggle('toque', 'ontouchstart' in window || navigator.maxTouchPoints > 0);
    montarPipas(); montarPotes();
    $('bt-linha').onclick = function () { ir('linha'); };
    $('bt-jogar').onclick = entrarNoParque;
    $('bt-comecar').onclick = function () {
      if (estado.emJogo && estado.partida) { estado.emJogo = false; estado.partida.iniciarEmpinar(cfgAtual()); P.Entrada.consumir(); ir('jogo'); } else entrarNoParque();
    };
    $('bt-continuar').onclick = function () { estado.partida.pausado = false; ir('jogo'); };
    $('bt-reiniciar').onclick = function () { estado.partida.reiniciar(); estado.partida.pausado = false; ir('jogo'); };
    $('bt-sair').onclick = function () { estado.partida = null; ir('menu'); };
    criarFundo();
    P.estado = estado; P.ir = ir;
    requestAnimationFrame(quadro);
  }
  iniciar();
})();

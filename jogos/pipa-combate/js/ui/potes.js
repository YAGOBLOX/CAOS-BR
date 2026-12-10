/* PIPA · cartões de pote, catálogo com filtros, ranking e tabela todos-contra-todos. */
(function () {
  var G = window, P = G.PIPA = G.PIPA || {};
  var UI = P.UI = P.UI || {};

  var ROTULOS = { corte: 'Corte', forca: 'Resistência', durabilidade: 'Durabilidade', leveza: 'Leveza', elasticidade: 'Elasticidade' };
  var CORES = { corte: '#ff6a5c', forca: '#ffd23b', durabilidade: '#5ddc7a', leveza: '#59b6ff', elasticidade: '#c084fc' };

  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* cartão de um pote; opt.completo mostra números, nota e fonte */
  UI.cartaoPote = function (p, opt) {
    opt = opt || {};
    var c = el('div', 'pote' + (opt.clicavel ? ' clicavel' : '')), n = P.Linhas.notas(p);
    c.setAttribute('data-id', p.id);
    var h = '<div class="fio" style="background:' + p.cor + ';color:' + p.cor + '"></div>' +
      '<span class="rar" style="background:' + P.Linhas.COR_RARIDADE[p.raridade] + '">' + p.raridade.toUpperCase() + '</span>' +
      '<div class="nome">' + esc(p.nome) + '</div><div class="meta">' + esc(p.origem) + ' · ' + esc(p.grupo) + '</div>';
    Object.keys(ROTULOS).forEach(function (k) {
      h += '<div class="stat"><span>' + ROTULOS[k] + '</span><div class="b"><i style="width:' + (n[k] * 10) + '%;background:' + CORES[k] + '"></i></div></div>';
    });
    if (opt.completo) {
      h += '<div class="num"><span>Ø <b>' + p.d.toFixed(2) + ' mm</b></span><span>Ruptura <b>' + p.fb + ' kgf</b></span><span>Estica <b>' + p.alg + '%</b></span>' +
        '<span>Peso <b>' + p.g100 + ' g/100 m</b></span><span>Pote <b>' + p.jardas + ' jd (' + Math.round(P.Linhas.metros(p)) + ' m)</b></span><span>Preço <b>' + p.preco + '</b></span></div>';
      h += '<div class="nota">' + esc(p.nota) + '</div><div class="fonte">Base: ' + esc(p.fonte) + '</div>';
    }
    if (p.proibida) h += '<div class="proib">⚠ Proibida e perigosa na vida real. Aqui é só fantasia de jogo.</div>';
    c.innerHTML = h;
    return c;
  };

  UI.ordenar = function (lista, modo) {
    var l = lista.slice();
    var chave = {
      raridade: function (p) { return P.Linhas.ORDEM_RARIDADE[p.raridade] * 100000 + p.preco; },
      corte: function (p) { return -P.Linhas.notas(p).corte; }, forca: function (p) { return -p.fb; },
      durabilidade: function (p) { return -P.Linhas.notas(p).durabilidade; }, preco: function (p) { return p.preco; }
    }[modo || 'raridade'];
    l.sort(function (a, b) { return chave(a) - chave(b); });
    return l;
  };

  /* catálogo completo com filtros por raridade e ordenação */
  UI.montarCatalogo = function (raiz, filtros) {
    var estado = { raridade: 'todas', ordem: 'raridade' };
    function desenhar() {
      raiz.innerHTML = '';
      UI.ordenar(P.Linhas.lista.filter(function (p) { return estado.raridade === 'todas' || p.raridade === estado.raridade; }), estado.ordem)
        .forEach(function (p) { raiz.appendChild(UI.cartaoPote(p, { completo: true })); });
    }
    filtros.innerHTML = '';
    ['todas', 'comum', 'incomum', 'rara', 'épica', 'lendária'].forEach(function (r) {
      var b = el('span', 'chip' + (r === 'todas' ? ' on' : ''), r === 'todas' ? 'Todas' : r);
      b.onclick = function () { estado.raridade = r; Array.prototype.forEach.call(filtros.querySelectorAll('.chip[data-r]'), function (x) { x.classList.remove('on'); }); b.classList.add('on'); desenhar(); };
      b.setAttribute('data-r', r); filtros.appendChild(b);
    });
    var s = el('select'); s.style.width = 'auto'; s.style.marginLeft = 'auto';
    [['raridade', 'Ordenar: raridade'], ['corte', 'Ordenar: mais corta'], ['forca', 'Ordenar: mais forte'], ['durabilidade', 'Ordenar: mais dura'], ['preco', 'Ordenar: preço']].forEach(function (o) { var op = el('option', '', o[1]); op.value = o[0]; s.appendChild(op); });
    s.onchange = function () { estado.ordem = s.value; desenhar(); };
    filtros.appendChild(s);
    desenhar();
  };

  /* seletor de pote (cartões pequenos); devolve função para ler a escolha */
  UI.montarSeletor = function (raiz, inicial, aoMudar) {
    var atual = inicial;
    function desenhar() {
      raiz.innerHTML = '';
      UI.ordenar(P.Linhas.lista, 'raridade').forEach(function (p) {
        var c = UI.cartaoPote(p, { clicavel: true });
        if (p.id === atual) c.classList.add('sel');
        c.onclick = function () { atual = p.id; desenhar(); if (aoMudar) aoMudar(p); };
        raiz.appendChild(c);
      });
    }
    desenhar();
    return { pegar: function () { return P.Linhas.por(atual); }, definir: function (id) { atual = id; desenhar(); } };
  };

  UI.preencherSelect = function (sel, selecionado) {
    sel.innerHTML = '';
    ['comum', 'incomum', 'rara', 'épica', 'lendária'].forEach(function (r) {
      var g = document.createElement('optgroup'); g.label = r.toUpperCase();
      P.Linhas.lista.filter(function (p) { return p.raridade === r; }).forEach(function (p) { var o = document.createElement('option'); o.value = p.id; o.textContent = p.nome; if (p.id === selecionado) o.selected = true; g.appendChild(o); });
      sel.appendChild(g);
    });
  };

  /* ranking + tabela a partir de { ids, res: { a: { b: {perdedor, t} } } } */
  UI.montarMatriz = function (dados, rankRaiz, tabela) {
    var ids = dados.ids, res = dados.res, placar = ids.map(function (a) {
      var v = 0, d = 0, e = 0;
      ids.forEach(function (b) {
        if (a === b) return;
        var r1 = res[a][b], r2 = res[b][a];
        var perdeu = r1.perdedor === 'A' || r2.perdedor === 'B', ganhou = r1.perdedor === 'B' || r2.perdedor === 'A';
        if (ganhou && !perdeu) v++; else if (perdeu && !ganhou) d++; else e++;
      });
      return { id: a, v: v, d: d, e: e };
    });
    placar.sort(function (x, y) { return (y.v - y.d) - (x.v - x.d); });
    rankRaiz.innerHTML = '';
    var tot = ids.length - 1;
    placar.forEach(function (p) {
      var po = P.Linhas.por(p.id), l = el('div', 'linha-r');
      l.innerHTML = '<span style="color:' + po.cor + '">● ' + esc(po.nome) + '</span><div class="rb"><i style="width:' + p.v / tot * 100 + '%;background:#2fae5f"></i><i style="width:' + p.e / tot * 100 + '%;background:#3a4a6e"></i><i style="width:' + p.d / tot * 100 + '%;background:#c2475a"></i></div><span>' + p.v + 'V · ' + p.e + 'E · ' + p.d + 'D</span>';
      rankRaiz.appendChild(l);
    });
    var h = '<tr><th class="l"></th>' + ids.map(function (b) { var po = P.Linhas.por(b); return '<th title="' + esc(po.nome) + '" style="color:' + po.cor + '">' + esc(po.nome.split(' ').slice(0, 2).join(' ')) + '</th>'; }).join('') + '</tr>';
    ids.forEach(function (a) {
      var pa = P.Linhas.por(a);
      h += '<tr><th class="l" style="color:' + pa.cor + '">' + esc(pa.nome.split(' ').slice(0, 3).join(' ')) + '</th>';
      ids.forEach(function (b) {
        if (a === b) { h += '<td class="s"></td>'; return; }
        var r = res[a][b];
        if (r.perdedor === 'B') h += '<td class="g" title="' + esc(pa.nome) + ' corta ' + esc(P.Linhas.por(b).nome) + ' em ' + r.t.toFixed(1) + ' s">' + r.t.toFixed(1) + '</td>';
        else if (r.perdedor === 'A') h += '<td class="p" title="' + esc(pa.nome) + ' é cortada por ' + esc(P.Linhas.por(b).nome) + ' em ' + r.t.toFixed(1) + ' s">✕</td>';
        else h += '<td class="e" title="ninguém cortou">·</td>';
      });
      h += '</tr>';
    });
    tabela.innerHTML = h;
  };

})();

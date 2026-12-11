/* PIPA · modelos de pipa. Eixos do corpo: x = direita, y = ao longo da espinha (para cima), z = face da frente
   (lado que olha para quem empina e leva o cabresto). A origem é o centro de massa. Medidas em metros.
   Cada pipa tem: física (massa, painéis, cauda, cabresto) derivada de largura×altura, e uma descrição
   de forma (`visual`) usada tanto no jogo (3D) quanto no retrato do menu. */
(function () {
  var G = typeof window !== 'undefined' ? window : globalThis;
  var P = G.PIPA = G.PIPA || {};

  var diedro = 0.22;   // arco da vareta: as pontas ficam para trás
  var sd = Math.sin(diedro), cd = Math.cos(diedro);
  var BASE = { massa: 0.045, S: 0.022 };

  /* fábrica: w, h = escala da largura e da altura em relação à pipa de teste; m = fator de massa extra */
  function criar(o) {
    var w = o.w, h = o.h, area = w * h, m = BASE.massa * area * (o.m || 1);
    var f = m / BASE.massa;
    return {
      id: o.id, nome: o.nome, apelido: o.apelido, descricao: o.descricao, origem: o.origem,
      massa: m, massaVirtual: 0.03 * area,
      I: [0.0024 * f * h * h, 0.0016 * f * w * w, 0.0040 * f * (w * w + h * h) / 2],
      paineis: [
        { p: [-0.133 * w, 0.160 * h, 0], A: 0.064 * area, n: [-sd, 0, cd] },
        { p: [0.133 * w, 0.160 * h, 0], A: 0.064 * area, n: [sd, 0, cd] },
        { p: [-0.133 * w, -0.107 * h, 0], A: 0.096 * area, n: [-sd, 0, cd] },
        { p: [0.133 * w, -0.107 * h, 0], A: 0.096 * area, n: [sd, 0, cd] }
      ],
      cpDesloc: 0.07, camber: 0.07,
      clSlope: 3.0, anguloPerda: 0.42, cd0: o.cd0 || 0.15, kInd: 0.22, clPos: 1.15, cdPlaca: 1.9,
      cabresto: [0, 0.08 * h, 0.20 * Math.sqrt(area)],
      rabiola: { S: o.rabiola.S, Cd: 1.1, p: [0, -0.50 * h, -0.04], comp: o.rabiola.comp },
      amortecimentoAng: 0.012,
      // para as estatísticas mostradas no menu (0..1)
      notas: o.notas,
      topo: [0, 0.373 * h, 0], base: [0, -0.427 * h, 0], pontaE: [-0.40 * w, 0.053 * h, -0.09], pontaD: [0.40 * w, 0.053 * h, -0.09],
      visual: o.visual, w: w, h: h
    };
  }

  /* contornos e varetas em coordenadas "de projeto" (antes de multiplicar por w e h) */
  var DIAMANTE = [[0, 0.373], [0.40, 0.053], [0, -0.427], [-0.40, 0.053]];

  P.Pipas = {
    lista: [
      criar({
        id: 'curica', nome: 'Curica de combate', origem: 'Brasil (SP)', w: 1, h: 1,
        descricao: 'A clássica de combate: leve, equilibrada e fácil de controlar.',
        rabiola: { S: 0.022, comp: 1.6 }, notas: { agilidade: 0.62, estabilidade: 0.60, tracao: 0.50, velocidade: 0.60 },
        visual: { forma: 'losango', contorno: DIAMANTE, centro: [0, 0.053], setores: [0, 1, 2, 3], varetas: [{ pts: [[0, 0.373], [0, -0.427]] }, { pts: [[-0.40, 0.053], [0.40, 0.053]], arco: true }],
          cabresto: [[0, 0.373], [0, -0.427]], ancora: [0, -0.427], rabiola: { n: 12, seg: 0.14, larg: 0.045, estilo: 'tiras' }, enfeite: 'losango' }
      }),
      criar({
        id: 'raia', nome: 'Raia', origem: 'Brasil (BA)', w: 0.84, h: 0.86, m: 0.9,
        descricao: 'Pequena, toda encapada e muito ágil. Responde na hora, mas pede mão firme.',
        rabiola: { S: 0.014, comp: 0.9 }, notas: { agilidade: 0.90, estabilidade: 0.40, tracao: 0.28, velocidade: 0.82 },
        visual: { forma: 'raia', contorno: [[0, 0.33], [0.38, 0.10], [0, -0.43], [-0.38, 0.10]], centro: [0, 0.08], setores: [0, 1, 2, 3], varetas: [{ pts: [[0, 0.33], [0, -0.43]] }, { pts: [[-0.38, 0.10], [0.38, 0.10]], arco: true }],
          cabresto: [[0, 0.33], [0, -0.43]], ancora: [0, -0.43], rabiola: { n: 8, seg: 0.12, larg: 0.04, estilo: 'tiras' }, enfeite: 'listras' }
      }),
      criar({
        id: 'papagaio', nome: 'Papagaio', origem: 'Brasil (RJ)', w: 1.14, h: 1.2, m: 1.15,
        descricao: 'Grande, com rabiolão. Estável e teimosa: sobe firme, mas dobra devagar.',
        rabiola: { S: 0.034, comp: 2.8 }, notas: { agilidade: 0.28, estabilidade: 0.95, tracao: 0.72, velocidade: 0.32 },
        visual: { forma: 'losango', contorno: DIAMANTE, centro: [0, 0.053], setores: [0, 2, 1, 3], varetas: [{ pts: [[0, 0.373], [0, -0.427]] }, { pts: [[-0.40, 0.053], [0.40, 0.053]], arco: true }],
          cabresto: [[0, 0.373], [0, -0.427]], ancora: [0, -0.427], rabiola: { n: 16, seg: 0.16, larg: 0.06, estilo: 'fita' }, enfeite: 'estrela' }
      }),
      criar({
        id: 'tres-varetas', nome: 'Pipa de três varetas', origem: 'Brasil (tradicional)', w: 1, h: 1.08, m: 1.05,
        descricao: 'O topo fica aberto, só nas varetas. Voa leve e solta bem a linha.',
        rabiola: { S: 0.020, comp: 1.8 }, notas: { agilidade: 0.55, estabilidade: 0.66, tracao: 0.46, velocidade: 0.58 },
        visual: { forma: 'tres', contorno: [[-0.37, 0.10], [0.37, 0.10], [0, -0.43]], centro: [0, -0.06], setores: [0, 1, 2], varetas: [{ pts: [[0, 0.40], [0, -0.43]] }, { pts: [[-0.37, 0.10], [0.37, 0.10]], arco: true }, { pts: [[0, 0.40], [-0.37, 0.10]] }, { pts: [[0, 0.40], [0.37, 0.10]] }],
          cabresto: [[0, 0.10], [0, -0.43]], ancora: [0, -0.43], rabiola: { n: 12, seg: 0.14, larg: 0.045, estilo: 'tiras' }, enfeite: 'nenhum' }
      }),
      criar({
        id: 'patang', nome: 'Patang', origem: 'Índia', w: 1.06, h: 0.96, m: 0.85, cd0: 0.14,
        descricao: 'A pipa de briga indiana: papel fino, estrutura leve, ataque rápido.',
        rabiola: { S: 0.012, comp: 0.7 }, notas: { agilidade: 0.84, estabilidade: 0.46, tracao: 0.38, velocidade: 0.88 },
        visual: { forma: 'patang', contorno: [[-0.07, 0.40], [0.07, 0.40], [0.43, 0.10], [0.24, -0.40], [-0.24, -0.40], [-0.43, 0.10]], centro: [0, 0.02], setores: [0, 1, 0, 1, 0, 1], varetas: [{ pts: [[0, 0.40], [0, -0.40]] }, { pts: [[-0.43, 0.10], [0.43, 0.10]], arco: true }],
          cabresto: [[0, 0.40], [0, -0.40]], ancora: [0, -0.40], rabiola: { n: 6, seg: 0.12, larg: 0.035, estilo: 'tiras' }, enfeite: 'borda' }
      }),
      criar({
        id: 'rokkaku', nome: 'Rokkaku', origem: 'Japão', w: 1.22, h: 1.30, m: 1.35,
        descricao: 'Hexagonal e enorme. Puxa forte e aguenta vento, mas é pesada de manobrar.',
        rabiola: { S: 0.020, comp: 1.4 }, notas: { agilidade: 0.30, estabilidade: 0.82, tracao: 0.95, velocidade: 0.40 },
        visual: { forma: 'rokkaku', contorno: [[-0.20, 0.46], [0.20, 0.46], [0.42, 0.0], [0.20, -0.46], [-0.20, -0.46], [-0.42, 0.0]], centro: [0, 0], setores: [0, 1, 2, 3, 2, 1], varetas: [{ pts: [[0, 0.46], [0, -0.46]] }, { pts: [[-0.33, 0.20], [0.33, 0.20]], arco: true }, { pts: [[-0.33, -0.20], [0.33, -0.20]], arco: true }],
          cabresto: [[0, 0.46], [0, -0.46], [-0.42, 0], [0.42, 0]], ancora: [0, -0.46], rabiola: { n: 10, seg: 0.14, larg: 0.05, estilo: 'fita' }, enfeite: 'borda' }
      })
    ],
    por: function (id) { for (var i = 0; i < P.Pipas.lista.length; i++) if (P.Pipas.lista[i].id === id) return P.Pipas.lista[i]; return P.Pipas.lista[0]; }
  };
  P.Pipas.teste = P.Pipas.lista[0];

  /* combinações de cores (só visual; a física é a mesma). 4 cores por pipa */
  P.Pipas.variantes = [
    { nome: 'Vermelha e amarela', cores: ['#ff3b6b', '#ffd23b', '#ff3b6b', '#ffb21f'] },
    { nome: 'Azul e branca', cores: ['#2f6bff', '#ffffff', '#2f6bff', '#e8f1ff'] },
    { nome: 'Verde e amarela', cores: ['#1fb04a', '#ffd23b', '#1fb04a', '#2f6bff'] },
    { nome: 'Roxa e rosa', cores: ['#8a3dff', '#ff7ac8', '#8a3dff', '#ffd1ee'] },
    { nome: 'Laranja e preta', cores: ['#ff7a18', '#222733', '#ff7a18', '#ffd9b0'] },
    { nome: 'Turquesa e dourada', cores: ['#17c9b2', '#ffd76a', '#17c9b2', '#fff1c4'] }
  ];

  /* malha em coordenadas do corpo (metros, sem a escala visual): triângulos coloridos, varetas, cabresto, âncora.
     A barriga do papel: z = zc − arco·(x/xmax)² (as pontas ficam para trás). */
  P.Pipas.malha = function (def) {
    if (def._malha) return def._malha;
    var v = def.visual, w = def.w, h = def.h, i, k;
    var xm = 0;
    v.contorno.forEach(function (p) { xm = Math.max(xm, Math.abs(p[0])); });
    xm = Math.max(xm, 0.3);
    function Z(x) { return 0.035 - 0.125 * (x / xm) * (x / xm); }
    function V(p, extra) { return [p[0] * w, p[1] * h, Z(p[0]) + (extra || 0)]; }
    var c = [v.centro[0] * w, v.centro[1] * h, 0.035], tris = [], cont = v.contorno.map(function (p) { return V(p); });
    for (i = 0; i < cont.length; i++) tris.push({ p: [c, cont[i], cont[(i + 1) % cont.length]], c: v.setores[i % v.setores.length] });
    var varetas = v.varetas.map(function (s) {
      var pts = [], a = s.pts[0], b = s.pts[1], n = s.arco ? 9 : 2;
      for (k = 0; k < n; k++) { var t = k / (n - 1), x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t; pts.push([x * w, y * h, s.arco ? Z(x) : Z(x) * 0.6]); }
      return pts;
    });
    def._malha = { tris: tris, cont: cont, varetas: varetas, centro: c, cabrestoPts: v.cabresto.map(function (p) { return V(p); }), ancora: [v.ancora[0] * w, v.ancora[1] * h, -0.02], xm: xm };
    return def._malha;
  };
})();

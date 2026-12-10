/* PIPA · banco de potes de linha.
   Os números são de BALANCEAMENTO DE JOGO, inspirados na pesquisa (ver CLAUDE.md, seção "Fontes").
   Só poucos valores vêm de fontes (marcados com "citado" na nota); o resto é estimativa coerente.

   Campos:
   d        diâmetro (mm)                      fb      resistência à ruptura nova (kgf)
   alg      alongamento na ruptura (%)         g100    peso (g por 100 m)
   friccao  atrito da superfície (0–1)         abrBase abrasividade própria do material (0–10)
   abrCob   abrasividade da cobertura (0–10)   durCob  durabilidade da cobertura (0–10)
   direcional  cobertura "mão simples": corta forte só num sentido
   resAbr   resistência do núcleo à abrasão (0–10)
   capTerm  resistência ao calor do atrito (0–10; baixo = derrete fácil)
   umid     sensibilidade à umidade (0–1)      embaraco  tendência a embaraçar (0–1)
   jardas   tamanho do pote                    preco     moedas do jogo
   proibida cerol/chilena etc. são proibidos e perigosos na vida real; no jogo é só fantasia */
(function () {
  var G = typeof window !== 'undefined' ? window : globalThis;
  var P = G.PIPA = G.PIPA || {};

  var L = [
    /* ───────── COMUNS ───────── */
    { id: 'algodao-cru', nome: 'Algodão Cru (costura)', grupo: 'Algodão', origem: 'Brasil', raridade: 'comum', cor: '#e8e0cc',
      d: 0.30, fb: 3.5, alg: 7, g100: 8, friccao: 0.55, abrBase: 0, abrCob: 0, durCob: 0, direcional: false,
      resAbr: 2, capTerm: 8, umid: 0.25, embaraco: 0.5, jardas: 500, preco: 30, proibida: false,
      nota: 'Linha de costura comum. Parte fácil no combate; serve para aprender a soltar e puxar.',
      fonte: 'Guia de marcas de combate (labra.com.br): linha de costura simples arrebenta fácil.' },
    { id: 'algodao-glace-10', nome: 'Algodão Glacê nº 10', grupo: 'Algodão', origem: 'Brasil', raridade: 'comum', cor: '#d9c9a0',
      d: 0.45, fb: 12, alg: 6, g100: 14, friccao: 0.50, abrBase: 0.5, abrCob: 0, durCob: 0, direcional: false,
      resAbr: 4, capTerm: 8, umid: 0.30, embaraco: 0.35, jardas: 1000, preco: 80, proibida: false,
      nota: 'Boa no calor úmido, seca devagar e estica mais que nylon. Resistência de 12 kgf citada em guia de compra (confiança baixa).',
      fonte: 'Guia de compra BR (qualmelhorguia.com.br); atrito de algodão: Gomberg Kites.' },
    { id: 'nylon-lazer', nome: 'Nylon Compacta (lazer)', grupo: 'Nylon', origem: 'Brasil', raridade: 'comum', cor: '#4aa3ff',
      d: 0.40, fb: 8, alg: 18, g100: 11, friccao: 0.30, abrBase: 0.5, abrCob: 0, durCob: 0, direcional: false,
      resAbr: 3, capTerm: 4, umid: 0.08, embaraco: 0.30, jardas: 100, preco: 40, proibida: false,
      nota: 'Linha de passeio: estica bastante e não aguenta vento forte. 8 kgf citado (confiança baixa).',
      fonte: 'Guia de compra BR; Gomberg Kites: nylon estica como elástico.' },
    { id: 'poliester-10', nome: 'Poliéster Universal 10 kg', grupo: 'Poliéster', origem: 'Brasil', raridade: 'comum', cor: '#9be15d',
      d: 0.38, fb: 10, alg: 12, g100: 12, friccao: 0.32, abrBase: 0.6, abrCob: 0, durCob: 0, direcional: false,
      resAbr: 4.5, capTerm: 5, umid: 0.15, embaraco: 0.30, jardas: 150, preco: 70, proibida: false,
      nota: 'Mais fina que algodão para a mesma força. Perde resistência molhada. 10 kgf citado (confiança baixa).',
      fonte: 'Guia de compra BR; Wikipédia (Kite line) e my-best-kite.com sobre poliéster/Dacron.' },
    { id: 'mono-pesca', nome: 'Monofilamento de Pesca 0,40', grupo: 'Nylon', origem: 'Pesca', raridade: 'comum', cor: '#c8f0ff',
      d: 0.40, fb: 9, alg: 25, g100: 10.5, friccao: 0.22, abrBase: 0.2, abrCob: 0, durCob: 0, direcional: false,
      resAbr: 5, capTerm: 3, umid: 0.02, embaraco: 0.15, jardas: 300, preco: 60, proibida: false,
      nota: 'Estica demais e estala feito elástico quando arrebenta. Quase invisível, mas ruim para controlar a pipa.',
      fonte: 'my-best-kite.com: monofilamento é perigoso ao estalar por causa do alongamento extremo.' },

    /* ───────── INCOMUNS ───────── */
    { id: 'vera-cruz-10', nome: 'Vera Cruz nº 10', grupo: 'Nylon', origem: 'Brasil', raridade: 'incomum', cor: '#ff8a3d',
      d: 0.42, fb: 13, alg: 8, g100: 13, friccao: 0.33, abrBase: 1, abrCob: 0, durCob: 0, direcional: false,
      resAbr: 6, capTerm: 5, umid: 0.10, embaraco: 0.25, jardas: 1000, preco: 220, proibida: false,
      nota: 'Linha de combate conhecida: alta resistência e acabamento fino, dura bastante.',
      fonte: 'Guia de marcas de combate (labra.com.br).' },
    { id: 'pinheiro-10', nome: 'Pinheiro Fio 10', grupo: 'Nylon', origem: 'Brasil', raridade: 'incomum', cor: '#3dd6a5',
      d: 0.42, fb: 11.5, alg: 9, g100: 12.5, friccao: 0.34, abrBase: 1, abrCob: 0, durCob: 0, direcional: false,
      resAbr: 5.5, capTerm: 5, umid: 0.12, embaraco: 0.25, jardas: 1000, preco: 190, proibida: false,
      nota: 'Equilíbrio entre resistência e flexibilidade; perdoa erros de tenteio.',
      fonte: 'Guia de marcas de combate (labra.com.br).' },
    { id: 'trancada-poliester', nome: 'Trançada de Poliéster', grupo: 'Poliéster', origem: 'Importada', raridade: 'incomum', cor: '#7a7aff',
      d: 0.46, fb: 14, alg: 7, g100: 13, friccao: 0.36, abrBase: 1.2, abrCob: 0, durCob: 0, direcional: false,
      resAbr: 6.5, capTerm: 5.5, umid: 0.10, embaraco: 0.08, jardas: 800, preco: 320, proibida: false,
      nota: 'Trançada: quase não embaraça e o nó desfaz fácil. Mais cara de fabricar.',
      fonte: 'my-best-kite.com: trançadas embaraçam muito menos.' },
    { id: 'seda-chinesa', nome: 'Seda Chinesa (tradicional)', grupo: 'Natural', origem: 'China', raridade: 'incomum', cor: '#ffd6f0',
      d: 0.28, fb: 5.5, alg: 18, g100: 6, friccao: 0.30, abrBase: 0, abrCob: 0, durCob: 0, direcional: false,
      resAbr: 3, capTerm: 4, umid: 0.40, embaraco: 0.30, jardas: 400, preco: 260, proibida: false,
      nota: 'Seda pura, a linha clássica das pipas chinesas: fina, lisa e delicada.',
      fonte: 'my-best-kite.com: linha chinesa tradicional é seda pura.' },
    { id: 'canhamo-japones', nome: 'Cânhamo Japonês Artesanal', grupo: 'Natural', origem: 'Japão', raridade: 'incomum', cor: '#b08a5a',
      d: 0.50, fb: 6.5, alg: 5, g100: 15, friccao: 0.65, abrBase: 1, abrCob: 0, durCob: 0, direcional: false,
      resAbr: 5, capTerm: 7, umid: 0.20, embaraco: 0.50, jardas: 300, preco: 240, proibida: false,
      nota: 'Feito à mão de cânhamo ou algodão; grossa, áspera e pesada, mas resiste ao calor.',
      fonte: 'my-best-kite.com: linha japonesa feita à mão de algodão ou cânhamo.' },
    { id: 'manja-simples', nome: 'Manja Indiana (mão simples)', grupo: 'Revestida', origem: 'Índia', raridade: 'incomum', cor: '#ff4b6e',
      d: 0.42, fb: 7, alg: 6, g100: 11, friccao: 0.70, abrBase: 0, abrCob: 6.5, durCob: 4, direcional: true,
      resAbr: 3, capTerm: 8, umid: 0.55, embaraco: 0.60, jardas: 600, preco: 300, proibida: false,
      nota: 'Algodão com cola e abrasivo numa mão só: corta forte num sentido e fraco no outro. Umidade amolece a cola.',
      fonte: 'Gomberg Kites (FK7): mão simples corta numa direção; Wikipédia (Manja).' },
    { id: 'cerol-caseiro', nome: 'Cerol Caseiro', grupo: 'Revestida', origem: 'Brasil', raridade: 'incomum', cor: '#e0c040',
      d: 0.40, fb: 8, alg: 10, g100: 12, friccao: 0.75, abrBase: 0, abrCob: 7.8, durCob: 4.5, direcional: false,
      resAbr: 3.5, capTerm: 5, umid: 0.45, embaraco: 0.55, jardas: 500, preco: 350, proibida: true,
      nota: 'PROIBIDO e PERIGOSO na vida real (já causou acidentes graves, principalmente com motociclistas). No jogo é só a fantasia da cultura do combate.',
      fonte: 'Corpo de Bombeiros MG (cartilha de cerol); Wikipédia (Fighter kite).' },

    /* ───────── RARAS ───────── */
    { id: 'manja-dupla', nome: 'Manja Indiana (mão dupla)', grupo: 'Revestida', origem: 'Índia', raridade: 'rara', cor: '#ff2d55',
      d: 0.45, fb: 7.5, alg: 6, g100: 12, friccao: 0.72, abrBase: 0, abrCob: 7.2, durCob: 3.5, direcional: false,
      resAbr: 3, capTerm: 8, umid: 0.55, embaraco: 0.60, jardas: 600, preco: 520, proibida: false,
      nota: 'Duas mãos de cobertura: corta nos dois sentidos, mas a cobertura se gasta depressa.',
      fonte: 'Gomberg Kites (FK7): mão dupla corta de qualquer lado.' },
    { id: 'tar-afegao', nome: 'Tar Afegão (nylon encolado)', grupo: 'Revestida', origem: 'Afeganistão', raridade: 'rara', cor: '#2db38a',
      d: 0.40, fb: 11, alg: 7, g100: 11, friccao: 0.70, abrBase: 0, abrCob: 7, durCob: 5.5, direcional: false,
      resAbr: 4.5, capTerm: 5, umid: 0.35, embaraco: 0.55, jardas: 700, preco: 700, proibida: false,
      nota: 'Tradicionalmente algodão com vidro e cola de arroz; hoje se prefere nylon com cola mais forte.',
      fonte: 'Wikipédia (Fighter kite): o "tar" afegão.' },
    { id: 'gelasan-023', nome: 'Gelasan Indonésio 023', grupo: 'Revestida', origem: 'Indonésia', raridade: 'rara', cor: '#ffa600',
      d: 0.23, fb: 7.5, alg: 5, g100: 5, friccao: 0.65, abrBase: 0, abrCob: 8, durCob: 5, direcional: false,
      resAbr: 4, capTerm: 5, umid: 0.30, embaraco: 0.50, jardas: 1000, preco: 800, proibida: false,
      nota: 'Fina, leve e afiada: feita para "tarik & jepret" (puxar e estalar). Numeração do tipo 022/023 em lojas indonésias.',
      fonte: 'Lojas indonésias (Tokopedia/Lazada) e Wikipédia: "gelasan" é a linha de combate da Indonésia.' },
    { id: 'gelasan-ninja-025', nome: 'Gelasan Ninja 0,25 (áspera)', grupo: 'Revestida', origem: 'Indonésia', raridade: 'rara', cor: '#ff6a00',
      d: 0.25, fb: 9, alg: 5, g100: 6, friccao: 0.68, abrBase: 0, abrCob: 8.6, durCob: 4, direcional: false,
      resAbr: 4.5, capTerm: 5, umid: 0.30, embaraco: 0.50, jardas: 1000, preco: 1100, proibida: false,
      nota: 'Versão "kasar" (áspera): corta mais, mas a cobertura dura menos.',
      fonte: 'Lojas indonésias (Tokopedia): linha "gelasan ninja 0.25 kasar".' },
    { id: 'fio-coreano-gardenia', nome: 'Fio Coreano de Gardênia', grupo: 'Revestida', origem: 'Coreia', raridade: 'rara', cor: '#ffd93b',
      d: 0.35, fb: 6, alg: 8, g100: 8, friccao: 0.60, abrBase: 0, abrCob: 7, durCob: 5, direcional: false,
      resAbr: 4, capTerm: 7, umid: 0.45, embaraco: 0.40, jardas: 400, preco: 650, proibida: false,
      nota: 'Registro de 1911: fio com cola e sementes de gardênia que "zunia" ao vento; alguns lutadores misturavam pó metálico.',
      fonte: 'Korea JoongAng Daily (registro Gyeongdojapji, 1911).' },
    { id: 'kevlar-aramida', nome: 'Aramida (Kevlar)', grupo: 'Sintética técnica', origem: 'Importada', raridade: 'rara', cor: '#f2c200',
      d: 0.35, fb: 22, alg: 2.5, g100: 8.5, friccao: 0.40, abrBase: 4.5, abrCob: 0, durCob: 0, direcional: false,
      resAbr: 8.5, capTerm: 10, umid: 0.05, embaraco: 0.30, jardas: 300, preco: 1500, proibida: false,
      nota: 'Muito forte e não derrete. É abrasiva por natureza e corta nylon e poliéster: "anti-social" no céu.',
      fonte: 'my-best-kite.com e Wikipédia (Kite line): Kevlar é abrasivo e corta outras linhas.' },
    { id: 'setta-10', nome: 'Setta nº 10 (nylon virgem)', grupo: 'Nylon', origem: 'Brasil', raridade: 'rara', cor: '#1fb6ff',
      d: 0.46, fb: 15, alg: 2, g100: 14, friccao: 0.30, abrBase: 1.5, abrCob: 0, durCob: 0, direcional: false,
      resAbr: 7.5, capTerm: 5.5, umid: 0.08, embaraco: 0.20, jardas: 1000, preco: 480, proibida: false,
      nota: 'Linha de competição: quase não estica (alongamento de 2% citado em guia de compra, confiança baixa).',
      fonte: 'Guia de compra BR (qualmelhorguia.com.br).' },

    /* ───────── ÉPICAS ───────── */
    { id: 'chilena', nome: 'Linha Chilena (quartzo + óxido)', grupo: 'Revestida', origem: 'Chile/Brasil', raridade: 'épica', cor: '#8a2be2',
      d: 0.38, fb: 11, alg: 7, g100: 12, friccao: 0.75, abrBase: 0, abrCob: 9.2, durCob: 6, direcional: false,
      resAbr: 5, capTerm: 5, umid: 0.35, embaraco: 0.55, jardas: 500, preco: 2000, proibida: true,
      nota: 'PROIBIDA e PERIGOSA na vida real. É a versão industrial do cerol, com abrasivos ainda mais duros. No Chile se chama "hilo curado".',
      fonte: 'Corpo de Bombeiros MG (cartilha); Wikipédia (Fighter kite / Manja).' },
    { id: 'manja-chinesa', nome: 'Manja Chinesa (sintética)', grupo: 'Revestida', origem: 'China', raridade: 'épica', cor: '#ff00aa',
      d: 0.35, fb: 14, alg: 5, g100: 9, friccao: 0.70, abrBase: 0, abrCob: 8.6, durCob: 6.5, direcional: false,
      resAbr: 6, capTerm: 4, umid: 0.15, embaraco: 0.50, jardas: 600, preco: 2600, proibida: true,
      nota: 'Fibra sintética que não se decompõe. Banida em vários lugares da Índia; perigosa para pessoas e aves.',
      fonte: 'Wikipédia (Manja): "China manja", sintética e proibida.' },

    /* ───────── LENDÁRIAS ───────── */
    { id: 'dyneema', nome: 'Dyneema / Spectra Trançada', grupo: 'Sintética técnica', origem: 'Importada', raridade: 'lendária', cor: '#00e5ff',
      d: 0.30, fb: 30, alg: 3, g100: 6.5, friccao: 0.12, abrBase: 1, abrCob: 0, durCob: 0, direcional: false,
      resAbr: 6, capTerm: 1.4, umid: 0, embaraco: 0.10, jardas: 300, preco: 6000, proibida: false,
      nota: 'Absurdamente forte e leve, mas escorregadia e derrete fácil no atrito. Uma linha barata de algodão pode "derreter" ela.',
      fonte: 'Wikipédia (Kite line): Dyneema é mais forte e leve que Kevlar; linha de algodão barata pode derreter linha sintética cara.' },
    { id: 'aco-piano', nome: 'Fio de Aço (piano)', grupo: 'Metálica', origem: 'Brincadeira', raridade: 'lendária', cor: '#b9c2cc',
      d: 0.30, fb: 18, alg: 1.5, g100: 55, friccao: 0.35, abrBase: 7, abrCob: 0, durCob: 0, direcional: false,
      resAbr: 10, capTerm: 10, umid: 0.05, embaraco: 0.90, jardas: 200, preco: 9000, proibida: true,
      nota: 'Pesadíssimo e conduz eletricidade (perigo de morte perto de fios). Existe só para testar os extremos da física.',
      fonte: 'Wikipédia (Kite line): fio de aço é inadequado e conduz eletricidade.' }
  ];

  var ORDEM_RARIDADE = { 'comum': 0, 'incomum': 1, 'rara': 2, 'épica': 3, 'lendária': 4 };
  var COR_RARIDADE = { 'comum': '#b8bcc8', 'incomum': '#4ade80', 'rara': '#38bdf8', 'épica': '#c084fc', 'lendária': '#fbbf24' };

  function c10(v) { return Math.max(0, Math.min(10, v)); }

  P.Linhas = {
    lista: L,
    ORDEM_RARIDADE: ORDEM_RARIDADE,
    COR_RARIDADE: COR_RARIDADE,
    por: function (id) {
      for (var i = 0; i < L.length; i++) if (L[i].id === id) return L[i];
      return null;
    },
    /* notas de 0 a 10 para mostrar nas barras do menu */
    notas: function (p) {
      var corte = c10(p.abrBase + p.abrCob);
      var forca = c10(p.fb / 3);
      var dur = c10(p.abrCob > 0 ? (p.resAbr + p.durCob) / 2 : p.resAbr);
      var leveza = c10(10 - p.g100 / 6);
      var estica = c10(p.alg / 2.5);
      return { corte: corte, forca: forca, durabilidade: dur, leveza: leveza, elasticidade: estica };
    },
    /* comprimento do pote em metros */
    metros: function (p) { return p.jardas * P.JARDA; }
  };
})();

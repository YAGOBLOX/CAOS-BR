/* PIPA · modelos de pipa. Eixos do corpo: x = direita, y = ao longo da espinha (para cima), z = face da frente
   (lado que olha para quem empina e leva o cabresto). A origem é o centro de massa. Medidas em metros. */
(function () {
  var G = typeof window !== 'undefined' ? window : globalThis;
  var P = G.PIPA = G.PIPA || {};

  var diedro = 0.22;   // arco da vareta: as pontas ficam para trás
  var sd = Math.sin(diedro), cd = Math.cos(diedro);

  P.Pipas = {
    teste: {
      id: 'teste', nome: 'Pipa de Teste (curica)',
      massa: 0.045, massaVirtual: 0.03,
      I: [0.0024, 0.0016, 0.0040],
      /* quatro painéis triangulares: posição do centroide, área e normal (arco da vareta) */
      paineis: [
        { p: [-0.133, 0.160, 0], A: 0.064, n: [-sd, 0, cd] },
        { p: [0.133, 0.160, 0], A: 0.064, n: [sd, 0, cd] },
        { p: [-0.133, -0.107, 0], A: 0.096, n: [-sd, 0, cd] },
        { p: [0.133, -0.107, 0], A: 0.096, n: [sd, 0, cd] }
      ],
      cpDesloc: 0.07,        // centro de pressão fica mais perto do topo enquanto o ar está "colado"
      camber: 0.07,          // barriga da folha (rad): dá sustentação mesmo com ângulo zero
      clSlope: 3.0, anguloPerda: 0.42, cd0: 0.15, kInd: 0.22, clPos: 1.15, cdPlaca: 1.9,
      cabresto: [0, 0.08, 0.20],
      rabiola: { S: 0.022, Cd: 1.1, p: [0, -0.50, -0.04], comp: 1.6 },
      amortecimentoAng: 0.012,
      /* geometria para desenhar */
      topo: [0, 0.373, 0], base: [0, -0.427, 0], pontaE: [-0.40, 0.053, -0.09], pontaD: [0.40, 0.053, -0.09],
      cores: ['#ff3b6b', '#ffd23b', '#ff3b6b', '#2fd0ff']
    }
  };

  /* combinações de cores (só visual; a física é a mesma) */
  P.Pipas.variantes = [
    { nome: 'Curica vermelha e amarela', cores: ['#ff3b6b', '#ffd23b', '#ff3b6b', '#ffb21f'] },
    { nome: 'Azul e branca', cores: ['#2f6bff', '#ffffff', '#2f6bff', '#e8f1ff'] },
    { nome: 'Verde e amarela', cores: ['#1fb04a', '#ffd23b', '#1fb04a', '#2f6bff'] },
    { nome: 'Roxa e rosa', cores: ['#8a3dff', '#ff7ac8', '#8a3dff', '#ffd1ee'] }
  ];
})();

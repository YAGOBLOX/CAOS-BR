/* CAOS BR FPS · MANIFESTO: lista dos arquivos que o lobby carrega em segundo plano.
   Mapas, modos e bots foram removidos na limpeza (v41; lobby novo v42); quando voltarem, registre aqui. */
const CAOS={
 ver:'90',   // MUDE este número (e o ?v= do index.html) a cada atualização, para o navegador baixar os arquivos novos
 manifest:{
  three:'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js',
  // boneco do lobby (modelo simples) + armas
  // código do mapa da partida (só baixa quando o jogador aperta DECOLAR; ordem importa)
  mapa:['js/mapa/fisica.js','js/mapa/casas.js','js/combate/pvp.js','js/mapa/ambiente.js','js/veiculos/barco.js','js/veiculos/balao.js','js/combate/combate.js','js/partida/drops.js','js/partida/granada.js','js/partida/bots.js','js/partida/bots-3d.js'],
  characters:['js/lib/GLTFLoader.js','js/armas/armas-3d.js','js/armas/armas-glb.js','js/armas/arsenal-glb.js','js/personagens/modelos.js','js/personagens/yago.js','js/roupas/roupas.js','js/paraquedas/paraquedas.js','js/armas/modelos-armas.js','js/personagens/animacoes.js','js/personagens/animador.js']
 }
};

/* Carrega os módulos de física do jogo no Node para os testes. */
global.window = undefined;
var base = __dirname + '/../js/';
['nucleo/util.js', 'dados/linhas.js', 'dados/pipas.js', 'fisica/vento.js', 'fisica/linha.js', 'fisica/pipa.js', 'fisica/mundo.js', 'fisica/combatente.js', 'fisica/ensaio.js']
  .forEach(function (f) { require(base + f); });
module.exports = global.PIPA;

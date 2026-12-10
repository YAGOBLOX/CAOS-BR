/* Carrega os módulos de física do jogo no Node para os testes. */
global.window = undefined;
var base = __dirname + '/../js/';
['nucleo/util.js', 'dados/linhas.js', 'dados/pipas.js', 'fisica/vento.js', 'fisica/linha.js', 'fisica/pipa.js', 'fisica/mundo.js', 'fisica/combatente.js']
  .forEach(function (f) { require(base + f); });
require(__dirname + '/ensaio.js');
module.exports = global.PIPA;

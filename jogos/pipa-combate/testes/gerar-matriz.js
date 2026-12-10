/* Gera js/dados/matriz.js (tabela todos-contra-todos) com a física atual. Rode: node testes/gerar-matriz.js [tMax] */
var P = require('./carregar.js'), fs = require('fs');
var ids = P.Linhas.lista.map(function (p) { return p.id; }), tMax = +process.argv[2] || 30, tensao = 0.25, res = {};
ids.forEach(function (a) { res[a] = {}; ids.forEach(function (b) {
  var r = P.Ensaio.rodar(P.Linhas.por(a), P.Linhas.por(b), { tMax: tMax, tensao: tensao });
  res[a][b] = r.perdedor ? r.perdedor + r.t.toFixed(1) : '-';
}); });
var saida = '/* GERADO por testes/gerar-matriz.js (não edite à mão). Cada célula: "A3.2" = a linha da linha (A) perdeu em 3,2 s; "B3.2" = a de cima perdeu; "-" = ninguém cortou. */\n' +
  '(function(){var P=window.PIPA=window.PIPA||{};P.Matriz=' + JSON.stringify({ gerado: new Date().toISOString().slice(0, 10), tMax: tMax, tensao: tensao, ids: ids, res: res }) + ';})();\n';
fs.writeFileSync(__dirname + '/../js/dados/matriz.js', saida);
console.log('ok', ids.length, 'linhas,', fs.statSync(__dirname + '/../js/dados/matriz.js').size, 'bytes');

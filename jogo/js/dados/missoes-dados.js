/* CAOS BR FPS · DADOS DAS MISSÕES (v77). Editável: trocar texto, meta ou recompensa aqui NÃO exige mexer no resto.
 Cada CICLO (diaria · semanal · mensal) tem 3 níveis (facil · media · dificil) e cada nível tem 5 variações; a cada renovação o jogo sorteia 1 variação por nível
 (ficam as 3 missões do ciclo até renovar). Campos: id · t (texto) · r (recompensa em MOEDAS) · q = lista de exigências [{m:métrica, n:meta}] (todas precisam ser cumpridas).
 MÉTRICAS (contadas pela partida real, js/missoes/missoes.js):
   kills  eliminações · hs  eliminações com tiro na cabeça · dano  pontos de dano · min  minutos jogados (em partida) · partidas  partidas jogadas (≥ 60 s)
   melhor  maior nº de eliminações em UMA partida · m5  partidas diferentes com ≥ 5 eliminações · m3  partidas diferentes com ≥ 3 eliminações
   armas  armas diferentes usadas em eliminações.
 Recompensas ficam dentro das faixas combinadas com o dono: diária 100–800 · semanal 500–2.500 · mensal 1.500–6.000. */
CAOS.MISSOES={
 diaria:{
  facil:[{id:'df1',t:'Elimine 5 jogadores',q:[{m:'kills',n:5}],r:150},{id:'df2',t:'Jogue durante 5 minutos',q:[{m:'min',n:5}],r:100},{id:'df3',t:'Elimine 3 jogadores com tiros na cabeça',q:[{m:'hs',n:3}],r:250},{id:'df4',t:'Participe de 2 partidas',q:[{m:'partidas',n:2}],r:150},{id:'df5',t:'Cause 1.000 pontos de dano',q:[{m:'dano',n:1000}],r:200}],
  media:[{id:'dm1',t:'Elimine 15 jogadores',q:[{m:'kills',n:15}],r:380},{id:'dm2',t:'Jogue durante 15 minutos',q:[{m:'min',n:15}],r:300},{id:'dm3',t:'Cause 3.000 pontos de dano',q:[{m:'dano',n:3000}],r:400},{id:'dm4',t:'Consiga 5 eliminações em uma única partida',q:[{m:'melhor',n:5}],r:480},{id:'dm5',t:'Participe de 5 partidas',q:[{m:'partidas',n:5}],r:340}],
  dificil:[{id:'dd1',t:'Elimine 30 jogadores',q:[{m:'kills',n:30}],r:650},{id:'dd2',t:'Jogue durante 30 minutos',q:[{m:'min',n:30}],r:500},{id:'dd3',t:'Cause 6.000 pontos de dano',q:[{m:'dano',n:6000}],r:700},{id:'dd4',t:'Consiga 10 eliminações em uma única partida',q:[{m:'melhor',n:10}],r:800},{id:'dd5',t:'Elimine 10 jogadores com tiros na cabeça',q:[{m:'hs',n:10}],r:600}]},
 semanal:{
  facil:[{id:'sf1',t:'Elimine 50 jogadores',q:[{m:'kills',n:50}],r:750},{id:'sf2',t:'Jogue durante 60 minutos',q:[{m:'min',n:60}],r:550},{id:'sf3',t:'Participe de 15 partidas',q:[{m:'partidas',n:15}],r:650},{id:'sf4',t:'Cause 10.000 pontos de dano',q:[{m:'dano',n:10000}],r:850},{id:'sf5',t:'Consiga 20 eliminações com qualquer arma',q:[{m:'kills',n:20}],r:500}],
  media:[{id:'sm1',t:'Elimine 100 jogadores',q:[{m:'kills',n:100}],r:1400},{id:'sm2',t:'Jogue durante 120 minutos',q:[{m:'min',n:120}],r:1000},{id:'sm3',t:'Cause 25.000 pontos de dano',q:[{m:'dano',n:25000}],r:1700},{id:'sm4',t:'Consiga 15 eliminações com tiros na cabeça',q:[{m:'hs',n:15}],r:1300},{id:'sm5',t:'Consiga pelo menos 5 eliminações em 5 partidas diferentes',q:[{m:'m5',n:5}],r:1500}],
  dificil:[{id:'sd1',t:'Elimine 200 jogadores',q:[{m:'kills',n:200}],r:2300},{id:'sd2',t:'Jogue durante 240 minutos',q:[{m:'min',n:240}],r:1800},{id:'sd3',t:'Cause 50.000 pontos de dano',q:[{m:'dano',n:50000}],r:2500},{id:'sd4',t:'Consiga 30 eliminações com tiros na cabeça',q:[{m:'hs',n:30}],r:2000},{id:'sd5',t:'Consiga 15 eliminações em 5 partidas diferentes (3 ou mais em cada)',q:[{m:'m3',n:5}],r:2200}]},
 mensal:{
  facil:[{id:'mf1',t:'Elimine 150 jogadores',q:[{m:'kills',n:150}],r:2000},{id:'mf2',t:'Jogue durante 300 minutos',q:[{m:'min',n:300}],r:1500},{id:'mf3',t:'Participe de 50 partidas',q:[{m:'partidas',n:50}],r:2100},{id:'mf4',t:'Cause 40.000 pontos de dano',q:[{m:'dano',n:40000}],r:2400},{id:'mf5',t:'Consiga 50 eliminações usando 3 armas diferentes',q:[{m:'kills',n:50},{m:'armas',n:3}],r:1800}],
  media:[{id:'mm1',t:'Elimine 300 jogadores',q:[{m:'kills',n:300}],r:3500},{id:'mm2',t:'Jogue durante 600 minutos',q:[{m:'min',n:600}],r:2800},{id:'mm3',t:'Cause 100.000 pontos de dano',q:[{m:'dano',n:100000}],r:3900},{id:'mm4',t:'Consiga 75 eliminações com tiros na cabeça',q:[{m:'hs',n:75}],r:3300},{id:'mm5',t:'Participe de 100 partidas',q:[{m:'partidas',n:100}],r:2600}],
  dificil:[{id:'md1',t:'Elimine 500 jogadores',q:[{m:'kills',n:500}],r:5500},{id:'md2',t:'Jogue durante 900 minutos',q:[{m:'min',n:900}],r:4500},{id:'md3',t:'Cause 200.000 pontos de dano',q:[{m:'dano',n:200000}],r:5800},{id:'md4',t:'Consiga 150 eliminações com tiros na cabeça',q:[{m:'hs',n:150}],r:5000},{id:'md5',t:'Elimine 200 jogadores e acumule 300 minutos de jogo',q:[{m:'kills',n:200},{m:'min',n:300}],r:4800}]}
};
CAOS.MISSOES_NOMES={diaria:'DIÁRIAS',semanal:'SEMANAIS',mensal:'MENSAIS'};
CAOS.MISSOES_NIVEIS=[['facil','FÁCIL'],['media','MÉDIA'],['dificil','DIFÍCIL']];

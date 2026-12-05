/* CAOS BR FPS · SISTEMA DE MISSÕES (v77). Lógica pura (sem tela): a tela é js/missoes/painel.js. Dados: js/dados/missoes-dados.js.
 - 3 ciclos independentes: diária (vira à meia-noite, hora do aparelho), semanal (segunda-feira 00h), mensal (dia 1). Cada ciclo guarda: chave do período, as 3 missões sorteadas,
   os contadores de progresso e quais já foram resgatadas. Ao virar o período tudo do ciclo recomeça (os outros ciclos não mexem).
 - Os contadores só sobem por eventos da PARTIDA REAL: tempo(dt) a cada quadro, partidaIniciou()/partidaFim(), dano(n) e abate({cabeca,arma}) chamados por combate.js quando um tiro
   tira vida de um alvo. Não existe botão/atalho que complete missão. Partida só conta se durar ≥ 60 s (anti "entra e sai").
 - Resgate: 1 vez por missão por ciclo (marca `c[id]` e GRAVA antes de pagar as moedas pela carteira).
 - Salvo em localStorage `ms`. O relógio nunca anda para trás (guarda o último horário visto): voltar o relógio do aparelho não reabre ciclo nem refaz missão.
   LIMITE HONESTO: tudo é salvo no aparelho; quem editar o armazenamento do navegador ou adiantar o relógio consegue burlar. Só um servidor resolve (fica para a etapa do login/anti-hack). */
CAOS.missoes=(function(){
 const MIN_PARTIDA=60,KEY='ms',CICLOS=['diaria','semanal','mensal'];
 let agora=()=>Date.now(),S=null,sujo=false,ult=0,P=null;   // P = partida em andamento (só memória)
 const pad=n=>String(n).padStart(2,'0');
 function chave(c,t){const d=new Date(t);
  if(c==='diaria')return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
  if(c==='mensal')return d.getFullYear()+'-'+pad(d.getMonth()+1);
  const seg=new Date(d.getFullYear(),d.getMonth(),d.getDate()-((d.getDay()+6)%7));return 'S'+seg.getFullYear()+'-'+pad(seg.getMonth()+1)+'-'+pad(seg.getDate())}
 function fim(c,t){const d=new Date(t);   // próximo reinício (ms)
  if(c==='diaria')return new Date(d.getFullYear(),d.getMonth(),d.getDate()+1).getTime();
  if(c==='mensal')return new Date(d.getFullYear(),d.getMonth()+1,1).getTime();
  return new Date(d.getFullYear(),d.getMonth(),d.getDate()+(8-((d.getDay()+6)%7+1))).getTime()}
 const sorteio=n=>{if(typeof crypto!=='undefined'&&crypto.getRandomValues){const b=new Uint32Array(1);crypto.getRandomValues(b);return b[0]%n}return Math.floor(Math.random()*n)};
 const zera=()=>({kills:0,hs:0,dano:0,seg:0,partidas:0,melhor:0,m5:0,m3:0,armas:[]});
 function novo(c,k){const ids={};for(const [n] of CAOS.MISSOES_NIVEIS){const L=CAOS.MISSOES[c][n];ids[n]=L[sorteio(L.length)].id}return{k,ids,p:zera(),c:{}}}
 function carrega(){let o=null;try{o=JSON.parse(localStorage.getItem(KEY))}catch(e){}if(!o||typeof o!=='object')o={};S={t:+o.t||0};CICLOS.forEach(c=>{S[c]=o[c]&&o[c].p&&o[c].ids?o[c]:null})}
 function grava(){sujo=false;ult=Date.now();try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
 // atualiza os ciclos para o horário atual (nunca para trás)
 function ciclos(){if(!S)carrega();const t=Math.max(agora(),S.t);S.t=t;let mud=false;
  for(const c of CICLOS){const k=chave(c,t);const o=S[c];
   const ok=o&&o.k===k&&CICLOS&&Object.values(o.ids).every(id=>achar(c,id));
   if(!ok){S[c]=novo(c,k);mud=true}}
  if(mud)grava();return S}
 function achar(c,id){for(const [n] of CAOS.MISSOES_NIVEIS){const m=CAOS.MISSOES[c][n].find(x=>x.id===id);if(m)return m}return null}
 function valor(p,m){return m==='min'?Math.floor(p.seg/60):m==='armas'?p.armas.length:(p[m]||0)}
 // lista as 3 missões do ciclo com progresso
 function lista(c){const s=ciclos()[c];return CAOS.MISSOES_NIVEIS.map(([n,nome])=>{const m=achar(c,s.ids[n]);
  const q=m.q.map(x=>({m:x.m,n:x.n,v:Math.min(x.n,valor(s.p,x.m))}));const pronta=q.every(x=>x.v>=x.n),resg=!!s.c[m.id];
  const pct=q.reduce((a,x)=>a+x.v/x.n,0)/q.length;return{id:m.id,nivel:n,nome,t:m.t,r:m.r,d:m.d|0,q,pronta,resgatada:resg,pct}})}
 function resgatar(c,id){const s=ciclos()[c];const L=lista(c).find(x=>x.id===id);if(!L||!L.pronta||L.resgatada||s.c[id])return 0;
  s.c[id]=true;grava();CAOS.carteira.ganhar('moedas',L.r);if(L.d>0)CAOS.carteira.ganhar('diamantes',L.d);return L.r}
 function mexe(f){const s=ciclos();for(const c of CICLOS)f(s[c].p);sujo=true;if(Date.now()-ult>5000)grava()}
 const API={
  lista,resgatar,
  restante:c=>{ciclos();return Math.max(0,fim(c,S.t)-S.t)},
  pendentes:()=>CICLOS.reduce((a,c)=>a+lista(c).filter(x=>x.pronta&&!x.resgatada).length,0),
  // ---- eventos da partida real ----
  partidaIniciou(){ciclos();P={seg:0,kills:0,armas:{}}},
  tempo(dt){if(!P||!(dt>0))return;dt=Math.min(dt,.25);P.seg+=dt;mexe(p=>{p.seg+=dt})},
  dano(n){if(!P||!(n>0))return;mexe(p=>{p.dano+=n})},
  abate(o){if(!P)return;o=o||{};P.kills++;if(o.arma)P.armas[o.arma]=1;mexe(p=>{p.kills++;if(o.cabeca)p.hs++;if(o.arma&&p.armas.indexOf(o.arma)<0)p.armas.push(o.arma)});grava()},
  partidaFim(){if(!P)return;const x=P;P=null;if(x.seg>=MIN_PARTIDA)mexe(p=>{p.partidas++;if(x.kills>p.melhor)p.melhor=x.kills;if(x.kills>=5)p.m5++;if(x.kills>=3)p.m3++});grava()},
  salvar(){if(sujo)grava()},
  // só testes
  _t:{set agora(f){agora=f},reset(){S=null;P=null;sujo=false;ult=0},ciclos,chave,fim}
 };
 try{addEventListener('pagehide',()=>API.salvar());document.addEventListener('visibilitychange',()=>{if(document.hidden)API.salvar()})}catch(e){}
 return API;
})();

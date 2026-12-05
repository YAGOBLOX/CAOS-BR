/* CAOS BR FPS · MISSÕES (v78): o progresso, os ciclos (Brasília), o sorteio e o PAGAMENTO são do SERVIDOR (functions/logica.js). Este arquivo só (1) guarda a última visão que o servidor
   mandou (para o painel desenhar), (2) junta os eventos da partida real e os envia: missaoInicio ao começar, missaoTempo a cada ~30 s, missaoPartida no fim, e (3) pede o resgate.
   O servidor limita tudo pelo relógio dele (tempo, eliminações por segundo, dano), então editar o navegador não dá moedas. LIMITE HONESTO: eliminações/dano/cabeça ainda são
   contados pelo cliente (dentro dos tetos do servidor), até a partida ter servidor autoritativo. Painel: js/missoes/painel.js. */
CAOS.missoes=(function(){
 let V=null,P=null,acc=0,env=false;const M={};
 M.visao=()=>V;
 M.carregar=async()=>{V=await CAOS.api('missoes');return V};
 M.lista=c=>V&&V[c]?V[c].lista:[];
 M.restante=c=>V&&V[c]?Math.max(0,V[c].restante-(Date.now()-V.recebido)):0;
 M.pendentes=()=>V?['diaria','semanal','mensal'].reduce((a,c)=>a+V[c].lista.filter(x=>x.pronta&&!x.resgatada).length,0):0;
 const guarda=v=>{V=v;if(V)V.recebido=Date.now()};
 const _c=M.carregar;M.carregar=async()=>{guarda(await _c());return V};
 M.resgatar=async(ciclo,id)=>{const r=await CAOS.api('resgatarMissao',{ciclo,id});guarda(r.missoes);CAOS.carteira.atualiza(r.perfil);return r.ganhou};
 // ---- eventos da partida real (chamados por ranqueado.js e combate.js) ----
 async function enviaTempo(){if(env||acc<1)return;env=true;const s=Math.floor(acc);acc-=s;try{await CAOS.api('missaoTempo',{seg:s})}catch(e){acc+=s}env=false}
 M.partidaIniciou=()=>{P={seg:0,kills:0,hs:0,dano:0,armas:{}};acc=0;CAOS.api('missaoInicio').catch(()=>{})};
 M.tempo=dt=>{if(!P||!(dt>0))return;dt=Math.min(dt,.25);P.seg+=dt;acc+=dt;if(acc>=30)enviaTempo()};
 M.dano=n=>{if(P&&n>0)P.dano+=n};
 M.abate=o=>{if(!P)return;o=o||{};P.kills++;if(o.cabeca)P.hs++;if(o.arma)P.armas[o.arma]=1};
 M.partidaFim=()=>{if(!P)return;const x=P;P=null;enviaTempo().finally(()=>CAOS.api('missaoPartida',{kills:x.kills,hs:x.hs,dano:Math.floor(x.dano),armas:Object.keys(x.armas)}).catch(()=>{}))};
 return M;
})();

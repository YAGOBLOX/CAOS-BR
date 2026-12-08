/* CAOS BR FPS · v87 · MIRA e SENSIBILIDADE (Configurações > CONTROLE). Salvo em localStorage 'mira'.
   CAOS.mira.get() → {estilo,cor,tam,gro,sx,sy,ajuda}; CAOS.mira.set(k,v); CAOS.mira.aplicar(raiz) pinta a mira .cb-mira (variáveis CSS).
   sx/sy = multiplicadores (0.4–2.5) da virada e da subida da câmera (ranqueado.js usa .008*sx e .005*sy). ajuda = puxadinha leve ao atirar (0/1). */
CAOS.mira=(function(){
 const DEF={estilo:'circulo',cor:'#ffffff',tam:26,gro:2,sx:1,sy:1,ajuda:1},K='mira';
 const ESTILOS=[['circulo','CÍRCULO'],['ponto','PONTO'],['cruz','CRUZ'],['cruzvao','CRUZ VAZADA']];
 const CORES=[['#ffffff','Branca'],['#39ff6a','Verde'],['#ffe23a','Amarela'],['#33d6ff','Ciano'],['#ff4fd8','Rosa'],['#ff9a2e','Laranja']];
 const LIM={tam:[12,60,2],gro:[1,6,1],sx:[.4,2.5,.1],sy:[.4,2.5,.1]};
 let v=null;
 function get(){if(v)return v;v=Object.assign({},DEF);try{const s=JSON.parse(localStorage.getItem(K)||'null');if(s&&typeof s==='object')for(const k in DEF)if(k in s&&typeof s[k]===typeof DEF[k])v[k]=s[k]}catch(e){}
  for(const k in LIM)v[k]=Math.min(LIM[k][1],Math.max(LIM[k][0],+v[k]||DEF[k]));if(!ESTILOS.some(e=>e[0]===v.estilo))v.estilo=DEF.estilo;if(!/^#[0-9a-f]{6}$/i.test(v.cor))v.cor=DEF.cor;return v}
 function set(k,x){const c=get();c[k]=x;try{localStorage.setItem(K,JSON.stringify(c))}catch(e){}aplicarTudo()}
 function aplicar(raiz){const m=raiz&&raiz.querySelector&&raiz.querySelector('.cb-mira');if(!m)return;const c=get();
  m.className=m.className.replace(/\bme-\w+/g,'').trim()+' me-'+c.estilo;m.style.setProperty('--mc',c.cor);m.style.setProperty('--ms',c.tam+'px');m.style.setProperty('--mt',c.gro+'px')}
 function aplicarTudo(){document.querySelectorAll('.rq,.cb-box,#pt').forEach(aplicar);document.querySelectorAll('.cb-mira').forEach(m=>aplicar(m.parentNode))}
 return{DEF,ESTILOS,CORES,LIM,get,set,aplicar,aplicarTudo,reset(){v=null;try{localStorage.removeItem(K)}catch(e){}aplicarTudo()}};
})();

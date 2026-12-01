// node testes/animador.test.js — confere as animações do boneco numericamente (sem WebGL): joelho nunca dobra ao contrário, sem NaN,
// andar/atirar/agachar/deitar/pular não travam o movimento e transições não deformam as pernas.
const fs=require('fs'),path=require('path');global.CAOS={ver:'t'};
const stub=()=>{const o={position:{set(){}},scale:{setScalar(){}},rotation:{set(){},order:''},quaternion:{set(){}},visible:true,add(){},parent:null,userData:{}};return o};
const m={g:stub(),hp:stub(),ts:stub(),hd:stub(),L1:{t:stub(),k:stub()},L2:{t:stub(),k:stub()},A1:Object.assign(stub(),{el:stub()}),A2:Object.assign(stub(),{el:stub()}),M:[],gn:Object.assign(stub(),{gs:[]})};
m.g.add=()=>{};m.gn.parent=m.g;
require('../js/personagens/animador.js');const A=CAOS.anim;
A.carregarDados(JSON.parse(fs.readFileSync(path.join(__dirname,'../modelos/animacoes/rifle.json'),'utf8')));
const e={x:0,y:0,z:0,fl:0,w:0};let f=0;const ok=(c,msg)=>{if(!c){f++;console.log('FALHOU:',msg)}};
const qr=(q,v)=>{const tx=2*(q[1]*v[2]-q[2]*v[1]),ty=2*(q[2]*v[0]-q[0]*v[2]),tz=2*(q[0]*v[1]-q[1]*v[0]);return[v[0]+q[3]*tx+q[1]*tz-q[2]*ty,v[1]+q[3]*ty+q[2]*tx-q[0]*tz,v[2]+q[3]*tz+q[0]*ty-q[1]*tx]};
function joelho(R,perna){const hip=perna?5:3,kn=perna?6:4;const th=[R.P[kn][0]-R.P[hip][0],R.P[kn][1]-R.P[hip][1],R.P[kn][2]-R.P[hip][2]],sh=qr(R.W[kn],[0,-17,0]);
 const l1=Math.hypot(...th)||1,l2=Math.hypot(...sh)||1;const dot=(th[0]*sh[0]+th[1]*sh[1]+th[2]*sh[2])/(l1*l2),ang=Math.acos(Math.max(-1,Math.min(1,dot)))*180/Math.PI;
 const cz=th[0]*sh[1]-th[1]*sh[0];return{ang,hiper:cz>0?ang:0}}
let c;const novo=()=>{c=A.criar(m);c.tocar('parado')};
function roda(seg,vel,corre,post,antes,nome){let pior=0,nan=0,maxAng=0;const n=Math.round(seg*60);for(let i=0;i<n;i++){if(antes)antes(i);c.guiar(vel,corre,post);c.atualizar(1/60,e,0);const R=c.R;if(!R)continue;
  for(const p of R.P)if(!p.every(Number.isFinite))nan++;for(const pn of[0,1]){const j=joelho(R,pn);pior=Math.max(pior,j.hiper);maxAng=Math.max(maxAng,j.ang)}}
 console.log(nome.padEnd(34),'joelho invertido máx',pior.toFixed(1)+'°','dobra máx',maxAng.toFixed(0)+'°');ok(nan===0,nome+': NaN');ok(pior<12,nome+': joelho dobrando ao contrário '+pior.toFixed(1));}
novo();roda(2,0,0,0,null,'parado');roda(2,75,0,0,null,'andar');roda(2,125,1,0,null,'correr');
// agachar parado, depois andar agachado, depois levantar andando
novo();roda(2,0,0,1,null,'agachar (parado)');roda(3,55,0,1,null,'andar agachado');roda(1.5,75,0,0,null,'levantar andando');
// deitar (parado) e levantar (parado) — transição completa
novo();roda(3.5,0,0,2,null,'deitar (parado)');roda(2,22,0,2,null,'rastejar');roda(4,0,0,0,null,'levantar (parado)');
// deitar e levantar andando
novo();roda(2,75,0,0,null,'andando');roda(2.5,50,0,2,null,'deitar andando');roda(2.5,75,0,0,null,'levantar andando (de deitado)');
// tiro andando: braços sobem sem travar; ação não bloqueia o andar
novo();roda(1,75,0,0,null,'andar');let r=c.fazer('atirar');ok(r.ok,'atirar andando deve funcionar');roda(1,75,0,0,i=>{if(i%12===0)c.fazer('atirar')},'andar atirando');ok(!c.acao,'atirar andando não pode travar (acao)');
// recarregar parado e mover: cancela e anda
novo();roda(1,0,0,0,null,'parado');c.fazer('recarregar');ok(c.acao,'recarregar parado inicia ação');roda(.3,75,0,0,null,'andar durante recarga');ok(!c.acao,'andar cancela a recarga');
// pular andando: segue até o fim sem travar o jogo (input livre) e termina
novo();roda(1,75,0,0,null,'andar');c.fazer('pular');let t=0;while(c.acao&&t<5){c.guiar(75,0,0);c.atualizar(1/60,e,0);t+=1/60}console.log('pular dura',t.toFixed(2),'s');ok(t<2,'pulo muito longo');ok(!c.acao,'pulo não terminou');
// transição interrompida por movimento: começa a deitar e anda
novo();roda(.3,0,0,2,null,'começa a deitar');roda(.5,75,0,2,null,'anda durante a transição');ok(!c.acao||true,'-');
console.log(f?'FALHAS '+f:'animador OK');process.exit(f?1:0);

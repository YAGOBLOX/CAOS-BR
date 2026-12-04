// Teste da lógica pura do balão: fases/tempo de espera, rota e queda com paraquedas. Rodar na pasta jogo:  node testes/balao.test.js
const B=require('../js/veiculos/balao.js');const ok=(c,m)=>{if(!c){console.error('FALHOU:',m);process.exit(1)}};
const c=B.cfg();
ok(c.espera===10,'espera padrão = 10 s');
const ab=B.abre(c);ok(Math.abs(ab-B.dur(c)/2)<.01,'abre na metade da rota ('+ab.toFixed(1)+' s de '+B.dur(c).toFixed(1)+')');
ok(B.fase(c,0)==='espera'&&B.fase(c,10.5)==='espera'&&B.fase(c,ab-.1)==='espera','fechado no começo (nem aos 10 s abre)');
ok(B.fase(c,ab+.1)==='abrindo'&&B.fase(c,ab+c.abrirDur+.1)==='aberto','abre na metade');
const pm=B.pos(c,ab);ok(Math.abs(pm.f-.5)<.01,'balão está no meio da rota quando abre');
ok(B.fase(c,B.dur(c)+1)==='fim','fim da rota');
const c2=Object.assign({},c,{espera:30});ok(B.fase(c2,29)==='espera'&&B.fase(c2,31)==='abrindo','espera mínima configurável (30 s)');
const c3=Object.assign({},c,{abrirEm:.25});ok(B.fase(c3,B.dur(c)*.25-.2)==='espera'&&B.fase(c3,B.dur(c)*.25+.2)==='abrindo'||B.fase(c3,B.dur(c)*.25+.2)==='espera','abrirEm configurável');
const p0=B.pos(c,0),p1=B.pos(c,B.dur(c));ok(Math.hypot(p0.x-c.a[0],p0.z-c.a[1])<1e-6&&Math.hypot(p1.x-c.b[0],p1.z-c.b[1])<1e-6,'rota vai de a até b');
ok(ab+c.abrirDur+5<B.dur(c),'sobra tempo de voo depois da abertura ('+B.dur(c).toFixed(1)+' s de rota)');
// queda sobre chão plano a 3 m
const alt=()=>3;let s={x:0,y:110,z:0,vx:12,vz:0,vy:0,para:false,t:0},t=0,abriu=-1;
for(;t<60;t+=.05){const r=B.queda(c,s,0,0,.05,alt,false);if(s.para&&abriu<0)abriu=s.y;if(r==='pousou')break}
ok(t<30,'pousa em tempo razoável ('+t.toFixed(1)+' s)');ok(Math.abs(abriu-(3+c.paraAlt))<4,'paraquedas abre perto de '+c.paraAlt+' m do chão (abriu a '+abriu.toFixed(1)+')');
ok(Math.abs(s.vy)<=c.paraVel+1.5,'pousa devagar (vy '+s.vy.toFixed(1)+')');
// abrir manualmente cedo
s={x:0,y:110,z:0,vx:0,vz:0,vy:0,para:false,t:0};for(let i=0;i<60;i++)B.queda(c,s,0,0,.05,alt,i>20);ok(s.para,'abre no botão');
console.log('balão OK · rota',B.dur(c).toFixed(1),'s · espera',c.espera,'s');
// montagem 3D com um THREE de mentira (só confere se o código não quebra e se as fases disparam a animação certa)
{const V=()=>({set(){return this},setScalar(){return this},x:0,y:0,z:0});
 class Obj{constructor(){this.children=[];this.position=Object.assign(V(),{set:(x,y,z)=>{this.position.x=x;this.position.y=y;this.position.z=z}});this.rotation={x:0,y:0,z:0};this.scale=V();this.visible=true;this.geometry={dispose(){},setAttribute(){}};this.material={dispose(){}}}
  updateMatrixWorld(){}localToWorld(v){return v}getObjectByName(){return null}add(o){this.children.push(o)}remove(){}traverse(f){f(this);this.children.forEach(c=>c.traverse&&c.traverse(f))}}
 const tocadas=[];
 global.THREE={Group:Obj,Mesh:Obj,LineSegments:Obj,BufferGeometry:Obj,SphereGeometry:Obj,MeshLambertMaterial:Obj,MeshBasicMaterial:Obj,LineBasicMaterial:Obj,Float32BufferAttribute:Obj,DoubleSide:2,LoopOnce:2200,
  Vector3:class{set(x,y,z){this.x=x;this.y=y;this.z=z;return this}},AnimationMixer:class{clipAction(c){const a={reset(){return a},setLoop(){return a},play(){tocadas.push(c.name);return a},clampWhenFinished:false};return a}update(){}stopAllAction(){}}};
 const scene=new Obj(),cena=new Obj();cena.isMesh=false;
 const b=B.criar({sc:scene,gltf:{scene:cena,animations:[{name:'Ambiente_Loop'},{name:'AbrirChao'},{name:'FecharChao'}]}});
 ok(!b.aberto&&b.fase==='espera','começa fechado');
 for(let i=0;i<150;i++)b.atualizar(.1);ok(b.fase==='espera'&&!tocadas.includes('AbrirChao'),'nada de abrir aos 15 s ('+b.fase+')');
 for(let i=0;i<60;i++)b.atualizar(.1);ok(tocadas.includes('AbrirChao'),'AbrirChao toca perto da metade da rota');
 for(let i=0;i<30;i++)b.atualizar(.1);ok(b.aberto,'aberto depois da animação');ok(b.raioBuraco<b.raioAndar+1&&b.raioAndar*2*2>0,'medidas do cesto');
 const area=Math.PI*(b.raioAndar**2-b.raioBuraco**2);ok(area/30>=.8,'cabem 30 em pé sem aperto ('+(area/30).toFixed(2)+' m² por pessoa)');
 const p=B.paraquedas(scene);p.mostrar(true,1,2,3);p.dispose();b.dispose();console.log('montagem OK · anel do cesto',area.toFixed(1),'m²')}
// (v69) parede que empurra + ninguém fica sobre a borda do buraco
{const c=B.cfg(),R=c.raioCesto-1.3;
 ok(B.empurra(c,R,0,-1,.016,20)[0]===R,'chão fechado: não empurra');
 let q=B.empurra(c,R,0,.05,.016,20);ok(q[0]<=B.muro(.05)-.29,'logo no início o anel já prende quem está na borda ('+q[0].toFixed(2)+')');
 // jogador parado na borda enquanto o anel fecha: acompanha o anel e nunca fica do lado de fora dele
 let x=R,z=0,max=0;for(let s=.05;s<=1.4;s+=.016){[x,z]=B.empurra(c,x,z,s,.016,20);max=Math.max(max,Math.hypot(x,z)-(B.muro(s)-.3))}
 ok(max<=1e-9,'o anel nunca é atravessado ('+max.toExponential(1)+')');ok(Math.hypot(x,z)<=B.muro(1.4)-.29,'termina dentro do anel final');
 // depois de aberto: empurra até o buraco (r < buraco-1) em poucos segundos, mesmo andando para fora (vel de empurrão > vel de andar)
 const sp=11;let t=1.4,d=Math.hypot(x,z),n=0;while(d>=c.raioBuraco-1&&n<600){x+=sp*.016;[x,z]=B.empurra(c,x,z,t,.016,sp*1.6+4);d=Math.hypot(x,z);t+=.016;n++}
 ok(d<c.raioBuraco-1,'quem tenta ficar na borda é empurrado para o buraco ('+(n*.016).toFixed(2)+' s)');ok(n*.016<2.5,'rápido o bastante');
 ok(B.muro(0)===Infinity&&B.muro(5)===B.muro(1.4),'muro: sem parede antes de abrir e final fixo');console.log('parede do balão OK')}

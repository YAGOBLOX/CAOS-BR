/* CAOS BR FPS · PERSONAGEM NOVO "YAGO" (modelo do dono: modelos/personagens/yago.*, gerado de yagoyago_leve_20k.glb por ferramentas/preparar_personagem.py).
   COMO ENTRA NO JOGO
   - O GLB do dono é uma malha única, sem esqueleto. O script de preparo cria os pesos de pele para as 11 peças que o animador já move
     (quadril, tronco, cabeça, 2 coxas, 2 canelas, 2 braços, 2 antebraços) e as medidas do rig (OFF/CT/hl). Nenhuma animação foi alterada.
   - Este arquivo troca `humanoid()` (modelos.js): o boneco continua com a MESMA estrutura (hp, ts, hd, L1, L2, A1, A2, gn, M), então lobby, partida,
     Mundo Plano e o animador funcionam sem mudar. Os grupos viram OSSOS de um SkinnedMesh; as peças do boneco simples ficam escondidas (a arma continua no gn).
   - m.off / m.ct / m.hl / m.perna = medidas do esqueleto deste modelo (o animador usa no lugar das do boneco simples).
   - CAOS.yago.carregar() baixa dados e texturas uma vez (chamado no fim de CAOS.loadChars). Se falhar, o jogo usa o boneco simples.
   - v66: a opção Personagem saiu das Configurações; o Yago é sempre usado (o boneco simples só entra se o Yago falhar ao carregar). */
CAOS.yago={ok:false,dados:null,geo:null,tex:null,pronto:null,erro:null,
 usar(){return true},   // v66: sem opção nas Configurações (o personagem vem do cofre); o 'pj' antigo é ignorado
 carregar(){
  const Y=CAOS.yago;if(Y.pronto)return Y.pronto;
  const R=THREE,base='modelos/personagens/',v='?v='+CAOS.ver;
  const tex=u=>new Promise((ok,fail)=>{const t=new R.TextureLoader().load(base+u+v,()=>ok(t),undefined,fail);t.flipY=false});
  Y.pronto=Promise.all([fetch(base+'yago.json'+v).then(r=>{if(!r.ok)throw new Error('yago.json '+r.status);return r.json()}),
   fetch(base+'yago.bin'+v).then(r=>{if(!r.ok)throw new Error('yago.bin '+r.status);return r.arrayBuffer()}),tex('yago_base.jpg'),tex('yago_normal.jpg')])
  .then(([d,b,t0,t1])=>{
   const n=d.n,nt=d.nt;let o=0;const F=(k)=>{const a=new Float32Array(b,o,n*k);o+=n*k*4;return a};
   const pos=F(3),nor=F(3),uv=F(2),si=new Uint8Array(b,o,n*4);o+=n*4;const sw=F(4),ix=new Uint16Array(b,o,nt*3);
   const g=new R.BufferGeometry();g.setAttribute('position',new R.BufferAttribute(pos,3));g.setAttribute('normal',new R.BufferAttribute(nor,3));g.setAttribute('uv',new R.BufferAttribute(uv,2));
   g.setAttribute('skinIndex',new R.BufferAttribute(si,4));g.setAttribute('skinWeight',new R.BufferAttribute(sw,4));g.setIndex(new R.BufferAttribute(ix,1));
   t0.encoding=R.LinearEncoding;   // sem conversão de cor (igual ao resto do jogo)
   Y.dados=d;Y.geo=g;Y.tex=[t0,t1];Y.inv=d.bind.map(a=>new R.Matrix4().fromArray(a).invert());Y.ok=true;return Y})
  .catch(e=>{Y.erro=e;Y.pronto=null;console.warn('personagem Yago não carregou; usando o boneco simples',e)});
  return Y.pronto},
 // troca o visual do boneco m (criado por humanoid()) pelo modelo Yago
 vestir(m){
  const Y=CAOS.yago,R=THREE,d=Y.dados,O=d.off;
  const dentro=(o,r)=>{for(let p=o;p;p=p.parent)if(p===r)return true;return false};
  const bones=[m.hp,m.ts,m.hd,m.L1.t,m.L1.k,m.L2.t,m.L2.k,m.A1,m.A1.el,m.A2,m.A2.el];
  const mat=new R.MeshPhongMaterial({map:Y.tex[0],normalMap:Y.tex[1],normalScale:new R.Vector2(.8,.8),color:0xdcdcdc,specular:0x161616,shininess:8,side:R.DoubleSide,skinning:true});
  const sk=new R.SkinnedMesh(Y.geo,mat),skel=new R.Skeleton(bones,Y.inv.map(x=>x.clone()));   // (falhas acontecem aqui, antes de mexer no boneco)
  sk.frustumCulled=false;sk.castShadow=true;sk.name='yago';
  m.g.traverse(o=>{if(o.isMesh&&!dentro(o,m.gn))o.visible=false});   // some o boneco simples (fica só a arma)
  const P=[null,null,m.hd,m.L1.t,m.L1.k,m.L2.t,m.L2.k,m.A1,m.A1.el,m.A2,m.A2.el];
  for(let i=2;i<11;i++)P[i].position.set(O[i][0],O[i][1],O[i][2]);
  m.hp.position.y=d.perna;
  m.g.add(sk);sk.updateMatrixWorld(true);
  sk.bind(skel,new R.Matrix4());   // encaixe: matrizes já no espaço do boneco (g), bindMatrix = identidade
  m.M=[mat];m.off=O;m.ct=d.ct.map(c=>[c[0],[c[1],c[2],c[3]],c[4]]);m.hl=d.hl;m.perna=d.perna;m.kl=d.perna/34;m.yago=sk;
  if(CAOS.roupa)CAOS.roupa.aplicar(m).catch(e=>console.warn('roupas não aplicadas',e));   // v69: roupas do Cofre (modelos/roupas)
  return m}
};
// humanoid() passa a devolver o Yago quando ele está carregado e escolhido
(function(){const base=humanoid;humanoid=function(only){const m=base(only);try{if(CAOS.yago.ok&&CAOS.yago.usar())CAOS.yago.vestir(m)}catch(e){console.warn('yago.vestir falhou; boneco simples',e)}return m}})();

/* CAOS BR FPS · PARAQUEDAS em GLB (v70). Modelos em modelos/paraquedas/<id>.glb, lista em js/sistemas/paraquedas-dados.js, escolha em localStorage `pq`.
   - CAOS.paraq.carregar(id) → Promise<gltf|null> (null se falhar: a partida usa o paraquedas simples de balao.js).
   - CAOS.paraq.criar(sc,gltf) → {g,mostrar(v,x,y,z,a,dt),dispose}: mesma interface do paraquedas simples. (x,y,z) = PÉS do boneco, a = direção do boneco.
     O arreio fica preso ao boneco: AJ.s = escala do modelo (o dossel tem ~1,5 m de raio) e AJ.y = altura da origem do modelo acima dos pés
     (mochila do arreio nas costas, fitas logo acima dos ombros, mãos do boneco nelas). Se o encaixe parecer torto com outro modelo, ajuste só AJ.
   - Anima "Balanco_Loop" (se existir) e abre crescendo em ~0,6 s. O modelo é compartilhado (cache): dispose não apaga geometria/material. */
CAOS.paraq={cache:{},AJ:{s:.15,y:1.17,z:-.08},
 sel(){const l=CAOS.PARAQUEDAS||[];try{const v=localStorage.getItem('pq');if(v&&l.some(x=>x[0]===v))return v}catch(e){}return l[0]?l[0][0]:null},
 definir(id){try{localStorage.setItem('pq',id)}catch(e){}},
 carregar(id){
  if(!id||!window.THREE||!THREE.GLTFLoader)return Promise.resolve(null);
  const C=this.cache;if(C[id])return C[id];
  return C[id]=new Promise(ok=>{try{new THREE.GLTFLoader().load('modelos/paraquedas/'+id+'.glb?v='+CAOS.ver,g=>{
   g.scene.traverse(n=>{if(n.isMesh){n.frustumCulled=false;(Array.isArray(n.material)?n.material:[n.material]).forEach(m=>{if(m)m.side=THREE.DoubleSide})}});ok(g)},undefined,err=>{console.warn('paraquedas não carregou',id,err);delete C[id];ok(null)})}catch(e){delete C[id];ok(null)}})},
 criar(sc,gltf){
  if(!gltf||!window.THREE)return null;const R=THREE,A=this.AJ;
  const g=new R.Group(),root=gltf.scene.clone(true);root.scale.setScalar(A.s);root.position.set(0,A.y,A.z||0);g.add(root);g.visible=false;if(sc)sc.add(g);
  let mx=null;try{const cl=(gltf.animations||[]).find(a=>/balan/i.test(a.name))||(gltf.animations||[])[0];if(cl){mx=new R.AnimationMixer(root);mx.clipAction(cl).play()}}catch(e){mx=null}
  let vis=false,t=0;const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
  return{g,root,
   mostrar(v,x,y,z,a,dt){
    if(v&&!vis)t=0;vis=!!v;g.visible=vis;if(!vis)return;dt=dt||1/60;t+=dt;
    g.position.set(x,y,z);if(a!==undefined)g.rotation.y=Math.PI/2-a;   // frente do modelo = +z; a frente do boneco aponta para (cos a, sen a)
    g.scale.setScalar(.05+.95*ease(t/.6));if(mx)mx.update(dt)},
   dispose(){if(sc)sc.remove(g);if(mx)mx.stopAllAction()}}}
};

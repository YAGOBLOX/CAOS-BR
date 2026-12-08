/* CAOS BR FPS · ROUPAS do Yago (v69). Arquivos em modelos/roupas/ (gerados por ferramentas/preparar_roupas.py a partir dos GLB do dono).
   COMO FUNCIONA
   - Cada peça é uma malha com OS MESMOS pesos de pele do corpo, ligada ao MESMO esqueleto do Yago (m.yago.skeleton): calça, camisa e tênis dobram junto com
     quadril/joelho/ombro/tronco em vez de ficarem duros. Chapéu, luva etc. entram do mesmo jeito (slot novo em preparar_roupas.py + roupas-dados.js).
   - Cada peça traz a lista dos triângulos do CORPO que ela cobre (short, pele da barriga, tênis do corpo...). Ao vestir, esses triângulos saem do índice do
     corpo (a geometria compartilhada não muda; cada boneco ganha o seu índice), então o short some quando a calça entra e a pele não vaza por baixo.
   - O que está vestido fica em localStorage `rp` = {calcas:id, calcados:id, camisas:id} (o Cofre grava). CAOS.roupa.atualizar() reaplica em todos os bonecos vivos.
   - Se uma peça não carregar, o boneco continua sem ela (nada quebra). Formato do .bin: veja o topo de ferramentas/preparar_roupas.py. */
CAOS.roupa={cache:{},vivos:[],indice:null,
 sel(){try{return JSON.parse(localStorage.getItem('rp'))||{}}catch(e){return{}}},
 definir(slot,id){const o=this.sel();if(id)o[slot]=id;else delete o[slot];try{localStorage.setItem('rp',JSON.stringify(o))}catch(e){}this.atualizar()},
 atualizar(){this.vivos=this.vivos.filter(m=>m&&m.yago&&m.g&&!m.rpOff).slice(-6);this.vivos.forEach(m=>this.aplicar(m))},
 info(){const B='modelos/roupas/',v='?v='+CAOS.ver;return this.indice||(this.indice=fetch(B+'roupas.json'+v).then(r=>{if(!r.ok)throw new Error('roupas.json '+r.status);return r.json()}))},
 baixar(id){
  const C=this.cache;if(C[id])return C[id];const R=THREE,B='modelos/roupas/',v='?v='+CAOS.ver;
  return C[id]=Promise.all([this.info(),fetch(B+id+'.bin'+v).then(r=>{if(!r.ok)throw new Error(id+' '+r.status);return r.arrayBuffer()}),
   this.info().then(ix=>ix.pecas[id]&&ix.pecas[id].cor?null:new Promise((ok,fail)=>{const t=new R.TextureLoader().load(B+id+'.jpg'+v,()=>ok(t),undefined,fail);t.flipY=false;t.encoding=R.LinearEncoding}))])   // v73: peças com `cor:1` (máscaras) não têm textura: cor por vértice no fim do .bin
  .then(([ix,b,tex])=>{
   const p=ix.pecas[id],n=p.n,nt=p.nt,nh=p.nh;let o=0;
   const pos=new Float32Array(b,o,n*3);o+=n*12;const n8=new Int8Array(b,o,n*4);o+=n*4;const uv=new Float32Array(b,o,n*2);o+=n*8;
   const si=new Uint8Array(b,o,n*4);o+=n*4;const sw=new Uint8Array(b,o,n*4);o+=n*4;const ix16=new Uint16Array(b,o,nt*3);o+=nt*6;const oc=new Uint16Array(b,o,nh);o+=nh*2;
   const nor=new Float32Array(n*3);for(let i=0;i<n;i++){nor[i*3]=n8[i*4]/127;nor[i*3+1]=n8[i*4+1]/127;nor[i*3+2]=n8[i*4+2]/127}
   const g=new R.BufferGeometry();g.setAttribute('position',new R.BufferAttribute(pos,3));g.setAttribute('normal',new R.BufferAttribute(nor,3));g.setAttribute('uv',new R.BufferAttribute(uv,2));
   g.setAttribute('skinIndex',new R.BufferAttribute(si,4));g.setAttribute('skinWeight',new R.BufferAttribute(sw,4,true));g.setIndex(new R.BufferAttribute(ix16,1));
   if(p.cor)g.setAttribute('color',new R.BufferAttribute(new Uint8Array(b,o,n*3),3,true));
   return{g,tex,oc,slot:p.slot,cor:!!p.cor,m:p.m||0,r:p.r||.5}})
  .catch(e=>{delete C[id];throw e})},
 // veste (ou despe) o boneco m com o que está salvo em `rp`; m.rpPrev = {slot:id} (v70) é a PRÉVIA do Cofre: vale só para esse boneco, sem gravar nada (id vazio = tira a peça)
 async aplicar(m){
  const Y=CAOS.yago;if(!m||!m.yago||!Y||!Y.ok||!window.THREE)return;
  if(!this.vivos.includes(m))this.vivos.push(m);
  const R=THREE,tok=m.rpTok=(m.rpTok||0)+1,s=Object.assign({},this.sel(),m.rpPrev||{});let L=[];
  try{L=await Promise.all(Object.keys(s).filter(k=>s[k]).map(k=>this.baixar(s[k]).catch(e=>{console.warn('roupa não carregou',s[k],e);return null})))}catch(e){}
  L=L.filter(Boolean);if(tok!==m.rpTok)return;   // outra troca chegou depois
  (m.rpMesh||[]).forEach(x=>{m.g.remove(x);x.material.dispose();const i=m.M.indexOf(x.material);if(i>=0)m.M.splice(i,1)});m.rpMesh=[];
  const sk=m.yago,oculto=new Uint8Array(Y.dados.nt);
  for(const c of L){
   const mat=c.cor?new R.MeshPhongMaterial({vertexColors:true,color:0xffffff,specular:new R.Color().setScalar(.06+.3*c.m),shininess:8+70*c.m*(1-c.r*.6),side:R.DoubleSide,skinning:true}):   // máscara: cor por vértice, brilho pelo metálico médio
    new R.MeshPhongMaterial({map:c.tex,color:0xe6e6e6,specular:0x141414,shininess:6,side:R.DoubleSide,skinning:true});
   const x=new R.SkinnedMesh(c.g,mat);x.frustumCulled=false;x.castShadow=true;x.name='roupa_'+c.slot;
   m.g.add(x);x.updateMatrixWorld(true);x.bind(sk.skeleton,new R.Matrix4());   // mesmo esqueleto e mesmo encaixe do corpo
   m.rpMesh.push(x);m.M.push(mat);c.oc.forEach(t=>{oculto[t]=1});
  }
  // índice do corpo sem os triângulos cobertos (atributos compartilhados com o corpo original)
  if(!m.rpGeo){m.rpGeo=new R.BufferGeometry();for(const k in Y.geo.attributes)m.rpGeo.setAttribute(k,Y.geo.attributes[k])}
  const ia=Y.geo.index.array,out=new Uint16Array(ia.length);let k=0;
  for(let t=0;t<Y.dados.nt;t++)if(!oculto[t]){out[k++]=ia[t*3];out[k++]=ia[t*3+1];out[k++]=ia[t*3+2]}
  m.rpGeo.setIndex(new R.BufferAttribute(out.slice(0,k),1));sk.geometry=m.rpGeo;
 }
};

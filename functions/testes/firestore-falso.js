// Firestore falso em memória (só o que a lógica usa): collection(path).doc(id|auto), doc.get(), collection.get(), runTransaction com get/set/update/delete.
// Transação: leituras veem o estado atual; escritas só são aplicadas no commit (como no Firestore real).
function clona(o){return o===undefined?undefined:JSON.parse(JSON.stringify(o))}
class Banco{
 constructor(){this.d=new Map();this.ver=new Map();this.n=0}
 collection(path){const b=this;return{path,doc(id){id=id||('auto'+(++b.n));return ref(b,path+'/'+id)},async get(){const pre=path+'/',docs=[];
  for(const [k,v] of b.d)if(k.startsWith(pre)&&!k.slice(pre.length).includes('/'))docs.push({id:k.slice(pre.length),data:()=>clona(v)});return{docs}}}}
 doc(p){return ref(this,p)}
 async runTransaction(f){   // concorrência otimista como no Firestore real: se um doc lido mudou antes do commit, refaz a transação
  const b=this;
  for(let tent=0;tent<200;tent++){const esc=[],lidos=new Map();
   const tx={async get(r){await Promise.resolve();lidos.set(r.path,b.ver.get(r.path)||0);return r.get()},set(r,v){esc.push(()=>b.grava(r.path,clona(v)))},
    update(r,v){esc.push(()=>{const o=b.d.get(r.path);if(!o)throw new Error('update em doc inexistente '+r.path);b.grava(r.path,Object.assign(o,clona(v)))})},delete(r){esc.push(()=>b.apaga(r.path))}};
   const r=await f(tx);
   let conflito=false;for(const [p,v] of lidos)if((b.ver.get(p)||0)!==v)conflito=true;
   if(conflito)continue;esc.forEach(x=>x());return r}
  throw new Error('transação não conseguiu confirmar')}
 grava(p,v){this.d.set(p,v);this.ver.set(p,(this.ver.get(p)||0)+1)}
 apaga(p){this.d.delete(p);this.ver.set(p,(this.ver.get(p)||0)+1)}
}
function ref(b,path){return{path,async get(){const v=b.d.get(path);return{exists:v!==undefined,data:()=>clona(v)}},async set(v){b.grava(path,clona(v))},async update(v){const o=b.d.get(path);if(!o)throw new Error('update inexistente');b.grava(path,Object.assign(o,clona(v)))}}}
module.exports={Banco};

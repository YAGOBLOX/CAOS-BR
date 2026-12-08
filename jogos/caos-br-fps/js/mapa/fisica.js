/* CAOS BR FPS · FÍSICA DO MAPA (grade CBM2 do ranqueado.bin). Só lógica, sem three.js (dá para testar no node).
   GRADE: células de 0,5 m; por célula a altura do chão (inclui pisos, degraus, rampas e decks alcançáveis) e 1 bit de bloqueio (paredes, troncos, pedras).
   Tudo em METROS. O corpo é um cilindro de raio RAIO; y = altura dos PÉS.
   - mover(): anda em passos curtos (≤ .1 m): nunca atravessa parede (9 sondas em volta do corpo); sobe degrau/rampa se a subida couber na inclinação (DECL);
     desliza na parede (testa X e Z separados). Descer é sempre livre.
   - gravidade: no chão o corpo gruda na altura do chão (sem quicar); se o chão some mais de DESCE de uma vez, cai com GRAV até pousar.
   - água: onde o fundo está abaixo de FUNDO_NADA o corpo NADA (pés em NIVEL_NADO, corpo deitado na superfície, mesma velocidade). Limite do mundo LIM (não cai no vazio, nada livre dentro dele).
   - camera(): quanto o recuo da câmera em 3ª pessoa pode andar antes de bater em parede/chão. */
(function(){
 const RAIO=.3,DECL=1.2,DESCE=.6,GRAV=22,LIM=316,FUNDO_NADA=-.9,NIVEL_NADO=-.3,SUBPASSO=.1;
 const SONDAS=[[0,0],[1,0],[-1,0],[0,1],[0,-1],[.7,.7],[.7,-.7],[-.7,.7],[-.7,-.7]];
 function ler(buf){
  const dv=new DataView(buf.buffer?buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength):buf);
  const mg=String.fromCharCode(dv.getUint8(0),dv.getUint8(1),dv.getUint8(2),dv.getUint8(3));
  if(mg!=='CBM2')throw new Error('ranqueado.bin: formato '+mg+' (esperado CBM2)');
  const x0=dv.getFloat32(4,true),z0=dv.getFloat32(8,true),N=dv.getUint16(12,true),o=14;
  const nb=Math.ceil(N*N/8),H=new Int16Array(dv.buffer.slice(o,o+N*N*2)),Bt=new Uint8Array(dv.buffer.slice(o+N*N*2,o+N*N*2+nb)),Tp=dv.byteLength>=o+N*N*2+nb+N*N?new Uint8Array(dv.buffer.slice(o+N*N*2+nb,o+N*N*2+nb+N*N)):null;   // Tp (v66): altura do bloqueio por célula (passos de 5 cm)
  const cl=(v,a,b)=>v<a?a:v>b?b:v,hh=(i,j)=>H[cl(j,0,N-1)*N+cl(i,0,N-1)]/50;
  const G={x0,z0,N,LIM,
   altura(x,z){const fx=(x-x0)*2-.5,fz=(z-z0)*2-.5,i=Math.floor(fx),j=Math.floor(fz),u=fx-i,v=fz-j;return(hh(i,j)*(1-u)+hh(i+1,j)*u)*(1-v)+(hh(i,j+1)*(1-u)+hh(i+1,j+1)*u)*v},
   bloq(x,z){const i=Math.floor((x-x0)*2),j=Math.floor((z-z0)*2);if(i<0||j<0||i>=N||j>=N)return true;const n=j*N+i;return(Bt[n>>3]>>(n&7))&1},   // bits little-endian (np.packbits bitorder='little')
   // altura (m, acima do chão) até onde o bloqueio da célula vai: tiro/câmera passam por cima de pedras e muretas baixas. 0 = não sei (usa o padrão do chamador)
   topo(x,z){if(!Tp)return 0;const i=Math.floor((x-x0)*2),j=Math.floor((z-z0)*2);return i<0||j<0||i>=N||j>=N?0:Tp[j*N+i]*.05},
   agua(x,z){return G.altura(x,z)<FUNDO_NADA}};
  return G;
 }
 function novo(G,x,z){return{x,z,y:Math.max(G.altura(x,z),G.altura(x,z)<FUNDO_NADA?NIVEL_NADO:-99),vy:0,chao:true,nada:false,queda:0}}
 function livre(G,c,nx,nz,d){
  if(Math.abs(nx)>LIM||Math.abs(nz)>LIM)return false;
  for(const q of SONDAS)if(G.bloq(nx+q[0]*RAIO,nz+q[1]*RAIO))return false;
  const h=G.altura(nx,nz);
  if(c.nada||h<FUNDO_NADA)return true;                 // água: sem parede de relevo
  if(!c.chao)return true;                              // no ar: só parede
  return h-c.y<=DECL*d+.04;                            // subida cabe na inclinação
 }
 function mover(G,c,vx,vz,dt){
  const dist=Math.hypot(vx,vz)*dt,n=Math.max(1,Math.ceil(dist/SUBPASSO));
  for(let k=0;k<n;k++){const dx=vx*dt/n,dz=vz*dt/n,d=Math.hypot(dx,dz);if(d<1e-9)break;
   const x0=c.x,z0=c.z;
   if(livre(G,c,c.x+dx,c.z+dz,d)){c.x+=dx;c.z+=dz}
   else if(Math.abs(dx)>1e-9&&livre(G,c,c.x+dx,c.z,Math.abs(dx))){c.x+=dx}
   else if(Math.abs(dz)>1e-9&&livre(G,c,c.x,c.z+dz,Math.abs(dz))){c.z+=dz}
   if(Math.hypot(c.x-x0,c.z-z0)<d*.5&&(Math.abs(dx)>4*Math.abs(dz)||Math.abs(dz)>4*Math.abs(dx)))centrar(G,c,dx,dz,d)}
  // se por algum motivo o corpo ficou preso dentro de um bloqueio, empurra para fora (nunca fica "dentro" da parede)
  if(G.bloq(c.x,c.z))desprender(G,c);
  vertical(G,c,dt);return c;
 }
 // (v68) ajuda de canto/porta: a grade de colisão tem células de 0,5 m e "engorda" as paredes (uma porta de 1,4 m vira um vão de 1,0 m, e o corpo de 0,6 m só passava com ±0,2 m de folga).
 // Se o passo reto bate numa parede mas um vão livre está a até DESVIO de lado, o corpo é empurrado de leve para o centro do vão (não mexe em quem anda de lado ou escorrega na parede).
 const DESVIO=.45,NUDGE=.06;
 function centrar(G,c,dx,dz,d){
  const px=-dz/d,pz=dx/d;let melhor=0;
  for(let o=.1;o<=DESVIO+1e-6;o+=.05)for(const sg of[1,-1]){
   const ox=px*sg*o,oz=pz*sg*o;
   if(livre(G,c,c.x+dx+ox,c.z+dz+oz,d)&&livre(G,c,c.x+ox,c.z+oz,o)){melhor=sg;o=9;break}}
  if(!melhor)return;
  const nx=c.x+px*melhor*NUDGE,nz=c.z+pz*melhor*NUDGE;
  if(livre(G,c,nx,nz,NUDGE)){c.x=nx;c.z=nz;if(livre(G,c,c.x+dx,c.z+dz,d)){c.x+=dx;c.z+=dz}}}
 function desprender(G,c){for(let r=.25;r<=3;r+=.25)for(let a=0;a<6.2832;a+=.5236){const x=c.x+Math.cos(a)*r,z=c.z+Math.sin(a)*r;
   if(!G.bloq(x,z)&&SONDAS.every(q=>!G.bloq(x+q[0]*RAIO,z+q[1]*RAIO))&&Math.abs(x)<LIM&&Math.abs(z)<LIM){c.x=x;c.z=z;return}}}
 function vertical(G,c,dt){
  const g=G.altura(c.x,c.z);
  if(g<FUNDO_NADA&&c.y<=.35){            // nadando: pés na linha d'água (sem quicar)
   c.nada=true;c.chao=false;c.vy=0;c.queda=0;c.y+=(NIVEL_NADO-c.y)*(1-Math.exp(-dt*9));return}
  c.nada=false;
  if(c.chao&&c.vy<=0){
   if(c.y-g<=DESCE){c.y=g;return}         // gruda no chão (degraus e rampas, sem quicar)
   c.chao=false;c.vy=0;c.queda=0}         // o chão sumiu: cai
  c.vy-=GRAV*dt;c.y+=c.vy*dt;c.queda=Math.max(c.queda,-c.vy);
  if(c.y<=g&&c.vy<=0){c.y=g;c.vy=0;c.chao=true;c.nada=false}
 }
 function pular(c,v){if(c.chao&&!c.nada){c.chao=false;c.vy=v||5.4}}
 // câmera em 3ª pessoa: devolve a distância (≤ dist) que dá para recuar na direção (dx,dy,dz) (unitária) a partir de (tx,ty,tz)
 function camera(G,tx,ty,tz,dx,dy,dz,dist){
  let s=.3;
  for(;s<=dist;s+=.2){const x=tx+dx*s,y=ty+dy*s,z=tz+dz*s,g=G.altura(x,z);
   if(G.bloq(x,z)&&y<g+(G.topo(x,z)||4)+.25)break;
   if(y<Math.max(g,g<FUNDO_NADA?0:-99)+.3)break}
  return Math.max(.5,Math.min(dist,s-.4));
 }
 const API={ler,novo,mover,pular,camera,RAIO,LIM,FUNDO_NADA,NIVEL_NADO};
 if(typeof CAOS!=='undefined')CAOS.fisica=API;
 if(typeof module!=='undefined')module.exports=API;
})();

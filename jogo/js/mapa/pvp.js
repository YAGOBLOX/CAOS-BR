/* CAOS BR FPS · REGRAS DE DISTÂNCIA (render e PvP). Mudou o alcance? Mude só aqui.
   - ALCANCE: nenhum tiro vale além de 150 m (jogador distante não é acertado "de longe").
   - VIS_JOGADOR: outros jogadores só são desenhados até 170 m (quem está mais longe some: não dá para mirar nele, e economiza GPU).
   - CHUNK/FOG: o relevo/mata é desenhado até 430 m e a névoa esconde o fim (o resto some de forma suave, sem "pop" feio).
   - ocultar(lista,cam): liga/desliga o desenho de cada jogador/alvo pela distância. Serve também para os jogadores do multiplayer que virão (mesh em `o.mesh`). */
(function(){
 const P={ALCANCE:150,VIS_JOGADOR:170,CHUNK:430,FOG_NEAR:110,FOG_FAR:410,
  alcance(w){return Math.min(P.ALCANCE,(w&&w.rg?w.rg*.2:120))},
  podeAcertar(d,w){return d<=P.alcance(w)},
  visivel(d){return d<=P.VIS_JOGADOR},
  ocultar(lista,cam){for(const o of lista){if(!o.mesh)continue;const d=Math.hypot(o.x-cam.x,o.y-cam.y,o.z-cam.z);o.mesh.visible=d<=P.VIS_JOGADOR}}};
 if(typeof CAOS!=='undefined')CAOS.pvp=P;
 if(typeof module!=='undefined')module.exports=P;
})();

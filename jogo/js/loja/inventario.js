/* CAOS BR FPS · MÁSCARAS GANHAS (v78): lista que vem do servidor (CAOS.conta.perfil.mascaras). Só leitura: o servidor entrega a máscara ao abrir a caixa (repetida não conta). (Carregar ANTES de cofre.js.) */
CAOS.mascaras={tem:id=>!!(CAOS.conta&&CAOS.conta.perfil&&CAOS.conta.perfil.mascaras.indexOf(id)>=0),lista:()=>CAOS.conta&&CAOS.conta.perfil?CAOS.conta.perfil.mascaras.slice():[]};

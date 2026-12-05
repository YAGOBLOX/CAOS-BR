/* CAOS BR · Cloud Functions (v2, região São Paulo). Cada função só repassa o token verificado pelo Firebase (request.auth) para logica.js.
   Parâmetro ADMIN_EMAILS (definido no deploy, NÃO fica no repositório): e-mails Google (separados por vírgula) que têm poderes de desenvolvedor. */
const {onCall,HttpsError}=require('firebase-functions/v2/https');
const {defineString}=require('firebase-functions/params');
const admin=require('firebase-admin');
const {criar,Erro}=require('./logica');

admin.initializeApp();
const ADMIN_EMAILS=defineString('ADMIN_EMAILS',{description:'E-mails Google do desenvolvedor (separados por vírgula)'});
const OPC={region:'southamerica-east1',maxInstances:10,enforceAppCheck:false};   // App Check: ligue quando configurado no console (ver LEIA-ME-SEGURANCA.md)
let L=null;const logica=()=>L||(L=criar(admin.firestore(),{admins:ADMIN_EMAILS.value().split(',')}));

function auth(req){const a=req.auth;if(!a)return null;const t=a.token||{};
 return{uid:a.uid,email:t.email,email_verified:t.email_verified,provider:t.firebase&&t.firebase.sign_in_provider}}
const NOMES=['entrar','configurarPerfil','abrirCaixa','historico','adminAjustar','buscar','pedirAmizade','responderPedido','removerAmigo','convidarGrupo','cancelarConvite','responderConvite','sairGrupo','social','missoes','missaoInicio','missaoTempo','missaoPartida','resgatarMissao'];
for(const n of NOMES){
 exports[n]=onCall(OPC,async req=>{
  try{return await logica()[n](auth(req),req.data)}
  catch(e){if(e instanceof Erro)throw new HttpsError(e.codigo,e.message);console.error(n,e);throw new HttpsError('internal','Erro no servidor.')}
 });
}

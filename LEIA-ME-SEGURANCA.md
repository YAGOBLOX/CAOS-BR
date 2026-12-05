> **ATENÇÃO (v79): o servidor descrito aqui está DESLIGADO.** O jogo voltou a salvar no aparelho (sem login). Este guia só vale se um dia o servidor for religado (commit d847ed4 + `servidor-firebase/cliente/`).

# CAOS BR — contas, segurança e como publicar o servidor (v78)

## Como funciona
- O jogo **não guarda mais** moedas, diamantes, máscaras, ID nem missões no aparelho. Tudo fica no **Firestore** (projeto Firebase `caos-br`) e só é alterado por **Cloud Functions** (`functions/`), que validam o login Google (token verificado) a cada chamada.
- `firestore.rules`: o navegador só pode LER o próprio perfil (`jogadores/{uid}`); **nenhuma escrita** é permitida. Todo o resto é negado.
- Cada conta tem um ID de 9 dígitos (`000000001`, ...) gerado por contador no servidor; o nome de jogador é escolhido uma vez e é único.
- Administrador = e-mail Google **verificado** listado no parâmetro `ADMIN_EMAILS` (definido no deploy, fora do repositório). Nenhum código do navegador concede poder de admin.
- Amigos, pedidos, grupos (máx. 4 contando o líder) e missões: tudo validado no servidor. Entrar junto no mapa NÃO existe (de propósito).

## O QUE VOCÊ PRECISA FAZER (nada disso foi publicado por mim: não tenho acesso ao seu Firebase)
1. Console Firebase → **Authentication**: ativar o provedor **Google**; em *Domínios autorizados* incluir `yagoblox.github.io`.
2. **Firestore Database**: criar o banco (modo produção) na região `southamerica-east1`.
3. Passar o projeto para o plano **Blaze** (Cloud Functions exige).
4. No seu computador: `npm i -g firebase-tools`, `firebase login`, depois na pasta do projeto:
   `cd functions && npm install && cd ..` e `firebase deploy --only firestore:rules,firestore:indexes,functions`
   (na primeira vez ele pergunta o valor de `ADMIN_EMAILS`: coloque o e-mail Google do desenvolvedor — presumi `yagoemidio79@gmail.com` pelo autor do git; **confirme**).
5. Ative **verificação em duas etapas** na conta Google do admin (quem entra nela vira admin).
6. Recomendado depois: **App Check** (reCAPTCHA) e alerta de orçamento no Google Cloud.
7. Teste: entrar pelo site com o Google, criar o jogador, abrir uma caixa.

## Conta do desenvolvedor (ID 1)
- O ID `000000001` é reservado: só o e-mail Google verificado em `ADMIN_EMAILS` consegue pegá-lo, e só essa conta começa com 1 bilhão de moedas e 1 bilhão de diamantes. Qualquer outra conta começa com ID a partir de 2 e com 0 moedas / 0 diamantes.
- Vale para contas NOVAS: se a sua conta já tinha sido criada antes desta versão, apague o documento dela em `jogadores/` (e `ids/`, `contadores/`) no console do Firestore antes de entrar de novo.
- Depois de mudar o código, publique de novo: `firebase deploy --only functions`.
- Se o jogo mostrar "Erro no servidor": veja a causa real com `firebase functions:log` (causas comuns: Firestore não criado, plano Blaze não ativado, ADMIN_EMAILS não definido no deploy).

## Vulnerabilidades encontradas (antes) e correções
| Problema | Situação |
|---|---|
| Moedas/diamantes/máscaras/missões em `localStorage` (editáveis no Chrome) | Corrigido: saldo/itens só no servidor; o navegador só exibe. Dados locais antigos são apagados. |
| Sem banco/regras no repositório | Criados `firestore.rules` (leitura só do próprio perfil, escrita negada) e funções |
| Sorteio das caixas no navegador | Movido para o servidor (`crypto.randomInt`) |
| `window.CAOS_BR_USER` falsificável | Irrelevante agora: o servidor usa só o token verificado |
| Nome/ID/e-mail sem dono | ID e nome únicos por transação; e-mail só visível ao próprio dono e ao servidor |
| Admin | Verificado no servidor por e-mail Google verificado |
## Limites honestos
- Nada disto foi executado contra o Firebase real (sem acesso/rede aqui): a lógica foi testada com um Firestore falso (`node functions/testes/servidor.test.js`) e a interface com o servidor simulado. Faça o teste real após o deploy.
- Eliminações/dano das missões ainda são informados pelo jogo (com tetos calculados pelo relógio do servidor) até a partida ser autoritativa no servidor; hoje nem existem alvos.
- O contador de IDs é um único documento: com muitas criações simultâneas pode haver tentativas repetidas (o cliente repete sozinho).
- Máscaras ganhas localmente antes da v78 e moedas/diamantes antigos foram zerados (o admin pode devolver pelo Perfil).

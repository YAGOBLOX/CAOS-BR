# YAGOBLOX / CAOS-BR — o SITE (leia isto primeiro)

> Vale para qualquer IA ou pessoa (Claude, ChatGPT, Codex, Cursor, Gemini...). Idioma de tudo (textos, comentários, commits): **português do Brasil**. Dono: Yago Emídio (YAGOBLOX).

## O que é este repositório
Um **site** (GitHub Pages: https://yagoblox.github.io/CAOS-BR/) que serve de vitrine para os **jogos** do dono. HTML/CSS/JS puro, sem build e sem npm. Cada jogo mora na SUA PRÓPRIA pasta dentro de `jogos/`.

```
index.html        vitrine do site (cartão de cada jogo + tela cheia do jogo em iframe)
scripts.html      página de scripts
favicon.png, caos-br-site.jpg, robots.txt, sitemap.xml   arquivos do SITE
jogos/            UMA PASTA POR JOGO (cada uma é independente das outras)
  caos-br-fps/    jogo nº 1 — FINALIZADO (manual próprio em jogos/caos-br-fps/CLAUDE.md)
  pipa-combate/   jogo nº 2 — EM DESENVOLVIMENTO (manual próprio em jogos/pipa-combate/CLAUDE.md)
```

## LISTA DE JOGOS (atualize ao criar/fechar um jogo)
| Jogo | Pasta | Status | Observação |
|---|---|---|---|
| CAOS BR FPS | `jogos/caos-br-fps/` | **FINALIZADO (v91, 08/12/2026)** | Não mexer. Só reabrir se o dono disser explicitamente "volte ao CAOS BR". |
| PIPA COMBATE | `jogos/pipa-combate/` | **EM DESENVOLVIMENTO** (início 09/12/2026) | Jogo de pipa em 1ª pessoa com potes de linha e física de corte. Manual em `jogos/pipa-combate/CLAUDE.md`. |

## REGRA DE OURO: qual jogo é este pedido?
- **O CAOS BR FPS está ENCERRADO.** Se o dono pedir "um jogo novo", "outro jogo", "bora fazer o próximo" ou qualquer coisa que não cite o CAOS BR, o pedido é para um **NOVO JOGO**: crie `jogos/<nome-do-jogo>/` e trabalhe SÓ lá. **Não edite `jogos/caos-br-fps/`** (nem para "aproveitar" código: se precisar de algo dele, COPIE para a pasta nova).
- Na dúvida sobre qual jogo o dono quer, pergunte em uma linha antes de mexer.
- Só leia o manual longo do CAOS BR (`jogos/caos-br-fps/CLAUDE.md`) se for realmente mexer nele. Ele descreve o motor DAQUELE jogo; não vale para os outros.

## Como criar um NOVO JOGO
1. Crie a pasta `jogos/<id-do-jogo>/` (minúsculas, sem acento, com hífen) com seu próprio `index.html` (a página do jogo) e suas pastas (`js/`, `css/`, `img/`...). Caminhos RELATIVOS dentro da pasta, para ela poder ser movida.
2. Crie `jogos/<id-do-jogo>/CLAUDE.md` (manual do jogo: o que é, estrutura, regras, status `EM DESENVOLVIMENTO`) e use esse arquivo como diário, como foi feito no CAOS BR.
3. Acrescente um cartão em `index.html` (seção `#jogos`) com capa em `jogos/<id>/capa.png` e abra o jogo no mesmo esquema do CAOS BR: botão JOGAR cria um `<iframe src="jogos/<id>/index.html?v=N">` em tela cheia; VOLTAR **remove** o iframe (não esconde). O jogo só é carregado ao clicar em JOGAR.
4. Registre o jogo na tabela acima e, no `sitemap.xml`, só se ele tiver página própria.
5. Ao terminar um jogo: marque `FINALIZADO` (data e versão) na tabela e no topo do manual dele.

## Regras do SITE (valem para todos os jogos)
- O botão VOLTAR do site (barra superior sobre o jogo) deve ser pequeno (fonte ~10–11 px, padding ~3–5 px), sem cobrir o HUD do jogo.
- O iframe do jogo ocupa 100% da área disponível (`position:absolute; inset:0`, sem margens/bordas).
- Não adicione bibliotecas por CDN sem necessidade, nem build/npm. Tudo é arquivo estático.
- O site NÃO tem login, e-mail ou Firebase (foram removidos de propósito). Não recrie sem o dono pedir.
- **Cache:** ao atualizar um jogo, mude o `?v=` do jogo em `GAMES` (var no script do `index.html` da raiz; `openGame('caos')`/`openGame('pipa')`) e o `?v=` dos arquivos desse jogo (o CAOS BR também usa `ver` em `jogos/caos-br-fps/js/carregamento/manifesto.js`).
- Testar em computador (1280×720), celular em pé (390×780) e deitado (780×390): clicar JOGAR abre o jogo preenchendo a tela, VOLTAR remove o iframe (`document.querySelector('iframe')` = `null`).

## Fluxo de publicação (regra do dono)
- **Padrão:** o dono pede → a IA testa, faz commit e publica em `main` (GitHub Pages).
- **Só se o dono disser** "quero ver primeiro" / "me dá uma prévia" / "quero testar antes de publicar": NÃO publicar em `main`. Trabalhar no branch `previa` e entregar a versão jogável como **Artifact privado** (limite de 16 MB por arquivo; avisar com honestidade se não couber ou não rodar). Aprovou → aplicar em `main`; pediu ajustes → continuar no `previa`; reprovou → descartar.
- Commits: mensagens curtas em português, no imperativo (ex.: "Corrige tela esticada no celular").

## Observação sobre o histórico
Até 08/12/2026 o CAOS BR FPS ficava em `jogo/` na raiz e a capa era `caos-br-fps.png` na raiz; tudo foi movido para `jogos/caos-br-fps/` sem mudar código (só caminhos). Commits antigos ainda mostram os caminhos antigos.

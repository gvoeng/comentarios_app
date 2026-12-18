---
name: "comentarios-na-tela"
description: "Liga o app de comentários na tela (clique, lápis, voz, imagens coladas) num sistema web, SPA ou protótipo do Claude Design e trata a lista de ajustes: ler cada comentário, ajustar a tela, marcar Ajustado um por um, nunca Resolvido. Use para revisão de telas, feedback visual de UI, anotações em página, QA de interface, ajustes pedidos pelo cliente. EN: on-screen visual feedback / UI review comments / page annotation widget that an AI agent reads and fixes."
---

# Comentários na tela

O app é um script único, `comentarios.js` (v2), com manual no `LEIA-ME.md`. Fonte oficial: este repositório.
Cada sistema que usa o app guarda uma cópia do script (ex.: `static/js/comentarios.js`, incluído na página base).

Leia o LEIA-ME antes de mudar o app. Mude sempre a versão única e copie para onde ela é usada (sistemas, páginas de revisão). Suba a versão no cabeçalho e no Histórico do LEIA-ME.

## Regras que não mudam
- Usuários só apontam. Só o gestor marca Resolvido ou Reabre. A IA nunca marca Resolvido e nunca apaga.
- A IA ajusta e marca **Ajustado: confira** com resposta curta, **um por um, à medida que resolve**, para ele acompanhar.
- Resposta final ao gestor: curta, só "#N ajustados. Ctrl+F5." (ou o link).
- O gatilho para a IA é o botão **Iniciar ajustes**: na página de revisão do Design ele faz `comments.sendToClaude` (um comentário enviado ao Claude no artifact), que acorda a conversa que publicou a página por último — por isso a conversa responsável deve ser a última a publicar a revisão. Chega como evento "comment" do artifact: leia o banco e trate os "em ajuste" na hora. Reserva: `fire_trigger` do `destino.gatilho`. Num sistema com servidor, a conversa busca pela verificação agendada ou quando pedido. Sempre grave a hora da leitura.

## Ligar num sistema web com servidor
1. Backend com a API do LEIA-ME (ex.: um app Django).
2. Na página base: `window.COMENTARIOS = { armazem: "servidor", api: "/revisao/comentarios/", destino: { projeto, conversa, link } }` e `<script src=".../comentarios.js" defer>`.

## Ligar num protótipo do Design (canvas)
O canvas não grava nada de script. Cria-se uma página de revisão ao lado.
1. `read_file` do canvas com `paths`: `project/canvas.json`, todos os `project/*.dc.html`, `project/ds/**`, e `artifact-type/dc-runtime.js` (vira `telas/support.js`). Monte `<pasta>/project/` com eles.
2. `DESTINO_PROJETO=... DESTINO_CONVERSA=... DESTINO_LINK=https://... python3 pagina-revisao/montar.py <pasta> <saida> "<Título>" <url do canvas> <dc-runtime.js>` (o `comentarios.js` deve estar na pasta acima de `pagina-revisao/`).
3. Copie `<saida>` para fora de /tmp e `publish_files` (title "Revisão · <Título>", icon comment). Depois `declare_capabilities` com `{db:{}, user:{}, assets:{}, dictation:{}, ui:{claims:"all"}, comments:{}, mcp:{servers:[{server:"Claude Code Remote", tools:["fire_trigger"]}]}}`.
   Para o aviso automático: crie (ou use) uma tarefa agendada ligada à conversa responsável (create_trigger com a sessão persistente) e grave o id em `revisao.json` → `destino.gatilho` (ou `config/destino.gatilho` no banco).
4. Depois de mudar o canvas: refaça 1 e 2 e republique só `telas/*.dc.html`, `revisao.json` e `comentarios.js` (mode patch). Os comentários ficam.
5. Anote a página na memória do projeto.

## Tratar comentários
### Sistema com servidor
- Listar e marcar: pela API ou por um comando do backend (`acao: "ajustado"`, `comentario: "<resposta>"`).
### Página de revisão (Design)
- Acordada por "Pedido de ajustes" (Iniciar ajustes): trate na hora, sem perguntar.
- Ler: `db_query` slug da página, collection `comentarios`, where `situacao` in ["pendente","em ajuste"]. Campos: `n`, `tela` (arquivo .dc.html), `seletor`, `texto_do_elemento`, `comentario`, `desenho`, `imagens`, `historico`.
- Registrar a leitura: `db_write` merge em `config/destino` com `{lida_em: "<ISO agora>"}` (crie com projeto/conversa/link se não existir).
- Pedidos do botão Iniciar ajustes: collection `pedidos` (`atendido:false`).
- Ajustar no canvas, remontar e republicar a página de revisão, e para cada comentário: `db_write` update em `comentarios/<0001>` com `{situacao:"ajustado", resposta:"<curta>", historico:[...anterior, {hora:"dd/mm hh:mm", quem:"Claude", texto:"Ajustado: ..."}]}` e `ifVersion`.
- No fim, marque o pedido `atendido:true`.

## Trocar o responsável
O gestor clica Trocar no topo do painel (Design) ou muda `destino` na página base (sistema com servidor). Quem assume deve ter sua tarefa agendada (o `trig_…` vai no campo Aviso automático do Trocar), passar a fazer a verificação e registrar `lida_em`.

## Limites conhecidos
- Nas páginas do Claude, alert/confirm/prompt e o microfone do navegador são bloqueados: o app usa diálogos próprios e o ditado do Claude (`dictation`).
- Um MCP de caixa de entrada única ainda não existe (futuro).
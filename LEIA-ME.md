# Comentários na tela — manual técnico (v2.4.0)

Ferramenta para apontar ajustes direto na tela: botão laranja **Comentar** (clique num ponto),
**Lápis** (circular uma área), **🎤 Falar** (ditado), **Ctrl+V** (colar imagem), lista numerada com
situação de cada comentário e histórico. Usuários só apontam; **só o gestor marca Resolvido**.

Situações: Pendente → (gestor clica ▶ Iniciar ajustes) → Em ajuste → (a IA ajusta) → Ajustado: confira →
(gestor confere) → Resolvido, ou Reabrir. Cancelar não apaga: tudo fica no histórico.

## O que é cada coisa

| Peça | O que é | Onde |
|---|---|---|
| `comentarios.js` | O app em si: um script único, sem dependências. Uma versão para todos os usos. | raiz deste repositório |
| Armazém | Onde os comentários ficam gravados. Escolhido na configuração. | dentro do `comentarios.js` |
| `pagina-revisao/` | Página que mostra as telas de um canvas do Design com o app ligado (usada no Design). | esta pasta |
| Skill `comentarios-na-tela` | Manual para a IA: ligar o app, ler, ajustar, marcar Ajustado. | skills do Claude |
| MCP (futuro) | Caixa de entrada única para qualquer IA ler e responder comentários de vários sistemas. | ainda não feito |

Não é plugin: plugin muda a interface do Claude, não as suas páginas.

## Como incluir (uma linha)

```html
<script>window.COMENTARIOS = { armazem: "servidor", api: "/revisao/comentarios/",
  destino: { projeto: "Meu projeto", conversa: "Ajustes de tela", link: "https://claude.ai/..." } };</script>
<script src="/static/js/comentarios.js" defer></script>
```

Configuração (`window.COMENTARIOS`, opcional):
- `armazem`: `"servidor"` (sistema com backend), `"pagina"` (página de revisão do Design) ou `"auto"` (padrão: `pagina` se a página de cima oferecer `cmrApi`, senão `servidor`).
- `api`: endereço da API no modo servidor (padrão `/revisao/comentarios/`).
- `destino`: quem é o responsável pelos ajustes (ver abaixo).
- `prefixo`: prefixo da lista (ex.: `POR` num sistema, `FIN` numa revisão). Mesmo app, listas separadas: cada lugar tem sua numeração (POR-12, FIN-12). Na página de revisão vem de `revisao.json` (variável `PREFIXO` do montar.py).
- `sufixoTitulo`: final do título da aba que deve sumir ao agrupar a lista (ex.: `" · Meu Sistema"`).
- `chaveEstado`: chave do localStorage para lembrar painel, filtros e lado (padrão `cmr`).

## Os usos

### 1. Sistema web com servidor
- Armazém `servidor`. O backend é seu: qualquer linguagem serve, desde que siga o contrato abaixo. (Referência: um app Django com os modelos `ComentarioTela`, `ImagemComentario`, `PedidoAjuste` e views em `/revisao/comentarios/`.)
- Contrato da API: `GET api` → `{itens:[...], gestor:bool}`; `POST api` JSON `{acao, ...}` com `acao` = `novo` | `iniciar` | `editar` | `cancelar` | `resolver` | `reabrir` | `ajustado` (este só para quem ajusta); `POST api/<id>/imagens/` FormData `imagem`. CSRF no cabeçalho `X-CSRFToken` (lido de `hx-headers` do body ou do cookie `csrftoken`).
- Ditado: reconhecimento de voz do próprio Chrome/Edge (pt-BR).
- Quem ajusta: pela própria API (`acao: "ajustado"`) ou por um comando do seu backend.

### 2. Protótipo no Design (canvas do Claude)
O canvas do Design não deixa scripts gravarem nada. Por isso cada canvas ganha uma **página de revisão**
("Revisão · <nome>"): mostra as mesmas telas do canvas, funcionando, com o app ligado. Os comentários ficam
no banco da própria página (capacidade `db` do artifact), sem servidor.
- Montar: `pagina-revisao/montar.py` (passo a passo no skill). Capacidades da página: `db`, `user`, `assets`, `dictation`, `ui`.
- Ditado: o ditado do Claude (o microfone do navegador é bloqueado nas páginas do Claude). Na primeira vez o Claude pede permissão.
- Depois de mudar o canvas, montar e republicar a página de revisão: os comentários continuam.

### 3. Qualquer página HTML solta (artifact do Claude)
Igual ao uso 2, sem o canvas: a página expõe `window.cmrApi` (ver `pagina-revisao/index.html`) e inclui o script.

## Para onde vão os comentários (responsável)

O topo do painel mostra **Responsável pelos ajustes: <projeto> · <conversa>**, com link "abrir" e a
**última leitura** feita por essa conversa.

- **Iniciar ajustes chama a IA na hora** (Design): o botão posta um comentário "enviado ao Claude" no próprio
  artifact (capability `comments`, `sendToClaude`), o que acorda a conversa ligada ao artifact (a que o publicou
  por último). A conversa ajusta os "em ajuste" e marca cada um. O painel mostra "IA avisada há X min" ou o motivo.
  Na 1ª vez o Claude pede para permitir comentar pela página: permita. Reserva: `destino.gatilho` (trig_…) via
  Claude Code Remote `fire_trigger` — hoje o Claude recusa disparar pela página uma tarefa ligada a outra conversa.
- Sem aviso automático (ou num sistema que roda local), a conversa responsável **busca** os comentários
  pela verificação agendada ou quando você pede ("trate os comentários da revisão").
- Ao ler, a conversa grava a hora da leitura (`lida_em`), e o painel mostra "Última leitura: há X min".
  Se ficar muito tempo sem leitura, é sinal de que ninguém está olhando.
- **Trocar o responsável**: o gestor clica **Trocar** no topo do painel e informa projeto, conversa, link e o aviso automático (id `trig_…` da tarefa agendada da conversa nova).
  Isso só muda quem está escrito como responsável. Depois, avise a conversa nova (ou o coordenador do projeto)
  para assumir a verificação. Os pendentes ficam para quem for o responsável.
- Num sistema com servidor, o responsável vem de `window.COMENTARIOS.destino` na página base (trocar ali).
- Cada comentário guarda o responsável da hora em que foi criado (campo `destino`, só no Design).

## Regras de quem ajusta (IA)
- Ajusta e marca **Ajustado: confira** com uma resposta curta, **um por um**, à medida que resolve.
- Nunca marca **Resolvido** (só o gestor). Nunca apaga.
- No Design: ajusta no canvas, remonta e republica a página de revisão, depois marca.

## Captura automática do lápis

Ao soltar o lápis, confira a miniatura da página com o traçado. Clique para ampliar ou use **×** para retirar. **Salvar** envia o comentário e os anexos pelo mesmo caminho das imagens coladas. **Cancelar** descarta a captura. O comentário por clique continua sem captura automática.

A imagem inclui o conteúdo visível da página, que pode conter dados pessoais. Revise antes de salvar. Outras abas, a área de trabalho e o painel de comentários ficam fora da foto. A captura é uma reprodução local em PNG de até 1920 × 1440. Os campos de senha e o conteúdo de iframes ficam cobertos. Imagens externas, fontes, animações e certos conteúdos gráficos podem aparecer diferentes. Se a captura falhar, mantenha o desenho e cole um print com **Ctrl+V** se quiser.

- Para desativar, defina `capturaLapis: false` em `window.COMENTARIOS`. Prefira desativar em páginas com informações sensíveis.
- Use `data-cmr-privado` para cobrir uma região da imagem ou `data-cmr-ignorar` para omiti-la do layout capturado. Esses controles se aplicam à imagem. Confira separadamente os campos de texto do comentário.
- Se a página usa WebGL, forneça `antesDaCaptura()` para redesenhar o quadro de forma síncrona antes da leitura dos canvas.
- Com a variável `CHROME` e playwright-core instalados, execute `node testes/captura.cjs` e `node testes/navegacao.cjs`.

## Histórico
- 2.4.0 — Captura automática do lápis, com prévia removível e aviso em caso de falha. Mantém o desenho e o contrato de anexos existente.
- 2.2.0 (11/12/2026): Iniciar ajustes avisa a IA na hora (comentário enviado ao Claude; reserva fire_trigger); painel mostra "IA avisada".
- 2.1.0 (11/12/2026): prefixo por lista (POR-, FIN-).
- 2.0.0 (11/12/2026): versão única para sistemas com servidor e Design; armazéns `servidor` e `pagina`; ditado do Claude no Design;
  diálogos próprios (sem alert/confirm/prompt); faixa do responsável com última leitura e Trocar.
- 1.x (05–10/12/2026): versão só para sistema com servidor (ditado, imagens coladas).

## Retorno ao ponto em páginas dinâmicas · 2.3.0

Para verificar a compatibilidade localmente, use Node.js com `playwright-core` disponível e defina a variável `CHROME` com o caminho do executável do Chrome ou Chromium. Rode `node testes/navegacao.cjs` na raiz. O teste usa dados fictícios e intercepta a rede. Ele cobre a navegação antiga por tela, o retorno com rota, erro, cancelamento e a URL do modo servidor.

O modo página aceita três funções opcionais em `cmrApi`. As integrações que usam `abrirTela(tela, id)` continuam com o comportamento anterior. O modo servidor mantém a navegação por URL.

- `rotaAtual()` devolve dados serializáveis para localizar a vista, elemento e painel. Guarde o campo `rota` com o item no armazenamento da página. Evite incluir tokens e outros dados privados.
- `mesmaRota(rota)` indica se a tela atual corresponde à rota do ponto quando várias vistas usam o mesmo título.
- `abrirComentario(item)` recebe o comentário completo ao clicar no cartão ou em **Ir para a tela**. Valide os identificadores no aplicativo e preserve edições em curso. Para dados antigos use o campo `tela` quando a rota faltar. A função pode devolver uma Promise. A partir da versão 2.3.1, o ponto recebe destaque e o painel permanece aberto com o filtro e a rolagem da lista. O botão de fechar e os atalhos continuam disponíveis. Devolva `false` para cancelar ou lance um erro com orientação para manter a lista aberta. Uma página com esse recurso também recebe os cliques na própria tela.

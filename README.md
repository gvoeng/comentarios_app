<div align="center">

# 💬 Comentários na tela

### Revise telas 10x mais rápido. Aponte, fale e deixe a IA ajustar.

**Clique no ponto exato da tela, diga o que quer mudar e siga em frente.**
**O Claude (ou qualquer IA) recebe a lista, ajusta e devolve cada item para você conferir.**

`1 arquivo JavaScript` · `zero dependências` · `1 linha para ligar` · `licença MIT`

</div>

---

## 🚀 Programe e ajuste telas 10x mais rápido

Você conhece esse ciclo: tira print, recorta, desenha uma seta, escreve um parágrafo explicando
*"aquele botão ali embaixo, do lado do outro, sabe?"*, manda no chat, espera, abre de novo, procura o que mudou…

**Acabou.**

Com o **Comentários na tela**, a revisão acontece **dentro do próprio sistema**:

1. 🟠 **Clique** no botão, no campo ou no texto que precisa mudar. Ou ✏️ **circule** uma área inteira.
2. 🎤 **Fale** o que quer ("deixa esse total em negrito e alinha à direita"). Ou digite. Ou 🖼️ cole uma imagem.
3. ▶️ Clique **Iniciar ajustes**. A IA é avisada na hora.
4. 🤖 A IA vê **o elemento exato**, o desenho e as imagens, ajusta e marca cada item como **Ajustado: confira**.
5. ✅ Você confere na tela e marca **Resolvido**. Ou **Reabrir**, se não ficou bom.

Você revisa 20 telas no tempo em que antes explicava 2. Sem trocar de janela, sem perder o fio, sem ambiguidade.

## ⚡ Antes e depois

| 😩 Sem o app | 😎 Com o app |
|---|---|
| Print, recorte, seta, mensagem comprida | Um clique e uma frase falada |
| "Qual tela era mesmo? Qual botão?" | O comentário fica preso no elemento; **Ir para a tela** leva direto a ele |
| Ajustes espalhados em conversas e e-mails | Uma lista numerada (`APP-12`) com situação e histórico |
| A IA chuta onde mexer | A IA recebe seletor, texto do elemento, posição, desenho e imagens |
| "Já fizeram aquele ajuste?" | Cada item volta com uma resposta curta: **Ajustado: confira** |
| Alguém dá como "resolvido" sem você ver | **Só o gestor marca Resolvido.** Nada é apagado |

## 🎯 Para quem é

- 👩‍💻 **Quem programa com IA** (Claude Code, Cursor, Codex, Copilot): pare de descrever telas em texto. Aponte.
- 🎨 **Quem prototipa** no Claude Design: revise o protótipo clicando nele, antes de escrever uma linha de código.
- 🧪 **QA e testes de aceitação**: testadores apontam, o gestor aprova, a IA corrige.
- 🤝 **Clientes e usuários**: eles só apontam o que querem; você decide o que vira ajuste.
- 🧑‍💼 **Gestores**: acompanhe item por item, com histórico, sem precisar ler código.

## ✨ Tudo o que ele faz

- 🟠 **Comentar com um clique**: guarda o elemento, o texto dele e a posição exata.
- ✏️ **Lápis**: circule uma área quando o ajuste é maior que um botão.
- 🎤 **Ditado em português**: fale enquanto olha a tela (Chrome/Edge ou ditado do Claude).
- 🖼️ **Ctrl+V**: cole prints e referências direto no comentário.
- 📍 **Pinos na tela** e **lista numerada** com filtros: abertos, todos, esta tela ou todas.
- 🔁 **Situações claras**: Pendente → Em ajuste → Ajustado: confira → Resolvido.
- 🤖 **Iniciar ajustes**: um botão acorda a IA responsável.
- 👤 **Responsável visível**: mostra quem cuida dos ajustes e quando leu a lista pela última vez.
- 🧭 **Funciona em SPAs**: volta para a vista, o painel e o elemento exatos do comentário.
- 🔒 **Papéis**: usuários só apontam; o gestor inicia, aprova, reabre e resolve.

## 🔄 O fluxo

```
Pendente ──▶ Em ajuste ──▶ Ajustado: confira ──▶ Resolvido
(você aponta)  (Iniciar ajustes)   (a IA ajustou)        (só o gestor)
                                        │
                                        └── não ficou bom? Reabrir
```

## 🏁 Comece em 1 minuto

### Num sistema web (qualquer backend)

```html
<script>
  window.COMENTARIOS = {
    armazem: "servidor",
    api: "/revisao/comentarios/",
    prefixo: "APP"                      // a lista fica APP-1, APP-2…
  };
</script>
<script src="/static/js/comentarios.js" defer></script>
```

O backend precisa de três rotas simples (listar, gravar ação, receber imagens). Contrato completo no
[manual técnico](LEIA-ME.md#1-sistema-web-com-servidor). Não sabe por onde começar? Peça à sua IA:
*"instale o comentarios_app neste projeto seguindo o AGENTS.md"*.

### Num protótipo do Claude Design

Sem servidor nenhum. A pasta [`pagina-revisao/`](pagina-revisao) monta uma página "Revisão · <nome>" com as
telas do canvas funcionando e o app ligado. Os comentários ficam no banco da própria página.

## 🤖 Feito para trabalhar com IA

### Instale a skill no seu agente

```bash
npx skills add gvoeng/comentarios_app
```

A skill [`comentarios-na-tela`](skills/comentarios-na-tela/SKILL.md) ensina a IA a ligar o app, ler a lista,
ajustar e marcar cada item, sempre deixando a palavra final com você. Funciona com Claude Code e com os
agentes que leem skills no formato `SKILL.md`.

### Outras IAs

- [`AGENTS.md`](AGENTS.md): guia curto para Codex, Cursor, Copilot, Gemini e afins.
- [`llms.txt`](llms.txt): mapa do repositório para modelos de linguagem.

### As regras que a IA segue

- Ajusta e marca **Ajustado: confira** com uma resposta curta, **um por um**, para você acompanhar ao vivo.
- **Nunca** marca Resolvido. **Nunca** apaga. Quem decide é você.

## 📁 O que tem aqui

| Arquivo | Para quê |
|---|---|
| [`comentarios.js`](comentarios.js) | O app inteiro, em um arquivo |
| [`LEIA-ME.md`](LEIA-ME.md) | Manual técnico: configuração, API, modos de uso, versões |
| [`skills/comentarios-na-tela/`](skills/comentarios-na-tela/SKILL.md) | Skill para agentes de IA |
| [`AGENTS.md`](AGENTS.md) · [`llms.txt`](llms.txt) | Guias para outras IAs |
| [`pagina-revisao/`](pagina-revisao) | Página de revisão para protótipos do Claude Design |
| [`testes/`](testes) | Teste automatizado de navegação (Playwright) |

## 🧩 Compatibilidade

- Chrome, Edge e navegadores modernos. Ditado nativo no Chrome/Edge (pt-BR).
- Páginas comuns, SPAs (com retorno à vista exata) e páginas do Claude (diálogos próprios, sem `alert`/`confirm`).

---

## 🇬🇧 In English

**On-screen review comments that your AI coding agent can act on. Review UI 10x faster.**

Click any element (or draw around an area), speak or type what should change, paste reference images.
Each comment becomes a numbered task pinned to the exact element. Press **Iniciar ajustes** ("start fixes")
and your AI agent (Claude Code, Cursor, Codex…) gets the selector, element text, position, drawing and images,
fixes the screen and marks each item **"Ajustado: confira"** (fixed, please check). Only the human manager can
mark it **Resolved**.

- Single dependency-free JS file, one line to install, any backend (small HTTP API) or Claude Design prototypes.
- Agent skill: `npx skills add gvoeng/comentarios_app`. Agent guide: [`AGENTS.md`](AGENTS.md).
- UI and docs are in Portuguese.

*Keywords: visual feedback, UI review, screen annotation, website comments widget, design review, QA,
bug reporting, AI agent, Claude Code, vibe coding, feedback tool, comentários em tela, revisão de telas.*

---

<div align="center">

**Aponte. Fale. Confira.** Revisar telas nunca foi tão rápido.

Licença [MIT](LICENSE). Se o app te poupou tempo, deixe uma ⭐.

</div>

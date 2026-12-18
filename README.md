# 💬 Comentários na tela

**Aponte o ajuste direto na tela. A IA ajusta. Você confere.**

Chega de print, seta no Paint e mensagem comprida explicando "aquele botão lá embaixo, do lado do outro".
Com o **Comentários na tela** você clica no ponto exato do sistema (ou circula a área com o lápis), fala ou
digita o que quer, e pronto: o comentário fica preso naquele elemento, numerado, com histórico e situação.
Quem ajusta (uma pessoa ou uma IA como o Claude) recebe a lista e devolve cada item como **"Ajustado: confira"**.

Um único arquivo JavaScript. Sem dependências. Uma linha para ligar.

> 🇬🇧 *On-screen review comments for any web app or Claude Design prototype: click or draw on the screen,
> speak or type, paste images. A numbered list tracks each comment from Pending to Resolved. One dependency-free
> script, one line to install. Docs are in Portuguese.*

---

## ✨ Por que é prático

| Antes | Com o app |
|---|---|
| Print, recorte, seta, mensagem no chat | Clique no ponto e fale |
| "Qual tela era mesmo?" | O comentário guarda a tela e o elemento; **Ir para a tela** leva até ele |
| Lista de ajustes perdida em conversas | Lista numerada (`#12` ou `POR-12`) com situação e histórico |
| Não sabe o que já foi feito | Cada item volta como **Ajustado: confira** com uma resposta curta |
| Alguém "resolve" sem você ver | **Só o gestor marca Resolvido**. Ninguém apaga nada |

## 🎯 O que ele faz

- 🟠 **Botão laranja Comentar**: clique em qualquer ponto da tela; o app guarda o elemento, o texto dele e a posição.
- ✏️ **Lápis**: circule uma área inteira quando o ajuste não é de um botão só.
- 🎤 **Falar**: ditado em português (navegador ou ditado do Claude). Fale enquanto olha a tela.
- 🖼️ **Ctrl+V**: cole imagens de referência no comentário.
- 📋 **Lista numerada** com filtros (abertos, todos, esta tela ou todas) e pinos sobre a tela.
- 🔁 **Situações claras**: Pendente → Em ajuste → Ajustado: confira → Resolvido (ou Reabrir). Cancelar não apaga.
- 🤖 **Iniciar ajustes**: um clique avisa a IA responsável, que trata os comentários um por um.
- 👤 **Responsável visível**: o painel mostra quem cuida dos ajustes e quando leu a lista pela última vez.

## 🔄 Como é o fluxo

```
Pendente ──▶ Em ajuste ──▶ Ajustado: confira ──▶ Resolvido
(você aponta)  (Iniciar ajustes)   (a IA ajustou)        (só o gestor)
                                        │
                                        └── não ficou bom? Reabrir
```

Usuários e testadores **só apontam**. O gestor decide o que vira ajuste e o que está pronto.

## 🚀 Comece em 1 minuto

**Sistema web com servidor**

```html
<script>
  window.COMENTARIOS = {
    armazem: "servidor",
    api: "/revisao/comentarios/",
    prefixo: "APP",                     // a lista fica APP-1, APP-2…
    destino: { projeto: "Meu projeto", conversa: "Ajustes de tela", link: "https://…" }
  };
</script>
<script src="/static/js/comentarios.js" defer></script>
```

O backend só precisa de três rotas simples (listar, gravar ação, receber imagens). O contrato completo está no
[manual técnico](LEIA-ME.md#1-sistema-web-com-servidor).

**Protótipo no Claude Design**

Sem servidor nenhum: a pasta [`pagina-revisao/`](pagina-revisao) monta uma página "Revisão · <nome>" com as telas
do canvas funcionando e o app ligado. Os comentários ficam no banco da própria página.

## 🤖 Feito para trabalhar com IA

O app foi pensado para um ciclo com o Claude (ou outra IA):

1. Você aponta os ajustes na tela, com calma, do jeito que fala.
2. Clica **Iniciar ajustes**. A conversa responsável é avisada na hora.
3. A IA lê cada comentário com o elemento exato, o desenho e as imagens, ajusta e marca **Ajustado: confira** com uma resposta curta, um por um, enquanto você acompanha.
4. Você confere no próprio sistema e marca **Resolvido** ou **Reabrir**.

A skill [`skill/SKILL.md`](skill/SKILL.md) ensina a IA a ligar o app, ler a lista e seguir essas regras.

## 📁 O que tem aqui

| Arquivo | Para quê |
|---|---|
| [`comentarios.js`](comentarios.js) | O app inteiro, em um arquivo |
| [`LEIA-ME.md`](LEIA-ME.md) | Manual técnico: configuração, API, modos de uso, histórico de versões |
| [`pagina-revisao/`](pagina-revisao) | Página de revisão para protótipos do Claude Design |
| [`skill/SKILL.md`](skill/SKILL.md) | Manual para a IA que trata os comentários |
| [`testes/`](testes) | Teste automatizado de navegação (Playwright) |

## 🧩 Compatibilidade

- Chrome, Edge e navegadores modernos. Ditado nativo no Chrome/Edge (pt-BR).
- Funciona em páginas comuns, aplicações de uma página (com retorno opcional à vista exata) e páginas do Claude, onde usa diálogos próprios em vez de `alert`/`confirm`.

---

Feito para revisar telas sem atrito: **aponte, fale, confira**.

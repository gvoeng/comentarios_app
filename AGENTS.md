# AGENTS.md — guide for AI coding agents (Claude, Codex, Cursor, Copilot, Gemini…)

This repo is **Comentários na tela**: a dependency-free JavaScript widget (`comentarios.js`) that lets people
leave visual review comments directly on a web page (click an element, draw with a pencil, dictate, paste images).
Each comment is a numbered work item an AI agent reads, fixes, and hands back for human approval.

## When to use it
- The user wants to review screens, give UI feedback, annotate a page, or hand UI fixes to an AI.
- The project is a web app (any backend), an SPA, or a Claude Design prototype.

## How to add it to a web app
1. Copy `comentarios.js` into the app's static files.
2. In the base page:
   ```html
   <script>window.COMENTARIOS = { armazem: "servidor", api: "/revisao/comentarios/", prefixo: "APP" };</script>
   <script src="/static/js/comentarios.js" defer></script>
   ```
3. Implement the small HTTP API described in `LEIA-ME.md` (section "1. Sistema web com servidor"):
   `GET api` → `{itens:[...], gestor:bool}`; `POST api` JSON `{acao, ...}`; `POST api/<id>/imagens/` (FormData `imagem`).

## How to process comments (the agent's job)
- Read open items (`pendente`, `em ajuste`). Each has the page, CSS selector, element text, drawing and images.
- Fix the screen, then set the item to `ajustado` with a short reply, **one at a time**, as you go.
- **Never** set `resolvido` (only the human manager does) and never delete anything.

Full agent manual (Portuguese): `skills/comentarios-na-tela/SKILL.md`. Technical manual: `LEIA-ME.md`.

## Tests
`CHROME=/path/to/chrome node testes/navegacao.cjs` (needs `playwright-core`).

/* Comentários na tela — app de comentários (versão única 2.4.0).
   Clique num ponto ou circule com o lápis, fale ou digite, cole imagens; lista numerada com situações
   (Pendente, Em ajuste, Ajustado: confira, Resolvido, Cancelado). Usuários só apontam; só o gestor resolve.
   O mesmo arquivo serve sistemas web com servidor (grava no servidor) e as páginas de revisão do Design (grava no banco da página).
   Manual: LEIA-ME.md, na pasta do app. */
(function () {
  if (window.__comentarios) return; window.__comentarios = 1;
  var VERSAO = "2.4.0";
  // Configuração (opcional), antes de incluir o script:
  //   window.COMENTARIOS = { armazem: "servidor", api: "/revisao/comentarios/" }   (sistema com servidor)
  //   sufixoTitulo: " · Meu Sistema" tira esse final do título da aba ao agrupar a lista
  //   prefixo: "POR" numera a lista como POR-1, POR-2… (cada lugar tem a sua lista)
  //   window.COMENTARIOS = { armazem: "pagina" }   (página de revisão do Design: grava no banco da própria página)
  // Sem configuração: "pagina" se a página de cima oferecer cmrApi, senão "servidor" em /revisao/comentarios/.
  var CFG = Object.assign({ armazem: "auto", api: "/revisao/comentarios/", chaveEstado: "cmr" }, window.COMENTARIOS || {});
  function hospede() { try { return window.cmrApi || (window.parent !== window && window.parent.cmrApi) || null; } catch (e) { return null; } }
  if (CFG.armazem === "auto") CFG.armazem = hospede() ? "pagina" : "servidor";
  var API = CFG.armazem === "pagina" ? armazemPagina(hospede()) : armazemServidor(CFG.api);
  if (!API) return;
  var LARANJA = "#c2410c", gestor = false;
  var est = { min: false, painel: false, pinos: true, filtro: "abertos", escopo: "tela", lado: "dir" };
  try { Object.assign(est, JSON.parse(localStorage.getItem(CFG.chaveEstado) || "{}")); } catch (e) {}
  function salvarEst() { try { localStorage.setItem(CFG.chaveEstado, JSON.stringify(est)); } catch (e) {} }
  var itens = [], modo = null, alvoHover = null, aberto = {}, focoId = null, mensagem = "";
  var ROT = { "pendente": "Pendente", "em ajuste": "Em ajuste", "ajustado": "Ajustado: confira", "resolvido": "Resolvido", "cancelado": "Cancelado" };
  var COR = { "pendente": LARANJA, "em ajuste": "#1d4ed8", "ajustado": "#7c3aed", "resolvido": "#15803d", "cancelado": "#6b7280" };
  var ABERTOS = ["pendente", "em ajuste", "ajustado"];
  var AQUI = API.aqui;
  // Prefixo da lista (ex.: POR num sistema, FIN numa revisão): cada lugar tem sua lista e numeração.
  var PREFIXO = String(CFG.prefixo || (API.prefixo && API.prefixo()) || "").replace(/[^A-Za-z0-9]/g, "").toUpperCase();
  function rot(n) { return PREFIXO ? PREFIXO + "-" + n : "#" + n; }

  // ---------- Armazéns: onde os comentários ficam gravados ----------
  // Servidor HTTP (ex.: um app Django). GET lista {itens, gestor}; POST {acao, ...}; POST <id>/imagens/ (FormData "imagem").
  function armazemServidor(url) {
    function chave(u) { var a = new URL(u, location.origin), aba = a.searchParams.get("aba"); return a.pathname + (aba ? "?aba=" + aba : ""); }
    function csrf() {
      try { var h = JSON.parse(document.body.getAttribute("hx-headers") || "{}")["X-CSRFToken"]; if (h) return h; } catch (e) {}
      var m = document.cookie.match(/(?:^|; )csrftoken=([^;]+)/); return m ? decodeURIComponent(m[1]) : "";
    }
    var ouvinte = null;
    function carregar() { return fetch(url, { credentials: "same-origin" }).then(function (r) { return r.json(); }).then(function (d) { if (ouvinte) ouvinte(d.itens || [], !!d.gestor); }); }
    function imagens(id, lista) {
      var f = new FormData(); lista.forEach(function (im, k) { f.append("imagem", im, "colada-" + (k + 1) + "." + ((im.type || "image/png").split("/")[1] || "png")); });
      return fetch(url + id + "/imagens/", { method: "POST", credentials: "same-origin", headers: { "X-CSRFToken": csrf() }, body: f })
        .then(function (r) { return r.json().then(function (j) { return r.ok ? {} : { erro: j.erro || "Não foi possível guardar as imagens." }; }); });
    }
    return {
      aqui: chave(location.href),
      grupo: function (i) { return chave(i.url || "/"); },
      nomeGrupo: function (i) { return (i.titulo || chave(i.url || "/")).replace(CFG.sufixoTitulo || /$^/, "").trim(); },
      ordem: function () { return 0; },
      completar: function (d) { d.url = location.pathname + location.search; d.caminho = chave(location.href); d.titulo = document.title; },
      ir: function (i) { location.href = i.url + "#cmr-" + i.id; },
      focoPedido: function () { var m = location.hash.match(/^#cmr-(\d+)$/); return m ? +m[1] : null; },
      ouvir: function (cb) {
        ouvinte = cb; carregar();
        setInterval(function () { if (!document.querySelector(".cmr-caixa,.cmr-colar,.cmr-ampla,.cmr-tela")) carregar(); }, 15000);
      },
      enviar: function (d, lista) {
        if (d.acao === "imagens") return imagens(d.id, lista).then(function (r) { carregar(); return r; });
        return fetch(url, { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json", "X-CSRFToken": csrf() }, body: JSON.stringify(d) })
          .then(function (r) { return r.json().then(function (j) { return r.ok ? j : { erro: j.erro || "Não foi possível salvar." }; }); })
          .then(function (j) { var id = (j && j.id) || d.id; if (!j.erro && lista && lista.length && id) return imagens(id, lista).then(function (r2) { return r2.erro ? r2 : j; }); return j; })
          .then(function (j) { carregar(); return j; });
      },
      ditado: null,
      destino: function () { return CFG.destino || null; },
      trocarDestino: null
    };
  }
  // Página de revisão (Design): a página de cima expõe cmrApi e grava no próprio banco (db do artifact).
  function armazemPagina(h) {
    if (!h) return null;
    return {
      aqui: h.telaAtual(),
      abrirComentario: typeof h.abrirComentario === "function" ? function (i) { return h.abrirComentario(i); } : null,
      telaAtual: function () { return h.telaAtual(); },
      mesmaRota: function (i) { return !i.rota || typeof h.mesmaRota !== "function" || h.mesmaRota(i.rota); },
      grupo: function (i) { return i.tela; },
      nomeGrupo: function (i) { return h.nomeTela(i.tela); },
      ordem: function (i) { return h.ordem(i.tela); },
      completar: function (d) { d.tela = h.telaAtual(); d.titulo = h.nomeTela(d.tela); if (typeof h.rotaAtual === 'function') d.rota = h.rotaAtual(); },
      ir: function (i) { h.abrirTela(i.tela, i.id); },
      focoPedido: function () { return h.focoPedido(); },
      ouvir: function (cb) { h.ouvir(cb); },
      enviar: function (d, lista) { return h.enviar(d, lista); },
      ditado: h.ditado ? h.ditado() : null,
      destino: function () { return h.destino ? h.destino() : null; },
      prefixo: function () { return h.prefixo ? h.prefixo() : ""; },
      trocarDestino: h.trocarDestino ? function (d) { return h.trocarDestino(d); } : null
    };
  }

  var css = document.createElement("style");
  css.textContent = [
    ".cmt{display:none !important}",
    ".cmr *{box-sizing:border-box;font-family:system-ui,sans-serif}",
    ".cmr-barra{position:fixed;bottom:16px;z-index:99999;display:flex;gap:6px;align-items:center;background:#fff;border:1px solid #e5e5e5;border-radius:999px;padding:5px;box-shadow:0 4px 16px rgba(0,0,0,.18)}",
    ".cmr-barra.dir{right:16px}.cmr-barra.esq{left:16px}",
    ".cmr-barra button{border:0;border-radius:999px;padding:8px 12px;font:600 13px system-ui;cursor:pointer;background:#f4f4f4;color:#222;white-space:nowrap}",
    ".cmr-barra button:hover{background:#ffedd5}.cmr-barra button.p{background:" + LARANJA + ";color:#fff}.cmr-barra button.on{background:#111;color:#fff}",
    ".cmr-mini{position:fixed;bottom:16px;z-index:99999;width:44px;height:44px;border-radius:50%;border:0;background:" + LARANJA + ";color:#fff;font:700 13px system-ui;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.25);opacity:.55}",
    ".cmr-mini:hover{opacity:1}.cmr-mini.dir{right:16px}.cmr-mini.esq{left:16px}",
    ".cmr-painel{position:fixed;top:0;bottom:0;width:380px;z-index:99999;background:#fff;color:#111;border-left:1px solid #ddd;box-shadow:-6px 0 24px rgba(0,0,0,.15);display:flex;flex-direction:column;font-size:13px}",
    ".cmr-painel.dir{right:0}.cmr-painel.esq{left:0;border-right:1px solid #ddd;border-left:0}",
    ".cmr-cab{padding:12px 14px;border-bottom:1px solid #eee;display:flex;flex-direction:column;gap:8px}",
    ".cmr-cab h3{margin:0;font-size:15px;display:flex;justify-content:space-between;align-items:center}",
    ".cmr-x{border:0;background:none;font-size:20px;cursor:pointer;color:#666}",
    ".cmr-chips{display:flex;flex-wrap:wrap;gap:4px}.cmr-chips button{border:1px solid #ddd;background:#fff;border-radius:999px;padding:3px 9px;font:600 12px system-ui;cursor:pointer;color:#222}",
    ".cmr-chips button.on{background:#111;color:#fff;border-color:#111}",
    ".cmr-ini{border:0;border-radius:8px;padding:9px;background:#1d4ed8;color:#fff;font:700 13px system-ui;cursor:pointer}.cmr-ini[disabled]{background:#cbd5e1;cursor:default}",
    ".cmr-msg{font:600 12px system-ui;color:#1d4ed8}",
    ".cmr-destino{font:12px system-ui;color:#333;background:#fff7ed;border:1px solid #fed7aa;border-radius:8px;padding:7px 9px;line-height:1.4}.cmr-destino a{color:#c2410c;font-weight:600}.cmr-destino button{margin-left:4px;border:1px solid #c2410c;background:#fff;color:#c2410c;border-radius:999px;padding:1px 8px;font:600 11px system-ui;cursor:pointer}",
    ".cmr-rot{display:block;font:600 12px system-ui;color:#444;margin-top:6px}.cmr-rot input{display:block;width:100%;margin-top:3px;padding:7px 8px;border:1px solid #ccc;border-radius:6px;font:14px system-ui;box-sizing:border-box}",
    ".cmr-lista{overflow:auto;flex:1;padding:6px 0}",
    ".cmr-grupo{padding:8px 14px 4px;font:700 12px system-ui;color:#555;background:#fafafa;border-top:1px solid #eee}",
    ".cmr-it{padding:10px 14px;border-bottom:1px solid #f1f1f1;cursor:pointer}.cmr-it:hover{background:#fff7ed}.cmr-it.foco{background:#ffedd5}",
    ".cmr-num{display:inline-flex;align-items:center;justify-content:center;min-width:22px;height:22px;padding:0 5px;border-radius:999px;background:" + LARANJA + ";color:#fff;font:700 12px system-ui;margin-right:6px}",
    ".cmr-st{display:inline-block;padding:1px 7px;border-radius:999px;color:#fff;font:600 11px system-ui;margin-left:4px}",
    ".cmr-txt{margin-top:5px;white-space:pre-wrap;line-height:1.4}",
    ".cmr-resp{margin-top:6px;padding:6px 8px;border-radius:6px;background:#f5f3ff;color:#3b0764;white-space:pre-wrap}",
    ".cmr-hist{margin-top:6px;padding-left:10px;border-left:2px solid #eee;color:#666;font-size:12px}",
    ".cmr-acoes{margin-top:6px;display:flex;flex-wrap:wrap;gap:6px}.cmr-acoes button{padding:4px 10px;border-radius:6px;border:1px solid #ccc;background:#fff;cursor:pointer;font:600 12px system-ui;color:#222}",
    ".cmr-acoes .v{background:#15803d;color:#fff;border-color:#15803d}",
    ".cmr-pin{position:absolute;z-index:99990;min-width:24px;height:24px;padding:0 5px;margin:-12px 0 0 -12px;border-radius:999px;background:" + LARANJA + ";color:#fff;font:700 12px/24px system-ui;text-align:center;box-shadow:0 0 0 3px #fff,0 2px 8px rgba(0,0,0,.4);cursor:pointer}",
    ".cmr-svg{position:absolute;left:0;top:0;z-index:99989;pointer-events:none;overflow:visible}",
    ".cmr-hover{outline:2px dashed " + LARANJA + " !important;outline-offset:2px;cursor:crosshair !important}",
    ".cmr-tela{position:fixed;inset:0;z-index:99995;cursor:crosshair;background:rgba(194,65,12,.04)}",
    ".cmr-dica{position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:99996;background:#111;color:#fff;padding:8px 14px;border-radius:999px;font:600 13px system-ui;pointer-events:none}",
    ".cmr-caixa{position:absolute;z-index:100000;background:#fff;border:2px solid " + LARANJA + ";border-radius:10px;padding:10px;width:340px;box-shadow:0 8px 28px rgba(0,0,0,.3);font-family:system-ui,sans-serif}",
    ".cmr-caixa textarea{width:100%;height:110px;border:1px solid #ccc;border-radius:6px;padding:8px;font:14px system-ui;box-sizing:border-box}",
    ".cmr-caixa button{margin-top:8px;margin-right:6px;padding:6px 12px;border-radius:6px;border:1px solid #ccc;background:#fff;cursor:pointer;font:600 13px system-ui;color:#222}.cmr-caixa button.s{background:" + LARANJA + ";color:#fff;border-color:" + LARANJA + "}",
    ".cmr-caixa button.cmr-mic.ouvindo{background:#b91c1c;color:#fff;border-color:#b91c1c}.cmr-ouvindo{margin-top:6px;font:600 12px system-ui;color:#b91c1c}",
    ".cmr-fotos{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}.cmr-fotos img{width:72px;height:54px;object-fit:cover;border:1px solid #ccc;border-radius:6px;cursor:zoom-in;background:#f5f5f5}",
    ".cmr-fotos span{position:relative}.cmr-fotos span button{position:absolute;top:-6px;right:-6px;margin:0;padding:0 5px;border-radius:999px;font:700 11px/16px system-ui;background:#111;color:#fff;border:0}",
    ".cmr-colar{margin-top:6px;color:#777;font:12px system-ui}.cmr-ampla{position:fixed;inset:0;z-index:100001;background:rgba(0,0,0,.8);display:flex;align-items:center;justify-content:center;cursor:zoom-out}.cmr-ampla img{max-width:94vw;max-height:94vh;border-radius:8px;background:#fff}",
    "@keyframes cmrp{0%,100%{outline-color:transparent}50%{outline-color:" + LARANJA + "}}.cmr-pisca{outline:3px solid " + LARANJA + " !important;outline-offset:3px;animation:cmrp .55s 4}"
  ].join("");
  document.head.appendChild(css);

  var raiz = document.createElement("div"); raiz.className = "cmr"; document.body.appendChild(raiz);
  var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"); svg.setAttribute("class", "cmr-svg"); document.body.appendChild(svg);

  function esc(t) { var d = document.createElement("div"); d.textContent = t == null ? "" : String(t); return d.innerHTML; }
  function ehNosso(el) { return el.closest && el.closest(".cmr,.cmr-pin,.cmr-caixa,.cmr-tela,.cmr-ampla"); }
  function alvo(i) { try { return i.seletor ? document.querySelector(i.seletor) : null; } catch (e) { return null; } }
  function origem(i) {
    var el = alvo(i);
    if (!el || !el.getClientRects().length) return null;
    var r = el.getBoundingClientRect(); return [r.left + scrollX, r.top + scrollY, r.width, r.height];
  }
  function posicao(i) {
    var o = origem(i);
    if (!o) return [i.x, i.y];
    var ox = i.ox != null ? Math.min(i.ox, o[2] + 40) : 12, oy = i.oy != null ? Math.min(i.oy, o[3] + 40) : 12;
    return [o[0] + ox, o[1] + oy];
  }
  function seletor(el) {
    var partes = [];
    while (el && el.nodeType === 1 && el !== document.body && partes.length < 9) {
      if (el.id && !/^cmr/.test(el.id)) { partes.unshift("#" + CSS.escape(el.id)); break; }
      var p = el.tagName.toLowerCase(), irm = el.parentNode ? Array.prototype.filter.call(el.parentNode.children, function (c) { return c.tagName === el.tagName; }) : [];
      if (irm.length > 1) p += ":nth-of-type(" + (irm.indexOf(el) + 1) + ")";
      partes.unshift(p); el = el.parentNode;
    }
    return partes.join(" > ");
  }
  function piscar(el) { if (!el) return; el.classList.remove("cmr-pisca"); void el.offsetWidth; el.classList.add("cmr-pisca"); setTimeout(function () { el.classList.remove("cmr-pisca"); }, 2300); }
  function dialogo(titulo, valor, comTexto, botao) {
    return new Promise(function (ok) {
      var fundo = document.createElement("div"); fundo.className = "cmr-ampla cmr-dlg"; fundo.style.cursor = "default";
      var cx = document.createElement("div"); cx.className = "cmr-caixa"; cx.style.position = "static";
      var h = document.createElement("div"); h.style.cssText = "font:700 13px system-ui;margin-bottom:6px;color:" + LARANJA; h.textContent = titulo; cx.appendChild(h);
      var ta = null; if (comTexto) { ta = document.createElement("textarea"); ta.value = valor || ""; cx.appendChild(ta); }
      var s = document.createElement("button"); s.className = "s"; s.textContent = botao || "OK";
      var c = document.createElement("button"); c.textContent = "Voltar";
      cx.appendChild(s); cx.appendChild(c); fundo.appendChild(cx); document.body.appendChild(fundo);
      function fim(v) { fundo.remove(); ok(v); }
      s.onclick = function () { fim(ta ? ta.value : true); };
      c.onclick = function () { fim(null); };
      fundo.onclick = function (e) { if (e.target === fundo) fim(null); };
      cx.onkeydown = function (e) { if (e.key === "Escape") { e.stopPropagation(); fim(null); } if (e.key === "Enter" && e.ctrlKey) fim(ta ? ta.value : true); };
      (ta || s).focus();
    });
  }
  function aviso(t) { mensagem = t; est.painel = true; desenhar(); }
  function enviar(d, imagens) {
    return Promise.resolve(API.enviar(d, imagens || [])).then(function (r) { if (r && r.erro) aviso(r.erro); }, function () { aviso("Não foi possível salvar."); });
  }
  function imagensDoColar(ev) {
    var lista = [], it = (ev.clipboardData && ev.clipboardData.items) || [];
    for (var k = 0; k < it.length; k++) if (it[k].kind === "file" && /^image\//.test(it[k].type)) { var f = it[k].getAsFile(); if (f) lista.push(f); }
    return lista;
  }
  function ampliar(src) {
    var a = document.createElement("div"); a.className = "cmr-ampla"; a.innerHTML = "<img alt=''>"; a.firstChild.src = src;
    a.onclick = function () { a.remove(); }; document.body.appendChild(a);
  }
  function daTela(i) { return API.grupo(i) === AQUI && (!API.mesmaRota || API.mesmaRota(i)); }
  function passa(i) {
    var f = est.filtro;
    if (f === "abertos") return ABERTOS.indexOf(i.situacao) >= 0;
    if (f === "todos") return true;
    return i.situacao === f;
  }

  function desenharPinos() {
    document.querySelectorAll(".cmr-pin").forEach(function (p) { p.remove(); });
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    if (est.min || !est.pinos) return;
    svg.setAttribute("width", document.documentElement.scrollWidth); svg.setAttribute("height", document.documentElement.scrollHeight);
    itens.filter(function (i) { return daTela(i) && (ABERTOS.indexOf(i.situacao) >= 0 || i.id === focoId); }).forEach(function (i) {
      var pos = posicao(i);
      if (i.desenho && i.desenho.length) {
        var o = origem(i), bx = o ? o[0] : i.desenho_x || 0, by = o ? o[1] : i.desenho_y || 0;
        var pl = document.createElementNS("http://www.w3.org/2000/svg", "polyline");
        pl.setAttribute("points", i.desenho.map(function (p) { return (bx + p[0]) + "," + (by + p[1]); }).join(" "));
        pl.setAttribute("fill", "none"); pl.setAttribute("stroke", LARANJA); pl.setAttribute("stroke-width", "3");
        pl.setAttribute("stroke-linecap", "round"); pl.setAttribute("stroke-linejoin", "round"); pl.setAttribute("opacity", ".85");
        svg.appendChild(pl);
      }
      var pin = document.createElement("div"); pin.className = "cmr-pin"; pin.dataset.pin = i.id; pin.textContent = rot(i.id);
      pin.style.left = pos[0] + "px"; pin.style.top = pos[1] + "px";
      pin.style.boxShadow = "0 0 0 3px " + (i.situacao === "pendente" ? "#fff" : COR[i.situacao]) + ",0 2px 8px rgba(0,0,0,.4)";
      pin.title = rot(i.id) + " · " + ROT[i.situacao] + "\n" + i.comentario;
      pin.onclick = function (ev) { ev.stopPropagation(); abrirNoItem(i.id); };
      document.body.appendChild(pin);
    });
  }

  function abrirNoItem(id) {
    var i = itens.find(function (x) { return x.id === id; });
    est.painel = true; est.min = false;
    if (i && !passa(i)) est.filtro = "todos";
    if (i && !daTela(i)) est.escopo = "todas";
    salvarEst(); focoId = id; aberto[id] = true; desenhar();
    var it = raiz.querySelector('[data-it="' + id + '"]');
    if (it) { it.scrollIntoView({ block: "center", behavior: "smooth" }); piscar(it); }
  }
  function irAoPonto(i) {
    var card = raiz.querySelector('[data-it="' + i.id + '"]');
    var yAnterior = card && card.getBoundingClientRect().top;
    if (API.abrirComentario) {
      Promise.resolve().then(function () { return API.abrirComentario(i); }).then(function (abriu) {
        if (abriu === false) return;
        AQUI = API.telaAtual();
        est.pinos = true; salvarEst();
        focoId = i.id; desenhar();
        var novo = raiz.querySelector('[data-it="' + i.id + '"]');
        if (novo && card) novo.closest(".cmr-lista").scrollTop += novo.getBoundingClientRect().top - yAnterior;
        requestAnimationFrame(function () { destacarPonto(i); });
      }).catch(function (erro) { aviso(erro && erro.message || "Não foi possível abrir o comentário."); });
      return;
    }
    if (!daTela(i)) { API.ir(i); return; }
    destacarPonto(i);
  }
  function destacarPonto(i) {
    focoId = i.id; desenharPinos();
    var pin = document.querySelector('[data-pin="' + i.id + '"]');
    if (pin) { pin.scrollIntoView({ block: "center", behavior: "smooth" }); piscar(pin); }
    piscar(alvo(i));
  }

  function faixaDestino() {
    var d = API.destino();
    var txt = d && (d.projeto || d.conversa) ? "<b>" + esc(d.projeto || "") + "</b>" + (d.conversa ? " · " + esc(d.conversa) : "") : "<b>nenhum destino definido</b>";
    var link = d && /^https:\/\//.test(d.link || "") ? " <a href='" + esc(d.link) + "' target=_blank rel=noopener>abrir</a>" : "";
    var lida = "";
    if (d && d.lida_em) { var min = Math.round((Date.now() - new Date(d.lida_em).getTime()) / 60000); lida = isNaN(min) ? "" : "<br>Última leitura: " + (min < 1 ? "agora" : min < 60 ? "há " + min + " min" : min < 1440 ? "há " + Math.round(min / 60) + " h" : "há " + Math.round(min / 1440) + " dia(s)"); }
    else if (d && (d.projeto || d.conversa)) lida = "<br>Ainda não leu estes comentários.";
    if (d && d.aviso_erro) lida += "<br><span style='color:#b42318'>Aviso à IA falhou: " + esc(d.aviso_erro) + "</span>";
    else if (d && d.avisada_em) { var ma = Math.round((Date.now() - new Date(d.avisada_em).getTime()) / 60000); if (!isNaN(ma)) lida += "<br>IA avisada " + (ma < 1 ? "agora" : ma < 60 ? "há " + ma + " min" : "há " + Math.round(ma / 60) + " h"); }
    else if (d && !d.gatilho && API.trocarDestino) lida += "<br>Sem aviso automático: a IA só vê na próxima verificação.";
    return "<div class=cmr-destino title='Ao apertar Iniciar ajustes a página avisa a conversa de IA responsável (aviso automático), que ajusta e marca cada um como Ajustado. Sem aviso automático, ela busca na verificação agendada.'>Responsável pelos ajustes: " + txt + link + lida +
      (gestor && API.trocarDestino ? " <button data-a=destino>Trocar</button>" : "") + "</div>";
  }
  function trocarDestino() {
    var d = API.destino() || {};
    var fundo = document.createElement("div"); fundo.className = "cmr-ampla cmr-dlg"; fundo.style.cursor = "default";
    var cx = document.createElement("div"); cx.className = "cmr-caixa"; cx.style.position = "static";
    cx.innerHTML = "<div style='font:700 13px system-ui;margin-bottom:6px;color:" + LARANJA + "'>Responsável pelos ajustes</div>" +
      "<div class=cmr-colar style='margin:0 0 8px'>Projeto e conversa de IA responsáveis: são eles que buscam estes comentários e ajustam. Com o aviso automático (id da tarefa agendada da conversa, trig_…), o botão Iniciar ajustes acorda a conversa na hora.</div>" +
      "<label class=cmr-rot>Projeto<input data-c=projeto></label><label class=cmr-rot>Conversa<input data-c=conversa></label>" +
      "<label class=cmr-rot>Link da conversa (https://…)<input data-c=link></label>" +
      "<label class=cmr-rot>Aviso automático (trig_…)<input data-c=gatilho></label>" +
      "<button class=s>Salvar destino</button><button class=c>Voltar</button>";
    fundo.appendChild(cx); document.body.appendChild(fundo);
    ["projeto", "conversa", "link", "gatilho"].forEach(function (k) { cx.querySelector("[data-c=" + k + "]").value = d[k] || ""; });
    function fim() { fundo.remove(); }
    cx.querySelector(".c").onclick = fim;
    fundo.onclick = function (e) { if (e.target === fundo) fim(); };
    cx.querySelector(".s").onclick = function () {
      var n = {}; ["projeto", "conversa", "link", "gatilho"].forEach(function (k) { n[k] = cx.querySelector("[data-c=" + k + "]").value.trim(); });
      if (n.gatilho && !/^trig_[A-Za-z0-9]+$/.test(n.gatilho)) { cx.querySelector("[data-c=gatilho]").focus(); return; }
      if (n.link && !/^https:\/\//.test(n.link)) { cx.querySelector("[data-c=link]").focus(); return; }
      fim(); Promise.resolve(API.trocarDestino(n)).then(function (r) { if (r && r.erro) aviso(r.erro); else { mensagem = "Destino trocado."; desenhar(); } });
    };
    cx.querySelector("[data-c=projeto]").focus();
  }
  function desenhar() {
    var anterior = raiz.querySelector(".cmr-lista");
    var rolagem = anterior ? anterior.scrollTop : 0;
    desenharPinos();
    var abertosAqui = itens.filter(function (i) { return daTela(i) && ABERTOS.indexOf(i.situacao) >= 0; }).length;
    var abertosTodos = itens.filter(function (i) { return ABERTOS.indexOf(i.situacao) >= 0; }).length;
    var lado = est.lado;
    if (est.min) {
      raiz.innerHTML = "<button class='cmr-mini " + lado + "' title='Mostrar a ferramenta de comentários (Alt+C)'>💬" + (abertosTodos ? abertosTodos : "") + "</button>";
      raiz.firstChild.onclick = function () { est.min = false; salvarEst(); desenhar(); };
      return;
    }
    var h = "";
    if (!est.painel) {
      h += "<div class='cmr-barra " + lado + "'>" +
        "<button class='p" + (modo === "ponto" ? " on" : "") + "' data-a=ponto title='Clique num ponto da tela (Alt+N)'>💬 Comentar</button>" +
        "<button data-a=lapis class='" + (modo === "lapis" ? "on" : "") + "' title='Circule com o lápis (Alt+D)'>✏️ Lápis</button>" +
        "<button data-a=painel title='Lista e histórico (Alt+L)" + (API.destino() && API.destino().conversa ? " · responsável: " + esc(API.destino().conversa) : "") + "'>☰ " + abertosAqui + " aqui · " + abertosTodos + " abertos</button>" +
        "<button data-a=pinos title='Mostrar ou esconder os números na tela'>" + (est.pinos ? "👁" : "🙈") + "</button>" +
        "<button data-a=lado title='Mudar de lado'>⇄</button>" +
        "<button data-a=min title='Recolher (Alt+C)'>–</button></div>";
      raiz.innerHTML = h;
    } else {
      var nPend = itens.filter(function (i) { return i.situacao === "pendente"; }).length;
      var nAj = itens.filter(function (i) { return i.situacao === "em ajuste"; }).length;
      var lista = itens.filter(function (i) { return (est.escopo === "todas" || daTela(i)) && passa(i); }).sort(function (a, b) { return b.id - a.id; });
      if (est.escopo === "todas") lista.sort(function (a, b) { return API.ordem(a) - API.ordem(b) || (API.grupo(a) < API.grupo(b) ? -1 : API.grupo(a) > API.grupo(b) ? 1 : b.id - a.id); });
      h += "<div class='cmr-painel " + lado + "'><div class=cmr-cab>" +
        faixaDestino() + "<h3><span>" + (gestor ? "Comentários" : "Meus apontamentos") + "</span><span><button class=cmr-x data-a=lado title='Mudar de lado'>⇄</button><button class=cmr-x data-a=fechar title='Fechar (Esc)'>×</button></span></h3>" +
        (gestor ? "<button class=cmr-ini data-a=iniciar " + (nPend ? "" : "disabled") + ">" + (nPend ? "▶ Iniciar ajustes (" + nPend + " pendente" + (nPend > 1 ? "s" : "") + ", todas as telas)" : nAj ? "Ajustes em andamento: " + nAj + "…" : "Nada pendente para ajustar") + "</button>" : "<div style='font-size:12px;color:#555'>Aponte o que pode melhorar. O gestor avalia e decide os ajustes.</div>") +
        (mensagem ? "<div class=cmr-msg>" + esc(mensagem) + "</div>" : "") +
        "<div class=cmr-chips>" + [["tela", "Esta tela"], ["todas", "Todas as telas"]].map(function (e) { return "<button data-escopo=" + e[0] + " class='" + (est.escopo === e[0] ? "on" : "") + "'>" + e[1] + "</button>"; }).join("") +
        "<span style='width:8px'></span><button data-a=ponto style='border-color:" + LARANJA + ";color:" + LARANJA + "'>💬 Novo</button><button data-a=lapis style='border-color:" + LARANJA + ";color:" + LARANJA + "'>✏️ Lápis</button></div>" +
        "<div class=cmr-chips>" + [["abertos", "Abertos"], ["pendente", "Pendentes"], ["em ajuste", "Em ajuste"], ["ajustado", "Ajustados"], ["resolvido", "Resolvidos"], ["cancelado", "Cancelados"], ["todos", "Todos"]].map(function (f) {
          var n = itens.filter(function (i) { return (est.escopo === "todas" || daTela(i)) && (f[0] === "todos" || (f[0] === "abertos" ? ABERTOS.indexOf(i.situacao) >= 0 : i.situacao === f[0])); }).length;
          return "<button data-filtro='" + f[0] + "' class='" + (est.filtro === f[0] ? "on" : "") + "'>" + f[1] + " " + n + "</button>";
        }).join("") + "</div></div><div class=cmr-lista>";
      if (!lista.length) h += "<div class=cmr-it style='cursor:default;color:#666'>Nada com este filtro. Troque para “Todos” ou “Todas as telas” para ver o histórico.</div>";
      var grupo = null;
      lista.forEach(function (i) {
        if (est.escopo === "todas" && API.grupo(i) !== grupo) { grupo = API.grupo(i); h += "<div class=cmr-grupo>" + esc(API.nomeGrupo(i)) + (grupo === AQUI ? " (esta tela)" : "") + "</div>"; }
        var ab = aberto[i.id] || i.id === focoId;
        h += "<div class='cmr-it" + (i.id === focoId ? " foco" : "") + "' data-it=" + i.id + " title='Clique para ir ao ponto na tela'>" +
          "<span class=cmr-num>" + esc(rot(i.id)) + "</span><span class=cmr-st style='background:" + COR[i.situacao] + "'>" + ROT[i.situacao] + "</span>" + (i.desenho && i.desenho.length ? " ✏️" : "") +
          "<span style='float:right;color:#888;font-size:11px'>" + esc(i.hora) + "</span>" +
          "<div class=cmr-txt>" + esc(i.comentario) + "</div>" +
          (i.imagens && i.imagens.length ? "<div class=cmr-fotos>" + i.imagens.map(function (u) { return "<img src='" + esc(u) + "' alt='Imagem colada' data-ampliar='" + esc(u) + "' loading=lazy>"; }).join("") + "</div>" : "") +
          (i.resposta ? "<div class=cmr-resp><b>Claude:</b> " + esc(i.resposta) + "</div>" : "") +
          (ab && i.historico ? "<div class=cmr-hist>" + i.historico.map(function (e) { return esc(e.hora) + " · " + esc(e.quem) + ": " + esc(e.texto); }).join("<br>") + "</div>" : "") +
          "<div class=cmr-acoes>" +
          (!daTela(i) ? "<button data-ir=" + i.id + ">Ir para a tela</button>" : "") +
          (gestor && i.situacao === "ajustado" ? "<button class=v data-resolver=" + i.id + ">✔ Resolvido</button><button data-reabrir=" + i.id + ">Reabrir</button>" : "") +
          (gestor && (i.situacao === "resolvido" || i.situacao === "cancelado") ? "<button data-reabrir=" + i.id + ">Reabrir</button>" : "") +
          (i.situacao === "pendente" ? "<button data-editar=" + i.id + ">Editar</button><button data-cancelar=" + i.id + ">Cancelar</button>" : "") +
          (i.situacao !== "resolvido" && i.situacao !== "cancelado" ? "<button data-colar=" + i.id + " title='Copie a imagem e clique aqui, depois Ctrl+V'>🖼 Colar imagem</button>" : "") +
          "<button data-hist=" + i.id + ">" + (ab ? "Esconder histórico" : "Histórico") + "</button></div></div>";
      });
      h += "</div><div style='padding:8px 14px;border-top:1px solid #eee;color:#777;font-size:11px'>Alt+C recolhe · Alt+N comentar · Alt+D lápis · Alt+L lista · Esc fecha. Nada é apagado: cancelados ficam no histórico.</div></div>";
      raiz.innerHTML = h;
      var atual = raiz.querySelector(".cmr-lista");
      if (atual && rolagem) atual.scrollTop = rolagem;
    }
    function porId(v) { return itens.find(function (x) { return x.id === +v; }); }
    raiz.querySelectorAll("[data-a]").forEach(function (b) { b.onclick = function (ev) { ev.stopPropagation(); acao(b.dataset.a); }; });
    raiz.querySelectorAll("[data-escopo]").forEach(function (b) { b.onclick = function () { est.escopo = b.dataset.escopo; salvarEst(); desenhar(); }; });
    raiz.querySelectorAll("[data-filtro]").forEach(function (b) { b.onclick = function () { est.filtro = b.dataset.filtro; salvarEst(); desenhar(); }; });
    raiz.querySelectorAll("[data-it]").forEach(function (d) {
      d.onclick = function (ev) { if (ev.target.closest("button,a,img,.cmr-colar")) return; irAoPonto(porId(d.dataset.it)); };
    });
    raiz.querySelectorAll("[data-ir]").forEach(function (b) { b.onclick = function () { if (API.abrirComentario) irAoPonto(porId(b.dataset.ir)); else API.ir(porId(b.dataset.ir)); }; });
    raiz.querySelectorAll("[data-resolver]").forEach(function (b) { b.onclick = function () { enviar({ acao: "resolver", id: +b.dataset.resolver }); }; });
    raiz.querySelectorAll("[data-cancelar]").forEach(function (b) { b.onclick = function () { dialogo("Cancelar o comentário " + rot(b.dataset.cancelar) + "? Ele continua no histórico.", "", false, "Cancelar o comentário").then(function (v) { if (v) enviar({ acao: "cancelar", id: +b.dataset.cancelar }); }); }; });
    raiz.querySelectorAll("[data-reabrir]").forEach(function (b) { b.onclick = function () { dialogo("Reabrir o " + rot(b.dataset.reabrir) + ". O que ainda falta? (opcional)", "", true, "Reabrir").then(function (t) { if (t === null) return; enviar({ acao: "reabrir", id: +b.dataset.reabrir, comentario: t.trim() }); }); }; });
    raiz.querySelectorAll("[data-editar]").forEach(function (b) { b.onclick = function () { var i = porId(b.dataset.editar); dialogo("Editar o comentário " + rot(i.id), i.comentario, true, "Salvar").then(function (t) { if (t && t.trim()) enviar({ acao: "editar", id: i.id, comentario: t.trim() }); }); }; });
    raiz.querySelectorAll("[data-ampliar]").forEach(function (im) { im.onclick = function (ev) { ev.stopPropagation(); ampliar(im.dataset.ampliar); }; });
    raiz.querySelectorAll("[data-colar]").forEach(function (b) {
      b.onclick = function (ev) {
        ev.stopPropagation();
        var id = +b.dataset.colar, alvoColar = document.createElement("div");
        alvoColar.className = "cmr-colar"; alvoColar.tabIndex = 0; alvoColar.textContent = "Agora tecle Ctrl+V para colar a imagem no " + rot(id) + " (Esc desiste).";
        b.parentNode.after(alvoColar); alvoColar.focus();
        alvoColar.onpaste = function (e2) { var ims = imagensDoColar(e2); e2.preventDefault(); if (!ims.length) { alvoColar.textContent = "Não há imagem copiada. Copie a imagem (ou tire o print) e tecle Ctrl+V de novo."; return; } alvoColar.textContent = "Guardando…"; enviar({ acao: "imagens", id: id }, ims); };
        alvoColar.onkeydown = function (e2) { if (e2.key === "Escape") { e2.stopPropagation(); alvoColar.remove(); } };
        alvoColar.onblur = function () { setTimeout(function () { if (alvoColar.isConnected && alvoColar.textContent.indexOf("Guardando") < 0) alvoColar.remove(); }, 200); };
      };
    });
    raiz.querySelectorAll("[data-hist]").forEach(function (b) { b.onclick = function () { aberto[+b.dataset.hist] = !aberto[+b.dataset.hist]; desenhar(); }; });
  }

  function acao(a) {
    if (a === "ponto" || a === "lapis") { comecar(a); return; }
    if (a === "painel") est.painel = true;
    if (a === "fechar") { est.painel = false; focoId = null; }
    if (a === "pinos") est.pinos = !est.pinos;
    if (a === "lado") est.lado = est.lado === "dir" ? "esq" : "dir";
    if (a === "min") { est.min = true; est.painel = false; }
    if (a === "destino") { trocarDestino(); return; }
    if (a === "iniciar") { enviar({ acao: "iniciar" }).then(function () { mensagem = "Pedido enviado. Quem ajusta marca cada um como “Ajustado: confira”."; desenhar(); }); return; }
    salvarEst(); desenhar();
  }

  // --- Comentar num ponto ---
  var dica = null;
  function mostrarDica(t) { sairDica(); dica = document.createElement("div"); dica.className = "cmr-dica"; dica.textContent = t; document.body.appendChild(dica); }
  function sairDica() { if (dica) { dica.remove(); dica = null; } }
  function comecar(tipo) {
    est.min = false; salvarEst(); modo = tipo; desenhar();
    if (tipo === "ponto") mostrarDica("Clique no ponto da tela que quer comentar · Esc cancela");
    else iniciarLapis();
  }
  function parar() { modo = null; sairDica(); if (alvoHover) { alvoHover.classList.remove("cmr-hover"); alvoHover = null; } var t = document.querySelector(".cmr-tela"); if (t) t.remove(); desenhar(); }

  document.addEventListener("mouseover", function (e) {
    if (modo !== "ponto" || ehNosso(e.target)) return;
    if (alvoHover) alvoHover.classList.remove("cmr-hover");
    alvoHover = e.target; alvoHover.classList.add("cmr-hover");
  }, true);
  ["pointerdown", "mousedown", "mouseup", "dblclick"].forEach(function (tipo) {
    document.addEventListener(tipo, function (e) { if (modo === "ponto" && !ehNosso(e.target)) { e.preventDefault(); e.stopPropagation(); } }, true);
  });
  document.addEventListener("click", function (e) {
    if (modo !== "ponto" || ehNosso(e.target)) return;
    e.preventDefault(); e.stopPropagation();
    var el = e.target; parar();
    var r = el.getBoundingClientRect();
    caixa(e.pageX, e.pageY, { seletor: seletor(el), texto_do_elemento: (el.innerText || el.value || "").trim().slice(0, 160), x: e.pageX, y: e.pageY, ox: Math.round(e.pageX - (r.left + scrollX)), oy: Math.round(e.pageY - (r.top + scrollY)) });
  }, true);

  // Captura local do conteúdo visível antes de abrir o editor, sem pedir acesso ao monitor.
  function fotoLapis(pontos) {
    var w = innerWidth, h = innerHeight, escala = Math.min(1, 1920 / w, 1440 / h);
    var copia = document.implementation.createHTMLDocument("");
    var props = ("display visibility opacity position top right bottom left z-index box-sizing width height min-width min-height max-width max-height " +
      "margin padding border border-top border-bottom border-left border-right border-radius outline box-shadow background-color background-image background-size background-position background-repeat " +
      "overflow-x overflow-y overflow-wrap white-space text-overflow text-align text-indent text-decoration text-transform direction vertical-align color font-family font-weight font-size font-style line-height letter-spacing word-spacing " +
      "flex-flow flex align-items align-self align-content justify-content justify-self justify-items gap order grid-template-rows grid-template-columns grid-column grid-row grid-auto-flow " +
      "transform transform-origin translate rotate scale object-fit object-position aspect-ratio clip-path border-collapse border-spacing table-layout list-style-type float clear " +
      "fill fill-opacity stroke stroke-width stroke-dasharray stroke-opacity stroke-linecap stroke-linejoin paint-order vector-effect text-anchor").split(" ");
    var doc = document.documentElement, sx = scrollX, sy = scrollY;
    function copiar(el) {
      var tag = el.localName;
      if (/^(script|style|link|meta|template|noscript|source|head)$/.test(tag) || el.matches('[class^="cmr-"],.cmr,[data-cmr-ignorar]')) return;
      var css = getComputedStyle(el);
      if (css.display === "none" || css.contentVisibility === "hidden" || el.matches('input[type=hidden]')) return;
      var rect = el.getBoundingClientRect();
      var visivel = rect.width && rect.height && rect.right > 0 && rect.bottom > 0 && rect.left < w && rect.top < h;
      var privado = el.matches('input[type=password],input[type=file],[data-cmr-privado],iframe,object,embed,video,audio') || css.webkitTextSecurity === "disc";
      var figura = tag === "canvas" || tag === "img";
      var svg = el.namespaceURI === "http://www.w3.org/2000/svg";
      var node = copia.createElementNS(el.namespaceURI, privado ? "div" : figura ? "img" : tag === "body" || tag === "dialog" ? "div" : tag);
      if (svg) Array.from(el.attributes).forEach(function (a) {
        if (!/^(on|style|href|xlink:href)/i.test(a.name)) node.setAttribute(a.name, a.value);
      });
      props.forEach(function (key) {
        var value = css.getPropertyValue(key);
        if (value && !/url\((?!["']?(?:data:image|#))/i.test(value)) node.style.setProperty(key, value);
      });
      if (css.position === "fixed" || el.matches("dialog[open]")) {
        Object.assign(node.style, {position:"fixed", left:rect.left+"px", top:rect.top+"px", margin:"0", transform:"none", translate:"none", right:"auto", bottom:"auto"});
        if (tag === "dialog") node.style.zIndex = "2147483647";
      } else if (el.parentElement && el.parentElement !== doc && (el.parentElement.scrollLeft || el.parentElement.scrollTop)) {
        node.style.translate = -el.parentElement.scrollLeft+"px "+(-el.parentElement.scrollTop)+"px";
      }
      if (privado) { node.style.background = "#cbd5e1"; return node; }
      if (figura) {
        if (visivel && css.visibility === "visible" && css.opacity !== "0") {
          try {
            if (tag === "canvas") node.src = el.toDataURL("image/png");
            else if (el.complete && el.naturalWidth) {
              var buf = document.createElement("canvas");
              buf.width = Math.min(el.naturalWidth, 2048); buf.height = Math.round(buf.width * el.naturalHeight / el.naturalWidth);
              buf.getContext("2d").drawImage(el, 0, 0, buf.width, buf.height);
              node.src = buf.toDataURL();
            }
          } catch (e) { if (tag === "canvas") throw e; }
        }
        return node;
      }
      if (tag === "input") {
        node.type = el.type; node.setAttribute("value", el.value);
        if (el.checked) node.setAttribute("checked", "");
      }
      if (tag === "textarea") { node.textContent = el.value; return node; }
      if (tag === "option" && el.selected) node.setAttribute("selected", "");
      if (tag === "details" && el.open) node.setAttribute("open", "");
      if (el.placeholder) node.setAttribute("placeholder", el.placeholder);
      if (el.colSpan > 1) node.colSpan = el.colSpan;
      if (el.rowSpan > 1) node.rowSpan = el.rowSpan;
      Array.from(el.childNodes).forEach(function (child) {
        var next = child.nodeType === 3 ? copia.createTextNode(child.nodeValue) : child.nodeType === 1 && copiar(child);
        if (next) node.appendChild(next);
      });
      return node;
    }
    return new Promise(function (resolve, reject) {
      if (typeof CFG.antesDaCaptura === "function") CFG.antesDaCaptura();
      var raiz = copia.createElement("div");
      raiz.style.cssText = "position:relative;left:"+(-sx)+"px;top:"+(-sy)+"px;width:"+doc.clientWidth+"px;height:"+doc.clientHeight+"px;background-color:"+getComputedStyle(doc).backgroundColor;
      raiz.appendChild(copiar(document.body));
      var xml = new XMLSerializer().serializeToString(raiz);
      var fonte = '<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'"><foreignObject width="100%" height="100%">'+xml+'</foreignObject></svg>';
      var img = new Image();
      var timer = setTimeout(function () { img.onload = img.onerror = null; reject(new Error("Tempo de captura excedido")); }, 6000);
      img.onerror = function () { clearTimeout(timer); reject(new Error("Não foi possível ler a página")); };
      img.onload = function () {
        try {
          var canvas = document.createElement("canvas");
          canvas.width = Math.round(w * escala); canvas.height = Math.round(h * escala);
          var g = canvas.getContext("2d");
          g.scale(escala, escala); g.fillStyle = "white"; g.fillRect(0, 0, w, h);
          g.drawImage(img, 0, 0);
          g.lineJoin = g.lineCap = "round"; g.strokeStyle = LARANJA; g.lineWidth = 3;
          g.beginPath(); pontos.forEach(function (p) { g.lineTo(p[0], p[1]); }); g.stroke();
          canvas.toBlob(function (file) { clearTimeout(timer); if (file) resolve(file); else reject(new Error("Imagem vazia")); }, "image/png");
        } catch (e) { clearTimeout(timer); reject(e); }
      };
      img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(fonte);
    });
  }

  // --- Lápis ---
  function iniciarLapis() {
    mostrarDica(CFG.capturaLapis === false ? "Circule com o mouse o que quer comentar · Esc cancela" : "Circule para anexar uma captura da página · Esc cancela");
    var tela = document.createElement("div"); tela.className = "cmr-tela"; document.body.appendChild(tela);
    var linha = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    linha.setAttribute("style", "position:fixed;inset:0;width:100%;height:100%;pointer-events:none");
    var pl = document.createElementNS("http://www.w3.org/2000/svg", "polyline");
    pl.setAttribute("fill", "none"); pl.setAttribute("stroke", LARANJA); pl.setAttribute("stroke-width", "3"); pl.setAttribute("stroke-linecap", "round"); pl.setAttribute("stroke-linejoin", "round");
    linha.appendChild(pl); tela.appendChild(linha);
    var pts = [], desenhando = false;
    tela.addEventListener("pointerdown", function (e) { desenhando = true; pts = [[e.clientX, e.clientY]]; tela.setPointerCapture(e.pointerId); });
    tela.addEventListener("pointermove", function (e) {
      if (!desenhando) return; pts.push([e.clientX, e.clientY]);
      pl.setAttribute("points", pts.map(function (p) { return p.join(","); }).join(" "));
    });
    tela.addEventListener("pointerup", function () {
      if (!desenhando) return; desenhando = false;
      if (pts.length < 3) return;
      var xs = pts.map(function (p) { return p[0]; }), ys = pts.map(function (p) { return p[1]; });
      var minx = Math.min.apply(null, xs), miny = Math.min.apply(null, ys), maxx = Math.max.apply(null, xs), maxy = Math.max.apply(null, ys);
      tela.style.display = "none";
      var el = document.elementFromPoint((minx + maxx) / 2, (miny + maxy) / 2) || document.body;
      while (el && ehNosso(el)) el = el.parentElement;
      while (el && el !== document.body) { var r0 = el.getBoundingClientRect(); if (r0.left <= minx + 4 && r0.top <= miny + 4 && r0.right >= maxx - 4 && r0.bottom >= maxy - 4) break; el = el.parentElement; }
      el = el || document.body;
      var r = el.getBoundingClientRect();
      var desenho = pts.filter(function (p, k) { return k % 2 === 0 || k === pts.length - 1; }).map(function (p) { return [Math.round(p[0] - r.left), Math.round(p[1] - r.top)]; });
      var px = maxx + scrollX, py = miny + scrollY;
      parar();
      var foto = CFG.capturaLapis === false ? null : fotoLapis(pts);
      svgTemp(desenho, r.left + scrollX, r.top + scrollY);
      caixa(px, py, { seletor: el === document.body ? "" : seletor(el), texto_do_elemento: (el.innerText || "").trim().slice(0, 160), x: px, y: py, ox: Math.round(maxx - r.left), oy: Math.round(miny - r.top), desenho: desenho, desenho_x: Math.round(r.left + scrollX), desenho_y: Math.round(r.top + scrollY) }, foto);
    });
  }
  var temp = null;
  function svgTemp(desenho, bx, by) {
    temp = document.createElementNS("http://www.w3.org/2000/svg", "polyline");
    temp.setAttribute("points", desenho.map(function (p) { return (bx + p[0]) + "," + (by + p[1]); }).join(" "));
    temp.setAttribute("fill", "none"); temp.setAttribute("stroke", LARANJA); temp.setAttribute("stroke-width", "3"); temp.setAttribute("stroke-dasharray", "6 4");
    svg.setAttribute("width", document.documentElement.scrollWidth); svg.setAttribute("height", document.documentElement.scrollHeight);
    svg.appendChild(temp);
  }

  // Ditado: o texto aparece enquanto a pessoa fala e pode ser corrigido antes de salvar. "Desfazer a fala" tira a última fala.
  // Motor: o ditado do Claude (página do Design, via armazém) ou o reconhecimento de voz do navegador (Chrome/Edge, pt-BR).
  // Sem nenhum dos dois, o botão nem aparece.
  function ditado(cx, ta) {
    var claudeD = API.ditado, Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!claudeD && !Rec) return { parar: function () {} };
    var mic = document.createElement("button"); mic.type = "button"; mic.className = "cmr-mic"; mic.textContent = "🎤 Falar";
    var desf = document.createElement("button"); desf.type = "button"; desf.textContent = "Desfazer a fala"; desf.hidden = true;
    var aviso = document.createElement("div"); aviso.className = "cmr-ouvindo"; aviso.hidden = true;
    cx.insertBefore(mic, cx.querySelector(".s")); cx.insertBefore(desf, cx.querySelector(".s"));
    cx.insertBefore(aviso, mic);
    var rec = null, ligado = false, antes = "", depois = "", final = "", anterior = null, solta = [];
    function juntar(a, b) { return a && b && !/\s$/.test(a) && !/^\s/.test(b) ? a + " " + b : a + b; }
    function mostrar(provisorio) {
      var dito = (final + (provisorio ? " " + provisorio : "")).replace(/\s+/g, " ").trim();
      var meio = juntar(antes, dito);
      ta.value = juntar(meio, depois);
      ta.selectionStart = ta.selectionEnd = meio.length;
    }
    function visual(ouvindo, texto) {
      mic.textContent = ouvindo ? "■ Parar" : "🎤 Falar"; mic.classList.toggle("ouvindo", ouvindo);
      if (texto) { aviso.textContent = texto; aviso.hidden = false; } else aviso.hidden = true;
    }
    var OUVINDO = "Ouvindo… fale e o texto vai aparecendo. Clique em Parar quando terminar.";
    function preparar() {
      anterior = ta.value; desf.hidden = false;
      var i = ta.selectionStart != null ? ta.selectionStart : ta.value.length;
      antes = ta.value.slice(0, i); depois = ta.value.slice(ta.selectionEnd != null ? ta.selectionEnd : i); final = "";
    }
    if (claudeD) {
      solta.push(claudeD.onPartial(function (e) { if (ligado) mostrar(e.text); }));
      solta.push(claudeD.onFinal(function (e) { if (ligado || claudeD.active()) { final += " " + e.text; mostrar(""); } }));
      solta.push(claudeD.onState(function (e) {
        if (e.state === "idle") {
          ligado = false;
          var r = e.reason, t = "";
          if (r === "not_granted") t = "O ditado não foi liberado. Libere no menu Permissões da página, ou use Windows + H.";
          else if (r === "unavailable") { t = "Ditado indisponível aqui. Use Windows + H."; mic.hidden = true; }
          else if (r === "rate_limited" || r === "upstream_error") t = "O ditado parou. Clique em Falar de novo.";
          visual(false, t);
        } else { ligado = true; visual(true, OUVINDO); }
      }));
    }
    function parar() {
      if (claudeD) { if (claudeD.active()) claudeD.stop().catch(function () {}); ligado = false; visual(false, ""); return; }
      ligado = false;
      if (rec) { try { rec.stop(); } catch (e) { } }
      visual(false, "");
    }
    function comecarClaude() {
      preparar(); ligado = true; visual(true, "Preparando o microfone…");
      claudeD.start().catch(function (e) {
        ligado = false;
        var c = e && e.code;
        visual(false, c === "not_granted" ? "O ditado não foi liberado. Use Windows + H." : c === "unavailable" ? "Ditado indisponível aqui. Use Windows + H." : c === "dismissed" ? "" : "O ditado não começou. Clique em Falar de novo.");
      });
    }
    function comecarNavegador() {
      preparar();
      try { rec = new Rec(); } catch (e) { visual(false, "Ditado indisponível aqui."); return; }
      rec.lang = "pt-BR"; rec.continuous = true; rec.interimResults = true;
      rec.onresult = function (ev) {
        var provisorio = "";
        for (var k = ev.resultIndex; k < ev.results.length; k++) {
          var t = ev.results[k][0].transcript;
          if (ev.results[k].isFinal) final += " " + t; else provisorio += t;
        }
        mostrar(provisorio);
      };
      rec.onerror = function (ev) {
        if (ev.error === "no-speech") return;
        ligado = false;
        visual(false, ev.error === "not-allowed" || ev.error === "service-not-allowed" ? "O navegador não liberou o microfone. Libere no cadeado da barra de endereço." : "O ditado parou (" + ev.error + "). Clique em Falar de novo.");
      };
      rec.onend = function () { if (ligado) { try { rec.start(); } catch (e) { parar(); } } }; // pausa longa: continua ouvindo
      ligado = true;
      try { rec.start(); } catch (e) { parar(); return; }
      visual(true, OUVINDO);
    }
    // O ditado do Claude precisa ser chamado direto do clique, sem nada antes.
    mic.onclick = function () { if (ligado) parar(); else if (claudeD) comecarClaude(); else comecarNavegador(); ta.focus(); };
    desf.onclick = function () { parar(); if (anterior != null) { ta.value = anterior; anterior = null; } desf.hidden = true; ta.focus(); };
    return { parar: function () { parar(); solta.forEach(function (f) { try { f(); } catch (e) {} }); } };
  }

  function caixa(x, y, dados, foto) {
    var cx = document.createElement("div"); cx.className = "cmr-caixa";
    cx.style.left = Math.max(8, Math.min(x, document.documentElement.scrollWidth - 360)) + "px"; cx.style.top = (y + 14) + "px";
    cx.innerHTML = "<div style='font:700 13px system-ui;margin-bottom:6px;color:" + LARANJA + "'>Novo comentário</div><textarea placeholder='O que mudar aqui? (Ctrl+V cola uma imagem)'></textarea><div class=cmr-fotos></div><button class=s>Salvar (Ctrl+Enter)</button><button class=c>Cancelar</button>";
    document.body.appendChild(cx);
    var ta = cx.querySelector("textarea"); ta.focus();
    var voz = ditado(cx, ta), coladas = [], fotos = cx.querySelector(".cmr-fotos");
    var urls = [], captura, gravar = cx.querySelector(".s");
    function liberar() { urls.forEach(function (u) { URL.revokeObjectURL(u); }); urls = []; }
    if (foto) {
      var avisoFoto = document.createElement("div");
      avisoFoto.setAttribute("role", "status");
      avisoFoto.style.cssText = "font-size:12px;line-height:1.3;margin-top:6px";
      fotos.before(avisoFoto);
      avisoFoto.textContent = "Capturando a página…";
      gravar.disabled = true;
      foto.then(function (blob) {
        if (!cx.isConnected) return;
        captura = blob; coladas.unshift(blob);
        avisoFoto.textContent = "Captura do lápis · clique para ampliar ou × para retirar";
        mostrarColadas();
      }, function () {
        avisoFoto.textContent = "Captura indisponível. O traçado foi mantido. Cole um print com Ctrl+V se precisar.";
      }).finally(function () { gravar.disabled = false; });
    }
    function mostrarColadas() {
      liberar();
      if (captura && !coladas.includes(captura)) avisoFoto.remove();
      fotos.innerHTML = "";
      coladas.forEach(function (im, k) {
        var sp = document.createElement("span"), img = document.createElement("img"), xb = document.createElement("button");
        img.src = URL.createObjectURL(im); urls.push(img.src);
        img.alt = im === captura ? "Captura da página com o traçado" : "Imagem colada";
        if (im === captura) img.style.objectFit = "contain";
        img.onclick = function () { ampliar(img.src); };
        xb.type = "button"; xb.textContent = "×"; xb.title = "Tirar a imagem"; xb.onclick = function () { coladas.splice(k, 1); mostrarColadas(); ta.focus(); };
        sp.appendChild(img); sp.appendChild(xb); fotos.appendChild(sp);
      });
    }
    cx.addEventListener("paste", function (ev) { var ims = imagensDoColar(ev); if (!ims.length) return; ev.preventDefault(); coladas = coladas.concat(ims).slice(0, gravar.disabled ? 5 : 6); mostrarColadas(); });
    function fechar() { liberar(); voz.parar(); cx.remove(); if (temp) { temp.remove(); temp = null; } }
    function salvar() {
      if (gravar.disabled) return;
      if (!ta.value.trim()) { ta.focus(); return; }
      dados.acao = "novo"; API.completar(dados);
      dados.largura = innerWidth; dados.comentario = ta.value.trim();
      var ims = coladas.slice(); fechar(); enviar(dados, ims);
    }
    cx.querySelector(".s").onclick = salvar;
    cx.querySelector(".c").onclick = fechar;
    ta.onkeydown = function (ev) { if (ev.key === "Enter" && ev.ctrlKey) salvar(); if (ev.key === "Escape") fechar(); };
  }

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { if (modo) { parar(); return; } if (est.painel) { acao("fechar"); return; } }
    if (!e.altKey) return;
    var k = e.key.toLowerCase();
    if (k === "c") { e.preventDefault(); est.min = !est.min; if (est.min) est.painel = false; salvarEst(); desenhar(); }
    if (k === "n") { e.preventDefault(); comecar("ponto"); }
    if (k === "d") { e.preventDefault(); comecar("lapis"); }
    if (k === "l") { e.preventDefault(); est.painel = !est.painel; est.min = false; salvarEst(); desenhar(); }
  });

  var primeira = true;
  window.addEventListener("load", desenharPinos);
  API.ouvir(function (lista, ehGestor) {
    itens = lista; gestor = ehGestor;
    if (modo || document.querySelector(".cmr-caixa")) { desenharPinos(); return; }
    desenhar();
    if (primeira) {
      primeira = false;
      var m = API.focoPedido();
      if (m) setTimeout(function () { var i = itens.find(function (x) { return x.id === m; }); if (i) { abrirNoItem(i.id); irAoPonto(i); } }, 400);
    }
  });
  // As telas do protótipo mudam de tamanho ao abrir janelas e grupos: os números acompanham.
  new ResizeObserver(function () { if (!modo) desenharPinos(); }).observe(document.body);
  window.addEventListener("resize", desenharPinos);
})();

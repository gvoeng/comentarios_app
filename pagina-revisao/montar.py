"""Monta a página de revisão de um canvas do Design.
Uso: python3 montar.py <pasta_com_project> <pasta_saida> <titulo> <url_do_canvas> <dc-runtime.js>
A pasta de entrada tem project/canvas.json e os .dc.html (como lidos do canvas).
Opcional: PREFIXO (ex.: FIN, numera FIN-1…); DESTINO_PROJETO, DESTINO_CONVERSA, DESTINO_LINK = responsável inicial pelos ajustes;
GESTOR = nome que aparece no histórico (padrão "Gestor")."""
import json, os, shutil, sys, time
src, out, titulo, url, runtime = sys.argv[1:6]
tpl = os.path.dirname(os.path.abspath(__file__))
proj = os.path.join(src, "project")
c = json.load(open(os.path.join(proj, "canvas.json"), encoding="utf-8"))
paginas = {p["id"]: p["name"] for p in c.get("pages", [])}
primeira = c.get("pages", [{}])[0].get("id") if c.get("pages") else None
ordem_pag = [p["id"] for p in c.get("pages", [])] or [None]
telas = []
for pid in ordem_pag:
    for k in c["order"]:
        b = c["boards"][k]
        if (b.get("page") or primeira) != pid or k.startswith("ds/"):
            continue
        telas.append({"arquivo": k, "titulo": b.get("title") or k[:-8], "grupo": paginas.get(pid, "Telas")})
os.makedirs(os.path.join(out, "telas"), exist_ok=True)
for t in telas:
    shutil.copy(os.path.join(proj, t["arquivo"]), os.path.join(out, "telas", t["arquivo"]))
if os.path.isdir(os.path.join(proj, "ds")):
    shutil.copytree(os.path.join(proj, "ds"), os.path.join(out, "telas", "ds"), dirs_exist_ok=True)
shutil.copy(runtime, os.path.join(out, "telas", "support.js"))
shutil.copy(os.path.join(tpl, "index.html"), os.path.join(out, "index.html"))
shutil.copy(os.path.join(tpl, "..", "comentarios.js"), os.path.join(out, "comentarios.js"))
destino = {k: os.environ.get("DESTINO_" + k.upper(), "") for k in ("projeto", "conversa", "link")}
json.dump({"titulo": titulo, "canvas": url, "versao": str(int(time.time())), "destino": destino, "prefixo": os.environ.get("PREFIXO", ""), "gestor": os.environ.get("GESTOR", "Gestor"), "telas": telas},
          open(os.path.join(out, "revisao.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(len(telas), "telas")

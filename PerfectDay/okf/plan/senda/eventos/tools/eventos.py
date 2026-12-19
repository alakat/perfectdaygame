#!/usr/bin/env python3
"""Fichas de eventos de La Senda (ESP-014): validación, inventario de imágenes y volcado a la web.

Uso: eventos.py validar | inventario | imagenes | db
  validar     comprueba las fichas de encuentros.json y encrucijadas-*.json contra ESP-014.
  inventario  escribe okf/arte/assets/inventario/eventos.json (+ .listo) para el pipeline de ChatGPT.
  imagenes    copia las imágenes generadas a web/arte/ev-<id>.jpg y escribe web/data/imagenes.json.
  db          escribe web/data/fichas.json: las fichas base que carga la web (lo que Miki guarda vive en su base de datos).
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

AQUI = Path(__file__).resolve().parent.parent
PD = AQUI.parents[3]
ASSETS = PD / "okf/arte/assets"
FICHEROS = ["encuentros.json", "encuentros-2.json", "encrucijadas-1.json", "encrucijadas-2.json", "encrucijadas-3.json", "encrucijadas-4.json"]
TONOS = ("negativo", "gris", "positivo")
# Reparto de las fichas vivas (las descartadas no cuentan). ESP-015 §2: 23 encuentros y 32 encrucijadas.
OBJ = {"encuentro": {"negativo": 17, "gris": 5, "positivo": 1}, "encrucijada": {"negativo": 6, "gris": 19, "positivo": 7}}
ESTADOS = ("aprobado", "cambiar", "descartado")
# Vocabulario de efectos (ESP-015 §6.4) y condiciones (§6.5).
KINDS = {"provisiones", "reloj", "marchaSiguiente", "plaza", "herir", "curar", "afliccion", "bendicion", "cicatriz",
         "experiencia", "nivel", "ensenanza", "ascender", "reclutar", "invitado", "ausentar", "expulsar", "reliquia",
         "maldicion", "legendario", "modificadorSiguiente", "combate", "ruta", "marca"}
NUEVOS = {"nivel", "marca", "invitado", "legendario"}  # kinds que estrenan estas fichas: llevan "nuevo": true
CONDS = {"marca", "tieneReliquia", "unidadesMin", "tieneCicatrizNegativa", "tieneMaldicion", "tieneAfliccion",
         "provisionesMin", "plazaLibre", "luz", "acto"}
BASES = ("max", "actual")
# Las fichas que escribe Miki en la web no traen arte ni lore: lo completa la tarea de imágenes.
OBLIG = ("id", "tipo", "nombre", "tono", "actos", "lugar", "frecuencia", "texto")
OBLIG_DISENO = OBLIG + ("recursos", "descripcion", "lore", "impacto", "estiloVisual", "promptImagen", "checklist")
BUENOS = {"provisiones+", "curar", "experiencia", "reclutar", "ascender", "bendicion", "marchaSiguiente"}


def cargar() -> list[dict]:
    out = []
    for f in FICHEROS:
        p = AQUI / f
        if p.exists():
            for i, e in enumerate(json.loads(p.read_text())):
                e["_f"] = f
                out.append(e)
    return out


def tiradas(e: dict):
    if e.get("tirada") and e["tirada"].get("resultados"):
        yield "evento", e["tirada"]
    for o in e.get("opciones") or []:
        if o.get("tirada") and o["tirada"].get("resultados"):
            yield o.get("id", "?"), o["tirada"]


def efectos(e: dict):
    for _, t in tiradas(e):
        for r in t["resultados"]:
            yield from r.get("efectos") or []
    for o in e.get("opciones") or []:
        yield from o.get("efectos") or []
        yield from o.get("costeEfectos") or []
        yield from o.get("alternativa") or []


def validar(fs: list[dict]) -> int:
    err = []
    ids = [e["id"] for e in fs]
    for i in {x for x in ids if ids.count(x) > 1}:
        err.append(f"id repetido: {i}")
    cuenta = {t: {k: 0 for k in TONOS} for t in OBJ}
    descartadas = [e["id"] for e in fs if e.get("estado") == "descartado"]
    for e in fs:
        w = lambda m: err.append(f"{e['_f']}:{e.get('id')}: {m}")
        if e.get("estado") not in ESTADOS:
            w(f"estado inválido: {e.get('estado')!r}")
        if e.get("estado") == "descartado":
            continue  # fuera del reparto y de las demás comprobaciones
        de_miki = e.get("origen") == "miki"
        for k in (OBLIG if de_miki else OBLIG_DISENO):
            if not e.get(k):
                w(f"falta {k}")
        if e.get("tipo") not in OBJ or e.get("tono") not in TONOS:
            w("tipo o tono inválido")
            continue
        cuenta[e["tipo"]][e["tono"]] += 1
        ops = e.get("opciones") or []
        # DEC-135: una opción sin tirada no puede hacer perder nada
        for o in ops:
            sin = not (o.get("tirada") or {}).get("resultados")
            combate = any(x.get("kind") == "combate" for x in (o.get("efectos") or []))
            if sin and (o.get("pierde") or "").strip() and not combate:
                w(f"opción {o.get('id')} pierde algo sin tirada")
            if not sin and (o.get("pierde") or "").strip():
                w(f"opción {o.get('id')} con tirada y pérdida fija fuera de ella")
        ts = list(tiradas(e))
        for nombre, t in ts:
            s = sum(r.get("prob", 0) for r in t["resultados"])
            if s != 100:
                w(f"tirada {nombre} suma {s}")
            if not 2 <= len(t["resultados"]) <= 3:
                w(f"tirada {nombre} con {len(t['resultados'])} resultados")
        if e["tipo"] == "encuentro":
            if not ops and not (e.get("tirada") or {}).get("resultados"):
                w("encuentro sin elección y sin tirada")
            # una opción sin tirada solo vale si es un coste cierto (DEC-135: se enseña antes de elegir)
            if ops and any(not (o.get("tirada") or {}).get("resultados") and not o.get("costeEfectos") for o in ops):
                w("encuentro con elección: alguna opción sin tirada y sin coste")
            if len(ops) == 1:
                w("encuentro con una sola opción")
        else:
            if not 2 <= len(ops) <= 3:
                w(f"encrucijada con {len(ops)} opciones")
        n = len((e.get("descripcion") or "").split())
        if n < 90 and not de_miki:
            w(f"descripción corta ({n} palabras)")
        if e.get("aparicion") not in (None, "forzada"):
            w(f"aparicion inválida: {e.get('aparicion')!r}")
        if e.get("aparicion") == "forzada" and not e.get("condiciones"):
            w("aparicion forzada sin condiciones")
        for c in e.get("condiciones") or []:
            if not set(c) <= CONDS:
                w(f"condición desconocida: {c}")
        for o in ops:
            for c in o.get("condiciones") or []:
                if not set(c) <= CONDS:
                    w(f"opción {o.get('id')}: condición desconocida {c}")
            if (o.get("oculta") or o.get("alternativa")) and not o.get("condiciones"):
                w(f"opción {o.get('id')}: oculta/alternativa sin condiciones")
        for nombre, t in ts:
            for r in t["resultados"]:
                if "sustitutoSiLlena" in r and not 1 <= r["sustitutoSiLlena"] <= len(t["resultados"]):
                    w(f"tirada {nombre}: sustitutoSiLlena fuera de rango")
        for ef in efectos(e):
            k = ef.get("kind")
            if k not in KINDS:
                w(f"efecto desconocido: {k}")
            if k in NUEVOS and not ef.get("nuevo"):
                w(f"efecto {k} sin 'nuevo': true")
            if k == "provisiones" and not (isinstance(ef.get("cantidad"), int) or ef.get("cantidad") == "todas"):
                w(f"provisiones con cantidad inválida: {ef.get('cantidad')!r}")
            if k == "herir" and ef.get("base", "max") not in BASES:
                w(f"herir con base inválida: {ef.get('base')!r}")
            if ef.get("kind") == "curar":
                if ef.get("fraccion", 0) > 0.2:
                    w("curación mayor del 20 %")
                if e["tono"] == "negativo":
                    w("curación en evento negativo")
            if ef.get("kind") == "plaza" and ef.get("delta", 0) < 0 and not ef.get("batallas"):
                w("pérdida de plaza no temporal")
        pi = re.sub(r"(no|without|never)[^.]*?cross(es)?", "", (e.get("promptImagen") or "").lower())
        if re.search(r"\bcross(es)?\b", pi):
            w("el prompt de imagen pide una cruz")
    for t, obj in OBJ.items():
        if cuenta[t] != obj:
            err.append(f"reparto de {t}: {cuenta[t]} (objetivo {obj})")
    vivas = len(fs) - len(descartadas)
    print(f"{vivas} fichas vivas (descartadas: {', '.join(descartadas) or 'ninguna'}) · {json.dumps(cuenta, ensure_ascii=False)}")
    for x in err:
        print("  -", x)
    print("VALIDACIÓN:", "OK" if not err else f"{len(err)} avisos")
    return len(err)


def inventario(fs: list[dict]) -> None:
    inv = []
    for e in fs:
        if e.get("estado") == "descartado" or not e.get("promptImagen"):
            continue  # las de Miki sin arte las completa la tarea de imágenes
        enc = e["tipo"] == "encuentro"
        inv.append({
            "id": "ev-" + e["id"].replace("_", "-"),
            "nombre": ("Viñeta: " if enc else "Lámina: ") + e["nombre"],
            "tipo": "vineta" if enc else "lamina",
            "prioridad": 1,
            "refs": ["mockup"],
            "luz_max": 110 if enc else 255,
            "descripcion": e["promptImagen"],
            "checklist": e.get("checklist") or [],
        })
    p = ASSETS / "inventario/eventos.json"
    p.write_text(json.dumps(inv, ensure_ascii=False, indent=1))
    (ASSETS / "inventario/eventos.listo").write_text("")
    print(f"{len(inv)} assets en {p}")


def imagenes(fs: list[dict]) -> None:
    from PIL import Image
    arte = AQUI / "web/arte"
    arte.mkdir(parents=True, exist_ok=True)
    estado = json.loads((ASSETS / "estado.json").read_text())["assets"]
    man, falta = {}, []
    for e in fs:
        aid = "ev-" + e["id"].replace("_", "-")
        src = ASSETS / "salida" / aid / f"{aid}.png"
        if not src.exists() and (ASSETS / "salida" / aid / "crudo.png").exists():
            src = ASSETS / "salida" / aid / "crudo.png"
        if not src.exists():
            falta.append(e["id"])
            continue
        im = Image.open(src).convert("RGB")
        w, h = im.size
        nh = round(w * 9 / 16)
        if nh < h:
            im = im.crop((0, (h - nh) // 2, w, (h - nh) // 2 + nh))
        im = im.resize((960, 540), Image.LANCZOS)
        im.save(arte / f"{aid}.jpg", quality=86)
        man[e["id"]] = f"arte/{aid}.jpg"
    (AQUI / "web/data/imagenes.json").write_text(json.dumps(man, ensure_ascii=False, indent=0))
    est = {}
    for e in fs:
        s = estado.get("ev-" + e["id"].replace("_", "-"), {}).get("estado", "?")
        est[s] = est.get(s, 0) + 1
    print(f"{len(man)} imágenes copiadas · faltan {len(falta)}: {', '.join(falta)} · estados del pipeline: {est}")


def db(fs: list[dict]) -> None:
    docs = []
    orden = {"encuentro": 0, "encrucijada": 0}
    for e in fs:
        d = {k: v for k, v in e.items() if not k.startswith("_")}
        orden[e["tipo"]] += 1
        d.update(v=2, rev=e.get("rev", 1), estado=e.get("estado", ""), comentario="", origen=e.get("origen", "2026-12-16"), orden=orden[e["tipo"]])
        d.setdefault("tier", "")
        d.setdefault("tirada", None)
        d.setdefault("opciones", [])
        for o in d["opciones"]:
            o.setdefault("tirada", None)
            for k in ("coste", "gana", "pierde", "recurso"):
                o[k] = o.get(k) or ""
        docs.append(d)
    (AQUI / "web/data/fichas.json").write_text("[\n" + ",\n".join(json.dumps(d, ensure_ascii=False) for d in docs) + "\n]\n")
    print(f"{len(docs)} fichas en web/data/fichas.json")


if __name__ == "__main__":
    fs = cargar()
    cmd = sys.argv[1] if len(sys.argv) > 1 else "validar"
    {"validar": validar, "inventario": inventario, "imagenes": imagenes, "db": db}[cmd](fs)

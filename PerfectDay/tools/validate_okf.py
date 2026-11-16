#!/usr/bin/env python3
"""Valida la documentación OKF del proyecto (DEC-013).

Comprueba en todos los .md de documentación:
  E1  frontmatter YAML presente y parseable
  E2  claves obligatorias: id, type, title, status, tags
  E3  type y status dentro de los valores permitidos
  E4  id único en todo el grafo
  E5  claves de relations permitidas
  E6  toda relación (salvo implemented_by) apunta a un id existente
  E7  todo enlace inline [[ID]] apunta a un id existente
  E8  los requisitos contienen la plantilla oficial (ID, Título, Descripción, Criterios) con el ID correcto
  E9  las decisiones contienen la plantilla oficial (ID, Fecha, Nivel, Título, Decisión, Razón, Trazabilidad, Estado)
  E10 las historias de usuario (type: hu, en okf/hu) contienen la plantilla oficial HU completa y en orden
      (ID, Título, Actor, Acción, Beneficio, Descripción, Escenario, Happy Path, Errores, Criterios, Dependencias)
      con el ID correcto; cada campo debe empezar una línea

Uso:
  python3 tools/validate_okf.py                 # valida el proyecto
  python3 tools/validate_okf.py --root DIR      # valida otro árbol (data sets de test)
  python3 tools/validate_okf.py --json out.json # además vuelca el resultado en JSON
Código de salida: 0 sin errores, 1 con errores.
"""
import argparse, json, os, re, sys

try:
    import yaml
except ImportError:  # pragma: no cover
    sys.exit("Falta PyYAML: pip install pyyaml")

TYPES = {"decision", "requisito", "hu", "especificacion", "glosario", "indice", "doc", "test", "dataset"}
STATUS = {"borrador", "vigente", "sustituida", "obsoleto"}
REL_KEYS = {"supersedes", "traces_to", "implemented_by", "depends_on", "refines", "related"}
REQUIRED = ["id", "type", "title", "status", "tags"]
DOC_DIRS = ["okf", "decisions", "tests/cases", "tests/data"]  # okf/ incluye okf/hu (historias de usuario, type: hu)
ROOT_FILES = ["GLOSARIO.md"]
EXCLUDE_PARTS = {"evidence", "results", "node_modules", "target"}
FM_RE = re.compile(r"^---\n(.*?)\n---\n", re.S)
LINK_RE = re.compile(r"\[\[([A-Za-z0-9][A-Za-z0-9_\-\.]*)\]\]")
CODE_RE = re.compile(r"```.*?```|`[^`\n]*`", re.S)
REQ_FIELDS = ["ID:", "Título:", "Descripción:", "Criterios:"]
DEC_FIELDS = ["ID:", "Fecha:", "Nivel:", "Título:", "Decisión:", "Razón:", "Trazabilidad:", "Estado:"]
HU_FIELDS = ["ID:", "Título:", "Actor:", "Acción:", "Beneficio:", "Descripción:", "Escenario:", "Happy Path:",
             "Errores:", "Criterios:", "Dependencias:"]


def field_positions(body, fields):
    """Posición de la primera línea que empieza por cada campo (-1 si no existe)."""
    pos = []
    for f in fields:
        m = re.search(rf"^{re.escape(f)}", body, re.M)
        pos.append(m.start() if m else -1)
    return pos


def collect(root, dataset_mode):
    files = []
    if dataset_mode:
        for dp, dn, fn in os.walk(root):
            files += [os.path.join(dp, f) for f in fn if f.endswith(".md")]
        return sorted(files)
    for d in DOC_DIRS:
        base = os.path.join(root, d)
        for dp, dn, fn in os.walk(base):
            if set(os.path.relpath(dp, root).split(os.sep)) & EXCLUDE_PARTS:
                continue
            # el contenido de los data sets contiene errores a propósito: solo cuentan sus descriptores
            # (tests/data/DS-*.md), no las subcarpetas con los ficheros de prueba
            if os.path.relpath(dp, root).startswith(os.path.join("tests", "data") + os.sep):
                continue
            files += [os.path.join(dp, f) for f in fn if f.endswith(".md")]
    files += [os.path.join(root, f) for f in ROOT_FILES if os.path.exists(os.path.join(root, f))]
    return sorted(files)


def validate(root, dataset_mode=False):
    errors, docs = [], {}
    files = collect(root, dataset_mode)
    parsed = []
    for path in files:
        rel = os.path.relpath(path, root)
        text = open(path, encoding="utf-8").read()
        m = FM_RE.match(text)
        if not m:
            errors.append({"code": "E1", "file": rel, "msg": "sin frontmatter YAML"})
            continue
        try:
            fm = yaml.safe_load(m.group(1)) or {}
        except yaml.YAMLError as e:
            errors.append({"code": "E1", "file": rel, "msg": f"YAML inválido: {e.__class__.__name__}"})
            continue
        missing = [k for k in REQUIRED if k not in fm]
        if missing:
            errors.append({"code": "E2", "file": rel, "msg": f"faltan claves: {', '.join(missing)}"})
            continue
        if fm["type"] not in TYPES:
            errors.append({"code": "E3", "file": rel, "msg": f"type no permitido: {fm['type']}"})
        if fm["status"] not in STATUS:
            errors.append({"code": "E3", "file": rel, "msg": f"status no permitido: {fm['status']}"})
        did = str(fm["id"])
        if did in docs:
            errors.append({"code": "E4", "file": rel, "msg": f"id duplicado {did} (también en {docs[did]})"})
        else:
            docs[did] = rel
        parsed.append((rel, fm, text[m.end():]))

    edges = 0
    for rel, fm, body in parsed:
        rels = fm.get("relations") or {}
        if not isinstance(rels, dict):
            errors.append({"code": "E5", "file": rel, "msg": "relations no es un mapa"})
            rels = {}
        for k, targets in rels.items():
            if k not in REL_KEYS:
                errors.append({"code": "E5", "file": rel, "msg": f"relación no permitida: {k}"})
                continue
            if k == "implemented_by":
                continue
            for t in targets or []:
                edges += 1
                if str(t) not in docs:
                    errors.append({"code": "E6", "file": rel, "msg": f"{k} → {t} no existe"})
        prose = CODE_RE.sub("", body)
        for t in LINK_RE.findall(prose):
            if t not in docs:
                errors.append({"code": "E7", "file": rel, "msg": f"enlace [[{t}]] no existe"})
        if fm["type"] == "requisito":
            pos = [body.find(f) for f in REQ_FIELDS]
            if -1 in pos or pos != sorted(pos):
                errors.append({"code": "E8", "file": rel, "msg": "plantilla REQ incompleta o desordenada"})
            elif not re.search(rf"ID:\s+{re.escape(str(fm['id']))}\b", body):
                errors.append({"code": "E8", "file": rel, "msg": "el ID de la plantilla no coincide con el frontmatter"})
        if fm["type"] == "decision":
            pos = [body.find(f) for f in DEC_FIELDS]
            if -1 in pos or pos != sorted(pos):
                errors.append({"code": "E9", "file": rel, "msg": "plantilla DEC incompleta o desordenada"})
        if fm["type"] == "hu":
            pos = field_positions(body, HU_FIELDS)
            if -1 in pos or pos != sorted(pos):
                missing = [f[:-1] for f, p in zip(HU_FIELDS, pos) if p == -1]
                errors.append({"code": "E10", "file": rel, "msg": "plantilla HU incompleta o desordenada"
                               + (f" (faltan: {', '.join(missing)})" if missing else "")})
            elif not re.search(rf"^ID:\s+{re.escape(str(fm['id']))}\b", body, re.M):
                errors.append({"code": "E10", "file": rel, "msg": "el ID de la plantilla no coincide con el frontmatter"})

    by_type = {}
    for _, fm, _ in parsed:
        by_type[fm["type"]] = by_type.get(fm["type"], 0) + 1
    return {"root": os.path.abspath(root), "documents": len(parsed), "edges": edges,
            "by_type": by_type, "errors": errors, "ok": not errors}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--root", default=os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    ap.add_argument("--dataset", action="store_true", help="valida todos los .md bajo --root (modo data set)")
    ap.add_argument("--json")
    a = ap.parse_args()
    res = validate(a.root, a.dataset)
    print(f"Documentos: {res['documents']} · aristas tipadas: {res['edges']} · por tipo: "
          + ", ".join(f"{k}={v}" for k, v in sorted(res['by_type'].items())))
    for e in res["errors"]:
        print(f"[{e['code']}] {e['file']}: {e['msg']}")
    print("RESULTADO:", "OK (0 errores)" if res["ok"] else f"FALLO ({len(res['errors'])} errores)")
    if a.json:
        with open(a.json, "w", encoding="utf-8") as fh:
            json.dump(res, fh, ensure_ascii=False, indent=2)
    sys.exit(0 if res["ok"] else 1)


if __name__ == "__main__":
    main()

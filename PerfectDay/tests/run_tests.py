#!/usr/bin/env python3
"""Ejecuta los casos de test ejecutables (TC-001..TC-009: validación del OKF de la iteración 0),
guarda evidencias en tests/evidence/<AAAA-MM-DD>/<TC>/ y genera tests/results/report.html.

Solo se ejecutan los casos registrados en CASES. El resto de tests/cases/TC-*.md (TC-100..TC-299, generados por
tools/gen_hu.py a partir de las historias de usuario) son definiciones para fases futuras: el informe los lista
como "pendiente de implementación" y no cuentan como PASS ni como FAIL.

Uso (desde la raíz del proyecto):  python3 tests/run_tests.py
Requisitos: Python 3 + PyYAML; Chrome (capturas) y el conversor md2html (~/.claude/tools/md_to_html/converter.py).
"""
import base64, datetime, glob, hashlib, html, json, os, re, shutil, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TESTS = os.path.join(ROOT, "tests")
DATE = datetime.date.today().isoformat()
EVID = os.path.join(TESTS, "evidence", DATE)
RES = os.path.join(TESTS, "results")
VALIDATOR = os.path.join(ROOT, "tools", "validate_okf.py")
CONVERTER = os.path.expanduser("~/.claude/tools/md_to_html/converter.py")
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
sys.path.insert(0, os.path.join(ROOT, "tools"))
import yaml  # noqa: E402


def run(cmd, cwd=ROOT):
    p = subprocess.run(cmd, cwd=cwd, capture_output=True, text=True)
    return p.returncode, p.stdout + p.stderr


def screenshot(html_path, png_path, size="1200,900"):
    if not os.path.exists(CHROME):
        return False
    subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--hide-scrollbars",
                    f"--window-size={size}", "--virtual-time-budget=4000",
                    f"--screenshot={png_path}", "file://" + html_path],
                   capture_output=True, text=True, timeout=90)
    return os.path.exists(png_path) and os.path.getsize(png_path) > 0


def console_evidence(d, title, cmd, out, code):
    """Evidencia visual de una ejecución de consola: HTML tipo terminal + captura."""
    page = os.path.join(d, "consola.html")
    open(page, "w", encoding="utf-8").write(
        "<!doctype html><meta charset='utf-8'><body style='margin:0;background:#1e1e1e;color:#ddd;"
        "font:14px/1.45 Menlo,monospace;padding:18px'>"
        f"<div style='color:#8ab4f8'>{html.escape(title)}</div>"
        f"<div style='color:#9c9'>$ {html.escape(' '.join(cmd))}</div>"
        f"<pre style='white-space:pre-wrap'>{html.escape(out)}</pre>"
        f"<div style='color:{'#9c9' if code == 0 else '#f88'}'>exit code: {code}</div></body>")
    return screenshot(page, os.path.join(d, "captura-consola.png"), "1200,700")


def validate_case(tc, root, dataset, expected_exit, expected_codes):
    d = os.path.join(EVID, tc); os.makedirs(d, exist_ok=True)
    jpath = os.path.join(d, "resultado-validador.json")
    cmd = ["python3", VALIDATOR, "--json", jpath] + (["--root", root, "--dataset"] if dataset else [])
    code, out = run(cmd)
    open(os.path.join(d, "salida.log"), "w").write(out)
    res = json.load(open(jpath))
    codes = sorted(e["code"] for e in res["errors"])
    ok = code == expected_exit and codes == sorted(expected_codes)
    console_evidence(d, tc, [os.path.relpath(c, ROOT) if os.path.isabs(c) else c for c in cmd], out, code)
    detail = f"exit {code} (esperado {expected_exit}); códigos {codes or '[]'} (esperados {sorted(expected_codes) or '[]'})"
    return ok, detail


def tree_hash(paths):
    h = hashlib.sha256()
    for p in paths:
        for f in sorted(glob.glob(os.path.join(ROOT, p, "*.md"))):
            h.update(f.encode()); h.update(open(f, "rb").read())
    return h.hexdigest()


def tc006():
    d = os.path.join(EVID, "TC-006"); os.makedirs(d, exist_ok=True)
    dirs = ["okf/requisitos", "decisions", "okf/hu", "tests/cases"]
    before = tree_hash(dirs)
    c1, o1 = run(["python3", "tools/gen_requisitos.py"])
    c2, o2 = run(["python3", "tools/gen_decisiones.py"])
    c3, o3 = run(["python3", "tools/gen_hu.py"])
    after = tree_hash(dirs)
    out = f"hash antes : {before}\n{o1}{o2}{o3}hash después: {after}\n"
    open(os.path.join(d, "salida.log"), "w").write(out)
    ok = c1 == 0 and c2 == 0 and c3 == 0 and before == after
    console_evidence(d, "TC-006", ["python3", "tools/gen_requisitos.py", "&&", "python3", "tools/gen_decisiones.py",
                                   "&&", "python3", "tools/gen_hu.py"], out, 0 if ok else 1)
    return ok, f"hashes {'iguales' if before == after else 'DISTINTOS'}"


# Las carpetas de los data sets del validador (tests/data/DS-NNN-*/) contienen OKF inválido a propósito y se excluyen;
# sus descriptores DS-NNN-*.md sí se publican. Un patrón genérico «tests/data/DS-*/*» excluía también los descriptores
# (fnmatch: «*» cruza «/» y build_site prueba «ruta + /»), dejando rotos los [[DS-006]], [[DS-320]]… de F4.
SITE_EXCLUDES = ["MapGenerator/*", "PerfectDayGame/*", "PerfectDay_Client/*", "PerfectDay_MinisDatabase/*",
                 "perfectday-google-web/*", "build/*", "tests/evidence/*", "tests/results/*"] + sorted(
    f"tests/data/{d}/*" for d in os.listdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), "data"))
    if d.startswith("DS-") and os.path.isdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), "data", d)))


def tc007():
    """El OKF se exporta a un sitio HTML navegable sin enlaces rotos (build_site.py resuelve [[ID]] por id)."""
    d = os.path.join(EVID, "TC-007"); os.makedirs(d, exist_ok=True)
    site = os.path.join(d, "site")
    builder = os.path.join(os.path.dirname(CONVERTER), "build_site.py")
    cmd = ["python3", builder, "--src", ROOT, "--out", site, "--name", "PerfectDay — OKF"]
    for e in SITE_EXCLUDES:
        cmd += ["--exclude", e]
    code, out = run(cmd)
    pages = [f for f in glob.glob(os.path.join(site, "**", "*.html"), recursive=True)]
    broken = {}
    for f in pages:
        n = len(re.findall(r'class="[^"]*broken-link', open(f, encoding="utf-8").read()))  # elementos, no la regla CSS
        if n:
            broken[os.path.relpath(f, site)] = n
    expected = ["index.html", "okf/INDEX.html", "okf/plan/ESP-001-pila-tecnologica.html",
                "okf/requisitos/FEAT-001-features-y-capacidades.html", "okf/juego/ANA-004-combate.html"]
    missing = [e for e in expected if not os.path.exists(os.path.join(site, e))]
    shots = 0
    for e in expected:
        if e in missing:
            continue
        name = e.replace("/", "_").replace(".html", "")
        if screenshot(os.path.join(site, e), os.path.join(d, f"captura-{name}.png"), "1280,1500"):
            shots += 1
    log = (out + f"\nexit {code}\npáginas HTML: {len(pages)}\npáginas con enlaces rotos: {broken or 'ninguna'}\n"
           f"páginas esperadas ausentes: {missing or 'ninguna'}\ncapturas: {shots}\n")
    open(os.path.join(d, "salida.log"), "w").write(log)
    ok = code == 0 and not broken and not missing and shots == len(expected)
    return ok, f"{len(pages)} páginas; enlaces rotos en {len(broken)} páginas; {shots}/{len(expected)} capturas"


def fm(path):
    return yaml.safe_load(re.match(r"^---\n(.*?)\n---\n", open(path, encoding="utf-8").read(), re.S).group(1))


def tc008():
    d = os.path.join(EVID, "TC-008"); os.makedirs(d, exist_ok=True)
    reqs = {}
    for f in glob.glob(os.path.join(ROOT, "okf/requisitos/REQ-*.md")):
        m = fm(f); reqs[m["id"]] = m
    plan = fm(os.path.join(ROOT, "okf/plan/ESP-003-plan-de-trabajo.md"))
    covered_by_plan = set(plan["relations"]["traces_to"])
    covering = {}
    for f in glob.glob(os.path.join(ROOT, "decisions/DEC-*.md")) + glob.glob(os.path.join(ROOT, "okf/plan/ESP-*.md")):
        m = fm(f)
        for t in (m.get("relations") or {}).get("traces_to", []):
            covering.setdefault(t, []).append(m["id"])
    lines, missing = [], []
    for rid in sorted(reqs):
        m = reqs[rid]
        it1 = "iteracion-1" in m["tags"]
        must = "prioridad-must" in m["tags"]
        decs = [x for x in m["relations"].get("related", []) if x.startswith(("DEC-", "ESP-"))]
        cov = sorted(set(covering.get(rid, []) + decs))
        problems = []
        if it1 and rid not in covered_by_plan:
            problems.append("no está en ESP-003")
        if must and not cov:
            problems.append("Must sin DEC/ESP")
        if problems:
            missing.append(rid)
        lines.append(f"{rid} {'it1' if it1 else 'it2'} {'MUST' if must else '    '} -> {', '.join(cov) or '-'} {'; '.join(problems)}")
    # Historias de usuario: todo REQ de iteración 1 tiene HU; toda HU tiene TC de camino feliz y de error
    hus = {}
    for f in glob.glob(os.path.join(ROOT, "okf/hu/HU-*.md")):
        m = fm(f); hus[m["id"]] = m
    hu_of_req = {}
    for hid, m in hus.items():
        for t in (m.get("relations") or {}).get("traces_to", []):
            hu_of_req.setdefault(t, []).append(hid)
    tcs_of_hu = {}
    for f in glob.glob(os.path.join(ROOT, "tests/cases/TC-*.md")):
        m = fm(f)
        path = "happy" if "happy-path" in m["tags"] else ("error" if "error-path" in m["tags"] else None)
        for t in (m.get("relations") or {}).get("traces_to", []):
            if t in hus and path:
                tcs_of_hu.setdefault(t, {"happy": [], "error": []})[path].append(m["id"])
    lines.append("")
    lines.append("Cobertura REQ (iteración 1) → HU:")
    req_sin_hu = []
    for rid in sorted(reqs):
        if "iteracion-1" not in reqs[rid]["tags"]:
            continue
        hs = sorted(hu_of_req.get(rid, []))
        if not hs:
            req_sin_hu.append(rid)
        lines.append(f"{rid} -> {', '.join(hs) or 'SIN HU'}")
    lines.append("")
    lines.append("Cobertura HU → TC (camino feliz / camino de error):")
    hu_sin_tc = []
    for hid in sorted(hus):
        c = tcs_of_hu.get(hid, {"happy": [], "error": []})
        if not c["happy"] or not c["error"]:
            hu_sin_tc.append(hid)
        lines.append(f"{hid} feliz: {', '.join(sorted(c['happy'])) or 'NINGUNO'} · error: {', '.join(sorted(c['error'])) or 'NINGUNO'}")
    if not hus:
        hu_sin_tc.append("(no hay HU en okf/hu)")
    out = "\n".join(lines) + (f"\n\nRequisitos sin cobertura de plan/DEC/ESP: {missing or 'ninguno'}"
                              f"\nRequisitos de iteración 1 sin HU: {req_sin_hu or 'ninguno'}"
                              f"\nHU sin TC de camino feliz y de error: {hu_sin_tc or 'ninguna'}\n")
    open(os.path.join(d, "cobertura.log"), "w").write(out)
    bad = missing or req_sin_hu or hu_sin_tc
    console_evidence(d, "TC-008 cobertura de requisitos, HU y TC", ["python3", "tests/run_tests.py", "(TC-008)"], out, 1 if bad else 0)
    return not bad, (f"{len(reqs)} requisitos; sin cobertura: {len(missing)}; {len(hus)} HU; "
                     f"REQ it1 sin HU: {len(req_sin_hu)}; HU sin TC feliz+error: {len(hu_sin_tc)}")


# --- Casos de código (F0): Vitest, Playwright y Docker (DEC-023) -----------------------------------
_cache = {}


def _once(key, fn):
    if key not in _cache:
        _cache[key] = fn()
    return _cache[key]


def tc023():
    """Unitarios Vitest (protocolo y servidor): resultados en tests/results/unit.json."""
    d = os.path.join(EVID, "TC-023"); os.makedirs(d, exist_ok=True)
    cmd = ["pnpm", "test"]
    code, out = run(cmd)
    open(os.path.join(d, "salida.log"), "w").write(out)
    unit = os.path.join(RES, "unit.json")
    if os.path.exists(unit):
        shutil.copy(unit, os.path.join(d, "unit.json"))
        data = json.load(open(unit))
        detail = f"{data['numPassedTests']}/{data['numTotalTests']} tests unitarios en verde"
    else:
        detail = "sin unit.json"
    console_evidence(d, "TC-023 unitarios (Vitest)", cmd, out, code)
    return code == 0, detail


def _e2e():
    cmd = ["pnpm", "e2e"]
    code, out = run(cmd)
    path = os.path.join(RES, "e2e.json")
    tests = json.load(open(path))["tests"] if os.path.exists(path) else []
    return code, out, cmd, tests


def sin_tc(titulo):
    """Título de un test sin su prefijo «TC-NNN » (los casos pasan de TC-999: tres o cuatro cifras)."""
    return re.sub(r"^TC-\d+ ", "", titulo)


def e2e_case(tc):
    code, out, cmd, tests = _once("e2e", _e2e)
    d = os.path.join(EVID, tc); os.makedirs(d, exist_ok=True)
    intentos = [t for t in tests if t["tc"] == tc]
    open(os.path.join(d, "playwright.json"), "w").write(json.dumps(intentos, ensure_ascii=False, indent=2))
    if not intentos:
        return False, f"sin tests de Playwright para {tc} (exit {code})"
    # Con reintentos (playwright.config.ts: retries 1) cada intento es una fila: cuenta el último de cada test;
    # si pasó tras fallar, es «inestable» (flaky para Playwright), no FAIL.
    ultimo, fallos = {}, {}
    for t in intentos:
        ultimo[t["titulo"]] = t
        if t["estado"] != "passed":
            fallos[t["titulo"]] = fallos.get(t["titulo"], 0) + 1
    mine = list(ultimo.values())
    # Omitidos a propósito (test.skip: caso sustituido por una decisión posterior): NO EJECUTADO, no FAIL.
    if all(t["estado"] == "skipped" for t in mine):
        return None, "; ".join(f"{sin_tc(t['titulo'])}: skipped (omitido a propósito)" for t in mine)
    ok = all(t["estado"] in ("passed", "skipped") for t in mine)
    fotos = sum(len(t["evidencias"]) for t in mine)
    def estado(t):
        return "passed (inestable: pasó al reintentar)" if t["estado"] == "passed" and fallos.get(t["titulo"]) else t["estado"]
    return ok, "; ".join(f"{sin_tc(t['titulo'])}: {estado(t)}" for t in mine) + f" · {fotos} capturas"


def tc022():
    """Docker Compose: si el daemon no está en marcha, el caso queda NO EJECUTADO (None), nunca PASS."""
    d = os.path.join(EVID, "TC-022"); os.makedirs(d, exist_ok=True)
    if run(["docker", "info"])[0] != 0:
        return None, "Docker no está en marcha: NO EJECUTADO"
    log = []
    # Entorno de test: override de desarrollo (secreto fijo y proveedor de identidad falso, DEC-017).
    dc = ["docker", "compose", "-f", "compose.yaml", "-f", "compose.dev.yaml"]
    code, out = run(dc + ["up", "-d", "--build", "--wait"]); log.append(out)
    ps_code, ps = run(dc + ["ps"]); log.append(ps)
    h_code, health = run(["curl", "-sf", "http://localhost:8080/api/health"]); log.append(health)
    s_code, smoke = run(["pnpm", "--filter", "@perfectday/server", "smoke", "http://localhost:8080/api"]); log.append(smoke)
    run(dc + ["down"])
    out = "\n".join(log)
    open(os.path.join(d, "salida.log"), "w").write(out)
    console_evidence(d, "TC-022 docker compose", ["docker", "compose", "-f", "compose.yaml", "-f", "compose.dev.yaml", "up", "-d", "--build", "--wait"], out, code or h_code)
    ok = code == 0 and h_code == 0 and '"status":"ok"' in health and s_code == 0
    return ok, f"compose exit {code}; /api/health {'ok' if h_code == 0 else 'falla'}; partida completa por nginx {'ok' if s_code == 0 else 'falla'}"


CASES = [
    ("TC-001", lambda: validate_case("TC-001", ROOT, False, 0, [])),
    ("TC-002", lambda: validate_case("TC-002", os.path.join(TESTS, "data/DS-001-okf-valido"), True, 0, [])),
    ("TC-003", lambda: validate_case("TC-003", os.path.join(TESTS, "data/DS-002-okf-relacion-rota"), True, 1, ["E6", "E7", "E7"])),
    ("TC-004", lambda: validate_case("TC-004", os.path.join(TESTS, "data/DS-003-okf-frontmatter-invalido"), True, 1, ["E1", "E1", "E2", "E3", "E3", "E4", "E5"])),
    ("TC-005", lambda: validate_case("TC-005", os.path.join(TESTS, "data/DS-004-okf-plantillas"), True, 1, ["E8", "E8", "E9"])),
    ("TC-006", tc006),
    ("TC-007", tc007),
    ("TC-008", tc008),
    ("TC-009", lambda: validate_case("TC-009", os.path.join(TESTS, "data/DS-005-okf-plantilla-hu"), True, 1, ["E10", "E10", "E10"])),
    ("TC-020", lambda: e2e_case("TC-020")),
    ("TC-021", lambda: e2e_case("TC-021")),
    ("TC-022", tc022),
    ("TC-023", tc023),
]


def unit_tc_results():
    """Casos de las HU implementados como tests Vitest cuyo título empieza por su TC (DEC-023).
    Requiere que TC-023 (pnpm test) se haya ejecutado antes en esta corrida."""
    path = os.path.join(RES, "unit.json")
    if not os.path.exists(path):
        return []
    fixed = {tc for tc, _ in CASES}
    e2e_tcs = {t["tc"] for t in _cache.get("e2e", (0, "", [], []))[3]}
    by_tc = {}
    for f in json.load(open(path))["testResults"]:
        for a in f["assertionResults"]:
            m = re.match(r"(TC-\d{3,4})\b", a["title"])
            if m and m.group(1) not in fixed and m.group(1) not in e2e_tcs:
                by_tc.setdefault(m.group(1), []).append((os.path.relpath(f["name"], ROOT), a))
    out = []
    for tc, items in sorted(by_tc.items()):
        if not glob.glob(os.path.join(TESTS, "cases", tc + "-*.md")):
            out.append((tc, False, f"test Vitest con {tc} sin definición en tests/cases"))
            continue
        d = os.path.join(EVID, tc); os.makedirs(d, exist_ok=True)
        lines = [f"[{a['status']}] {a['title']}  ({file})" + ("\n    " + "\n    ".join(a.get("failureMessages") or []) if a["status"] != "passed" else "")
                 for file, a in items]
        log = "\n".join(lines)
        open(os.path.join(d, "vitest.log"), "w").write(log)
        ok = all(a["status"] == "passed" for _, a in items)
        console_evidence(d, f"{tc} (Vitest)", ["pnpm", "test", "-t", tc], log, 0 if ok else 1)
        out.append((tc, ok, f"{sum(a['status'] == 'passed' for _, a in items)}/{len(items)} tests Vitest en verde"))
    return out


def pending_cases(executed=()):
    """Casos definidos en tests/cases que aún no son ejecutables (no están en CASES)."""
    done = {tc for tc, _ in CASES} | set(executed)
    out = []
    for f in sorted(glob.glob(os.path.join(TESTS, "cases", "TC-*.md"))):
        m = fm(f)
        if m["id"] in done:
            continue
        tags = m.get("tags") or []
        nivel = next((t[6:] for t in tags if t.startswith("nivel-")), "-")
        hito = next((t[5:] for t in tags if t.startswith("hito-")), "-")
        traces = (m.get("relations") or {}).get("traces_to", [])
        out.append({"tc": m["id"], "title": m["title"], "camino": "error" if "error-path" in tags else "feliz",
                    "nivel": nivel, "hito": hito, "hu": ", ".join(t for t in traces if t.startswith("HU-")),
                    "req": ", ".join(t for t in traces if t.startswith("REQ-"))})
    return out


def md_body(path):
    t = open(path, encoding="utf-8").read()
    return re.sub(r"^---\n.*?\n---\n", "", t, flags=re.S).strip()


def md_lite(text):
    """Markdown mínimo → HTML (titulares, viñetas, negrita, código) para el informe."""
    out = []
    for line in text.splitlines():
        l = html.escape(line)
        l = re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", l)
        l = re.sub(r"`(.+?)`", r"<code>\1</code>", l)
        if l.startswith("# "):
            continue
        out.append(f"<li>{l[2:]}</li>" if l.startswith("- ") else (f"<p>{l}</p>" if l.strip() else ""))
    return "<ul>" + "".join(out) + "</ul>"


def _dataset(ds):
    """Fichero del data set `ds`: por nombre (DS-NNN-*.md) o por el id de su frontmatter; None si no es un data set."""
    hit = glob.glob(os.path.join(TESTS, "data", str(ds) + "-*.md"))
    if hit:
        return hit[0]
    for f in glob.glob(os.path.join(TESTS, "data", "*.md")):
        try:
            if fm(f).get("id") == ds:
                return f
        except Exception:
            continue
    return None


def report(results, pending=()):
    os.makedirs(RES, exist_ok=True)
    rows, sections = [], []
    for tc, ok, detail in results:
        case = glob.glob(os.path.join(TESTS, "cases", tc + "-*.md"))[0]
        meta = fm(case)
        deps = (meta.get("relations") or {}).get("depends_on", [])
        ds_html = ""
        for ds in deps:
            p = _dataset(ds)
            if p:
                ds_html += f"<div class='ds'><h4>Data set {ds} — {html.escape(fm(p)['title'])}</h4>{md_lite(md_body(p))}</div>"
            else:  # dependencia que no es un data set (fixture de E2E, otro caso): se cita sin más
                ds_html += f"<p><b>Depende de:</b> <code>{html.escape(str(ds))}</code></p>"
        ev_dir = os.path.join(EVID, tc)
        imgs = ""
        for png in sorted(glob.glob(os.path.join(ev_dir, "*.png"))):
            b64 = base64.b64encode(open(png, "rb").read()).decode()
            imgs += f"<figure><img src='data:image/png;base64,{b64}'><figcaption>{html.escape(os.path.relpath(png, ROOT))}</figcaption></figure>"
        files = ", ".join(f"<code>{html.escape(os.path.relpath(f, ROOT))}</code>" for f in sorted(glob.glob(os.path.join(ev_dir, "*"))) if not f.endswith(".png"))
        badge = ("<span class='pe'>NO EJECUTADO</span>" if ok is None
                 else f"<span class='{'ok' if ok else 'ko'}'>{'PASS' if ok else 'FAIL'}</span>")
        rows.append(f"<tr><td><a href='#{tc}'>{tc}</a></td><td>{html.escape(meta['title'])}</td><td>{'error' if 'error-path' in meta['tags'] else 'feliz'}</td><td>{badge}</td><td>{html.escape(detail)}</td></tr>")
        sections.append(f"<section id='{tc}'><h2>{tc} — {html.escape(meta['title'])} {badge}</h2>{md_lite(md_body(case))}{ds_html}"
                        f"<p><b>Resultado:</b> {html.escape(detail)}</p><p><b>Ficheros de evidencia:</b> {files}</p>{imgs}</section>")
    passed = sum(1 for _, ok, _ in results if ok)
    skipped = sum(1 for _, ok, _ in results if ok is None)
    prow = "".join(f"<tr><td>{p['tc']}</td><td>{html.escape(p['title'])}</td><td>{p['camino']}</td><td>{p['nivel']}</td>"
                   f"<td>{p['hito']}</td><td>{p['hu']}</td><td>{p['req']}</td><td><span class='pe'>pendiente de implementación</span></td></tr>"
                   for p in pending)
    psec = (f"<h2>Casos definidos pendientes de implementación ({len(pending)})</h2>"
            "<p>Definiciones de las historias de usuario de la iteración 1 (generadas por <code>tools/gen_hu.py</code>). "
            "No se ejecutan todavía: no cuentan como PASS ni FAIL y no tienen evidencias.</p>"
            "<table><tr><th>Caso</th><th>Título</th><th>Camino</th><th>Nivel</th><th>Hito</th><th>HU</th><th>Requisitos</th><th>Estado</th></tr>"
            f"{prow}</table>") if pending else ""
    doc = f"""<!doctype html><html lang="es"><head><meta charset="utf-8"><title>PerfectDay — informe de tests</title>
<style>:root{{--bg:#fff;--fg:#1d1d1f;--mut:#666;--line:#ddd;--card:#f6f7f9}}
@media (prefers-color-scheme:dark){{:root{{--bg:#16181c;--fg:#e8e8ea;--mut:#9aa;--line:#333;--card:#1f2228}}}}
body{{background:var(--bg);color:var(--fg);font:15px/1.5 -apple-system,Segoe UI,sans-serif;max-width:1100px;margin:auto;padding:16px}}
table{{border-collapse:collapse;width:100%}}td,th{{border-bottom:1px solid var(--line);padding:6px;text-align:left;vertical-align:top}}
.ok{{background:#1a7f37;color:#fff;padding:1px 8px;border-radius:9px;font-size:12px}}.ko{{background:#cf222e;color:#fff;padding:1px 8px;border-radius:9px;font-size:12px}}
section{{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:12px 18px;margin:18px 0}}
.pe{{background:#9a6700;color:#fff;padding:1px 8px;border-radius:9px;font-size:12px;white-space:nowrap}}
.ds{{border-left:3px solid #8ab4f8;padding-left:12px}}img{{max-width:100%;border:1px solid var(--line)}}figcaption{{color:var(--mut);font-size:12px}}code{{font-size:13px}}</style></head><body>
<h1>PerfectDay — informe de tests (OKF y F0)</h1>
<p>Ejecución: {DATE} · <b>{passed}/{len(results)} PASS</b> · {skipped} no ejecutados · {len(pending)} casos pendientes de implementación · evidencias en <code>tests/evidence/{DATE}/</code></p>
<table><tr><th>Caso</th><th>Título</th><th>Camino</th><th>Resultado</th><th>Detalle</th></tr>{''.join(rows)}</table>
{''.join(sections)}{psec}</body></html>"""
    open(os.path.join(RES, "report.html"), "w", encoding="utf-8").write(doc)
    json.dump([{"tc": t, "ok": o, "detail": d} for t, o, d in results]
              + [{"tc": p["tc"], "ok": None, "detail": "pendiente de implementación"} for p in pending],
              open(os.path.join(RES, f"results-{DATE}.json"), "w"), ensure_ascii=False, indent=2)


def main():
    if os.path.isdir(EVID):
        shutil.rmtree(EVID)
    os.makedirs(EVID)
    results = []
    for tc, fn in CASES:
        try:
            ok, detail = fn()
        except Exception as e:  # el informe debe mostrar el fallo, no abortar
            ok, detail = False, f"excepción: {e!r}"
        results.append((tc, ok, detail))
        print(f"{tc}: {'NO EJECUTADO' if ok is None else 'PASS' if ok else 'FAIL'} — {detail}")
    # E2E de Playwright con TC propio además de los fijos de CASES (DEC-023)
    _, _, _, e2e_tests = _once("e2e", _e2e)
    fixed = {tc for tc, _ in CASES}
    for tc in sorted({t["tc"] for t in e2e_tests} - fixed):
        ok, detail = e2e_case(tc)
        results.append((tc, ok, detail))
        print(f"{tc}: {'PASS' if ok else 'FAIL'} — {detail}")
    for tc, ok, detail in unit_tc_results():
        results.append((tc, ok, detail))
        print(f"{tc}: {'PASS' if ok else 'FAIL'} — {detail}")
    pending = pending_cases({tc for tc, _, _ in results})
    report(results, pending)
    passed = sum(1 for _, ok, _ in results if ok)
    failed = sum(1 for _, ok, _ in results if ok is False)
    print(f"\n{passed}/{len(results)} PASS · {len(results) - passed - failed} no ejecutados · {failed} FAIL · {len(pending)} casos pendientes de implementación (no ejecutados) · informe: tests/results/report.html · evidencias: tests/evidence/{DATE}/")
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()

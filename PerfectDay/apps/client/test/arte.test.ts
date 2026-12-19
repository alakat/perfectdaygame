// La Senda v2, carril A (ESP-012 §7.1; BRIEF-V2-A): biblioteca de arte con iconos `ui.*` y primitiva
// `path` (DEC-076), sprite por unidad (`spriteFor`; ESP-012 §4.5, punto 2), tabla única de ayuda y
// componentes base (DEC-075, DEC-078).
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ATTRS } from "@perfectday/content";
import { describe, expect, it } from "vitest";
import { ArtSvg } from "../src/art/ArtSvg";
import {
  ART_CLASSES,
  artById,
  artFor,
  defaultArtId,
  iconsForClass,
  SPRITE_POR_UNIDAD,
  spriteFor,
  spritesForClass,
  type ArtEntry,
  type DrawOp,
} from "../src/art/library";
import { flattenPath, PATH_SEGMENTOS } from "../src/art/path";
import { UI_ENTRIES } from "../src/art/ui";
import {
  AYUDA,
  GRUPOS_LEYENDA,
  ICONO_ATRIBUTO,
  ICONO_FRANJA,
  ICONO_GENERICO,
  ICONO_PARADA,
  IDS_AYUDA,
} from "../src/game/ayuda";
import { loadContent } from "../src/game/setup";
import { Ayuda } from "../src/ui/base/Ayuda";
import { Icono } from "../src/ui/base/Icono";
import { Popup } from "../src/ui/base/Popup";
import { Retrato } from "../src/ui/base/Retrato";
import sendaJson from "../../../packages/content/data/senda.json";
import { evidence } from "./support";

/** Ids de ESP-011 §4, columna «Id», en su orden (lista escrita a mano: no se lee del código). */
const IDS_ESP011: readonly string[] = [
  "ui.attr.atq",
  "ui.attr.def",
  "ui.attr.fue",
  "ui.attr.res",
  "ui.attr.ini",
  "ui.attr.vit",
  "ui.attr.am",
  "ui.attr.mov",
  "ui.recurso.pv",
  "ui.recurso.pm",
  "ui.recurso.exp",
  "ui.recurso.rango",
  "ui.recurso.prov",
  "ui.recurso.plaza",
  "ui.recurso.compania",
  "ui.recurso.herida",
  "ui.recurso.cicatriz",
  "ui.recurso.afliccion",
  "ui.recurso.muerte",
  "ui.tiempo.alba",
  "ui.tiempo.dia",
  "ui.tiempo.ocaso",
  "ui.tiempo.noche",
  "ui.tiempo.neutra",
  "ui.tiempo.tramo",
  // DEC-137: sin «ui.tiempo.plazo» ni «ui.tiempo.vigilia».
  "ui.tiempo.descanso",
  "ui.tiempo.ut",
  "ui.tiempo.carga",
  "ui.tiempo.impacto",
  "ui.combate.mov",
  "ui.combate.alcance",
  "ui.combate.espada",
  "ui.combate.lanza",
  "ui.combate.arco",
  "ui.combate.hacha",
  "ui.combate.daga",
  "ui.combate.hechizo",
  "ui.combate.apoyo",
  "ui.combate.peligro",
  "ui.combate.esperar",
  "ui.combate.cargar",
  "ui.combate.terminar",
  "ui.senda.batalla",
  "ui.senda.elite",
  "ui.senda.jefe",
  "ui.senda.campamento",
  "ui.senda.mercado",
  "ui.senda.encrucijada",
  "ui.senda.malencuentro",
  "ui.senda.cofre",
  "ui.senda.reliquia",
  "ui.senda.pacto",
  "ui.senda.maldicion",
  "ui.senda.ensenanza",
  "ui.senda.recluta",
  "ui.senda.curar",
  "ui.senda.asalto",
];
/** Controles de interfaz para C y U (BRIEF-V2-A, regla cerrada 3). */
const IDS_ACCION = [
  "ui.accion.cerrar",
  "ui.accion.flecha",
  "ui.accion.candado",
  "ui.accion.info",
  "ui.accion.mas",
  "ui.accion.menos",
  "ui.accion.copiar",
];

/** Lo que devolvían `ART_CLASSES` y `defaultArtId` antes de v2 (no puede cambiar). */
const CLASES_V1 = ["archer", "assassin", "goliath", "healer", "lancer", "mage", "soldier"];

/** Prefijo de los glifos de reliquias, pactos y maldiciones (ESP-011 §3.3; A3-01). */
const PREFIJO_GLIFO = "ui.reliquia.";

const html = (el: Parameters<typeof renderToStaticMarkup>[0]) => renderToStaticMarkup(el);

/** Todos los puntos de una primitiva, para comprobar que caben en [-1, 1]². */
function puntos(op: DrawOp): (readonly [number, number])[] {
  switch (op.op) {
    case "circle":
      return [
        [op.x - op.r, op.y - op.r],
        [op.x + op.r, op.y + op.r],
      ];
    case "rect":
      return [
        [op.x, op.y],
        [op.x + op.w, op.y + op.h],
      ];
    case "poly":
      return [...op.pts];
    case "line":
      return [
        [op.x1, op.y1],
        [op.x2, op.y2],
      ];
    case "path": {
      const p = flattenPath(op.d);
      return p.ok ? p.polys.flat() : [];
    }
  }
}

const todas = (): ArtEntry[] => {
  const ids = [
    ...ART_CLASSES.flatMap((k) => [1, 2, 3].flatMap((n) => [`sprite.${k}.${n}`, `icon.${k}.${n}`])),
    ...[1, 2, 3].flatMap((n) => [`sprite.druid.${n}`, `icon.druid.${n}`]),
    "sprite.generica",
    ...UI_ENTRIES.map((e) => e.id),
  ];
  return ids.map((id) => artById(id)).filter((e): e is ArtEntry => e !== undefined);
};

describe("TC-611 primitiva path y tipo ui en la biblioteca de arte (DEC-076)", () => {
  it("TC-611 un trazado con curvas se aproxima en polígonos con 8 segmentos por curva y pasa por los puntos de la curva", () => {
    const d = "M-1 0 Q0 -1 1 0 C1 0.5 -1 0.5 -1 0 Z";
    const p = flattenPath(d);
    expect(p.ok).toBe(true);
    if (!p.ok) return;
    expect(p.polys).toHaveLength(1);
    const pts = p.polys[0] ?? [];
    // 1 punto inicial + 8 de la cuadrática + 8 de la cúbica.
    expect(pts).toHaveLength(1 + 2 * PATH_SEGMENTOS);
    // Cuadrática en t = 0,5: (0, -0,5); fin en (1, 0).
    expect(pts[PATH_SEGMENTOS / 2]?.[0]).toBeCloseTo(0);
    expect(pts[PATH_SEGMENTOS / 2]?.[1]).toBeCloseTo(-0.5);
    expect(pts[PATH_SEGMENTOS]).toEqual([1, 0]);
    // Cúbica en t = 0,5: (0, 0,375); vuelve a (-1, 0).
    expect(pts[PATH_SEGMENTOS + PATH_SEGMENTOS / 2]?.[0]).toBeCloseTo(0);
    expect(pts[PATH_SEGMENTOS + PATH_SEGMENTOS / 2]?.[1]).toBeCloseTo(0.375);
    expect(pts[2 * PATH_SEGMENTOS]).toEqual([-1, 0]);
    // H, V y varios subtrazados.
    const q = flattenPath("M0 0 H0.5 V0.5 L0 0.5 Z M-0.5 -0.5 L-0.2 -0.5 L-0.2 -0.2 Z");
    expect(q.ok && q.polys.map((x) => x.length)).toEqual([4, 3]);
    evidence("TC-611", "trazado-aproximado.json", { d, polys: p.polys });
  });

  it("TC-611 el mismo trazado se pinta tal cual en SVG; una entrada ui usa un solo color y es decorativa sin título", () => {
    const e = artById("ui.attr.def");
    if (!e) throw new Error("falta ui.attr.def");
    expect(e).toMatchObject({ kind: "ui", classKey: "", variant: 0 });
    const svg = html(createElement(ArtSvg, { entry: e, size: 24 }));
    const caminos = e.ops.filter((o) => o.op === "path");
    expect(caminos.length).toBeGreaterThan(0);
    for (const c of caminos) expect(svg).toContain(`d="${c.d}"`);
    expect(svg).toContain('fill="currentColor"');
    expect(svg).not.toMatch(/fill="#/);
    expect(svg).toContain('opacity="0.22"');
    expect(svg).toContain('aria-hidden="true"');
    const conColor = html(createElement(ArtSvg, { entry: e, color: "#e8c547", title: "Defensa" }));
    expect(conColor).toContain('fill="#e8c547"');
    expect(conColor).toContain('role="img"');
    expect(conColor).toContain("<title>Defensa</title>");
    // Los sprites de clase no cambian: sus colores y su nombre como etiqueta.
    const sprite = artById("sprite.archer.1");
    if (!sprite) throw new Error("falta sprite.archer.1");
    const s = html(createElement(ArtSvg, { entry: sprite }));
    expect(s).toContain(`aria-label="${sprite.name}"`);
    expect(s).toMatch(/fill="#[0-9a-f]{6}"/);
    evidence("TC-611", "svg.html", `${svg}\n${conColor}\n${s}\n`);
  });

  it("TC-611 recorre todas las entradas: ningún trazado usa un comando no admitido y todo cabe en [-1, 1]", () => {
    const malos = ["M0 0 A1 1 0 0 1 1 1 Z", "M0 0 l1 1 Z", "M0 0 S1 1 0 1 Z", "M0 0 T1 1 Z"];
    for (const d of malos) expect(flattenPath(d)).toMatchObject({ ok: false });
    expect(flattenPath("M0 0 L1 1 X")).toMatchObject({ ok: false, code: "COMANDO_NO_ADMITIDO" });
    expect(flattenPath("M0 0 L1")).toMatchObject({ ok: false, code: "TRAZADO_INVALIDO" });
    const fallos: string[] = [];
    const fuera: string[] = [];
    let trazados = 0;
    for (const e of todas()) {
      for (const op of e.ops) {
        if (op.op === "path") {
          trazados += 1;
          const p = flattenPath(op.d);
          if (!p.ok) fallos.push(`${e.id}: ${p.code} ${p.at}`);
        }
        if (e.kind === "ui" && puntos(op).some(([x, y]) => Math.abs(x) > 1 || Math.abs(y) > 1))
          fuera.push(e.id);
      }
    }
    expect(trazados).toBeGreaterThan(20);
    expect(fallos).toEqual([]);
    expect([...new Set(fuera)]).toEqual([]);
    evidence("TC-611", "recorrido.json", { entradas: todas().length, trazados, fallos, fuera });
  });
});

describe("TC-612 iconos del inventario de ESP-011 §4", () => {
  it("TC-612 existe una entrada ui por cada id de ESP-011 §4 y de los controles, sin ids repetidos ni de más", () => {
    const lista = [...IDS_ESP011, ...IDS_ACCION];
    expect(new Set(lista).size).toBe(lista.length);
    expect(IDS_ESP011).toHaveLength(57); // DEC-137: 59 − plazo − vigilia
    for (const id of lista) {
      const e = artById(id);
      expect(e, id).toBeDefined();
      expect(e).toMatchObject({ id, kind: "ui", classKey: "", variant: 0 });
      expect(e?.ops.length, id).toBeGreaterThan(0);
      expect(id).toBe(id.toLowerCase());
    }
    const ids = UI_ENTRIES.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    // Los glifos `ui.reliquia.*` (A3-01) los comprueba TC-819 contra `senda.json`.
    expect(ids.filter((id) => !id.startsWith(PREFIJO_GLIFO)).sort()).toEqual([...lista].sort());
    // Ningún icono repite la receta de otro.
    const recetas = new Map<string, string[]>();
    for (const e of UI_ENTRIES) {
      const k = JSON.stringify(e.ops);
      recetas.set(k, [...(recetas.get(k) ?? []), e.id]);
    }
    expect([...recetas.values()].filter((v) => v.length > 1)).toEqual([]);
    // Hoja visual de todos los iconos.
    const hoja = UI_ENTRIES.map(
      (e) =>
        `<figure style="display:inline-block;width:120px;margin:6px;text-align:center;color:#efe9d9">` +
        html(createElement(ArtSvg, { entry: e, size: 48 })) +
        `<figcaption style="font:11px sans-serif">${e.id}</figcaption></figure>`,
    ).join("");
    evidence(
      "TC-612",
      "iconos.html",
      `<!doctype html><meta charset="utf-8"><title>TC-612 iconos</title><body style="background:#1c2030">${hoja}</body>\n`,
    );
    evidence("TC-612", "ids.json", ids);
  });
});

describe("TC-613 sprites por unidad: druida, figura genérica y spriteFor (ESP-012 §4.5)", () => {
  const catalog = loadContent().catalog;

  it("TC-613 spriteFor nunca devuelve vacío: druida por unidad, el resto por su clase, spriteId declarado primero", () => {
    expect(SPRITE_POR_UNIDAD).toEqual({ "unit.druid": "sprite.druid.1" });
    const porUnidad: Record<string, string> = {};
    for (const [id, u] of Object.entries(catalog.units)) {
      const s = spriteFor(u, id);
      expect(s, id).toBeDefined();
      expect(s.kind).toBe("sprite");
      porUnidad[id] = s.id;
    }
    expect(porUnidad["unit.druid"]).toBe("sprite.druid.1");
    expect(porUnidad["unit.healer"]).toBe("sprite.healer.1");
    const healer = catalog.units["unit.healer"];
    const archer = catalog.units["unit.archer"];
    if (!healer || !archer) throw new Error("faltan unidades");
    // Sin unitId, el druida cae en la figura de su clase.
    expect(spriteFor(catalog.units["unit.druid"] ?? healer).id).toBe("sprite.healer.1");
    // spriteId declarado: se conserva; desconocido: cae en su clase (o en la del druida por unidad).
    expect(spriteFor({ ...archer, spriteId: "sprite.archer.3" }, "unit.archer").id).toBe(
      "sprite.archer.3",
    );
    expect(spriteFor({ ...archer, spriteId: "sprite.dragon.9" }, "unit.archer").id).toBe(
      "sprite.archer.1",
    );
    expect(spriteFor({ ...healer, spriteId: "sprite.mage.2" }, "unit.druid").id).toBe(
      "sprite.mage.2",
    );
    // Clase sin figura: la genérica.
    const generica = spriteFor({ classId: "class.dragon" }, "unit.dragon");
    expect(generica).toMatchObject({ id: "sprite.generica", classKey: "", kind: "sprite" });
    evidence("TC-613", "sprite-por-unidad.json", porUnidad);
  });

  it("TC-613 artFor y la biblioteca por clase no cambian; las figuras del druida van con classKey druid", () => {
    expect([...ART_CLASSES]).toEqual(CLASES_V1);
    for (const k of CLASES_V1) {
      const classId = `class.${k}`;
      expect(spritesForClass(classId).map((e) => e.id)).toEqual(
        [1, 2, 3].map((n) => `sprite.${k}.${n}`),
      );
      expect(iconsForClass(classId).map((e) => e.id)).toEqual(
        [1, 2, 3].map((n) => `icon.${k}.${n}`),
      );
      expect(defaultArtId("sprite", classId)).toBe(`sprite.${k}.1`);
      expect(defaultArtId("icon", classId)).toBe(`icon.${k}.1`);
    }
    expect(defaultArtId("sprite", "class.dragon")).toBeUndefined();
    const archer = catalog.units["unit.archer"];
    if (!archer) throw new Error("sin arquero");
    expect(artFor(archer)).toBeUndefined();
    expect(artFor({ ...archer, spriteId: "sprite.dragon.9" })).toBeUndefined();
    for (const n of [1, 2, 3]) {
      expect(artById(`sprite.druid.${n}`)).toMatchObject({ classKey: "druid", kind: "sprite" });
      expect(artById(`icon.druid.${n}`)).toMatchObject({ classKey: "druid", kind: "icon" });
    }
    const druidas = [1, 2, 3].map((n) => JSON.stringify(artById(`sprite.druid.${n}`)?.ops));
    expect(new Set(druidas).size).toBe(3);
    expect(JSON.stringify(artById("sprite.druid.1")?.ops)).not.toBe(
      JSON.stringify(artById("sprite.healer.1")?.ops),
    );
    evidence(
      "TC-613",
      "biblioteca-por-clase.json",
      CLASES_V1.map((k) => ({ clase: k, sprite: defaultArtId("sprite", `class.${k}`) })),
    );
  });
});

describe("TC-614 tabla única de ayuda y componentes base", () => {
  it("TC-614 toda entrada ui de ESP-011 §4 tiene nombre y texto, y los grupos de la leyenda la cubren", () => {
    for (const id of [...IDS_ESP011, ...IDS_ACCION]) {
      const e = AYUDA[id];
      expect(e, id).toBeDefined();
      expect(e?.nombre.length, id).toBeGreaterThan(0);
      expect(e?.texto.length, id).toBeGreaterThan(0);
      expect(e?.id).toBe(id);
    }
    expect([...IDS_AYUDA].sort()).toEqual([...IDS_ESP011, ...IDS_ACCION].sort());
    // Textos literales de ESP-011 §4 (muestra).
    expect(AYUDA["ui.attr.fue"]?.texto).toBe(
      "Daño de tus armas: cada punto suma daño a cada golpe que acierta.",
    );
    // A-10: la tabla no lleva cifras de reglas; las pone `ayudaDe(id, ctx)` con la configuración (TC-966).
    expect(AYUDA["ui.tiempo.tramo"]?.texto).toBe(
      "Unidad del reloj de la senda. Marchar, descansar y combatir los gastan.",
    );
    expect(AYUDA["ui.senda.asalto"]).toMatchObject({
      nombre: "Asalto",
      texto: "Cada batalla encadenada de una parada: los PV y las bajas se arrastran.",
    });
    const enLeyenda = GRUPOS_LEYENDA.flatMap(({ grupo }) =>
      IDS_AYUDA.filter((id) => AYUDA[id]?.grupo === grupo),
    );
    expect([...enLeyenda].sort()).toEqual([...IDS_ESP011].sort());
    // Tablas de iconos por concepto: completas y con ids que existen.
    expect(Object.keys(ICONO_ATRIBUTO).sort()).toEqual([...ATTRS].sort());
    for (const id of [
      ...Object.values(ICONO_ATRIBUTO),
      ...Object.values(ICONO_FRANJA),
      ...Object.values(ICONO_PARADA),
      ...Object.values(ICONO_GENERICO),
    ])
      expect(artById(id), id).toBeDefined();
    evidence("TC-614", "ayuda.json", AYUDA);
  });

  it("TC-614 Icono, Ayuda, Retrato y Popup se pintan con sus data-testid y su accesibilidad", () => {
    const conEtiqueta = html(createElement(Icono, { id: "ui.attr.atq", etiqueta: "Ataque" }));
    expect(conEtiqueta).toContain('data-testid="icono-ui.attr.atq"');
    expect(conEtiqueta).toContain('aria-label="Ataque"');
    const decorativo = html(createElement(Icono, { id: "ui.attr.atq" }));
    expect(decorativo).not.toContain("data-testid");
    expect(decorativo).toContain('aria-hidden="true"');
    const ayuda = html(createElement(Ayuda, { id: "ui.attr.fue", children: "FUE 3" }));
    expect(ayuda).toContain('data-ayuda-id="ui.attr.fue"');
    expect(ayuda).toContain('tabindex="0"');
    expect(ayuda).not.toContain('data-testid="ayuda"'); // cerrado hasta pasar el ratón o enfocar
    const druida = loadContent().catalog.units["unit.druid"];
    if (!druida) throw new Error("sin druida");
    const rival = html(
      createElement(Retrato, { unit: druida, unitId: "unit.druid", bando: "rival", etiqueta: "D" }),
    );
    expect(rival).toContain('data-retrato="sprite.druid.1"');
    expect(rival).toContain("pd-retrato--rival");
    const comp = html(createElement(Retrato, { unit: druida, bando: "compania", apagado: true }));
    expect(comp).toContain('data-retrato="sprite.healer.1"');
    expect(comp).toContain("pd-retrato--apagado");
    const noop = () => undefined;
    expect(
      html(createElement(Popup, { titulo: "T", abierto: false, onCerrar: noop, children: "x" })),
    ).toBe("");
    const popup = html(
      createElement(Popup, { titulo: "Ficha", abierto: true, onCerrar: noop, children: "cuerpo" }),
    );
    expect(popup).toContain('role="dialog"');
    expect(popup).toContain('aria-modal="true"');
    expect(popup).toContain('data-testid="popup"');
    expect(popup).toContain('data-testid="popup-cerrar"');
    evidence("TC-614", "componentes.html", [conEtiqueta, ayuda, rival, comp, popup].join("\n"));
  });
});

const CLIENTE = resolve(dirname(fileURLToPath(import.meta.url)), "..");

/** Variables `--pd-*` con color hexadecimal de `tokens.css`. */
function coloresTokens(): Readonly<Record<string, string>> {
  const css = readFileSync(join(CLIENTE, "src/ui/tokens.css"), "utf8");
  const out: Record<string, string> = {};
  for (const m of css.matchAll(/--pd-([a-z0-9-]+):\s*(#[0-9a-fA-F]{6})\s*;/g))
    if (m[1] && m[2]) out[m[1]] = m[2].toLowerCase();
  return out;
}

/** Luminancia relativa y contraste de WCAG 2.x. */
function luminancia(hex: string): number {
  const canal = (i: number) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * canal(1) + 0.7152 * canal(3) + 0.0722 * canal(5);
}
function contraste(a: string, b: string): number {
  const [hi, lo] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
  return ((hi ?? 0) + 0.05) / ((lo ?? 0) + 0.05);
}

/** Fondos de ESP-011 §3.1 sobre los que se pinta texto e iconos. */
const FONDOS = ["fondo", "panel", "panel-alto"];
/** Texto normal: 4,5:1 (ESP-011 §7). */
const TEXTOS = ["texto", "texto-2"];
/** Iconos informativos y texto grande (títulos en acento): 3:1 (ESP-011 §7). */
const INFORMATIVOS = [
  "acento",
  "aliado",
  "rival",
  "mover",
  "atacar",
  "objetivo",
  "peligro",
  "mejora",
  "empeora",
  "alba",
  "dia",
  "ocaso",
  "noche",
  "reliquia",
  "pacto",
  "maldicion",
];

describe("TC-818 contraste de la paleta de ESP-011 §3.1 con los valores de tokens.css", () => {
  it("TC-818 el texto cumple 4,5:1 y los iconos informativos 3:1 sobre fondo, panel y panel elevado", () => {
    const t = coloresTokens();
    const filas: { color: string; fondo: string; contraste: number; minimo: number }[] = [];
    const fallos: string[] = [];
    for (const [lista, minimo] of [
      [TEXTOS, 4.5],
      [INFORMATIVOS, 3],
    ] as const)
      for (const color of lista)
        for (const fondo of FONDOS) {
          const a = t[color];
          const b = t[fondo];
          expect(a, color).toBeDefined();
          expect(b, fondo).toBeDefined();
          const c = Math.round(contraste(a ?? "", b ?? "") * 100) / 100;
          filas.push({ color, fondo, contraste: c, minimo });
          if (c < minimo) fallos.push(`${color} sobre ${fondo}: ${c} < ${minimo}`);
        }
    expect(filas).toHaveLength((TEXTOS.length + INFORMATIVOS.length) * FONDOS.length);
    expect(fallos).toEqual([]);
    // Los dos valores que cita ESP-011 §3.1 (texto principal y secundario sobre panel).
    expect(contraste(t.texto ?? "", t.panel ?? "")).toBeCloseTo(13.3, 1);
    expect(contraste(t["texto-2"] ?? "", t.panel ?? "")).toBeCloseTo(7.4, 1);
    evidence("TC-818", "contraste.json", filas);
  });

  it("TC-818 el cálculo detecta un par sin contraste suficiente", () => {
    // El borde no es informativo: sirve de control negativo del cálculo.
    const t = coloresTokens();
    expect(contraste(t.borde ?? "", t.panel ?? "")).toBeLessThan(3);
    expect(contraste("#ffffff", "#000000")).toBeCloseTo(21, 5);
    expect(contraste("#777777", "#777777")).toBeCloseTo(1, 5);
    evidence("TC-818", "control-negativo.json", {
      borde_sobre_panel: Math.round(contraste(t.borde ?? "", t.panel ?? "") * 100) / 100,
    });
  });
});

interface DatosReliquia {
  readonly id: string;
  readonly clase: string;
  readonly familia?: string;
  readonly iconId?: string;
}
interface DatosArquetipo {
  readonly id: string;
  readonly spriteId?: string;
}
const datosSenda = sendaJson as unknown as {
  readonly reliquias: { readonly lista: readonly DatosReliquia[] };
  readonly sprites: Readonly<Record<string, string>>;
  readonly rivales: {
    readonly catalogo: { readonly units: Readonly<Record<string, DatosArquetipo>> };
  };
};

describe("TC-819 todo id de arte de senda.json existe en la biblioteca", () => {
  it("TC-819 cada reliquia, pacto y maldición tiene iconId con su glifo ui propio, sin glifos de más", () => {
    const lista = datosSenda.reliquias.lista;
    expect(lista.length).toBeGreaterThan(0);
    const sinIcono = lista.filter((r) => !r.iconId).map((r) => r.id);
    expect(sinIcono).toEqual([]);
    const iconIds = lista.map((r) => r.iconId ?? "");
    expect(iconIds.length).toBeGreaterThan(0);
    expect(new Set(iconIds).size).toBe(iconIds.length);
    const faltan: string[] = [];
    for (const r of lista) {
      const id = r.iconId ?? "";
      expect(id.startsWith(PREFIJO_GLIFO), id).toBe(true);
      const e = artById(id);
      if (!e) faltan.push(id);
      else expect(e).toMatchObject({ id, kind: "ui", classKey: "", variant: 0 });
    }
    expect(faltan).toEqual([]);
    // Ningún glifo sin reliquia, y ninguno repite el dibujo de otro (ni el de un icono genérico).
    const glifos = UI_ENTRIES.filter((e) => e.id.startsWith(PREFIJO_GLIFO)).map((e) => e.id);
    expect([...glifos].sort()).toEqual([...iconIds].sort());
    const recetas = new Set(UI_ENTRIES.map((e) => JSON.stringify(e.ops)));
    expect(recetas.size).toBe(UI_ENTRIES.length);
    // La ficha indica la clase (ESP-011 §3.1): la capa de volumen es la del icono genérico.
    const ficha: Record<string, string> = {
      reliquia: "ui.senda.reliquia",
      pacto: "ui.senda.pacto",
      maldicion: "ui.senda.maldicion",
    };
    for (const r of lista) {
      const generico = artById(ficha[r.clase] ?? "");
      expect(generico, r.clase).toBeDefined();
      expect(artById(r.iconId ?? "")?.ops[0], r.id).toEqual(generico?.ops[0]);
    }
    const hoja = lista
      .map((r) => {
        const e = artById(r.iconId ?? "");
        return (
          `<figure style="display:inline-block;width:150px;margin:6px;text-align:center;color:var(--c)" ` +
          `data-clase="${r.clase}">` +
          (e ? html(createElement(ArtSvg, { entry: e, size: 48 })) : "FALTA") +
          `<figcaption style="font:11px sans-serif;color:#efe9d9">${r.id}<br>${r.clase} · ${r.familia ?? ""}</figcaption></figure>`
        );
      })
      .join("");
    evidence(
      "TC-819",
      "glifos.html",
      `<!doctype html><meta charset="utf-8"><title>TC-819 glifos</title>` +
        `<style>[data-clase=reliquia]{--c:#e8c547}[data-clase=pacto]{--c:#b78cf2}[data-clase=maldicion]{--c:#ee7a6e}</style>` +
        `<body style="background:#1c2030">${hoja}</body>\n`,
    );
    evidence("TC-819", "icon-ids.json", iconIds);
  });

  it("TC-819 los sprites por unidad y los de los arquetipos de rival existen en la biblioteca", () => {
    const sprites = Object.entries(datosSenda.sprites);
    const arquetipos = Object.values(datosSenda.rivales.catalogo.units);
    expect(arquetipos.length).toBeGreaterThan(0);
    const faltan: string[] = [];
    for (const [unidad, id] of sprites) if (!artById(id)) faltan.push(`${unidad}: ${id}`);
    for (const a of arquetipos) {
      expect(a.spriteId, a.id).toBeDefined();
      const e = artById(a.spriteId ?? "");
      if (!e) faltan.push(`${a.id}: ${a.spriteId ?? "(sin spriteId)"}`);
      else expect(e.kind, a.id).toBe("sprite");
    }
    expect(faltan).toEqual([]);
    evidence("TC-819", "sprites.json", {
      sprites: datosSenda.sprites,
      arquetipos: Object.fromEntries(arquetipos.map((a) => [a.id, a.spriteId])),
    });
  });
});

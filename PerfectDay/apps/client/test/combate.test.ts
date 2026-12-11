// La Senda v2, carril U (DEC-077): modelo de la línea de tiempo horizontal del combate (lógica pura).
// TC-659 (orden, UT relativas, posiciones, grupos, «más tarde», bandas y fantasma) y TC-662 (pila vacía
// y partida terminada); TC-673 y TC-674 (contrato de MatchScreen: `frameColor` y `onUnitInfo`);
// TC-813 (U3-01: lista ordenada accesible de la línea de tiempo).
import { createElement, isValidElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { chooseIntent } from "@perfectday/ai";
import { step, type Accident, type MatchState } from "@perfectday/rules-core";
import { costBar } from "../src/game/costBar";
import { timelineFromCost } from "../src/game/forecast";
import { connectionOptions, loadContent, parseOptions } from "../src/game/setup";
import { nextEntries } from "../src/game/stackView";
import {
  dentroDe,
  ESCALA_TL,
  listaAccesibleTL,
  preparacionFantasma,
  modeloCola,
  timelineModel,
  type FichaTL,
  type TimelineModel,
} from "../src/game/timeline";
import { LocalConnection } from "../src/net/LocalConnection";
import type { GameConnection } from "../src/net/GameConnection";
import { Ayuda } from "../src/ui/base/Ayuda";
import { Icono } from "../src/ui/base/Icono";
import { Retrato } from "../src/ui/base/Retrato";
import { BoardView } from "../src/ui/BoardView";
import { avisosVisibles, type AvisoUnidad } from "../src/ui/combate/avisos";
import { abrirFicha } from "../src/ui/combate/ficha";
import { Timeline } from "../src/ui/combate/Timeline";
import { PanelUnidad } from "../src/ui/combate/PanelUnidad";
import { evidence, manualScheduler } from "./support";

// El tablero Phaser no se monta en el servidor (solo en useEffect); se sustituye para no cargar Phaser.
vi.mock("../src/board/Board", () => ({ Board: function Board() {} }));

const { catalog } = loadContent();

function partida(query: string): MatchState {
  return new LocalConnection({
    ...connectionOptions(parseOptions(query)),
    scheduler: manualScheduler(),
  }).getState();
}

/** Todas las fichas del modelo (eje y «más tarde») en orden de actuación. */
const todas = (m: TimelineModel): FichaTL[] =>
  [...m.fichas, ...m.masTarde].sort((a, b) => a.orden - b.orden);

/** Ids esperados: la activación en curso y después la pila del núcleo, en su orden. */
const esperado = (s: MatchState): string[] => [
  ...(s.active ? ["activa"] : []),
  ...nextEntries(s, catalog, s.stack.length).map((e) => e.id),
];

/** Ninguna ficha del eje pisa a otra de su carril; cada una empieza en su marca o a su derecha. */
function sinSolapes(m: TimelineModel): string | null {
  for (const carril of ["arriba", "abajo"] as const) {
    const fs = m.fichas.filter((f) => f.carril === carril).sort((a, b) => (a.x ?? 0) - (b.x ?? 0));
    for (const [i, f] of fs.entries()) {
      if ((f.x ?? 0) < f.rel - 1e-9) return `${f.id} antes de su marca`;
      const sig = fs[i + 1];
      if (sig && (sig.x ?? 0) < (f.x ?? 0) + m.anchoFicha - 1e-9) return `${f.id} pisa ${sig.id}`;
    }
  }
  return null;
}

describe("TC-659 modelo de la línea de tiempo: orden de la pila, UT relativas y posición", () => {
  it("TC-659 en una partida jugada por la IA, cada estado da el orden numerado de la pila del núcleo, en UT relativas y sin solapes", () => {
    let s = partida("?modo=hotseat&semilla=7");
    let estados = 0;
    let conGrupo = 0;
    let conMasTarde = 0;
    let conBanda = 0;
    const muestras: unknown[] = [];
    for (let i = 0; i < 4000 && s.status === "playing"; i++) {
      const m = timelineModel(s, catalog, null);
      const fichas = todas(m);
      expect(fichas.map((f) => f.id)).toEqual(esperado(s));
      expect(fichas.map((f) => f.orden)).toEqual(fichas.map((_, k) => k + 1));
      if (s.active) expect(fichas[0]).toMatchObject({ orden: 1, unitId: s.active.unitId, rel: 0 });
      for (const f of fichas) {
        expect(f.rel).toBe(f.ut - s.time);
        expect(f.carril).toBe(s.units[f.unitId]?.side === "A" ? "arriba" : "abajo");
      }
      expect(m.ahora).toBe(s.time);
      expect(m.fin).toBe(s.time + ESCALA_TL);
      expect(sinSolapes(m)).toBeNull();
      // Lo que va a «más tarde» no cabe en el eje: después de todo lo visible de su carril.
      for (const f of m.masTarde) {
        const visibles = m.fichas.filter((v) => v.carril === f.carril);
        expect(visibles.every((v) => v.orden < f.orden)).toBe(true);
      }
      // Cada ataque preparado de la pila tiene su banda, que acaba en su impacto.
      const preparados = s.stack.filter((a) => a.kind === "preparedAttack");
      expect(m.bandas.filter((b) => !b.fantasma)).toHaveLength(preparados.length);
      if (m.grupos.length > 0) conGrupo++;
      if (m.masTarde.length > 0) conMasTarde++;
      if (preparados.length > 0) conBanda++;
      if (estados < 3 || (preparados.length > 0 && conBanda === 1))
        muestras.push({ ahora: m.ahora, fichas, grupos: m.grupos, bandas: m.bandas });
      estados++;
      const r = step(s, chooseIntent(s, catalog), catalog);
      expect(r.ok).toBe(true);
      s = r.state;
    }
    expect(s.status).toBe("ended");
    // La partida de prueba pasa por grupos de misma UT y por ataques preparados («más tarde» tiene su
    // propio caso: en esta partida nada cae más allá de +30).
    expect(conGrupo).toBeGreaterThan(0);
    expect(conBanda).toBeGreaterThan(0);
    evidence("TC-659", "partida-recorrida.json", {
      estados,
      conGrupo,
      conMasTarde,
      conBanda,
      muestras,
    });
  });

  it("TC-659 las unidades de una misma UT y carril se colocan lado a lado dentro de un grupo; la siguiente que quedaría pisada se desplaza", () => {
    // Hot-seat, semilla 7: A1 actúa en UT 9 y las demás unidades de los dos bandos esperan en UT 9.
    const s = partida("?modo=hotseat&semilla=7");
    const m = timelineModel(s, catalog, null, { anchoFicha: 2 });
    const arriba = m.fichas.filter((f) => f.carril === "arriba");
    expect(arriba.length).toBeGreaterThanOrEqual(3);
    expect(arriba.every((f) => f.rel === 0)).toBe(true);
    expect(arriba.map((f) => f.x)).toEqual(arriba.map((_, k) => k * 2));
    const grupo = m.grupos.find((g) => g.carril === "arriba");
    expect(grupo).toMatchObject({ rel: 0, x: 0, ancho: arriba.length * 2 });
    expect(grupo?.fichas).toEqual(arriba.map((f) => f.id));
    expect(dentroDe(5)).toBe("dentro de 5 UT (+5)");

    // Una activación en UT +3 justo detrás de un grupo de cinco fichas de ancho 2 (hasta +10).
    const extra: Accident = {
      id: "acc-x",
      kind: "activation",
      ut: s.time + 3,
      prio: 0,
      seq: 999,
      unitId: arriba[1]?.unitId ?? "A2",
    };
    const s2: MatchState = {
      ...s,
      stack: [...s.stack.filter((a) => a.unitId !== extra.unitId), extra],
    };
    const m2 = timelineModel(s2, catalog, null, { anchoFicha: 2, separacion: 0 });
    const f = m2.fichas.find((x) => x.id === "acc-x");
    const n = m2.fichas.filter((x) => x.carril === "arriba" && x.rel === 0).length;
    expect(f).toMatchObject({ rel: 3, x: n * 2, desplazada: true });
    evidence("TC-659", "grupo-y-desplazada.json", { grupo, desplazada: f });
  });

  it("TC-659 un grupo que no cabe antes del final del eje pasa entero a «más tarde», y lo que cae más allá de +30 también", () => {
    const s = partida("?modo=hotseat&semilla=7");
    // Con fichas de 8 UT, la quinta ficha del grupo de arriba empezaría en +32: no cabe: va entero a «más tarde».
    const m = timelineModel(s, catalog, null, { anchoFicha: 8 });
    const arriba = todas(m).filter((f) => f.carril === "arriba");
    expect(arriba.every((f) => f.x === null)).toBe(true);
    expect(m.grupos.filter((g) => g.carril === "arriba")).toHaveLength(0);
    // Una activación a +31 va a «más tarde» con su UT relativa.
    const lejos: MatchState = {
      ...s,
      stack: s.stack.map((a, i) => (i === s.stack.length - 1 ? { ...a, ut: s.time + 31 } : a)),
    };
    const m2 = timelineModel(lejos, catalog, null);
    const ultima = m2.masTarde.at(-1);
    expect(ultima).toMatchObject({ rel: 31, x: null });
    evidence("TC-659", "mas-tarde.json", { grupoEntero: arriba.length, ultima });
  });

  it("TC-659 un ataque preparado da una banda del inicio de la preparación al impacto y su ficha lleva el objetivo; el fantasma sale de la barra de coste", () => {
    const s = partida("?modo=hotseat&semilla=7");
    const arma = Object.values(catalog.weapons).find((w) => w.preparationUt > 0);
    if (!arma || !s.active) throw new Error("sin arma con preparación");
    const atacante = s.stack.find((a) => s.units[a.unitId]?.side === "B")?.unitId ?? "B1";
    const objetivo = "A1";
    const prep: Accident = {
      id: "acc-p",
      kind: "preparedAttack",
      ut: s.time + arma.preparationUt - 2,
      prio: 0,
      seq: 998,
      unitId: atacante,
      targetId: objetivo,
      actionId: arma.id,
    };
    const s2: MatchState = { ...s, stack: [...s.stack, prep] };
    const m = timelineModel(s2, catalog, null);
    const b = m.bandas.find((x) => x.id === "banda-acc-p");
    // Empezó 2 UT antes de «ahora»: la banda nace en el borde izquierdo.
    expect(b).toMatchObject({
      inicio: s.time - 2,
      impacto: prep.ut,
      desde: 0,
      hasta: prep.ut - s.time,
      naceAntes: true,
      objetivoId: objetivo,
      carril: "abajo",
      fantasma: false,
    });
    const f = todas(m).find((x) => x.id === "acc-p");
    expect(f).toMatchObject({ tipo: "ataque-preparado", objetivoId: objetivo, carril: "abajo" });

    // Fantasma: el mismo puesto que la barra de coste (timelineFromCost) y, con preparación, su banda.
    const accion = { kind: "esperar" } as const;
    const view = costBar(s, catalog, accion);
    const tl = timelineFromCost(s, view);
    if (!tl || !view) throw new Error("sin previsión");
    const mf = timelineModel(s, catalog, { ...tl, preparacion: null });
    expect(mf.fantasma).toMatchObject({
      unitId: s.active.unitId,
      ut: tl.nextUt,
      rel: tl.nextUt - s.time,
      puesto: tl.place,
      de: tl.of,
    });
    expect(mf.bandas.filter((x) => x.fantasma)).toHaveLength(0);
    const p = preparacionFantasma(
      catalog,
      { kind: "arma", actionId: arma.id },
      {
        ...view,
        preview: 5,
      },
    );
    expect(p).toEqual({
      inicio: view.startedAt + view.spent,
      impacto: view.startedAt + view.spent + arma.preparationUt,
    });
    expect(preparacionFantasma(catalog, accion, view)).toBeNull();
    const mp = timelineModel(s, catalog, { ...tl, preparacion: p });
    expect(mp.bandas.find((x) => x.fantasma)).toMatchObject({
      inicio: p?.inicio,
      impacto: p?.impacto,
    });
    evidence("TC-659", "banda-y-fantasma.json", { banda: b, ficha: f, fantasma: mf.fantasma });
  });
});

describe("TC-662 [alternativo] línea de tiempo con la pila vacía y con la partida terminada", () => {
  it("TC-662 [alternativo] sin sucesos pendientes solo queda quien actúa ahora; sin activación, nada", () => {
    const s = partida("?modo=hotseat&semilla=7");
    const vacia: MatchState = { ...s, stack: [] };
    const m = timelineModel(vacia, catalog, null);
    expect(m.fichas.map((f) => f.id)).toEqual(["activa"]);
    expect(m.masTarde).toHaveLength(0);
    expect(m.grupos).toHaveLength(0);
    expect(m.terminada).toBe(false);
    const nada = timelineModel({ ...vacia, active: null }, catalog, null);
    expect(nada.fichas).toHaveLength(0);
    evidence("TC-662", "pila-vacia.json", { conActiva: m.fichas, sinActiva: nada.fichas });
  });

  it("TC-662 [alternativo] con la partida terminada no hay fichas, ni bandas, ni fantasma", () => {
    const s = partida("?modo=hotseat&semilla=7");
    const fin: MatchState = { ...s, status: "ended", winner: "A", active: null };
    const tl = timelineFromCost(s, costBar(s, catalog, { kind: "esperar" }));
    const m = timelineModel(fin, catalog, tl);
    expect(m).toMatchObject({
      terminada: true,
      fichas: [],
      bandas: [],
      masTarde: [],
      fantasma: null,
    });
    evidence("TC-662", "terminada.json", m);
  });
});

/** Busca en un árbol de elementos de React el primero que cumple `pred` (componentes funcionales sin hooks). */
function buscar(
  nodo: unknown,
  pred: (props: Record<string, unknown>) => boolean,
): ReactElement | null {
  if (Array.isArray(nodo)) {
    for (const n of nodo) {
      const r = buscar(n, pred);
      if (r) return r;
    }
    return null;
  }
  if (!isValidElement(nodo)) return null;
  const props = nodo.props as Record<string, unknown>;
  if (pred(props)) return nodo;
  if (
    typeof nodo.type === "function" &&
    nodo.type !== Ayuda &&
    nodo.type !== Icono &&
    nodo.type !== Retrato
  )
    return buscar((nodo.type as (p: unknown) => unknown)(props), pred);
  return buscar(props.children, pred);
}

const fichaCompleta = (el: unknown) =>
  buscar(el, (p) => p["data-testid"] === "accion-ficha-completa");

describe("TC-673 contrato de MatchScreen: `frameColor` pinta el filete y «Ficha completa» llama a `onUnitInfo`", () => {
  it("TC-673 con `frameColor` el marco del tablero toma ese color; sin él, el acento", () => {
    const conn = {
      catalog,
      controlledSides: ["A"],
      getState: () => partida("?modo=hotseat&semilla=7"),
    };
    const base = {
      connection: conn as unknown as GameConnection,
      highlights: { move: [], target: [], reach: [] },
      hoverUnit: null,
      threat: null,
      animSpeed: 0,
      vista: "cenital" as const,
      onCellClick: () => undefined,
      onIdleChange: () => undefined,
    };
    const con = renderToStaticMarkup(createElement(BoardView, { ...base, frameColor: "#8794e8" }));
    const sin = renderToStaticMarkup(createElement(BoardView, base));
    expect(con).toContain('data-filete="#8794e8"');
    expect(con).toContain("--marco-filete:#8794e8");
    expect(sin).toContain('data-filete="acento"');
    expect(sin).not.toContain("--marco-filete");
    expect(sin.match(/marco-esquina--/g)).toHaveLength(4);
    evidence("TC-673", "marco.html", `${con}\n${sin}\n`);
  });

  it("TC-673 «Ficha completa» entrega el id de la unidad; con `onUnitInfo` se le llama a ella y no se abre la ficha propia", () => {
    const s = partida("?modo=hotseat&semilla=7");
    const id = s.active?.unitId ?? "A1";
    const pedidas: string[] = [];
    const panel = PanelUnidad({
      state: s,
      catalog,
      unitId: id,
      esActiva: true,
      ladoArriba: "A",
      onFicha: (u) => pedidas.push(u),
    });
    const boton = fichaCompleta(panel);
    expect(boton?.props).toMatchObject({ disabled: false, "data-unidad": id });
    (boton?.props as { onClick: () => void }).onClick();
    expect(pedidas).toEqual([id]);
    const info: string[] = [];
    const propia: string[] = [];
    expect(
      abrirFicha(
        s,
        id,
        (u) => info.push(u),
        (u) => propia.push(u),
      ),
    ).toBe("onUnitInfo");
    expect(info).toEqual([id]);
    expect(propia).toEqual([]);
    expect(abrirFicha(s, id, undefined, (u) => propia.push(u))).toBe("propia");
    expect(propia).toEqual([id]);
    evidence("TC-673", "ficha-completa.json", { id, pedidas, info, propia });
  });
});

describe("TC-674 [alternativo] «Ficha completa» de una unidad caída no abre nada ni llama a `onUnitInfo`", () => {
  it("TC-674 [alternativo] el panel la da por caída con el botón desactivado y `abrirFicha` no hace nada", () => {
    const s = partida("?modo=hotseat&semilla=7");
    const caida = "B2";
    const u = s.units[caida];
    if (!u) throw new Error("sin B2");
    const muerta: MatchState = { ...s, units: { ...s.units, [caida]: { ...u, alive: false } } };
    const pedidas: string[] = [];
    const panel = PanelUnidad({
      state: muerta,
      catalog,
      unitId: caida,
      esActiva: false,
      ladoArriba: "A",
      onFicha: (x) => pedidas.push(x),
    });
    const html = renderToStaticMarkup(panel);
    expect(html).toContain('data-estado="muerta"');
    expect(html).toContain("ha caído");
    const boton = fichaCompleta(panel);
    expect(boton?.props).toMatchObject({ disabled: true });
    (boton?.props as { onClick: () => void }).onClick();
    expect(pedidas).toEqual([]);
    const info: string[] = [];
    const propia: string[] = [];
    expect(
      abrirFicha(
        muerta,
        caida,
        (x) => info.push(x),
        (x) => propia.push(x),
      ),
    ).toBeNull();
    expect(abrirFicha(muerta, caida, undefined, (x) => propia.push(x))).toBeNull();
    expect([...info, ...propia]).toEqual([]);
    evidence("TC-674", "unidad-caida.html", html);
  });
});

describe("TC-766 [alternativo] un aviso de una unidad que no existe, caída o sin texto se ignora; sin `avisos` nada cambia", () => {
  const s = partida("?modo=hotseat&semilla=7");
  const b2 = s.units.B2;
  if (!b2) throw new Error("sin B2");
  const conCaida: MatchState = { ...s, units: { ...s.units, B2: { ...b2, alive: false } } };
  const invalidos = { Z9: "No existe", B2: "Ha caído", A1: "   " };
  const tl = (state: MatchState, avisos?: readonly AvisoUnidad[]) =>
    renderToStaticMarkup(
      createElement(Timeline, {
        state,
        catalog,
        ladoArriba: "A",
        onHover: () => undefined,
        ...(avisos !== undefined ? { avisos } : {}),
      }),
    );
  const tablero = (state: MatchState, avisos?: readonly AvisoUnidad[]) =>
    renderToStaticMarkup(
      createElement(BoardView, {
        connection: {
          catalog,
          controlledSides: ["A", "B"],
          getState: () => state,
        } as unknown as GameConnection,
        highlights: { move: [], target: [], reach: [] },
        hoverUnit: null,
        threat: null,
        animSpeed: 0,
        vista: "cenital",
        onCellClick: () => undefined,
        onIdleChange: () => undefined,
        ...(avisos !== undefined ? { avisos } : {}),
      }),
    );

  it("TC-766 [alternativo] `avisosVisibles` descarta ids inexistentes, unidades caídas y textos vacíos", () => {
    expect(avisosVisibles(conCaida, undefined)).toEqual([]);
    expect(avisosVisibles(conCaida, {})).toEqual([]);
    expect(avisosVisibles(conCaida, invalidos)).toEqual([]);
    const mezcla = avisosVisibles(conCaida, { ...invalidos, B1: " Lleva Sentencia " });
    expect(mezcla).toEqual([{ unitId: "B1", texto: "Lleva Sentencia", pos: s.units.B1?.pos }]);
    evidence("TC-766", "avisos-visibles.json", { invalidos, mezcla });
  });

  it("TC-766 [alternativo] la línea de tiempo y el tablero quedan igual que sin `avisos` y solo pintan el válido", () => {
    const tlSin = tl(conCaida);
    const tabSin = tablero(conCaida);
    for (const avisos of [{}, invalidos]) {
      expect(tl(conCaida, avisosVisibles(conCaida, avisos))).toBe(tlSin);
      expect(tablero(conCaida, avisosVisibles(conCaida, avisos))).toBe(tabSin);
    }
    expect(tlSin).not.toContain("tl-aviso");
    expect(tabSin).not.toContain("capa-aviso");
    const valido = avisosVisibles(conCaida, { ...invalidos, B1: "Lleva Sentencia" });
    const tlCon = tl(conCaida, valido);
    const tabCon = tablero(conCaida, valido);
    expect(tlCon.match(/data-testid="tl-aviso"/g)?.length ?? 0).toBeGreaterThan(0);
    expect(
      [...tlCon.matchAll(/data-testid="tl-aviso" data-unidad="([^"]+)"/g)].map((m) => m[1]),
    ).toEqual(expect.arrayContaining(["B1"]));
    expect(tlCon).not.toMatch(/data-testid="tl-aviso" data-unidad="(?!B1")/);
    expect(
      [...tabCon.matchAll(/data-testid="capa-aviso" data-unidad="([^"]+)"/g)].map((m) => m[1]),
    ).toEqual(["B1"]);
    expect(tabCon).toContain("Lleva Sentencia");
    evidence("TC-766", "linea-y-tablero.html", `${tlSin}\n${tabSin}\n${tlCon}\n${tabCon}\n`);
  });
});

/** Entradas de la lista ordenada accesible del marcado de la línea de tiempo (U3-01). */
function listaDelMarcado(html: string): {
  ficha: string;
  unidad: string;
  orden: number;
  clase: string;
  nombre: string;
  paradas: number;
}[] {
  const ol = /<ol class="tl-lista" aria-label="Orden de actuación"[^>]*>([\s\S]*?)<\/ol>/.exec(
    html,
  );
  if (!ol) throw new Error("sin lista ordenada");
  const des = (t: string) =>
    t
      .replace(/&quot;/g, '"')
      .replace(/&#x27;/g, "'")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&amp;/g, "&");
  return (
    (ol[1] ?? "")
      .split(/(?=<li )/)
      // P-14: solo las filas de sucesos (el separador «más tarde» y la sombra de la acción no son entradas).
      .filter((c) => c.startsWith("<li ") && c.includes('data-testid="tl-lista-entrada"'))
      .map((c) => ({
        ficha: /data-ficha="([^"]+)"/.exec(c)?.[1] ?? "",
        unidad: /data-unidad="([^"]+)"/.exec(c)?.[1] ?? "",
        orden: Number(/data-orden="(\d+)"/.exec(c)?.[1]),
        clase: /class="([^"]+)"/.exec(c)?.[1] ?? "",
        nombre: des(/class="pd-ayuda-ancla"[^>]*aria-label="([^"]*)"/.exec(c)?.[1] ?? ""),
        paradas: (c.match(/tabindex="0"/g) ?? []).length,
      }))
  );
}

const lineaTL = (state: MatchState, avisos?: readonly AvisoUnidad[]) =>
  renderToStaticMarkup(
    createElement(Timeline, {
      state,
      catalog,
      ladoArriba: "A",
      onHover: () => undefined,
      ...(avisos !== undefined ? { avisos } : {}),
    }),
  );

describe("TC-813 la línea de tiempo expone una lista ordenada accesible que coincide con el modelo y se recorre en orden de actuación", () => {
  it("TC-813 en cada estado de una partida jugada por la IA, la lista tiene una entrada por ficha del modelo, en orden de actuación, con su frase y una sola parada de tabulador", () => {
    let s = partida("?modo=hotseat&semilla=7");
    let estados = 0;
    let preparados = 0;
    const muestras: unknown[] = [];
    for (let i = 0; i < 4000 && s.status === "playing"; i++) {
      const m = timelineModel(s, catalog, null, { ladoArriba: "A" });
      const esperada = listaAccesibleTL(m, s);
      const lista = listaDelMarcado(lineaTL(s));
      // Mismas fichas que el modelo (la pila del núcleo), en orden de actuación 1..n.
      expect(lista.map((e) => e.ficha)).toEqual(esperado(s));
      expect(lista.map((e) => e.orden)).toEqual(lista.map((_, k) => k + 1));
      expect(esperada.map((e) => e.id)).toEqual(esperado(s));
      // La frase accesible de cada entrada es la del modelo; cada entrada, una parada de tabulador.
      expect(lista.map((e) => e.nombre)).toEqual(esperada.map((e) => e.texto));
      expect(lista.every((e) => e.paradas === 1)).toBe(true);
      for (const e of esperada) expect(e.texto.startsWith(`Orden ${e.orden}: `)).toBe(true);
      if (s.active) expect(esperada[0]?.texto).toMatch(/^Orden 1: .+, actúa ahora \(UT \d+\)$/);
      for (const f of todas(m).filter((x) => x.tipo === "ataque-preparado")) {
        const t = esperada.find((e) => e.id === f.id)?.texto ?? "";
        expect(t).toMatch(/^Orden \d+: .+, ataque preparado, impacta en UT \d+ sobre .+$/);
        expect(t).toContain(`impacta en UT ${f.ut} sobre `);
        preparados++;
        if (muestras.length < 6) muestras.push(esperada);
      }
      if (estados < 2) muestras.push(esperada);
      estados++;
      const r = step(s, chooseIntent(s, catalog), catalog);
      expect(r.ok).toBe(true);
      s = r.state;
    }
    expect(s.status).toBe("ended");
    expect(preparados).toBeGreaterThan(0);
    // Partida terminada: la lista queda vacía.
    expect(listaDelMarcado(lineaTL(s))).toEqual([]);
    evidence("TC-813", "lista-accesible-partida.json", { estados, preparados, muestras });
  });

  it("TC-813 la frase dice quién es rival, cuándo actúa y el aviso de la unidad; las fichas de «más tarde» se intercalan en la lista por su orden", () => {
    const s = partida("?modo=hotseat&semilla=7");
    const avisos = avisosVisibles(s, { B1: "Lleva Sentencia" });
    const lista = listaDelMarcado(lineaTL(s, avisos));
    // P-08: la frase nombra a la unidad por su nombre, sin el código de la partida (que va en data-unidad).
    const de = (unitId: string) => lista.filter((e) => e.unidad === unitId);
    expect(de("B1")[0]?.nombre).toMatch(
      new RegExp(`: ${s.units.B1?.name ?? ""} rival, .+; aviso: Lleva Sentencia$`),
    );
    expect(lista.filter((e) => /\b[AB]\d+\b/.test(e.nombre))).toEqual([]);
    const lado = (e: { unidad: string }) => s.units[e.unidad]?.side;
    expect(lista.filter((e) => lado(e) === "A" && / rival,/.test(e.nombre))).toEqual([]);
    expect(lista.filter((e) => lado(e) === "B" && !/ rival,/.test(e.nombre))).toEqual([]);
    const segunda = lista.find((e) => e.orden === 2)?.nombre ?? "";
    expect(segunda).toMatch(/, activación en UT \d+, dentro de \d+ UT \(\+\d+\)(; aviso: .+)?$/);

    // P-14 (DEC-102): en la cola de turnos, «más tarde» es lo que actúa a más de +30 UT. El bando A pasa a +31
    // (a «más tarde») y una ficha de B a +30 (aún en la cola): la de B va antes en la lista y las de «más tarde»,
    // al final, tras el separador, con su orden de actuación intacto.
    const unaB = s.stack.find((a) => s.units[a.unitId]?.side === "B");
    if (!unaB) throw new Error("sin activación de B");
    const movida: MatchState = {
      ...s,
      stack: s.stack
        .map((a) =>
          s.units[a.unitId]?.side === "A"
            ? { ...a, ut: s.time + 31 }
            : a.id === unaB.id
              ? { ...a, ut: s.time + 30 }
              : a,
        )
        .sort((a, b) => a.ut - b.ut || a.prio - b.prio || a.seq - b.seq),
    };
    const m = modeloCola(movida, catalog, null);
    expect(m.masTarde.length).toBeGreaterThan(1);
    expect(m.masTarde.every((f) => f.rel > 30)).toBe(true);
    const visibleTardia = m.fichas.find((f) => f.id === unaB.id);
    expect(visibleTardia?.rel).toBe(30);
    expect(m.masTarde.every((f) => f.orden > (visibleTardia?.orden ?? 0))).toBe(true);
    const intercalada = listaDelMarcado(lineaTL(movida));
    expect(intercalada.map((e) => e.ficha)).toEqual(esperado(movida));
    expect(intercalada.map((e) => e.orden)).toEqual(intercalada.map((_, k) => k + 1));
    const tarde = intercalada.filter((e) => e.clase.includes("tl-tarde")).map((e) => e.ficha);
    expect(tarde).toEqual(m.masTarde.map((f) => f.id));
    expect(intercalada.at(-1)?.ficha).toBe(m.masTarde.at(-1)?.id);
    evidence("TC-813", "frases-y-mas-tarde.json", {
      lista: lista.map((e) => e.nombre),
      intercalada: intercalada.map((e) => ({
        orden: e.orden,
        ficha: e.ficha,
        tarde: e.clase.includes("tl-tarde"),
      })),
    });
  });
});

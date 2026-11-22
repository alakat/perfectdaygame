// Ajustes de Miki tras jugar La Senda v2 (DEC-084). Lógica pura de la pantalla de combate común y de los apoyos:
// TC-834 (centrado al empezar el combate, caminos alternativos), TC-838 y TC-839 (explicación de los apoyos),
// TC-844 (registro de combate: categorías, bandos y segmentos) y TC-845 (quién está apoyado y quién apoya en un golpe).
import { describe, expect, it } from "vitest";
import type { Support } from "@perfectday/content";
import { rivalCatalog, type SendaCtx } from "@perfectday/senda";
import type { DomainEvent, MatchState } from "@perfectday/rules-core";
import {
  apoyosDelGolpe,
  apoyosRecibidos,
  explicarApoyo,
  explicarApoyoId,
  textoModificador,
  textoZona,
  unidadesApoyadas,
} from "../src/game/apoyos";
import { describeEvent, describeEvents } from "../src/game/combatLog";
import { connectionOptions, loadContent, parseOptions } from "../src/game/setup";
import { sendaContext } from "../src/game/senda/context";
import { LocalConnection } from "../src/net/LocalConnection";
import { categoriaLinea, iconoLinea, segmentosLinea } from "../src/ui/CombatLog";
import { desplazamientoCentrado } from "../src/ui/combate/centrar";
import { evidence, manualScheduler } from "./support";

const { catalog } = loadContent();

function contexto(): SendaCtx {
  const r = sendaContext();
  if (!r.ok) throw new Error(r.errors.join("; "));
  return r.ctx;
}

function partida(query: string): MatchState {
  return new LocalConnection({
    ...connectionOptions(parseOptions(query)),
    scheduler: manualScheduler(),
  }).getState();
}

describe("TC-834 [alternativo] centrado del combate cuando no cabe o no hay sitio para desplazar", () => {
  it("TC-834 [alternativo] si el bloque cabe se centra entero; si no, se centra el tablero; nunca por encima de 0", () => {
    // Cabe: línea de tiempo en 100, pie del tablero en 900, ventana de 900 → bloque centrado.
    const cabe = desplazamientoCentrado(100, 900, 900, { arriba: 300, abajo: 900 });
    expect(cabe).toBe(50);
    // No cabe (1 200 px de bloque en 900): se centra el tablero.
    const noCabe = desplazamientoCentrado(100, 1300, 900, { arriba: 400, abajo: 1300 });
    expect(noCabe).toBe(400);
    // Arriba del todo: no se desplaza a negativo.
    const arriba = desplazamientoCentrado(0, 300, 900, { arriba: 50, abajo: 300 });
    expect(arriba).toBe(0);
    evidence("TC-834", "centrado.json", { cabe, noCabe, arriba });
  });
});

/** Todos los apoyos que pueden salir en una partida: los del catálogo base y los de los rivales de La Senda. */
function todosLosApoyos(): readonly Support[] {
  const ctx = contexto();
  const rcat = rivalCatalog(ctx);
  const ids = new Set([...Object.keys(catalog.supports), ...Object.keys(rcat.supports)]);
  return [...ids].map((id) => (catalog.supports[id] ?? rcat.supports[id]) as Support);
}

describe("TC-838 explicación de los apoyos: qué dan, a quién y cuándo", () => {
  it("TC-838 cada apoyo del catálogo y de los rivales explica su efecto real, su zona y su condición", () => {
    const apoyos = todosLosApoyos();
    expect(apoyos.length).toBeGreaterThan(0);
    const filas = apoyos.map((s) => {
      const x = explicarApoyo(s);
      // El efecto son sus modificadores, con su signo y su atributo.
      for (const m of s.modifiers) expect(x.efecto).toContain(textoModificador(m));
      // A quién: los aliados en su zona; cuándo: al atacar (ofensivo) o al defender (defensivo).
      expect(x.texto).toContain(textoZona(s.influence));
      expect(x.texto).toContain("aliados");
      expect(x.orden).toBe(s.order === "offensive" ? "ofensivo" : "defensivo");
      if (s.modifiers.some((m) => textoModificador(m) !== "")) {
        expect(x.texto).toContain(x.efectoLargo);
        expect(x.texto).toContain(s.order === "offensive" ? "cuando atacan" : "cuando les atacan");
      } else expect(x.texto).toContain("inactivo"); // variante de luz sin efecto ahora
      // Nunca la plantilla del daño de un arma contra el rival tipo (el error de la ficha).
      expect(x.texto).not.toMatch(/rango 1|le quita|le acierta|de daño/);
      return { id: s.id, nombre: s.name, texto: x.texto };
    });
    evidence("TC-838", "apoyos.json", filas);
  });
});

describe("TC-839 [alternativo] apoyos desconocidos, multiplicadores y zonas no contiguas", () => {
  it("TC-839 [alternativo] un id desconocido no explica nada; un multiplicador y una zona lejana se dicen bien", () => {
    expect(explicarApoyoId(catalog, "support.no_existe")).toBeNull();
    const raro: Support = {
      id: "support.prueba",
      name: "Prueba",
      order: "defensive",
      influence: { kind: "square", min: 1, max: 2 },
      modifiers: [
        { attr: "DEF", mult: 1.5 },
        { attr: "RES", add: -1 },
      ],
    };
    const x = explicarApoyo(raro);
    expect(x.efecto).toBe("×1,5 DEF, −1 RES");
    expect(x.orden).toBe("defensivo");
    expect(x.texto).toContain("cuando les atacan");
    expect(x.texto).toContain("a 2 casillas o menos");
    expect(textoZona({ kind: "cross", min: 1, max: 1 })).toContain("4 casillas contiguas");
    evidence("TC-839", "apoyo-raro.json", x);
  });
});

describe("TC-844 registro de combate: categoría, bando y segmentos de cada línea", () => {
  it("TC-844 los nombres llevan su bando, los PV se resaltan y el texto no cambia; una línea sin unidades no tiene nombres", () => {
    const s = partida("?modo=hotseat&semilla=7&anim=0&ia=0");
    const ids = s.unitOrder;
    const a = ids.find((id) => s.units[id]?.side === "A") ?? "";
    const b = ids.find((id) => s.units[id]?.side === "B") ?? "";
    const ua = s.units[a];
    const ub = s.units[b];
    if (!ua || !ub) throw new Error("sin unidades");
    const golpe = {
      type: "AttackResolved",
      attackerId: a,
      defenderId: b,
      actionId: catalog.units[ua.unitId]?.actions[0] ?? "",
      from: ua.pos,
      to: ub.pos,
      attacker: ua.attrs,
      defender: ub.attrs,
      distance: 1,
      rolls: [0.5, 0.5],
      hitMod: 1,
      baseDamage: 40,
      multiplier: 1,
      crit: false,
      weak: false,
      damage: 40,
      defenderPv: 160,
      prepared: false,
      multi: false,
    } as DomainEvent;
    const l = describeEvent(golpe, s, catalog);
    if (!l) throw new Error("sin línea");
    expect(l.actor).toMatchObject({ side: "A" });
    expect(l.target).toMatchObject({ side: "B" });
    expect(categoriaLinea(l)).toBe("golpe");
    const segs = segmentosLinea(l);
    expect(segs.map((x) => x.texto).join("")).toBe(l.text);
    expect(segs.filter((x) => x.tipo === "actor").map((x) => x.lado)).toEqual(["A"]);
    expect(segs.filter((x) => x.tipo === "objetivo").map((x) => x.lado)).toEqual(["B"]);
    expect(segs.some((x) => x.tipo === "pv")).toBe(true);
    // Una muerte es «muerte»; mover, «mover»; el fin, «fin» y sin nombres de unidad.
    const lineas = describeEvents(
      [
        { type: "UnitDied", unitId: b, cause: "golpe" } as DomainEvent,
        {
          type: "UnitMoved",
          unitId: a,
          from: ua.pos,
          to: ua.pos,
          path: [ua.pos],
          utCost: 10,
          charge: false,
        } as DomainEvent,
        { type: "MatchEnded", winner: "A", reason: "aniquilacion" } as DomainEvent,
      ],
      s,
      catalog,
    );
    expect(lineas.map(categoriaLinea)).toEqual(["muerte", "mover", "fin"]);
    const fin = lineas[2];
    if (!fin) throw new Error("sin fin");
    expect(fin.actor).toBeUndefined();
    expect(segmentosLinea(fin).every((x) => x.tipo !== "actor" && x.tipo !== "objetivo")).toBe(
      true,
    );
    evidence("TC-844", "registro.json", {
      golpe: { texto: l.text, icono: iconoLinea(l), segmentos: segs },
      otras: lineas.map((x) => ({ texto: x.text, categoria: categoriaLinea(x) })),
    });
  });
});

describe("TC-845 quién está apoyado y quién apoya en un golpe", () => {
  it("TC-845 los apoyos que cubren una casilla salen del núcleo; en un golpe apoyan los aliados con el apoyo que toca", () => {
    const s = partida("?modo=hotseat&semilla=7&anim=0&ia=0");
    const apoyadas = unidadesApoyadas(s, catalog);
    // Al empezar, las unidades de cada bando están juntas: alguna recibe apoyo de un aliado.
    expect(Object.keys(apoyadas).length).toBeGreaterThan(0);
    const [id] = Object.keys(apoyadas);
    const recibidos = apoyosRecibidos(s, catalog, id ?? "");
    expect(recibidos.length).toBe(apoyadas[id ?? ""]);
    for (const r of recibidos) {
      expect(s.units[r.providerId]?.side).toBe(s.units[id ?? ""]?.side);
      expect(r.providerId).not.toBe(id);
    }
    // Un golpe desde esa casilla: apoyan los ofensivos que la cubren; el defensor, sin aliados cerca, ninguno.
    const u = s.units[id ?? ""];
    const rival = s.unitOrder.map((x) => s.units[x]).find((x) => x && x.side !== u?.side);
    if (!u || !rival) throw new Error("sin unidades");
    const golpe = apoyosDelGolpe(s, catalog, {
      attackerId: u.id,
      defenderId: rival.id,
      from: u.pos,
      to: [Math.floor(s.map.width / 2), Math.floor(s.map.height / 2)],
    });
    const ofensivos = recibidos.filter((r) => r.orden === "ofensivo").map((r) => r.providerId);
    expect([...golpe.ofensivos].sort()).toEqual([...new Set(ofensivos)].sort());
    expect(golpe.defensivos).toEqual([]);
    // Una unidad caída no recibe apoyos.
    const muerta: MatchState = {
      ...s,
      units: { ...s.units, [u.id]: { ...u, alive: false } },
    };
    expect(apoyosRecibidos(muerta, catalog, u.id)).toEqual([]);
    evidence("TC-845", "apoyos-en-partida.json", { apoyadas, recibidos, golpe });
  });
});

/**
 * Ola 3 de feedback del combate (okf/plan/ANALISIS-feedback-y-dano.md: D-5, A-01, A-02, A-09) con las reglas «v2».
 * TC-1008: parte del turno rival generado de los eventos. TC-1009: sus caminos alternativos (espera, contraataque,
 * caídas, sucesos fuera de una activación, hot-seat). TC-1010: intenciones para la pantalla (textos y cifra única,
 * objetivos amenazados, ocultas sin IA y con la ayuda apagada). TC-1011: reproducción sincronizada (lo mostrado
 * avanza con el tablero) y la IA local espera a que la vista termine de animar.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chooseIntent, profileById } from "@perfectday/ai";
import { ayudasActivas, parseRulesets, RULESETS } from "@perfectday/content";
import {
  advance,
  apply,
  applyAll,
  initMatch,
  step,
  type DomainEvent,
  type MatchState,
} from "@perfectday/rules-core";
import { describe, expect, it } from "vitest";
import {
  intencionesVista,
  marcasDeRivales,
  nombreDistinto,
  type IntencionVista,
} from "../src/game/intenciones";
import { fraseAccion, parteDelRival, RecolectorParte } from "../src/game/parteRival";
import { avanzarMostrado, mostradoInicial } from "../src/game/reproduccion";
import { connectionOptions, loadContent, parseOptions } from "../src/game/setup";
import { DraftConnection } from "../src/net/DraftConnection";
import { LocalConnection, TOPE_ESPERA_VISTA_MS } from "../src/net/LocalConnection";
import { virtualClock } from "../test/support";

const PROJECT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
function evidence(tc: string, name: string, content: unknown): void {
  const file = join(PROJECT, "tests/evidence", new Date().toISOString().slice(0, 10), tc, name);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, `${JSON.stringify(content, null, 2)}\n`);
}

const { catalog, map } = loadContent();
const ARMY = ["unit.soldier", "unit.archer", "unit.mage", "unit.goliath", "unit.healer"];

/** Partida de práctica (A humano contra la IA de B) jugada por la IA en los dos bandos, evento a evento. */
function partidaJugada(seed: number, maxPasos = 600) {
  const zona = (side: "A" | "B") =>
    [...map.deployZones[side]].sort((p, q) => p[1] - q[1] || p[0] - q[0]);
  const armies = (["A", "B"] as const).map((side) => ({
    side,
    units: ARMY.map((unitId, k) => {
      const z = zona(side);
      return {
        unitId,
        rank: 1,
        pos: z[side === "A" ? k : z.length - 1 - k] as readonly [number, number],
      };
    }),
  }));
  const init = initMatch(catalog, map, armies, seed);
  let s = applyAll(init.state, advance(init.state, catalog));
  const pasos: { e: DomainEvent; antes: MatchState }[] = [];
  for (let k = 0; k < maxPasos && s.status === "playing"; k++) {
    const r = step(s, chooseIntent(s, catalog), catalog);
    if (!r.ok) throw new Error(r.reason);
    let x = s;
    for (const e of r.events) {
      pasos.push({ e, antes: x });
      x = apply(x, e);
    }
    s = r.state;
  }
  return { pasos, final: s };
}

describe("A-01 parte del turno rival (DEC-099 propuesta)", () => {
  it("TC-1008 el parte sale al volver a tocar a un bando propio y cuenta lo que hizo cada rival", () => {
    const { pasos } = partidaJugada(4);
    const rec = new RecolectorParte(["A"]);
    const partes: { ut: number; frases: string[]; pv: number; danoReal: number }[] = [];
    let ventana: DomainEvent[] = [];
    let abierta = false;
    for (const { e, antes } of pasos) {
      const despues = apply(antes, e);
      const lote = rec.push(e, antes);
      // Control propio de la ventana: de un fin de activación de A al siguiente inicio de A.
      if (e.type === "ActivationEnded" && antes.units[e.unitId]?.side === "A") {
        ventana = [];
        abierta = true;
      } else if (e.type === "ActivationStarted" && antes.units[e.unitId]?.side === "A") {
        if (lote) {
          const p = parteDelRival(lote, despues, catalog, ["A"]);
          expect(p).not.toBeNull();
          if (!p) continue;
          // Una acción por activación rival de la ventana, en orden.
          const activaciones = ventana.filter(
            (x) => x.type === "ActivationStarted" && antes.units[x.unitId]?.side === "B",
          );
          expect(p.acciones.map((a) => a.unitId)).toEqual(
            activaciones.map((x) => (x.type === "ActivationStarted" ? x.unitId : "")),
          );
          // Los PV perdidos por A son la suma de los daños de la ventana sobre unidades de A.
          const danoReal = ventana.reduce((acc, x) => {
            if (
              (x.type === "AttackResolved" || x.type === "CounterAttackResolved") &&
              antes.units[x.defenderId]?.side === "A"
            )
              return acc + x.damage;
            if (
              x.type === "SpellEffectResolved" &&
              x.damageDelta > 0 &&
              antes.units[x.targetId]?.side === "A"
            )
              return acc + x.damageDelta;
            if (
              x.type === "StateTicked" &&
              x.damageDelta > 0 &&
              antes.units[x.targetId]?.side === "A"
            )
              return acc + x.damageDelta;
            return acc;
          }, 0);
          expect(p.pvPerdidos).toBe(danoReal);
          partes.push({
            ut: despues.time,
            frases: p.acciones.map(fraseAccion),
            pv: p.pvPerdidos,
            danoReal,
          });
        } else {
          expect(abierta && ventana.some((x) => x.type === "ActivationStarted")).toBe(false);
        }
        abierta = false;
      } else if (abierta) ventana.push(e);
    }
    expect(partes.length).toBeGreaterThan(3);
    expect(partes.some((p) => p.frases.some((f) => f.includes("golpea a")))).toBe(true);
    evidence("TC-1008", "partes.json", partes.slice(0, 30));
  });

  it("TC-1009 [alternativo] espera, contraataque, caída, crítico, estados, sucesos fuera de activación y hot-seat", () => {
    const st = partidaJugada(4, 1).pasos[0]?.antes;
    if (!st) throw new Error("estado");
    const a1 = Object.values(st.units).find((u) => u.side === "A");
    const b1 = Object.values(st.units).find((u) => u.side === "B");
    const b2 = Object.values(st.units).filter((u) => u.side === "B")[1];
    if (!a1 || !b1 || !b2) throw new Error("unidades");
    const golpe = (
      tipo: "AttackResolved" | "CounterAttackResolved",
      at: string,
      df: string,
      damage: number,
      extra: Partial<{ crit: boolean; prepared: boolean }> = {},
    ): DomainEvent =>
      ({
        type: tipo,
        attackerId: at,
        defenderId: df,
        actionId: "weapon.sword",
        from: [0, 0],
        to: [0, 1],
        attacker: a1.attrs,
        defender: a1.attrs,
        distance: 1,
        rolls: [],
        hitMod: 1,
        baseDamage: 1,
        multiplier: 1,
        crit: extra.crit ?? false,
        weak: false,
        damage,
        defenderPv: 0,
        prepared: extra.prepared ?? false,
        multi: false,
      }) as DomainEvent;
    const eventos: DomainEvent[] = [
      // B1 se mueve, golpea crítico a A1 (que cae) y recibe un contraataque.
      { type: "ActivationStarted", accidentId: "x1", unitId: b1.id, ut: 5 },
      {
        type: "UnitMoved",
        unitId: b1.id,
        from: b1.pos,
        to: [1, 1],
        path: [b1.pos, [1, 1]],
        utCost: 3,
        charge: false,
      },
      golpe("AttackResolved", b1.id, a1.id, 12, { crit: true }),
      golpe("CounterAttackResolved", a1.id, b1.id, 4),
      { type: "UnitDied", unitId: a1.id, cause: "golpe", purged: [] },
      { type: "ActivationEnded", unitId: b1.id, accidentId: "x1", turnTime: 5, nextUt: 20 },
      // Veneno sobre A1 fuera de una activación rival.
      {
        type: "StateTicked",
        accidentId: "t1",
        instanceId: "st-1",
        targetId: a1.id,
        stateId: "state.poison",
        ut: 7,
        effect: "flatDamage",
        damageDelta: 3,
        nextTickUt: null,
      },
      // B2 solo espera.
      { type: "ActivationStarted", accidentId: "x2", unitId: b2.id, ut: 8 },
      { type: "ActivationEnded", unitId: b2.id, accidentId: "x2", turnTime: 4, nextUt: 20 },
    ];
    const p = parteDelRival(eventos, st, catalog, ["A"]);
    expect(p?.acciones).toHaveLength(2);
    const [primera, segunda] = p?.acciones ?? [];
    if (!primera || !segunda) throw new Error("sin acciones");
    expect(primera?.movio).toBe(true);
    expect(primera?.golpes[0]).toMatchObject({
      pv: 12,
      critico: true,
      derriba: true,
      contraataque: false,
    });
    expect(primera?.golpes[1]).toMatchObject({ pv: 4, contraataque: true });
    expect(fraseAccion(primera)).toContain("se acerca y golpea a");
    expect(fraseAccion(primera)).toContain("(crítico), cae");
    expect(fraseAccion(primera)).toContain("recibe un contraataque: −4 PV");
    expect(segunda?.espero).toBe(true);
    expect(fraseAccion(segunda)).toBe(`${b2.name} espera`);
    expect(p?.sucesos.map((s) => s.tipo)).toEqual(["estado"]);
    expect(p?.caidos.map((c) => c.id)).toEqual([a1.id]);
    expect(p?.pvPerdidos).toBe(12 + 3);
    // Ningún rival actuó: sin parte. Hot-seat (los dos bandos propios): sin parte.
    expect(parteDelRival(eventos.slice(6, 7), st, catalog, ["A"])).toBeNull();
    expect(parteDelRival(eventos, st, catalog, ["A", "B"])).toBeNull();
    // El recolector con los dos bandos propios nunca devuelve un parte.
    const rec = new RecolectorParte(["A", "B"]);
    expect(eventos.map((e) => rec.push(e, st)).every((x) => x === null)).toBe(true);
    evidence("TC-1009", "parte-sintetico.json", { parte: p, frases: p?.acciones.map(fraseAccion) });
  });
});

describe("D-5 intenciones en la pantalla (DEC-098 propuesta)", () => {
  it("TC-1010 una cifra por golpe con v2, frase completa y objetivos amenazados con su peor marca letal", () => {
    let s = partidaJugada(3, 1).pasos[0]?.antes;
    if (!s) throw new Error("estado");
    const ia = { B: profileById("equilibrada").evaluators };
    let vistas = intencionesVista(s, catalog, ia);
    for (let k = 0; k < 300 && !vistas.some((v) => v.tipo === "golpe"); k++) {
      const r = step(s, chooseIntent(s, catalog), catalog);
      if (!r.ok) throw new Error(r.reason);
      s = r.state;
      vistas = intencionesVista(s, catalog, ia);
    }
    const golpe = vistas.find((v) => v.tipo === "golpe");
    expect(golpe?.cifra).toMatch(/^\d+$/); // v2: una sola cifra
    expect(golpe?.texto).toContain(`golpeará a ${golpe?.objetivoNombre}`);
    expect(golpe?.texto).toContain(`−${golpe?.cifra} PV`);
    expect(vistas.every((v) => s?.units[v.unitId]?.side === "B")).toBe(true);
    // Pastillas sobre los rivales que golpean (la unidad atacada no lleva marca): su casilla y su objetivo.
    const marcas = marcasDeRivales(s, vistas);
    expect(marcas.length).toBeGreaterThan(0);
    for (const m of marcas) {
      expect(m.celda).toEqual(s.units[m.unitId]?.pos);
      expect(m.texto.startsWith(`→ ${nombreDistinto(s, m.objetivoId)}`)).toBe(true);
    }
    // Orden y recorte: dos rivales contra una unidad con 10 PV; el primero quita 6 y el segundo 7 (lo derriba:
    // se recorta a los 4 que le quedan); un tercero ya no llega («cae antes»).
    const st = s;
    const [b1, b2, b3] = Object.values(st.units).filter((u) => u.side === "B" && u.alive);
    const victima = Object.values(st.units).find((u) => u.side === "A" && u.alive);
    if (!b1 || !b2 || !b3 || !victima) throw new Error("unidades");
    const conVida: typeof st = {
      ...st,
      units: { ...st.units, [victima.id]: { ...victima, damage: victima.maxPv - 10 } },
    };
    const base = vistas.find((v) => v.tipo === "golpe");
    if (!base) throw new Error("sin golpe");
    const contra = (unitId: string, d: number): IntencionVista => ({
      ...base,
      unitId,
      objetivoId: victima.id,
      golpe: { min: d, max: d, p10: d, p90: d },
    });
    const sinteticas = marcasDeRivales(conVida, [
      contra(b1.id, 6),
      contra(b2.id, 7),
      contra(b3.id, 5),
    ]);
    expect(sinteticas.map((m) => [m.cifra, m.letal, m.yaCaida])).toEqual([
      ["6", "no", false],
      ["4", "seguro", false],
      [null, "no", true],
    ]);
    expect(sinteticas[2]?.texto).toBe(`→ ${nombreDistinto(conVida, victima.id)} (cae antes)`);
    // Con v1 (banda): «puede derribarlo» si solo el máximo llega.
    const banda = marcasDeRivales(conVida, [
      { ...contra(b1.id, 0), golpe: { min: 3, max: 15, p10: 5, p90: 8 } },
    ]);
    expect(banda[0]).toMatchObject({ cifra: "5–8", letal: "posible" });
    const objetivos = marcas;
    // Sin IA en ningún bando (hot-seat o rival humano): sin intenciones.
    expect(intencionesVista(s, catalog, {})).toEqual([]);
    evidence("TC-1010", "intenciones-vista.json", { ut: s.time, vistas, objetivos });
  });

  it("TC-1010 [alternativo] la conexión dice qué bandos juega la IA; en hot-seat ninguno; la ayuda se apaga en reglas.json", () => {
    const practica = new LocalConnection({
      ...connectionOptions(parseOptions("?modo=practica&semilla=7&ia=0")),
      scheduler: () => () => {},
    });
    expect(practica.iaDe("A")).toBeNull();
    expect(practica.iaDe("B")).not.toBeNull();
    // DraftConnection la reenvía.
    expect(new DraftConnection(practica, false).iaDe("B")).toBe(practica.iaDe("B"));
    const hotseat = new LocalConnection({
      ...connectionOptions(parseOptions("?modo=hotseat&semilla=7")),
      scheduler: () => () => {},
    });
    expect(hotseat.iaDe("A")).toBeNull();
    expect(hotseat.iaDe("B")).toBeNull();
    // Interruptor de rollback: por defecto encendida; «intencionRival: false» la apaga; PD_INTENCION=0 también.
    expect(ayudasActivas().intencionRival).toBe(true);
    const apagada = parseRulesets({
      version: 1,
      activo: RULESETS.activo,
      conjuntos: Object.fromEntries(
        Object.entries(RULESETS.conjuntos).map(([k, c]) => {
          const copia: Record<string, unknown> = { ...c };
          delete copia["id"];
          return [k, copia];
        }),
      ),
      ayudas: { intencionRival: false },
    });
    expect(ayudasActivas(apagada).intencionRival).toBe(false);
    process.env["PD_INTENCION"] = "0";
    try {
      expect(ayudasActivas().intencionRival).toBe(false);
    } finally {
      delete process.env["PD_INTENCION"];
    }
    practica.close();
    hotseat.close();
  });
});

describe("A-02 reproducción sincronizada y A-01 la IA espera a la vista (DEC-099 propuesta)", () => {
  it("TC-1011 lo mostrado avanza evento a evento y se iguala al estado del lote al terminarlo", () => {
    const { pasos } = partidaJugada(5, 40);
    const golpe = pasos.findIndex(({ e }) => e.type === "AttackResolved");
    expect(golpe).toBeGreaterThan(0);
    const antes = pasos[golpe]?.antes;
    const e = pasos[golpe]?.e;
    if (!antes || !e || e.type !== "AttackResolved") throw new Error("sin golpe");
    let m = mostradoInicial(antes);
    // Antes de que se anime el golpe, los PV mostrados no han cambiado.
    expect(m.estado.units[e.defenderId]?.damage).toBe(antes.units[e.defenderId]?.damage);
    m = avanzarMostrado(m, { evento: e });
    expect(m.estado.units[e.defenderId]?.damage).toBe(
      (antes.units[e.defenderId]?.damage ?? 0) + e.damage,
    );
    expect(m.lotes).toBe(0);
    // Al terminar el lote se toma su estado tal cual.
    const final = apply(antes, e);
    m = avanzarMostrado(m, { estado: final });
    expect(m.estado).toBe(final);
    expect(m.lotes).toBe(1);
    // Un evento que no se puede proyectar no rompe nada (lo corrige el lote).
    const roto = avanzarMostrado(m, {
      evento: {
        type: "UnitMoved",
        unitId: "Z9",
        from: [0, 0],
        to: [1, 1],
        path: [],
        utCost: 0,
        charge: false,
      },
    });
    expect(roto.estado).toBe(m.estado);
    evidence("TC-1011", "reproduccion.json", {
      defensor: e.defenderId,
      antes: antes.units[e.defenderId]?.damage,
      tras: final.units[e.defenderId]?.damage,
    });
  });

  it("TC-1011 la IA no juega mientras la vista anima; juega tras su pausa al terminar, o al vencer el tope", () => {
    const reloj = virtualClock();
    const c = new LocalConnection({
      ...connectionOptions(parseOptions("?modo=practica&semilla=7&ia=500")),
      controllers: { A: "ia", B: "ia" },
      scheduler: reloj.scheduler,
    });
    let lotes = 0;
    c.subscribe((u) => {
      if (u.kind === "events") {
        lotes += 1;
        c.setVistaOcupada(true); // como el tablero al recibir un lote
      }
    });
    reloj.advance(500);
    expect(lotes).toBe(1); // primera jugada: nadie animaba
    reloj.advance(5_000);
    expect(lotes).toBe(1); // la vista sigue animando: la IA espera
    c.setVistaOcupada(false);
    reloj.advance(499);
    expect(lotes).toBe(1); // su pausa de siempre tras la animación
    reloj.advance(1);
    expect(lotes).toBe(2);
    // Si la vista nunca avisa, el tope la desbloquea.
    reloj.advance(TOPE_ESPERA_VISTA_MS);
    expect(lotes).toBe(3);
    // Sin vista (nadie llama a setVistaOcupada) el ritmo es el de siempre.
    const libre = new LocalConnection({
      ...connectionOptions(parseOptions("?modo=practica&semilla=7&ia=500")),
      controllers: { A: "ia", B: "ia" },
      scheduler: reloj.scheduler,
    });
    let n = 0;
    libre.subscribe(() => (n += 1));
    reloj.advance(1_500);
    expect(n).toBe(3);
    c.close();
    libre.close();
    evidence("TC-1011", "ia-espera-a-la-vista.json", { lotes, sinVista: n });
  });
});

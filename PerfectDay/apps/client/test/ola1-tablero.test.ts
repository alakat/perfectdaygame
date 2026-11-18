// DEC-042 «tablero con vida»: zona de peligro, respuesta a los golpes y sonido procedural (lógica pura).
import { describe, expect, it } from "vitest";
import {
  cellKey,
  movementReach,
  shapeCells,
  type DomainEvent,
  type MatchState,
  type StrikeEventData,
} from "@perfectday/rules-core";
import { SoundPlayer } from "../src/audio/player";
import { RECIPES, SOUND_IDS, recipeDuration } from "../src/audio/recipes";
import { soundFor, type Listener } from "../src/audio/soundMap";
import { FEEDBACK_STYLE, feedbackFor, shakes } from "../src/game/feedback";
import { connectionOptions, loadContent, parseOptions } from "../src/game/setup";
import { enemySidesFor, isHarmful, threatZone } from "../src/game/threat";
import { LocalConnection } from "../src/net/LocalConnection";
import { evidence, manualScheduler } from "./support";

const { catalog } = loadContent();

function partida(ejercito: string, seed = 7): MatchState {
  const opts = parseOptions(`?modo=hotseat&semilla=${seed}&ejercito=${ejercito}`);
  return new LocalConnection({
    ...connectionOptions(opts),
    scheduler: manualScheduler(),
  }).getState();
}

const claves = (cs: readonly (readonly [number, number])[]) => cs.map(cellKey).sort();
const enemigos = (s: MatchState, side: "A" | "B") =>
  s.unitOrder.flatMap((id) => {
    const u = s.units[id];
    return u?.alive && u.side === side ? [u] : [];
  });

describe("TC-350 zona de peligro (lógica pura)", () => {
  it("TC-350 «alcance ahora» de un soldado enemigo es el alcance de su espada desde donde está", () => {
    const s = partida("soldier");
    const [b] = enemigos(s, "B");
    const espada = catalog.weapons["weapon.blade"];
    expect(b).toBeDefined();
    expect(espada).toBeDefined();
    if (!b || !espada) return;
    const zona = threatZone(s, catalog, ["B"]);
    expect(claves(zona.now)).toEqual(claves(shapeCells(espada.reach, b.pos, s.map)));
    evidence("TC-350", "zona-soldado.json", { enemigo: b.pos, zona });
  });

  it("TC-350 «alcance tras mover» suma el alcance desde cada casilla alcanzable y no repite las de «ahora»", () => {
    const s = partida("soldier");
    const [b] = enemigos(s, "B");
    const espada = catalog.weapons["weapon.blade"];
    if (!b || !espada) throw new Error("falta el soldado enemigo");
    const zona = threatZone(s, catalog, ["B"]);
    const ahora = new Set(claves(zona.now));
    const esperado = new Set<string>();
    for (const n of movementReach(s, catalog, b))
      for (const c of shapeCells(espada.reach, n.cell, s.map)) esperado.add(cellKey(c));
    for (const k of ahora) esperado.delete(k);
    expect(zona.afterMove.length).toBeGreaterThan(0);
    expect(claves(zona.afterMove)).toEqual([...esperado].sort());
    expect(zona.afterMove.some((c) => ahora.has(cellKey(c)))).toBe(false);
  });

  it("TC-350 cuenta los hechizos de daño y no los de curación ni los estados sin daño", () => {
    const heal = catalog.spells["spell.heal"];
    const missile = catalog.spells["spell.magic_missile"];
    const paralyze = catalog.spells["spell.paralyze"];
    if (!heal || !missile || !paralyze) throw new Error("faltan hechizos del catálogo");
    expect(isHarmful(catalog, heal.effect)).toBe(false);
    expect(isHarmful(catalog, paralyze.effect)).toBe(false);
    expect(isHarmful(catalog, missile.effect)).toBe(true);
    const s = partida("mage");
    const [b] = enemigos(s, "B");
    if (!b) throw new Error("falta el mago enemigo");
    const zona = threatZone(s, catalog, ["B"]);
    const ahora = new Set(claves(zona.now));
    for (const c of shapeCells(missile.reach, b.pos, s.map))
      expect(ahora.has(cellKey(c))).toBe(true);
  });

  it("TC-350 [alternativo] sin enemigos vivos, sin bando enemigo o con la partida terminada no hay zona", () => {
    const s = partida("soldier,archer");
    expect(threatZone(s, catalog, [])).toEqual({ now: [], afterMove: [] });
    const muertos: MatchState = {
      ...s,
      units: Object.fromEntries(
        Object.entries(s.units).map(([id, u]) => [id, u.side === "B" ? { ...u, alive: false } : u]),
      ),
    };
    expect(threatZone(muertos, catalog, ["B"])).toEqual({ now: [], afterMove: [] });
    expect(threatZone({ ...s, status: "ended" }, catalog, ["B"])).toEqual({
      now: [],
      afterMove: [],
    });
  });

  it("TC-350 el bando enemigo es el que no controlo; en hot-seat, el contrario a la unidad activa", () => {
    const s = partida("soldier");
    expect(enemySidesFor(s, ["A"])).toEqual(["B"]);
    expect(enemySidesFor(s, ["B"])).toEqual(["A"]);
    const activa = s.active ? s.units[s.active.unitId]?.side : undefined;
    expect(activa).toBeDefined();
    expect(enemySidesFor(s, ["A", "B"])).toEqual([activa === "A" ? "B" : "A"]);
  });
});

const golpe = (over: Partial<StrikeEventData>): DomainEvent =>
  ({
    type: "AttackResolved",
    attackerId: "A1",
    defenderId: "B1",
    damage: 12,
    crit: false,
    weak: false,
    defenderPv: 20,
    ...over,
  }) as DomainEvent;

const hechizo = (damageDelta: number, crit = false): DomainEvent =>
  ({
    type: "SpellEffectResolved",
    casterId: "A1",
    targetId: "B2",
    damageDelta,
    crit,
  }) as DomainEvent;

describe("TC-353 respuesta a los golpes (lógica pura)", () => {
  it("TC-353 daño, roce, crítico, fallo y curación dan su texto, destello y sacudida", () => {
    const casos = {
      dano: feedbackFor(golpe({})),
      roce: feedbackFor(golpe({ weak: true, damage: 3 })),
      critico: feedbackFor(golpe({ crit: true, damage: 30 })),
      fallo: feedbackFor(golpe({ damage: 0 })),
      curacion: feedbackFor(hechizo(-8)),
      hechizoDano: feedbackFor(hechizo(9)),
      hechizoFallido: feedbackFor({ type: "SpellFailed", casterId: "A3" } as DomainEvent),
    };
    evidence("TC-353", "respuestas.json", casos);
    expect(casos.dano).toEqual({
      unitId: "B1",
      kind: "dano",
      text: "-12",
      flash: true,
      shake: false,
    });
    expect(casos.roce?.text).toBe("-3 roce");
    expect(casos.critico).toEqual({
      unitId: "B1",
      kind: "critico",
      text: "¡30!",
      flash: true,
      shake: true,
    });
    expect(casos.fallo).toEqual({
      unitId: "B1",
      kind: "fallo",
      text: "Fallo",
      flash: false,
      shake: false,
    });
    expect(casos.curacion).toEqual({
      unitId: "B2",
      kind: "curacion",
      text: "+8",
      flash: false,
      shake: false,
    });
    expect(casos.hechizoDano?.text).toBe("-9");
    expect(casos.hechizoFallido).toMatchObject({ unitId: "A3", kind: "fallo", text: "Fallo" });
    expect(FEEDBACK_STYLE.curacion.color).toBe("#7dff8a");
    expect(FEEDBACK_STYLE.critico.scale).toBeGreaterThan(FEEDBACK_STYLE.dano.scale);
  });

  it("TC-353 [alternativo] eventos sin golpe no muestran nada; solo crítico y muerte sacuden", () => {
    expect(feedbackFor(hechizo(0))).toBeNull();
    expect(feedbackFor({ type: "MatchStarted" })).toBeNull();
    expect(shakes(golpe({}))).toBe(false);
    expect(shakes(golpe({ crit: true }))).toBe(true);
    expect(shakes({ type: "UnitDied", unitId: "B1", cause: "x", purged: [] })).toBe(true);
  });
});

const yo: Listener = { controlledSides: ["A"], sideOf: (id) => (id.startsWith("A") ? "A" : "B") };

describe("TC-356 sonido procedural: recetas y mapeo evento → sonido", () => {
  it("TC-356 cada sonido tiene una receta corta y con ganancias válidas", () => {
    const resumen = SOUND_IDS.map((id) => ({
      id,
      voces: RECIPES[id].length,
      duracion: Number(recipeDuration(RECIPES[id]).toFixed(3)),
    }));
    evidence("TC-356", "recetas.json", resumen);
    for (const id of SOUND_IDS) {
      const r = RECIPES[id];
      expect(r.length).toBeGreaterThan(0);
      expect(recipeDuration(r)).toBeLessThan(2);
      for (const v of r) {
        expect(v.gain).toBeGreaterThan(0);
        expect(v.gain).toBeLessThanOrEqual(1);
        expect(v.freq).toBeGreaterThan(0);
        expect(v.freqEnd ?? 1).toBeGreaterThan(0); // los barridos exponenciales no admiten 0
        expect(v.attack).toBeGreaterThan(0);
        expect(v.decay).toBeGreaterThan(0);
      }
    }
  });

  it("TC-356 cada evento de dominio suena como le toca", () => {
    const mapa = {
      golpe: soundFor(golpe({}), yo),
      critico: soundFor(golpe({ crit: true }), yo),
      fallo: soundFor(golpe({ damage: 0 }), yo),
      hechizo: soundFor({ type: "SpellCast" } as DomainEvent, yo),
      hechizoFallido: soundFor({ type: "SpellFailed" } as DomainEvent, yo),
      curacion: soundFor(hechizo(-5), yo),
      danoHechizo: soundFor(hechizo(5), yo),
      paso: soundFor({ type: "UnitMoved" } as DomainEvent, yo),
      muerte: soundFor({ type: "UnitDied", unitId: "B1", cause: "x", purged: [] }, yo),
      miTurno: soundFor({ type: "ActivationStarted", accidentId: "a", unitId: "A1", ut: 0 }, yo),
      turnoRival: soundFor({ type: "ActivationStarted", accidentId: "a", unitId: "B1", ut: 0 }, yo),
      victoria: soundFor({ type: "MatchEnded", winner: "A", reason: "aniquilacion" }, yo),
      derrota: soundFor({ type: "MatchEnded", winner: "B", reason: "aniquilacion" }, yo),
      empate: soundFor({ type: "MatchEnded", winner: null, reason: "aniquilacion" }, yo),
      sinSonido: soundFor(hechizo(0), yo),
      inicio: soundFor({ type: "MatchStarted" }, yo),
    };
    evidence("TC-356", "mapeo.json", mapa);
    expect(mapa).toEqual({
      golpe: "golpe",
      critico: "critico",
      fallo: "fallo",
      hechizo: "hechizo",
      hechizoFallido: "fallo",
      curacion: "curacion",
      danoHechizo: "golpe",
      paso: "paso",
      muerte: "muerte",
      miTurno: "turno",
      turnoRival: null,
      victoria: "victoria",
      derrota: "derrota",
      empate: "derrota",
      sinSonido: null,
      inicio: null,
    });
  });
});

/** AudioContext de mentira: cuenta nodos creados; basta para comprobar que la receta se sintetiza. */
function fakeContext() {
  const param = () => ({
    setValueAtTime: () => undefined,
    linearRampToValueAtTime: () => undefined,
    exponentialRampToValueAtTime: () => undefined,
  });
  const node = () => ({ connect: () => undefined, start: () => undefined, stop: () => undefined });
  const count = { osc: 0, noise: 0, created: 0 };
  const ctx = {
    currentTime: 0,
    sampleRate: 100,
    state: "running",
    destination: {},
    createGain: () => ({ ...node(), gain: param() }),
    createOscillator: () => {
      count.osc += 1;
      return { ...node(), type: "sine", frequency: param() };
    },
    createBufferSource: () => {
      count.noise += 1;
      return { ...node(), buffer: null };
    },
    createBiquadFilter: () => ({ ...node(), type: "lowpass", frequency: param() }),
    createBuffer: (_c: number, len: number) => ({ getChannelData: () => new Float32Array(len) }),
  };
  return {
    count,
    create: () => {
      count.created += 1;
      return ctx as unknown as AudioContext;
    },
  };
}

function memoria(inicial: Record<string, string> = {}) {
  const datos = { ...inicial };
  return {
    datos,
    getItem: (k: string) => datos[k] ?? null,
    setItem: (k: string, v: string) => void (datos[k] = v),
  };
}

describe("TC-357 reproductor de sonido: gesto, silencio y entornos sin audio", () => {
  it("TC-357 no crea el AudioContext hasta el gesto del usuario y entonces sintetiza la receta", () => {
    const f = fakeContext();
    const p = new SoundPlayer({ createContext: f.create, storage: memoria(), now: () => 0 });
    p.play("golpe");
    expect(f.count.created).toBe(0);
    expect(p.hasContext).toBe(false);
    p.unlock();
    expect(f.count.created).toBe(1);
    let t = 1000;
    const q = new SoundPlayer({ createContext: f.create, storage: memoria(), now: () => t });
    q.unlock();
    q.play("golpe");
    expect(f.count.osc).toBe(1);
    expect(f.count.noise).toBe(1);
    q.play("golpe"); // repetido en menos de 60 ms: se descarta
    expect(q.requested()).toEqual(["golpe"]);
    t += 100;
    q.play("golpe");
    expect(q.requested()).toEqual(["golpe", "golpe"]);
  });

  it("TC-357 el silencio se guarda, se recupera al arrancar y no deja sonar", () => {
    const f = fakeContext();
    const store = memoria();
    const p = new SoundPlayer({ createContext: f.create, storage: store });
    expect(p.muted).toBe(false);
    let avisos = 0;
    p.subscribe(() => (avisos += 1));
    p.setMuted(true);
    expect(store.datos["pd.sonido"]).toBe("0");
    expect(avisos).toBe(1);
    p.unlock();
    p.play("victoria");
    expect(f.count.created).toBe(0);
    expect(p.requested()).toEqual([]);
    const otro = new SoundPlayer({ createContext: f.create, storage: store });
    expect(otro.muted).toBe(true);
    otro.setMuted(false);
    expect(store.datos["pd.sonido"]).toBe("1");
    evidence("TC-357", "preferencia.json", store.datos);
  });

  it("TC-357 [error] sin AudioContext, con localStorage roto o con un contexto que falla, no lanza", () => {
    const roto = {
      getItem: () => {
        throw new Error("bloqueado");
      },
      setItem: () => {
        throw new Error("bloqueado");
      },
    };
    const sinAudio = new SoundPlayer({ storage: roto });
    expect(() => {
      sinAudio.unlock();
      sinAudio.play("turno");
      sinAudio.setMuted(true);
      sinAudio.setMuted(false);
    }).not.toThrow();
    expect(sinAudio.hasContext).toBe(false);
    const falla = new SoundPlayer({
      createContext: () => {
        throw new Error("NotAllowedError");
      },
    });
    expect(() => {
      falla.unlock();
      falla.play("muerte");
    }).not.toThrow();
    // Entorno de test (Node, sin window): el reproductor por defecto tampoco falla.
    const porDefecto = new SoundPlayer();
    expect(() => {
      porDefecto.unlock();
      porDefecto.play("paso");
    }).not.toThrow();
    expect(porDefecto.hasContext).toBe(false);
  });
});

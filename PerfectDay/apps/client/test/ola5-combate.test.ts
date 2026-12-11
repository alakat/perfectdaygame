// Ola 5 (pulido del combate). TC-1300: el daño del menú de acciones contra la unidad señalada no pasa de la vida que
// le queda, como el pronóstico (DEC-104, DEC-120). Solo presentación de las cifras del núcleo (DEC-079).
import { describe, expect, it } from "vitest";
import { shapeCells, unitAt, type Cell, type MatchState } from "@perfectday/rules-core";
import { toquePeligro } from "../src/game/peligro";
import { cifraPrincipal, cifraRecortada, danoDeAccion, prevision } from "../src/game/prevision";
import { connectionOptions, loadContent, parseOptions } from "../src/game/setup";
import { LocalConnection } from "../src/net/LocalConnection";
import { armasDe } from "../src/ui/combate/acciones";
import { anclaZoom, encuadreEnZona } from "../src/ui/combate/camara";
import type { EstadoVisible } from "../src/game/estados";
import { cambiarFicha, type FichaAbierta } from "../src/game/senda/ficha";
import { runDeCabecera } from "../src/game/senda/tras";
import type { RunState } from "@perfectday/senda";
import { evidence, manualScheduler } from "./support";

const { catalog } = loadContent();

/** Duelo preparado: `atacante` (bando A, activa) con `defensor` (bando B) al alcance de `accion` y `dano` recibido. */
function escena(atacante: string, defensor: string, accion: string, dano = 0) {
  const opts = parseOptions(`?modo=hotseat&semilla=7&ejercito=${atacante},${defensor}`);
  const s = new LocalConnection({
    ...connectionOptions(opts),
    scheduler: manualScheduler(),
  }).getState();
  const unidades = s.unitOrder.map((id) => s.units[id]);
  const att = unidades.find((u) => u?.side === "A" && u.unitId === `unit.${atacante}`);
  const def = unidades.find((u) => u?.side === "B" && u.unitId === `unit.${defensor}`);
  const reach = (catalog.weapons[accion] ?? catalog.spells[accion])?.reach;
  if (!att || !def || !reach || !s.active) throw new Error("escena imposible");
  const cell = shapeCells(reach, att.pos, s.map).find((c) => !unitAt(s, c));
  if (!cell) throw new Error("sin casilla libre");
  const state: MatchState = {
    ...s,
    stack: s.stack.filter((a) => !(a.kind === "activation" && a.unitId === att.id)),
    active: { ...s.active, unitId: att.id, turnTime: 0, moved: false },
    units: { ...s.units, [def.id]: { ...def, pos: cell, damage: dano } },
  };
  return {
    state,
    attackerId: att.id,
    defenderId: def.id,
    cell: cell as Cell,
    maxPv: def.attrs.VIT,
  };
}

describe("TC-1300 el menú de acciones recorta el daño a la vida que le queda al objetivo señalado", () => {
  it("TC-1300 con el objetivo casi muerto, la cifra del menú es su vida (como el bocadillo), no el golpe entero", () => {
    const sano = escena("soldier", "lancer", "weapon.blade");
    const golpe = prevision(sano.state, catalog, {
      attackerId: sano.attackerId,
      actionId: "weapon.blade",
      target: sano.cell,
    })?.objetivo;
    if (!golpe) throw new Error("sin previsión");
    // Le quedan 3 PV (menos que el golpe más flojo).
    const pv = 3;
    expect(golpe.min).toBeGreaterThan(pv);
    const herido = escena("soldier", "lancer", "weapon.blade", golpe.pv - pv);
    const d = danoDeAccion(
      herido.state,
      catalog,
      herido.attackerId,
      "weapon.blade",
      herido.defenderId,
    );
    expect(d).toMatchObject({ tipo: "fisico", referencia: false, contraId: herido.defenderId });
    expect(d?.texto).toBe(String(pv));
    const p = prevision(herido.state, catalog, {
      attackerId: herido.attackerId,
      actionId: "weapon.blade",
      target: herido.cell,
    })?.objetivo;
    if (!p) throw new Error("sin previsión");
    expect(d?.texto).toBe(cifraRecortada(p));
    // La frase completa dice el golpe entero entre paréntesis.
    expect(d?.frase).toContain(`${pv} PV (de `);
    // Y la barra de acciones lleva esa cifra.
    const u = herido.state.units[herido.attackerId];
    if (!u) throw new Error("sin atacante");
    const arma = armasDe(herido.state, catalog, u, herido.defenderId).find(
      (a) => a.id === "weapon.blade",
    );
    expect(arma?.dano?.texto).toBe(String(pv));
    evidence("TC-1300", "menu-recortado.json", {
      golpeEntero: cifraPrincipal(p),
      vida: pv,
      menu: d?.texto,
      frase: d?.frase,
    });
  });

  it("TC-1300 [alternativo] a vida completa, ninguna cifra del menú pasa de su vida máxima y coincide con el bocadillo", () => {
    const sano = escena("soldier", "lancer", "weapon.blade");
    const d = danoDeAccion(sano.state, catalog, sano.attackerId, "weapon.blade", sano.defenderId);
    const p = prevision(sano.state, catalog, {
      attackerId: sano.attackerId,
      actionId: "weapon.blade",
      target: sano.cell,
    })?.objetivo;
    if (!p) throw new Error("sin previsión");
    expect(d?.texto).toBe(cifraRecortada(p));
    const cifras = (d?.texto ?? "").split("–").map(Number);
    for (const c of cifras) expect(c).toBeLessThanOrEqual(Math.round(p.pv));
  });
});

describe("TC-1301 la ficha abierta desde la batalla conserva los estados al cambiar de unidad con las flechas", () => {
  const veneno = {
    stateId: "state.poisoned",
    nombre: "Envenenado",
  } as unknown as EstadoVisible;
  const trabado = { stateId: "state.rooted", nombre: "Trabado" } as unknown as EstadoVisible;

  it("TC-1301 al pasar a otra unidad, la ficha lleva los estados que esa unidad tiene en la batalla", () => {
    const abierta: FichaAbierta = {
      kind: "propia",
      key: "u1",
      estados: [veneno],
      estadosCompania: { u1: [veneno], u2: [trabado], u3: [] },
    };
    const otra = cambiarFicha(abierta, "u2");
    expect(otra).toMatchObject({ kind: "propia", key: "u2", estados: [trabado] });
    // Y al volver, los de la primera: el mapa viaja con la ficha.
    expect(cambiarFicha(otra, "u1")).toMatchObject({ key: "u1", estados: [veneno] });
    expect(cambiarFicha(otra, "u3")).toMatchObject({ key: "u3", estados: [] });
    evidence("TC-1301", "cambiar-ficha.json", { abierta, otra });
  });

  it("TC-1301 [alternativo] fuera de la batalla (sin estados) la ficha cambia de unidad sin estados", () => {
    const fuera: FichaAbierta = { kind: "propia", key: "u1" };
    const otra = cambiarFicha(fuera, "u2");
    expect(otra).toEqual({ kind: "propia", key: "u2" });
  });
});

describe("TC-1305 en táctil, un toque en una casilla con la zona de peligro encendida enseña su detalle", () => {
  const c: Cell = [3, 4];
  const otra: Cell = [5, 5];
  const mover = { type: "Move", unitId: "A1", to: c } as const;
  const golpe = { type: "Attack", unitId: "A1", actionId: "weapon.blade", target: c } as const;

  it("TC-1305 sin acción en la casilla: el primer toque enseña el detalle y el segundo lo cierra", () => {
    expect(toquePeligro(true, null, c, null)).toBe("ver");
    expect(toquePeligro(true, c, c, null)).toBe("cerrar");
    expect(toquePeligro(true, otra, c, null)).toBe("ver");
  });

  it("TC-1305 en una casilla a la que mover: el primer toque enseña el peligro y el segundo mueve", () => {
    expect(toquePeligro(true, null, c, mover)).toBe("ver");
    expect(toquePeligro(true, c, c, mover)).toBe("seguir");
  });

  it("TC-1305 [alternativo] con la zona apagada o con un arma elegida (manda el pronóstico), el toque sigue su curso", () => {
    expect(toquePeligro(false, null, c, null)).toBe("seguir");
    expect(toquePeligro(false, null, c, mover)).toBe("seguir");
    expect(toquePeligro(true, null, c, golpe)).toBe("seguir");
  });
});

describe("TC-1306 la cabecera de La Senda espera a que el tablero enseñe el final de la batalla", () => {
  const antes = { reloj: 10, compania: [{ key: "u1", pv: 90 }] } as unknown as RunState;
  const despues = { reloj: 14, compania: [{ key: "u1", pv: 12 }] } as unknown as RunState;

  it("TC-1306 con la batalla resuelta pero sin enseñar su final, la cabecera sigue con la senda de antes", () => {
    expect(runDeCabecera(despues, { runAntes: antes, finMostrado: false })).toBe(antes);
  });

  it("TC-1306 al enseñarse el final (o sin batalla), la cabecera pasa a la senda resuelta", () => {
    expect(runDeCabecera(despues, { runAntes: antes, finMostrado: true })).toBe(despues);
    expect(runDeCabecera(despues, null)).toBe(despues);
  });
});

describe("TC-1307 la cámara encuadra la acción en la zona que no tapan el menú fijo ni la cabecera", () => {
  // Valores medidos a 1280×720 (práctica, semilla 11): escenario, mundo, caja de las unidades y ventanas fijas.
  const tam = { w: 1034, h: 659 };
  const mundo = { w: 1280, h: 998.4 };
  const caja = { x0: 433.152, x1: 846.848, y0: 7.424, y1: 770.5088 };
  const zona = { x: 258, y: 42, t: { w: 776, h: 569 } };
  const s = 0.8636;

  it("TC-1307 si la acción cabe en el escenario, su centro va al de la zona útil y ninguna unidad sale del escenario", () => {
    const c = encuadreEnZona(caja, mundo, tam, zona, s, null);
    const izq = c.x + caja.x0 * c.s;
    const der = c.x + caja.x1 * c.s;
    // Antes (límites del «entre» al revés) la acción quedaba pegada a la izquierda, bajo el menú: x = −374.
    expect(c.x).toBeGreaterThan(0);
    expect(izq).toBeGreaterThanOrEqual(zona.x - 1);
    expect(der).toBeLessThanOrEqual(tam.w + 1);
    // El centro de la acción, en el centro horizontal de la zona útil.
    expect(Math.abs((izq + der) / 2 - (zona.x + zona.t.w / 2))).toBeLessThan(2);
    evidence("TC-1307", "encuadre.json", { c, izq, der });
  });

  it("TC-1307 [alternativo] si la acción no cabe, la unidad activa va al centro de la zona útil", () => {
    const grande = { x0: 0, x1: 1280, y0: 0, y1: 998.4 };
    const foco = { x: 300, y: 500 };
    const c = encuadreEnZona(grande, mundo, tam, zona, 1.2, foco);
    expect(Math.abs(c.x + foco.x * c.s - (zona.x + zona.t.w / 2))).toBeLessThan(2);
    expect(Math.abs(c.y + foco.y * c.s - (zona.y + zona.t.h / 2))).toBeLessThan(2);
  });
});

describe("TC-1308 el botón de zoom acerca hacia la unidad activa, no hacia el centro de la zona útil", () => {
  const t = { w: 800, h: 500 };
  it("TC-1308 con la activa a la vista, el ancla es su posición en la zona útil", () => {
    const q = { s: 1, x: -100, y: 20 };
    expect(anclaZoom(q, t, { x: 150, y: 60 })).toEqual({ x: 50, y: 80 });
  });
  it("TC-1308 [alternativo] sin activa o con la activa fuera de la zona útil, el ancla es el centro", () => {
    const q = { s: 2, x: 0, y: 0 };
    expect(anclaZoom(q, t, null)).toEqual({ x: 400, y: 250 });
    expect(anclaZoom(q, t, { x: 900, y: 10 })).toEqual({ x: 400, y: 250 });
    evidence("TC-1308", "ancla.json", {
      dentro: anclaZoom({ s: 1, x: -100, y: 20 }, t, { x: 150, y: 60 }),
    });
  });
});

// Ola 3 de feedback del combate (okf/plan/ANALISIS-feedback-y-dano.md): D-5 intención enemiga (TC-1014 en la línea
// de tiempo y sobre el objetivo, y cambia al moverse; TC-1015 oculta sin IA: hot-seat y en línea), A-01 parte del
// turno rival (TC-1016), A-02 reproducción sincronizada y la IA esperando al tablero (TC-1017) y A-09 zona de peligro
// a la vista con quién, cuándo y cuánto (TC-1018; TC-1019 sus caminos alternativos). Batallas de La Senda en una
// situación exacta (combate-fixtures.ts); las cifras esperadas salen del núcleo (planIntents, threatsWithDamage).
// Vale para el conjunto de reglas activo: con v2 una cifra; con v1 (PD_REGLAS=v1) una banda. A 1280×720 (y alguna
// captura en ancho estrecho). Evidencias en tests/evidence/<fecha>/EXP-OLA3/<TC>/ y copia para revisión en
// okf/arte/exp-arte/o3-<TC>-NN-*.png (con v1, o3v1-).
import { test as base, expect, type Page } from "@playwright/test";
import { copyFileSync, mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  chooseIntent,
  planIntents,
  profileById,
  type IntencionRival,
} from "../../packages/ai/src/index";
import { parteDelRival, type ParteRival } from "../../apps/client/src/game/parteRival";

/** La misma malla que usa la pantalla para las intenciones (MALLA_INTENCION de game/intenciones.ts). */
const MALLA_INTENCION = 4;
import { rulesetById } from "../../packages/content/src/index";
import {
  movementReach,
  step,
  threatsWithDamage,
  type DomainEvent,
  type Cell,
  type MatchState,
  type PrevisionGolpe,
} from "../../packages/rules-core/src/index";
import { battleSetup } from "../../packages/senda/src/index";
import { abrirAjustes, cerrarAjustes } from "./ajustes";
import { escenario, type Escenario } from "./combate-fixtures";
import { FECHA, tcDe } from "./evidence";
import { abrirEnLinea } from "./portada";
import { inyectarBatalla, sendaCtx } from "./senda-fixtures";

const CARGA = { timeout: 60_000 };
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const CAPTURAS = process.env.PD_CAPTURAS ?? join(ROOT, "okf/arte/exp-arte");
const REGLAS = rulesetById();
const V2 = REGLAS.piezas.d1 && REGLAS.piezas.d2;
const PREFIJO = process.env.PD_CAPTURAS_PREFIJO ?? (V2 ? "o3-" : "o3v1-");
const CARPETA = V2 ? "EXP-OLA3" : "EXP-OLA3-v1";

const test = base.extend<{ evidencia: (page: Page, paso: string) => Promise<void> }>({
  // eslint-disable-next-line no-empty-pattern
  evidencia: async ({}, use, testInfo) => {
    const tc = tcDe(testInfo.title);
    const dir = join(ROOT, "tests/evidence", FECHA, CARPETA, tc);
    mkdirSync(dir, { recursive: true });
    mkdirSync(CAPTURAS, { recursive: true });
    let n = 0;
    await use(async (page, paso) => {
      n += 1;
      const nombre = `${String(n).padStart(2, "0")}-${paso}.png`;
      const path = join(dir, nombre);
      await page.screenshot({ path });
      copyFileSync(path, join(CAPTURAS, `${PREFIJO}${tc}-${nombre}`));
      testInfo.annotations.push({ type: "evidencia", description: path });
    });
  },
});

test.use({ viewport: { width: 1280, height: 720 } });

interface Muestra {
  readonly t: number;
  readonly animando: boolean;
  readonly mostrado: { lotes: number; ut: number; pv: Record<string, number> };
  readonly real: { lotes: number; ut: number; pv: Record<string, number> };
  readonly ahoraTL: number;
}
interface Ganchos {
  __pdTablero?: { cellToClient(x: number, y: number): { x: number; y: number } };
  __pdReproduccion?: () => Omit<Muestra, "t" | "animando" | "ahoraTL">;
}

const tablero = (page: Page) => page.getByTestId("tablero");

async function listo(page: Page): Promise<void> {
  await expect(page.getByTestId("turno")).toHaveAttribute("data-mi-turno", "true", CARGA);
  await expect(tablero(page)).toHaveAttribute("data-animando", "false", CARGA);
}

async function senalar(page: Page, c: Cell): Promise<void> {
  const p = await page.evaluate(
    ([x, y]) => (window as unknown as Ganchos).__pdTablero?.cellToClient(x, y) ?? null,
    [c[0], c[1]] as const,
  );
  if (!p) throw new Error("tablero no montado");
  await page.mouse.move(p.x, p.y);
}

async function pulsarCasilla(page: Page, c: Cell): Promise<void> {
  await senalar(page, c);
  await page.mouse.down();
  await page.mouse.up();
}

/** Cifra que enseña la pantalla para un golpe: una sola con v2; con v1, la banda típica (o una si coincide). */
const cifra = (g: PrevisionGolpe) =>
  g.min === g.max
    ? String(g.min)
    : Math.round(g.tipico.p10) === Math.round(g.tipico.p90)
      ? String(Math.round(g.tipico.p10))
      : `${Math.round(g.tipico.p10)}–${Math.round(g.tipico.p90)}`;

/**
 * El Asesino (activo, UT 1) aislado en (9,6) con el Acechador (B1, actúa en la UT 2) y el Hostigador (B2, UT 3) a
 * su alcance tras moverse; el Mago y el Goliath, lejos en una esquina (actúan en la UT 30).
 */
function escena(): { e: Escenario; asesino: string } {
  const e = escenario();
  const [mago, asesino, goliath] = [e.id("unit.mage"), e.id("unit.assassin"), e.id("unit.goliath")];
  e.mover(mago, [0, 0]).mover(goliath, [1, 0]).mover(asesino, [9, 6]);
  e.mover("B1", [12, 6]).mover("B2", [13, 9]);
  e.activarEn(asesino, 1).activarEn("B1", 2).activarEn("B2", 3);
  e.activarEn(mago, 30).activarEn(goliath, 31);
  return { e, asesino };
}

/** Intenciones del núcleo para la batalla (perfil del rival de La Senda). */
function planes(e: Escenario, state: MatchState): IntencionRival[] {
  const l = e.listo();
  const perfil = battleSetup(sendaCtx(), l.run).rival.profileId;
  return planIntents(
    state,
    e.catalog,
    { B: profileById(perfil).evaluators },
    { malla: MALLA_INTENCION },
  );
}

/** Lo que hará el turno rival si el jugador termina ahora (núcleo y IA del rival), resumido como el parte. */
function turnoRival(
  e: Escenario,
  state: MatchState,
): { parte: ParteRival | null; tras: MatchState } {
  const l = e.listo();
  const evals = profileById(battleSetup(sendaCtx(), l.run).rival.profileId).evaluators;
  const id = state.active?.unitId;
  if (!id) throw new Error("sin activa");
  let r = step(state, { type: "EndActivation", unitId: id }, e.catalog);
  if (!r.ok) throw new Error(r.reason);
  const eventos: DomainEvent[] = [];
  let s = r.state;
  eventos.push(...r.events);
  while (s.status === "playing" && s.active && s.units[s.active.unitId]?.side === "B") {
    r = step(s, chooseIntent(s, e.catalog, evals), e.catalog);
    if (!r.ok) throw new Error(r.reason);
    eventos.push(...r.events);
    s = r.state;
  }
  // Desde el fin de la activación propia hasta que vuelve a tocar a un bando propio (sin ese inicio).
  const fin = eventos.findIndex(
    (ev, k) => k > 0 && ev.type === "ActivationStarted" && s.units[ev.unitId]?.side === "A",
  );
  const turno = eventos.slice(1, fin < 0 ? undefined : fin);
  return { parte: parteDelRival(turno, s, e.catalog, ["A"]), tras: s };
}

/** «Terminar» y espera a que vuelva a ser tu turno con el tablero quieto (el reloj tiene que haber avanzado). */
async function terminar(page: Page): Promise<void> {
  const reloj = page.getByTestId("reloj");
  const antes = (await reloj.textContent()) ?? "";
  await page.getByTestId("accion-terminar").click();
  await expect(reloj).not.toHaveText(antes, CARGA);
  await listo(page);
}

/** Termina activaciones hasta que, al volver tu turno, haya parte del turno rival (como mucho 8). */
async function hastaParte(page: Page): Promise<void> {
  for (let k = 0; k < 8; k++) {
    await terminar(page);
    if ((await page.getByTestId("parte-rival").count()) > 0) return;
    // Sin rival entre medias no hay parte: también es lo esperado (lo cubre TC-1009).
  }
}

async function abrir(page: Page, e: Escenario, query = "anim=0&ia=40"): Promise<void> {
  await inyectarBatalla(page, e.listo());
  await page.goto(`/?modo=senda&${query}`);
  await page.getByTestId("senda-continuar").click();
  await listo(page);
  await page.mouse.move(2, 2);
}

test.describe("Ola 3: intención enemiga (D-5, DEC-098 propuesta)", () => {
  test("TC-1014 cada rival enseña su objetivo y su daño en la línea de tiempo y sobre la unidad amenazada; al alejarse, cambia", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(150_000);
    const { e, asesino } = escena();
    const inicio = e.listo().state;
    const ps = planes(e, inicio);
    const golpes = ps.filter((p) => p.tipo === "golpe" && p.objetivoId === asesino);
    expect(golpes.map((p) => p.unitId).sort()).toEqual(["B1", "B2"]);

    await abrir(page, e);
    for (const p of golpes) {
      const g = p.prevision?.objetivo;
      if (!g) throw new Error("sin previsión");
      const chip = page.locator(`[data-testid="tl-intencion"][data-unidad="${p.unitId}"]`);
      await expect(chip).toBeVisible();
      await expect(chip).toHaveAttribute("data-objetivo", asesino);
      await expect(chip).toHaveAttribute("data-cifra", cifra(g));
    }
    // Pastilla sobre cada rival que va a golpear: «→ <objetivo> −N» (la unidad atacada no lleva marca). Con 90 PV
    // ningún golpe se recorta. El ratón la atraviesa hasta la frase completa (title) sin tapar los botones.
    const nombre = inicio.units[asesino]?.name ?? asesino;
    await expect(
      page.locator(`[data-testid="cc-intencion"][data-unidad="${asesino}"]`),
    ).toHaveCount(0);
    for (const p of golpes) {
      const g = p.prevision?.objetivo;
      if (!g) throw new Error("sin previsión");
      const pastilla = page.locator(`[data-testid="cc-intencion"][data-unidad="${p.unitId}"]`);
      await expect(pastilla).toBeVisible();
      await expect(pastilla).toHaveAttribute("data-objetivo", asesino);
      await expect(pastilla).toHaveAttribute("data-cifra", cifra(g));
      await expect(pastilla).toContainText(`→ ${nombre} −${cifra(g)}`);
    }
    const nombreB1 = inicio.units.B1?.name ?? "B1";
    const relB1 = (golpes.find((p) => p.unitId === "B1")?.ut ?? 0) - inicio.time;
    await expect(page.locator('[data-testid="cc-intencion"][data-unidad="B1"]')).toHaveAttribute(
      "title",
      new RegExp(`${nombreB1} \\(en ${relB1} UT\\) se acercará y golpeará a`),
    );
    await evidencia(page, "intencion-en-la-linea-de-tiempo-y-marca");
    // El tooltip de la ficha de B1 en la línea de tiempo dice la intención completa.
    await page
      .locator('[data-testid="pila-entrada"][data-unidad="B1"][data-tipo="activacion"]')
      .hover();
    await expect(page.getByTestId("tl-ayuda-intencion").first()).toContainText(
      `${nombreB1} (en ${relB1} UT) se acercará y golpeará a`,
    );
    await evidencia(page, "intencion-en-el-tooltip-de-la-ficha");
    await page.mouse.move(2, 2);

    // El jugador se mueve: la intención se recalcula con el estado nuevo. Se busca una casilla a la que ninguno
    // llegue (con v2, la hay); si no la hay (con v1 los rivales llegan más lejos), la que menos golpes recibe.
    const yo = inicio.units[asesino];
    if (!yo) throw new Error("sin asesino");
    const golpesTras = (c: Cell) =>
      planes(e, { ...inicio, units: { ...inicio.units, [asesino]: { ...yo, pos: c } } }).filter(
        (p) => p.tipo === "golpe" && p.objetivoId === asesino,
      );
    const opciones = movementReach(inicio, e.catalog, yo)
      .map((n) => n.cell)
      .filter((c) => c[0] !== yo.pos[0] || c[1] !== yo.pos[1])
      .map((c) => ({ c, golpes: golpesTras(c) }))
      .sort((a, b) => a.golpes.length - b.golpes.length);
    const mejor = opciones[0];
    if (!mejor) throw new Error("sin casillas a las que moverse");
    if (V2) expect(mejor.golpes).toHaveLength(0);
    await page.getByTestId("accion-mover").click();
    await pulsarCasilla(page, mejor.c);
    await expect(tablero(page)).toHaveAttribute("data-animando", "false", CARGA);
    await page.mouse.move(2, 2);
    // Las fichas enseñan exactamente las intenciones recalculadas.
    const tras = { ...inicio, units: { ...inicio.units, [asesino]: { ...yo, pos: mejor.c } } };
    const nuevos = planes(e, tras).filter(
      (p) => p.tipo === "golpe" || p.tipo === "cura" || p.tipo === "hechizo",
    );
    await expect(page.getByTestId("tl-intencion")).toHaveCount(nuevos.length);
    for (const p of nuevos) {
      const g = p.prevision?.objetivo;
      if (g && g.max > 0)
        await expect(
          page.locator(`[data-testid="tl-intencion"][data-unidad="${p.unitId}"]`),
        ).toHaveAttribute("data-cifra", cifra(g));
    }
    await expect(
      page.locator(`[data-testid="cc-intencion"][data-objetivo="${asesino}"]`),
    ).toHaveCount(mejor.golpes.length);
    await evidencia(page, "intencion-cambia-al-alejarse");
  });

  test("TC-1015 [alternativo] sin IA rival no hay intención ni parte: hot-seat y partida en línea", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(150_000);
    // Hot-seat: los dos bandos son personas.
    await page.goto("/?modo=hotseat&semilla=11&ia=0&anim=0");
    await expect(page.getByTestId("turno")).toHaveAttribute("data-mi-turno", "true", CARGA);
    for (let k = 0; k < 6; k++) {
      await page.getByTestId("accion-terminar").click();
      await expect(tablero(page)).toHaveAttribute("data-animando", "false", CARGA);
    }
    await expect(page.getByTestId("tl-intencion")).toHaveCount(0);
    await expect(page.getByTestId("cc-intencion")).toHaveCount(0);
    await expect(page.getByTestId("parte-rival")).toHaveCount(0);
    await evidencia(page, "hotseat-sin-intencion-ni-parte");

    // En línea (servidor falso): aunque el rival lo juegue una máquina, no se enseña su intención.
    await page.goto("/?falso=1&retardo=300&ia=40&anim=0&semilla=7");
    await abrirEnLinea(page);
    await page.getByTestId("login-fake-nombre").fill("Ana");
    await page.getByTestId("login-fake").click();
    const confirmar = page.getByTestId("alias-confirmar");
    await expect(confirmar.or(page.getByTestId("entrar-lobby"))).toBeVisible();
    if (await confirmar.isVisible()) await confirmar.click();
    await page.getByTestId("entrar-lobby").click();
    await page.getByTestId("crear-ia").check();
    await page.getByTestId("crear-partida").click();
    const sala = page.getByTestId("sala");
    await expect(sala).toHaveAttribute("data-fase", "INVITADO", { timeout: 10_000 });
    await page.getByTestId("aceptar").click();
    await expect(sala).toHaveAttribute("data-fase", "EJERCITOS", { timeout: 10_000 });
    for (const [unidad, rango] of [
      ["unit.archer", 4],
      ["unit.mage", 2],
      ["unit.archer", 2],
      ["unit.mage", 1],
    ] as const) {
      await page.getByTestId("rango-nuevo").selectOption(String(rango));
      await page.getByTestId(`anadir-${unidad}`).click();
    }
    await page.getByTestId("enviar-ejercito").click();
    await expect(sala).toHaveAttribute("data-fase", "MAPA", { timeout: 10_000 });
    await page.getByTestId("mapa-map.colinas_14x10").click();
    await expect(sala).toHaveAttribute("data-fase", "DESPLIEGUE", { timeout: 10_000 });
    await page.getByTestId("despliegue-auto").click();
    await expect(sala).toHaveAttribute("data-fase", "LISTOS", { timeout: 10_000 });
    await page.getByTestId("listo").click();
    await expect(page.getByTestId("partida")).toHaveAttribute("data-modo", "online", {
      timeout: 15_000,
    });
    for (let k = 0; k < 4; k++) {
      await listo(page);
      await page.getByTestId("accion-terminar").click();
    }
    await listo(page);
    await expect(page.getByTestId("tl-intencion")).toHaveCount(0);
    await expect(page.getByTestId("cc-intencion")).toHaveCount(0);
    await evidencia(page, "en-linea-sin-intencion");
  });
});

test.describe("Ola 3: parte del turno rival y reproducción sincronizada (A-01, A-02, DEC-099 propuesta)", () => {
  test("TC-1016 al volver tu turno, un parte compacto dice qué hizo cada rival; se cierra con ×, con Escape o al actuar", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(150_000);
    const { e, asesino } = escena();
    const inicio = e.listo().state;
    const esperado = turnoRival(e, inicio).parte;
    if (!esperado) throw new Error("sin turno rival");
    await abrir(page, e, "anim=1&ia=40");
    await expect(page.getByTestId("parte-rival")).toHaveCount(0);
    await terminar(page);
    const parte = page.getByTestId("parte-rival");
    await expect(parte).toBeVisible();
    await expect(parte).toHaveAttribute("data-acciones", String(esperado.acciones.length));
    const nombre = inicio.units[asesino]?.name ?? asesino;
    const golpeadores = esperado.acciones.filter((a) =>
      a.golpes.some((g) => !g.contraataque && g.objetivoId === asesino),
    ).length;
    expect(golpeadores).toBeGreaterThanOrEqual(2);
    const lineas = page.getByTestId("parte-rival-linea");
    await expect(lineas.filter({ hasText: `golpea a ${nombre}` })).toHaveCount(golpeadores);
    // El mismo estado y el mismo generador: también con v1 el turno rival es exactamente el simulado.
    await expect(parte).toHaveAttribute("data-pv-perdidos", String(esperado.pvPerdidos));
    // Compacto: en la columna derecha, sin tapar la cabecera ni la línea de tiempo.
    const caja = await parte.boundingBox();
    const chip = await page.locator(".cc-chip").boundingBox();
    const ini = await page.locator(".cc-iniciativa").boundingBox();
    if (!caja || !chip || !ini) throw new Error("sin cajas");
    expect(caja.height).toBeLessThan(200);
    expect(caja.y).toBeGreaterThan(chip.y + chip.height);
    expect(caja.x + caja.width).toBeLessThanOrEqual(ini.x);
    await evidencia(page, "parte-del-turno-rival");
    await page.setViewportSize({ width: 960, height: 640 });
    await expect(parte).toBeVisible();
    await evidencia(page, "parte-en-ancho-estrecho");
    await page.setViewportSize({ width: 1280, height: 720 });
    // Cerrar con el aspa.
    await page.getByTestId("parte-rival-cerrar").click();
    await expect(parte).toHaveCount(0);

    // Otro turno rival (puede que antes vuelva a tocarte: entonces no hay parte): el parte vuelve; Escape lo cierra.
    await hastaParte(page);
    await expect(parte).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(parte).toHaveCount(0);

    // Y otro: al actuar (Esperar), desaparece.
    await hastaParte(page);
    await expect(parte).toBeVisible();
    await page.getByTestId("accion-esperar").click();
    await expect(parte).toHaveCount(0);
  });

  test("TC-1017 los paneles avanzan con la animación y la IA espera a que el tablero termine cada acción", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(150_000);
    const { e, asesino } = escena();
    await abrir(page, e, "anim=2&ia=40");
    // Muestrea lo mostrado frente a lo real mientras los rivales actúan.
    await page.evaluate(() => {
      const w = window as unknown as Ganchos & { __muestras: Muestra[]; __fin: boolean };
      w.__muestras = [];
      w.__fin = false;
      const t0 = performance.now();
      const tick = () => {
        const r = w.__pdReproduccion?.();
        const tab = document.querySelector('[data-testid="tablero"]');
        const pila = document.querySelector('[data-testid="pila"]');
        if (r)
          w.__muestras.push({
            t: performance.now() - t0,
            animando: tab?.getAttribute("data-animando") === "true",
            mostrado: r.mostrado as Muestra["mostrado"],
            real: r.real as Muestra["real"],
            ahoraTL: Number(pila?.getAttribute("data-ahora") ?? -1),
          });
        if (!w.__fin) setTimeout(tick, 25);
      };
      tick();
    });
    await page.getByTestId("accion-terminar").click();
    // A mitad: el golpe aún no se ha visto y la conexión ya va por delante.
    await expect
      .poll(
        () =>
          page.evaluate(() => {
            const w = window as unknown as Ganchos;
            const r = w.__pdReproduccion?.();
            return r ? r.real.lotes > r.mostrado.lotes : false;
          }),
        { timeout: 20_000 },
      )
      .toBe(true);
    await evidencia(page, "a-mitad-de-la-animacion");
    await listo(page);
    const muestras = await page.evaluate(() => {
      const w = window as unknown as { __muestras: Muestra[]; __fin: boolean };
      w.__fin = true;
      return w.__muestras;
    });
    expect(muestras.length).toBeGreaterThan(20);
    // 1) Lo mostrado nunca va por delante de lo real, y la IA nunca adelanta más de un lote al tablero (espera).
    const adelanto = Math.max(...muestras.map((m) => m.real.lotes - m.mostrado.lotes));
    expect(adelanto).toBeGreaterThanOrEqual(1);
    expect(adelanto).toBeLessThanOrEqual(1);
    // 2) Hubo momentos con la conexión ya cambiada y la pantalla aún con los PV de antes del golpe.
    const conRetraso = muestras.filter(
      (m) => m.animando && (m.real.pv[asesino] ?? 0) < (m.mostrado.pv[asesino] ?? 0),
    );
    expect(conRetraso.length).toBeGreaterThan(0);
    // 3) La línea de tiempo enseña la UT mostrada, no la real.
    for (const m of muestras) expect(m.ahoraTL).toBeLessThanOrEqual(m.real.ut);
    expect(muestras.some((m) => m.ahoraTL < m.real.ut)).toBe(true);
    // 4) Al terminar, todo coincide.
    const ultima = await page.evaluate(() => (window as unknown as Ganchos).__pdReproduccion?.());
    expect(ultima?.mostrado).toEqual(ultima?.real);
    await evidencia(page, "al-terminar-coincide");
    mkdirSync(join(ROOT, "tests/evidence", FECHA, CARPETA, "TC-1017"), { recursive: true });
    const { writeFileSync } = await import("node:fs");
    writeFileSync(
      join(ROOT, "tests/evidence", FECHA, CARPETA, "TC-1017", "muestras.json"),
      `${JSON.stringify({ adelanto, conRetraso: conRetraso.length, muestras: muestras.length, ejemplo: conRetraso[0] ?? null }, null, 2)}\n`,
    );
  });
});

test.describe("Ola 3: zona de peligro a la vista (A-09, DEC-100 propuesta)", () => {
  test("TC-1018 el botón a la vista (y la P) enseña la zona; al señalar una casilla dice quién llega, cuándo y cuánto", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(150_000);
    const { e, asesino } = escena();
    const inicio = e.listo().state;
    await abrir(page, e);
    const boton = page.getByTestId("zona-peligro");
    await expect(boton).toBeVisible();
    await expect(boton).toHaveAttribute("aria-pressed", "false");
    await boton.click();
    await expect(tablero(page)).toHaveAttribute("data-zona-peligro", "true");
    // Sobre la casilla del Asesino: las dos amenazas, en orden de actuación, con su daño.
    const esperado = threatsWithDamage(inicio, e.catalog, [9, 6], { side: "A" });
    const porUnidad = new Map<string, number>();
    for (const t of esperado)
      porUnidad.set(t.unitId, Math.max(porUnidad.get(t.unitId) ?? 0, t.golpe?.max ?? 0));
    await senalar(page, [9, 6]);
    const info = page.getByTestId("peligro-casilla");
    await expect(info).toBeVisible();
    const filas = page.getByTestId("peligro-fila");
    await expect(filas).toHaveCount(porUnidad.size);
    await expect(filas.first()).toHaveAttribute("data-unidad", "B1");
    const utB1 = inicio.stack.find((a) => a.kind === "activation" && a.unitId === "B1")?.ut ?? 0;
    await expect(filas.first()).toContainText(`actúa 1.º (en ${utB1 - inicio.time} UT)`);
    const g1 = esperado
      .filter((t) => t.unitId === "B1")
      .sort((a, b) => (b.golpe?.max ?? 0) - (a.golpe?.max ?? 0))[0]?.golpe;
    if (!g1) throw new Error("sin golpe de B1");
    await expect(filas.first()).toHaveAttribute("data-cifra", cifra(g1));
    await expect(info).toContainText(`Peligro para ${inicio.units[asesino]?.name ?? ""}`);
    await evidencia(page, "zona-de-peligro-quien-cuando-cuanto");
    // Casilla vacía al alcance: el daño se prevé para el Asesino si se moviera allí.
    const yo = inicio.units[asesino];
    if (!yo) throw new Error("sin asesino");
    const libre = [...movementReach(inicio, e.catalog, yo)]
      .map((n) => n.cell)
      .find((c) =>
        threatsWithDamage(inicio, e.catalog, c, { side: "A", defenderId: asesino }).some(
          (t) => t.golpe,
        ),
      );
    if (!libre) throw new Error("sin casilla libre amenazada");
    await senalar(page, libre);
    await expect(info).toBeVisible();
    await expect(info.locator(".cc-peligro-detalle")).toHaveAttribute("data-defensor", asesino);
    await evidencia(page, "casilla-vacia-si-te-mueves-alli");
    // En ancho estrecho el botón sigue a la vista.
    await page.setViewportSize({ width: 960, height: 640 });
    await expect(boton).toBeVisible();
    await senalar(page, [9, 6]);
    await expect(info).toBeVisible();
    await evidencia(page, "zona-de-peligro-en-ancho-estrecho");
    await page.setViewportSize({ width: 1280, height: 720 });
    // La P la apaga y el detalle desaparece.
    await page.keyboard.press("p");
    await expect(tablero(page)).toHaveAttribute("data-zona-peligro", "false");
    await expect(boton).toHaveAttribute("aria-pressed", "false");
    await expect(info).toHaveCount(0);
  });

  test("TC-1019 [alternativo] fuera de «Ajustes»; casilla sin amenazas sin detalle; con un arma elegida manda el pronóstico", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(150_000);
    const { e } = escena();
    const inicio = e.listo().state;
    await abrir(page, e);
    const menu = await abrirAjustes(page);
    await expect(menu.getByTestId("zona-peligro")).toHaveCount(0);
    await cerrarAjustes(page);
    await page.keyboard.press("p");
    await expect(tablero(page)).toHaveAttribute("data-zona-peligro", "true");
    // Una casilla libre a la que nadie llega: sin detalle.
    const celdas: Cell[] = [];
    for (let y = 0; y < inicio.map.height; y++)
      for (let x = 0; x < inicio.map.width; x++) celdas.push([x, y]);
    const segura = celdas.find(
      (c) =>
        !Object.values(inicio.units).some(
          (u) => u.alive && u.pos[0] === c[0] && u.pos[1] === c[1],
        ) && threatsWithDamage(inicio, e.catalog, c, { side: "A" }).length === 0,
    );
    if (!segura) throw new Error("sin casilla segura");
    await senalar(page, segura);
    await expect(page.getByTestId("peligro-casilla")).toHaveCount(0);
    await evidencia(page, "casilla-sin-amenazas");
    // Con un arma elegida y un objetivo señalado, el bocadillo del pronóstico manda (no se pisan).
    await page.getByTestId("accion-weapon.poisoned_knife").click();
    await senalar(page, [9, 6]);
    await expect(page.getByTestId("peligro-casilla")).toHaveCount(0);
    await evidencia(page, "con-arma-elegida-sin-detalle-de-peligro");
  });
});

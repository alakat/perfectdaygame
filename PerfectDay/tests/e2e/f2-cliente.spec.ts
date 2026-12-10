// T2.3: cliente mínimo jugable (HU-032, HU-033) en modo práctica/hot-seat con LocalConnection.
import type { Locator, Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, FECHA, tcDe, test } from "./evidence";
import { iaPorMi, jugadaIa } from "./ajustes";
import { elegirEnPortada } from "./portada";
import { lineaDe } from "./registro"; // P-08

type Cell = readonly [number, number];

declare global {
  interface Window {
    __pdTablero?: { cellToClient(x: number, y: number): { x: number; y: number } };
  }
}
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

const tablero = (page: Page) => page.getByTestId("tablero");

async function esperarTablero(page: Page): Promise<void> {
  await expect(tablero(page)).toHaveAttribute("data-animando", "false", { timeout: 30_000 });
}

async function esperarMiTurno(page: Page, timeout = 20_000): Promise<void> {
  await expect(page.getByTestId("turno")).toHaveAttribute("data-mi-turno", "true", { timeout });
  await esperarTablero(page);
}

async function clicCelda(page: Page, c: Cell): Promise<void> {
  const p = await page.evaluate(([x, y]) => {
    const t = window.__pdTablero;
    if (!t) throw new Error("tablero no montado");
    return t.cellToClient(x, y);
  }, c);
  await page.mouse.click(p.x, p.y);
}

async function celdas(page: Page, attr: "mover" | "objetivo"): Promise<Cell[]> {
  return JSON.parse(
    (await tablero(page).getAttribute(`data-resaltados-${attr}`)) ?? "[]",
  ) as Cell[];
}

async function enviadas(page: Page): Promise<number> {
  return Number(await page.getByTestId("panel-acciones").getAttribute("data-intenciones-enviadas"));
}

async function posActiva(page: Page): Promise<Cell> {
  const pos = (await page.getByTestId("unidad-activa").getAttribute("data-pos")) ?? "";
  const [x = NaN, y = NaN] = pos.split(",").map(Number);
  return [x, y];
}

/** Botones de arma de la unidad activa. */
const botonesArma = (page: Page): Locator => page.locator('[data-testid^="accion-weapon."]');

/**
 * Busca una activación propia con un enemigo al alcance de algún arma; mientras no la haya, espera
 * (sin atacar con «Jugada de la IA», que consumiría el rechazo configurado de TC-167).
 */
async function hastaTenerObjetivo(page: Page, intentos = 80): Promise<string> {
  for (let i = 0; i < intentos; i++) {
    await esperarMiTurno(page);
    const armas = botonesArma(page);
    for (let k = 0; k < (await armas.count()); k++) {
      const b = armas.nth(k);
      await b.click();
      if ((await celdas(page, "objetivo")).length > 0)
        return (await b.getAttribute("data-testid")) ?? "";
      await b.click(); // deseleccionar
    }
    const antes = await enviadas(page);
    await page.getByTestId("accion-esperar").click();
    await expect.poll(() => enviadas(page)).toBe(antes + 1);
  }
  throw new Error("ninguna unidad propia llegó a tener objetivo");
}

/** Captura sin numerar (se usa para guardar el «antes» solo cuando interesa). */
async function guardarCaptura(
  page: Page,
  titulo: string,
  nombre: string,
  annotations: { type: string; description?: string }[],
  buffer?: Buffer,
): Promise<void> {
  const dir = join(ROOT, "tests/evidence", FECHA, tcDe(titulo));
  mkdirSync(dir, { recursive: true });
  const path = join(dir, `${nombre}.png`);
  writeFileSync(path, buffer ?? (await page.screenshot({ fullPage: true })));
  annotations.push({ type: "evidencia", description: path });
}

test.describe("HU-033 tablero con resaltados", () => {
  test("TC-166 mover con resaltados envía la intención y anima la ruta; atacar resalta el alcance", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(240_000);
    await page.goto("/?modo=practica&semilla=7&ia=30&anim=0.25");
    await esperarMiTurno(page);
    // La primera unidad puede estar encajonada en su zona: espera hasta una que pueda moverse.
    for (let i = 0; i < 10; i++) {
      await page.getByTestId("accion-mover").click();
      if ((await celdas(page, "mover")).length > 0) break;
      await page.getByTestId("accion-esperar").click();
      await esperarMiTurno(page);
    }
    await evidencia(page, "inicio");
    const mover = await celdas(page, "mover");
    expect(mover.length).toBeGreaterThan(0);
    await evidencia(page, "resaltado-casillas-alcanzables");

    const id = await page.getByTestId("unidad-activa").getAttribute("data-unidad");
    const destino = mover.at(-1) as Cell;
    const antes = await enviadas(page);
    await clicCelda(page, destino);
    await expect(tablero(page)).toHaveAttribute("data-animando", "true");
    await evidencia(page, "animacion-por-la-ruta");
    await esperarTablero(page);
    expect(await enviadas(page)).toBe(antes + 1);
    await expect(page.getByTestId("unidad-activa")).toHaveAttribute("data-unidad", id ?? "");
    expect(await posActiva(page)).toEqual(destino);
    // P-08: el registro nombra por nombre; la unidad se localiza por data-unidad.
    // Ola 6 (A-14): el texto ya no lleva coordenadas; el destino va en data-destino.
    await expect(
      lineaDe(page, id, "se mueve").and(
        page.locator(`[data-destino="${destino[0]},${destino[1]}"]`),
      ),
    ).not.toHaveCount(0);
    await evidencia(page, "unidad-movida");

    // Ataque: seleccionar el arma resalta su alcance y los objetivos; clic en el enemigo → intención.
    const arma = await hastaTenerObjetivo(page);
    await expect(page.getByTestId(arma)).toHaveAttribute("aria-pressed", "true");
    const objetivo = (await celdas(page, "objetivo"))[0] as Cell;
    await evidencia(page, "resaltado-alcance-del-arma");
    const lineas = await page.getByTestId("registro-linea").count();
    await clicCelda(page, objetivo);
    await esperarTablero(page);
    await expect
      .poll(async () => (await page.getByTestId("registro-combate").textContent()) ?? "")
      .toMatch(/ataca a|prepara/);
    expect(await page.getByTestId("registro-linea").count()).toBeGreaterThan(lineas);
    // PV enteros en el registro (DEC-018).
    const registro = (await page.getByTestId("registro-combate").textContent()) ?? "";
    expect(registro).not.toMatch(/\d,\d+ PV|\d\.\d+ PV/);
    await evidencia(page, "ataque-resuelto");
  });

  test("TC-167 un clic fuera de lo resaltado no envía intención y un rechazo del servidor se muestra", async ({
    page,
    evidencia,
  }) => {
    // A-01 (DEC-099, ola 3): la IA espera a que el tablero termine cada acción, así que cada turno rival dura lo que
    // sus animaciones (anim=0.3) y llegar a tener objetivo lleva más de dos minutos. Ola 3.1: con la base ya iba
    // justo (3,7 min de 5); se da margen.
    test.setTimeout(480_000);
    await page.goto("/?modo=practica&semilla=7&ia=50&anim=0.3&rechazar=Attack");
    await esperarMiTurno(page);
    const pos = await posActiva(page);
    await clicCelda(page, pos); // clic en la unidad activa: resalta mover + objetivos
    await expect.poll(async () => (await celdas(page, "mover")).length + 1).toBeGreaterThan(0);
    const resaltadas = new Set(
      [...(await celdas(page, "mover")), ...(await celdas(page, "objetivo"))].map((c) =>
        c.join(","),
      ),
    );
    let fuera: Cell = [9, 0];
    for (let y = 9; y >= 0; y--)
      for (let x = 9; x >= 0; x--)
        if (!resaltadas.has(`${x},${y}`) && !(x === pos[0] && y === pos[1])) fuera = [x, y];
    await evidencia(page, "inicio-resaltados");
    const antes = await enviadas(page);
    const lineas = await page.getByTestId("registro-linea").count();
    await clicCelda(page, fuera);
    await page.waitForTimeout(300);
    expect(await enviadas(page)).toBe(antes);
    expect(await page.getByTestId("registro-linea").count()).toBe(lineas);
    await expect(page.getByTestId("aviso-rechazo")).toHaveCount(0);
    await evidencia(page, "clic-fuera-sin-intencion");

    // Ataque válido que el servidor de prueba rechaza: aviso con motivo y tablero sin cambios.
    await clicCelda(page, pos); // quita la selección «unidad»
    await hastaTenerObjetivo(page);
    const objetivo = (await celdas(page, "objetivo"))[0] as Cell;
    const unidad = await page.getByTestId("unidad-activa").textContent();
    const reloj = await page.getByTestId("reloj").textContent();
    const pila = await page.getByTestId("pila").textContent();
    const n = await page.getByTestId("registro-linea").count();
    await clicCelda(page, objetivo);
    const aviso = page.getByTestId("aviso-rechazo");
    await expect(aviso).toBeVisible();
    await expect(aviso).toHaveAttribute("data-motivo", "RECHAZO_DE_PRUEBA");
    // Ola 6 (A-14): el motivo en palabras, sin el código.
    await expect(aviso).toContainText("Rechazo configurado en el servidor de prueba");
    await expect(aviso).not.toContainText("RECHAZO_DE_PRUEBA");
    await expect(page.getByTestId("unidad-activa")).toHaveText(unidad ?? "");
    await expect(page.getByTestId("reloj")).toHaveText(reloj ?? "");
    await expect(page.getByTestId("pila")).toHaveText(pila ?? "");
    expect(await page.getByTestId("registro-linea").count()).toBe(n);
    await evidencia(page, "rechazo-con-motivo");
  });
});

test.describe("HU-032 pila de activación visible", () => {
  test("TC-164 la pila muestra los próximos sucesos, distingue el ataque preparado y resalta al pasar el ratón", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(120_000);
    await page.goto("/?modo=hotseat&semilla=7&anim=0&ia=0");
    await esperarMiTurno(page);
    // DEC-077: la línea de tiempo pinta toda la pila; los próximos sucesos son sus cinco primeras entradas.
    const entradas = page.locator(
      '[data-testid="pila-entrada"]:is([data-indice="0"], [data-indice="1"], [data-indice="2"], [data-indice="3"], [data-indice="4"])',
    );
    await expect(entradas).toHaveCount(5);
    for (let i = 0; i < 5; i++) {
      await expect(entradas.nth(i).locator(".pila-icono")).not.toBeEmpty();
      await expect(entradas.nth(i).locator(".pila-nombre")).not.toBeEmpty();
      await expect(entradas.nth(i).locator(".pila-ut")).toContainText(/UT \d+/);
    }
    await evidencia(page, "pila-inicial");

    const tercera = entradas.nth(2);
    const unidad = (await tercera.getAttribute("data-unidad")) ?? "";
    await tercera.hover();
    await expect(tablero(page)).toHaveAttribute("data-hover", unidad);
    await evidencia(page, "hover-resalta-unidad");
    await page.mouse.move(0, 0);
    await expect(tablero(page)).toHaveAttribute("data-hover", "");

    // La pila cambia tras cada evento.
    const antes = await page.getByTestId("pila").textContent();
    await page.getByTestId("accion-esperar").click();
    await expect(page.getByTestId("pila")).not.toHaveText(antes ?? "");
    await evidencia(page, "pila-tras-esperar");

    // Hot-seat con jugadas de la IA hasta que haya un ataque preparado (Goliath con hacha) en la pila.
    const preparado = page.locator('[data-testid="pila-entrada"][data-tipo="ataque-preparado"]');
    for (let i = 0; i < 400 && (await preparado.count()) === 0; i++) {
      if ((await page.getByTestId("fin-partida").count()) > 0) break;
      await jugadaIa(page);
    }
    await expect(preparado.first()).toBeVisible();
    await expect(preparado.first()).toContainText("Hacha");
    await expect(preparado.first().locator(".pila-icono")).toHaveText("⏳");
    await evidencia(page, "ataque-preparado-distinguido");
  });

  test("TC-165 la pila retira los sucesos de una unidad muerta", async ({
    page,
    evidencia,
  }, info) => {
    test.setTimeout(120_000);
    await page.goto("/?modo=hotseat&semilla=7&anim=0&ia=0");
    await esperarMiTurno(page);
    await evidencia(page, "inicio");
    const muertes = page.locator('[data-testid="registro-linea"][data-tono="muerte"]');
    let antes: Buffer | undefined;
    let pendientesAntes: string[] = [];
    for (let i = 0; i < 600 && (await muertes.count()) === 0; i++) {
      antes = await page.screenshot({ fullPage: true });
      pendientesAntes = JSON.parse(
        (await page.getByTestId("pila").getAttribute("data-unidades-pendientes")) ?? "[]",
      ) as string[];
      const activa = await page.getByTestId("pila-activa").getAttribute("data-unidad");
      if (activa) pendientesAntes.push(activa);
      const n = await enviadas(page);
      await jugadaIa(page);
      await expect.poll(() => enviadas(page)).toBe(n + 1);
    }
    await expect(muertes.first()).toBeVisible();
    // P-08: el id de la caída va en data-unidad (el texto solo lleva su nombre).
    await expect(muertes.first()).toContainText(" muere");
    const muerta =
      (await muertes.first().getByTestId("registro-unidad").first().getAttribute("data-unidad")) ??
      "";
    expect(muerta).toMatch(/^[AB]\d+$/);
    await guardarCaptura(page, info.title, "01b-antes-de-la-muerte", info.annotations, antes);
    // Antes del golpe letal la unidad tenía sucesos en la pila; después, ninguno (mismo refresco).
    expect(pendientesAntes).toContain(muerta);
    const pendientes = JSON.parse(
      (await page.getByTestId("pila").getAttribute("data-unidades-pendientes")) ?? "[]",
    ) as string[];
    expect(pendientes).not.toContain(muerta);
    await expect(page.locator(`[data-testid="pila-entrada"][data-unidad="${muerta}"]`)).toHaveCount(
      0,
    );
    await evidencia(page, "tras-la-muerte");
  });
});

test.describe("T2.3 partida de práctica", () => {
  test("TC-025 partida de práctica contra la IA hasta la pantalla de fin con ganador", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(180_000);
    await page.goto("/");
    await expect(page.getByTestId("estado-servidor")).toHaveAttribute("data-estado", "ok");
    await evidencia(page, "portada");
    await page.goto("/?semilla=11&anim=0&ia=0");
    await elegirEnPortada(page, "iniciar-practica"); // DEC-094: en su submenú
    await esperarMiTurno(page);
    await evidencia(page, "partida-iniciada");
    await iaPorMi(page);
    const fin = page.getByTestId("fin-partida");
    await expect(fin).toBeVisible({ timeout: 150_000 });
    const ganador = await fin.getAttribute("data-ganador");
    expect(["A", "B"]).toContain(ganador);
    await expect(fin).toContainText(ganador === "A" ? "¡Victoria!" : "Derrota");
    await expect(page.getByTestId("registro-combate")).toContainText(
      `Fin de la partida: gana el bando ${ganador === "A" ? "azul" : "rojo"}`, // A-14 (ola 6)
    );
    await evidencia(page, "fin-de-partida");
    await page.getByTestId("nueva-partida").click();
    await expect(page.getByTestId("inicio")).toBeVisible();
  });

  test("TC-301 la IA encadenada a velocidad 0 no provoca el aviso de React «Maximum update depth exceeded»", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(150_000);
    const avisos: string[] = [];
    page.on("console", (m) => {
      if (m.type() === "error" && m.text().includes("Maximum update depth")) avisos.push(m.text());
    });
    await page.goto("/?semilla=11&anim=0&ia=0");
    await elegirEnPortada(page, "iniciar-practica"); // DEC-094: en su submenú
    await esperarMiTurno(page);
    await iaPorMi(page);
    await expect(page.getByTestId("fin-partida")).toBeVisible({ timeout: 120_000 });
    await evidencia(page, "fin-sin-avisos");
    expect(avisos).toEqual([]);
  });

  test("TC-026 Esperar, Terminar y «¡A por ellos!» envían su intención y se reflejan en el registro", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(60_000);
    await page.goto("/?modo=practica&semilla=7&ia=50&anim=0");
    await esperarMiTurno(page);
    await evidencia(page, "inicio");
    let id = await page.getByTestId("unidad-activa").getAttribute("data-unidad");
    await page.getByTestId("accion-cargar").click();
    await expect(lineaDe(page, id, "grita «¡A por ellos!» (intento 1")).not.toHaveCount(0);
    await evidencia(page, "a-por-ellos");

    await esperarMiTurno(page);
    id = await page.getByTestId("unidad-activa").getAttribute("data-unidad");
    await page.getByTestId("accion-terminar").click();
    await expect(lineaDe(page, id, "termina su activación")).not.toHaveCount(0);
    await esperarMiTurno(page);
    id = await page.getByTestId("unidad-activa").getAttribute("data-unidad");
    await page.getByTestId("accion-esperar").click();
    await expect(lineaDe(page, id, "termina su activación").last()).toBeVisible();
    await evidencia(page, "terminar-y-esperar");
  });
});

// DEC-042 «tablero con vida» (Ola 1, carril A): zona de peligro, golpes que se sienten y sonido procedural.
// Modo práctica local (LocalConnection); bajo automatización el sonido no crea AudioContext: se comprueba lo pedido.
import type { Page } from "@playwright/test";
import { expect, test } from "./evidence";
import { abrirAjustes, cerrarAjustes, jugadaIa, iaPorMi } from "./ajustes";

type Cell = readonly [number, number];
interface Golpe {
  unitId: string;
  kind: string;
  text: string;
  flash: boolean;
  shake: boolean;
}
interface Sonido {
  silenciado: boolean;
  contexto: boolean;
  pedidos: string[];
}

const tablero = (page: Page) => page.getByTestId("tablero");
// EXP-CARTUCHO (DEC-086 modificada): los conmutadores están en el menú «Ajustes»; se abre (y queda abierto).
// A-09 (DEC-100, ola 3): la zona de peligro sale de «Ajustes» a la vista (botón junto a la iniciativa).
const zona = async (page: Page) => page.getByTestId("zona-peligro");
const sonido = async (page: Page) => (await abrirAjustes(page)).getByTestId("sonido");

async function esperarMiTurno(page: Page, timeout = 30_000): Promise<void> {
  await expect(page.getByTestId("turno")).toHaveAttribute("data-mi-turno", "true", { timeout });
  await expect(tablero(page)).toHaveAttribute("data-animando", "false", { timeout });
}

const num = async (page: Page, attr: string) => Number(await tablero(page).getAttribute(attr));

async function celdas(page: Page, attr: string): Promise<Cell[]> {
  return JSON.parse((await tablero(page).getAttribute(attr)) ?? "[]") as Cell[];
}

async function enviadas(page: Page): Promise<number> {
  return Number(await page.getByTestId("panel-acciones").getAttribute("data-intenciones-enviadas"));
}

async function clicCelda(page: Page, c: Cell): Promise<void> {
  const p = await page.evaluate(
    ([x, y]) => {
      const t = (
        window as unknown as {
          __pdTablero?: { cellToClient(x: number, y: number): { x: number; y: number } };
        }
      ).__pdTablero;
      if (!t) throw new Error("tablero no montado");
      return t.cellToClient(x, y);
    },
    [c[0], c[1]] as const,
  );
  await page.mouse.click(p.x, p.y);
}

const golpes = (page: Page) =>
  page.evaluate(() => (window as unknown as { __pdGolpes?: () => Golpe[] }).__pdGolpes?.() ?? []);

const estadoSonido = (page: Page) =>
  page.evaluate(() => {
    const s = (window as unknown as { __pdSonido?: () => Sonido }).__pdSonido?.();
    if (!s) throw new Error("gancho de sonido no montado");
    return s;
  });

function vigilarErrores(page: Page): string[] {
  const errores: string[] = [];
  page.on("pageerror", (e) => errores.push(e.message));
  return errores;
}

test.describe("DEC-042 zona de peligro", () => {
  test("TC-351 el botón y la tecla P conmutan la zona de peligro y exponen sus casillas", async ({
    page,
    evidencia,
  }) => {
    await page.goto("/?modo=practica&semilla=7&anim=0&ia=40");
    await esperarMiTurno(page);
    await expect(await zona(page)).toHaveAttribute("aria-pressed", "false");
    await expect(tablero(page)).toHaveAttribute("data-zona-peligro", "false");
    await expect(tablero(page)).toHaveAttribute("data-peligro-casillas", "0");
    await evidencia(page, "zona-apagada");

    await (await zona(page)).click();
    await expect(await zona(page)).toHaveAttribute("aria-pressed", "true");
    await expect(tablero(page)).toHaveAttribute("data-zona-peligro", "true");
    const ahora = await num(page, "data-peligro-ahora");
    const trasMover = await num(page, "data-peligro-tras-mover");
    expect(ahora).toBeGreaterThan(0);
    expect(trasMover).toBeGreaterThan(0);
    expect(await num(page, "data-peligro-casillas")).toBe(ahora + trasMover);
    expect(Number(await (await zona(page)).getAttribute("data-casillas"))).toBe(ahora + trasMover);
    expect(await celdas(page, "data-peligro-ahora-celdas")).toHaveLength(ahora);
    await cerrarAjustes(page);
    await expect(page.getByTestId("leyenda-peligro")).toBeVisible();
    await evidencia(page, "zona-encendida-con-el-boton");

    // Atajo de teclado (sin el menú abierto): «P» apaga y vuelve a encender.
    await cerrarAjustes(page);
    await page.keyboard.press("p");
    await expect(tablero(page)).toHaveAttribute("data-zona-peligro", "false");
    await expect(page.getByTestId("leyenda-peligro")).toHaveCount(0);
    await page.keyboard.press("p");
    await expect(tablero(page)).toHaveAttribute("data-zona-peligro", "true");
    expect(await num(page, "data-peligro-ahora")).toBe(ahora);
    await evidencia(page, "zona-encendida-con-la-tecla-p");
  });

  test("TC-352 [alternativo] con la zona encendida se juega igual: no cambia resaltados ni envía intenciones de más", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(120_000);
    await page.goto("/?modo=practica&semilla=7&anim=0&ia=40");
    await esperarMiTurno(page);
    // Una unidad que pueda moverse.
    for (let i = 0; i < 10; i++) {
      await page.getByTestId("accion-mover").click();
      if ((await celdas(page, "data-resaltados-mover")).length > 0) break;
      await page.getByTestId("accion-esperar").click();
      await esperarMiTurno(page);
    }
    const mover = await celdas(page, "data-resaltados-mover");
    expect(mover.length).toBeGreaterThan(0);
    await page.keyboard.press("p");
    await expect(tablero(page)).toHaveAttribute("data-zona-peligro", "true");
    expect(await celdas(page, "data-resaltados-mover")).toEqual(mover);
    await evidencia(page, "zona-y-movimiento-a-la-vez");

    // Clic en una casilla de peligro que no es destino de movimiento: no envía nada (TC-167 sigue valiendo).
    const peligro = await celdas(page, "data-peligro-ahora-celdas");
    const fuera = peligro.find((c) => !mover.some((m) => m[0] === c[0] && m[1] === c[1]));
    expect(fuera).toBeDefined();
    const antes = await enviadas(page);
    if (fuera) await clicCelda(page, fuera);
    expect(await enviadas(page)).toBe(antes);

    // Mover sigue funcionando y la zona se recalcula tras el turno de la IA sin apagarse.
    await clicCelda(page, mover.at(-1) as Cell);
    await expect.poll(() => enviadas(page)).toBe(antes + 1);
    await page.getByTestId("accion-terminar").click();
    await esperarMiTurno(page);
    await expect(tablero(page)).toHaveAttribute("data-zona-peligro", "true");
    expect(await num(page, "data-peligro-ahora")).toBeGreaterThan(0);
    await evidencia(page, "zona-tras-el-turno-de-la-ia");
  });
});

test.describe("DEC-042 golpes que se sienten", () => {
  test("TC-354 con animación, los golpes muestran número flotante; con anim=0 no se muestra ni retrasa nada", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(240_000);
    const errores = vigilarErrores(page);
    await page.goto("/?modo=practica&semilla=11&anim=0.15&ia=0");
    await esperarMiTurno(page);
    await iaPorMi(page);
    await expect
      .poll(async () => (await golpes(page)).length, { timeout: 120_000 })
      .toBeGreaterThan(2);
    await evidencia(page, "golpes-en-el-tablero");
    const vistos = await golpes(page);
    for (const g of vistos) {
      expect(["dano", "fallo", "critico", "curacion"]).toContain(g.kind);
      expect(g.text).toMatch(/^(-\d+( roce)?|\+\d+|¡\d+!|Fallo)$/);
      expect(g.flash).toBe(g.kind === "dano" || g.kind === "critico");
      expect(g.shake).toBe(g.kind === "critico");
    }
    expect(vistos.some((g) => g.kind === "dano" || g.kind === "critico")).toBe(true);

    // Camino alternativo: sin animación la partida llega al final sin mostrar (ni esperar) ningún golpe.
    await page.goto("/?modo=practica&semilla=11&anim=0&ia=0");
    await esperarMiTurno(page);
    await iaPorMi(page);
    await expect(page.getByTestId("fin-partida")).toBeVisible({ timeout: 150_000 });
    expect(await golpes(page)).toEqual([]);
    await evidencia(page, "fin-sin-animacion");
    expect(errores).toEqual([]);
  });

  test("TC-355 [alternativo] con «prefers-reduced-motion» la partida animada se juega sin errores hasta el final", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(240_000);
    const errores = vigilarErrores(page);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/?modo=practica&semilla=11&anim=0.05&ia=0");
    await esperarMiTurno(page);
    expect(
      await page.evaluate(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches),
    ).toBe(true);
    await iaPorMi(page);
    await expect
      .poll(async () => (await golpes(page)).length, { timeout: 120_000 })
      .toBeGreaterThan(0);
    await evidencia(page, "golpes-con-movimiento-reducido");
    await expect(page.getByTestId("fin-partida")).toBeVisible({ timeout: 200_000 });
    await evidencia(page, "fin-con-movimiento-reducido");
    expect(errores).toEqual([]);
  });
});

test.describe("DEC-042 sonido procedural", () => {
  test("TC-358 el sonido se pide con los eventos, se silencia con el botón y la preferencia sobrevive a recargar", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(120_000);
    const errores = vigilarErrores(page);
    await page.goto("/?modo=practica&semilla=7&anim=0&ia=40");
    await esperarMiTurno(page);
    await expect(await sonido(page)).toHaveAttribute("data-silenciado", "false");
    await expect(await sonido(page)).toHaveText("Sonido: sí");
    // Juega unas activaciones: movimientos y turnos propios piden sus sonidos.
    for (let i = 0; i < 4; i++) {
      const antes = await enviadas(page);
      await jugadaIa(page);
      await expect.poll(() => enviadas(page)).toBeGreaterThan(antes);
      await esperarMiTurno(page);
    }
    const con = await estadoSonido(page);
    expect(con.silenciado).toBe(false);
    expect(con.contexto).toBe(false); // bajo automatización no se crea AudioContext: los tests no suenan
    expect(con.pedidos.length).toBeGreaterThan(0);
    expect(con.pedidos).toContain("turno");
    await evidencia(page, "sonido-activo");

    await (await sonido(page)).click();
    await expect(await sonido(page)).toHaveAttribute("data-silenciado", "true");
    await expect(await sonido(page)).toHaveText("Sonido: no");
    expect(await page.evaluate(() => localStorage.getItem("pd.sonido"))).toBe("0");
    await evidencia(page, "sonido-silenciado");

    // La preferencia sobrevive a recargar y en silencio no se pide ningún sonido.
    await page.reload();
    await esperarMiTurno(page);
    await expect(await sonido(page)).toHaveAttribute("data-silenciado", "true");
    for (let i = 0; i < 3; i++) {
      const antes = await enviadas(page);
      await jugadaIa(page);
      await expect.poll(() => enviadas(page)).toBeGreaterThan(antes);
      await esperarMiTurno(page);
    }
    expect((await estadoSonido(page)).pedidos).toEqual([]);
    await evidencia(page, "silencio-tras-recargar");

    await (await sonido(page)).click();
    await expect(await sonido(page)).toHaveAttribute("data-silenciado", "false");
    expect(await page.evaluate(() => localStorage.getItem("pd.sonido"))).toBe("1");
    expect(errores).toEqual([]);
  });

  test("TC-359 [error] con localStorage bloqueado y sin AudioContext la partida y el botón de sonido funcionan", async ({
    page,
    evidencia,
  }) => {
    const errores = vigilarErrores(page);
    await page.addInitScript(() => {
      const bloqueado = () => {
        throw new DOMException("bloqueado", "SecurityError");
      };
      Storage.prototype.getItem = bloqueado;
      Storage.prototype.setItem = bloqueado;
      Reflect.deleteProperty(window, "AudioContext");
    });
    await page.goto("/?modo=practica&semilla=7&anim=0&ia=40");
    await esperarMiTurno(page);
    await expect(await sonido(page)).toHaveAttribute("data-silenciado", "false");
    await (await sonido(page)).click();
    await expect(await sonido(page)).toHaveAttribute("data-silenciado", "true");
    await (await sonido(page)).click();
    await expect(await sonido(page)).toHaveAttribute("data-silenciado", "false");
    const antes = await enviadas(page);
    await jugadaIa(page);
    await expect.poll(() => enviadas(page)).toBeGreaterThan(antes);
    await esperarMiTurno(page);
    expect((await estadoSonido(page)).contexto).toBe(false);
    await evidencia(page, "partida-sin-almacenamiento-ni-audio");
    expect(errores).toEqual([]);
  });
});

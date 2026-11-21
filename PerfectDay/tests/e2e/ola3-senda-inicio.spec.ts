// Ola 3, carril C (R1): inicio de La Senda, semilla, elección de compañía y guardado (DEC-054, HU-041, HU-046).
// Sin números de balance: lo esperado se lee del núcleo con senda-fixtures.ts. v2 (ESP-012): reloj en tramos.
import { clockParts, serializeRun, type Franja } from "../../packages/senda/src/index";
import { expect, test } from "./evidence";
import {
  CLAVE_SENDA,
  inyectar,
  leerGuardado,
  nueva,
  RAPIDO,
  reemplazar,
  relojDe,
  SEMILLA,
  sendaCtx,
} from "./senda-fixtures";

const FRANJA: Readonly<Record<Franja, string>> = {
  alba: "Alba",
  dia: "Día",
  ocaso: "Ocaso",
  noche: "Noche",
};
/** «Día 1 · Alba · tramo 1», con las partes del reloj que da el núcleo. */
const textoReloj = (reloj: number) => {
  const { dia, franja, tramo } = clockParts(sendaCtx().config, reloj);
  return `Día ${dia} · ${FRANJA[franja]} · tramo ${tramo}`;
};

test.describe("La Senda: inicio y guardado", () => {
  test.use({ permissions: ["clipboard-read", "clipboard-write"] });

  test("TC-458 de la portada a La Senda: senda nueva con semilla, compañía y mapa en el día 1", async ({
    page,
    evidencia,
  }) => {
    const ctx = sendaCtx();
    await page.goto(`/?${RAPIDO}`);
    await page.getByTestId("senda").click();
    await expect(page.getByTestId("senda-inicio")).toBeVisible();
    await expect(page.getByTestId("senda-continuar")).toHaveCount(0);
    await evidencia(page, "inicio-sin-guardado");

    await page.getByTestId("senda-semilla").fill(String(SEMILLA));
    await page.getByTestId("senda-nueva").click();
    const companias = page.getByTestId("senda-companias");
    await expect(companias).toHaveAttribute("data-semilla", String(SEMILLA));
    for (const c of ctx.config.companias) {
      // R3: las compañías con desbloqueo se ven bloqueadas hasta que la crónica lo tenga.
      if (c.desbloqueo) {
        await expect(page.getByTestId(`senda-compania-bloqueada-${c.id}`)).toBeVisible();
        continue;
      }
      await expect(page.getByTestId(`senda-compania-provisiones-${c.id}`)).toHaveAttribute(
        "data-valor",
        String(nueva(SEMILLA, c.id).provisiones),
      );
    }
    expect(await page.evaluate((k) => window.localStorage.getItem(k), CLAVE_SENDA)).toBeNull();
    await evidencia(page, "eleccion-de-compania");

    const elegida = ctx.config.companias[0];
    if (!elegida) throw new Error("sin compañías");
    await page.getByTestId(`senda-compania-${elegida.id}`).click();
    await expect(page.getByTestId("senda-mapa")).toBeVisible();
    const reloj = page.getByTestId("senda-reloj");
    // La senda empieza en el primer tramo del alba del día 1.
    const inicio = relojDe("alba", 1, 1);
    await expect(reloj).toHaveText(textoReloj(inicio));
    await expect(reloj).toHaveAttribute("data-dia", "1");
    await expect(reloj).toHaveAttribute("data-tramo", "1");
    await expect(page.getByTestId("sello-modo")).toHaveAttribute("data-modo", "permanente");
    await expect(page.getByTestId("senda-semilla-actual")).toHaveText(String(SEMILLA));
    await expect(page.getByTestId("senda-sin-guardado")).toHaveCount(0);
    const guardado = await leerGuardado(page);
    expect(guardado.seed).toBe(SEMILLA);
    expect(guardado.companyId).toBe(elegida.id);
    expect(guardado.reloj).toBe(inicio);
    expect(guardado.muertePermanente).toBe(true);
    await page.getByTestId("senda-copiar-semilla").click();
    await expect(page.getByTestId("senda-semilla-copiada")).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(String(SEMILLA));
    await evidencia(page, "mapa-dia-1-con-semilla-copiada");

    // Por URL también se llega, y ahora hay una senda que continuar.
    await page.goto(`/?modo=senda&${RAPIDO}`);
    await expect(page.getByTestId("senda-inicio")).toBeVisible();
    await expect(page.getByTestId("senda-continuar")).toBeVisible();
    await evidencia(page, "inicio-por-url-con-continuar");
  });

  test("TC-459 [alternativo] una semilla no válida muestra el aviso, propone otra y no crea la senda", async ({
    page,
    evidencia,
  }) => {
    await page.goto(`/?modo=senda&semilla=abc&${RAPIDO}`);
    await expect(page.getByTestId("senda-semilla-error")).toContainText("abc");
    await expect(page.getByTestId("senda-semilla")).toHaveValue("");
    await evidencia(page, "semilla-de-la-url-no-valida");

    for (const mala of ["12ab", "4294967296", "-5"]) {
      await page.getByTestId("senda-semilla").fill(mala);
      await page.getByTestId("senda-nueva").click();
      await expect(page.getByTestId("senda-semilla-error")).toContainText(mala);
      await expect(page.getByTestId("senda-companias")).toHaveCount(0);
    }
    expect(await page.evaluate((k) => window.localStorage.getItem(k), CLAVE_SENDA)).toBeNull();
    const propuesta = page.getByTestId("senda-semilla-propuesta");
    const sugerida = await propuesta.getAttribute("data-semilla");
    expect(sugerida).toMatch(/^\d+$/);
    expect(Number(sugerida)).toBeLessThanOrEqual(4_294_967_295);
    await evidencia(page, "semilla-no-valida-con-propuesta");

    await propuesta.click();
    await expect(page.getByTestId("senda-semilla")).toHaveValue(sugerida ?? "");
    await expect(page.getByTestId("senda-semilla-error")).toHaveCount(0);
    await page.getByTestId("senda-nueva").click();
    await expect(page.getByTestId("senda-companias")).toHaveAttribute(
      "data-semilla",
      sugerida ?? "",
    );
    await evidencia(page, "propuesta-aceptada");
  });

  test("TC-460 [alternativo] senda nueva con otra guardada pide confirmar y cancelar la conserva", async ({
    page,
    evidencia,
  }) => {
    const ctx = sendaCtx();
    const vieja = nueva(SEMILLA);
    await inyectar(page, vieja);
    await page.goto(`/?modo=senda&${RAPIDO}`);
    await expect(page.getByTestId("senda-continuar")).toBeVisible();
    await page.getByTestId("senda-semilla").fill("777");
    await page.getByTestId("senda-nueva").click();
    await expect(page.getByTestId("senda-confirmar-sustituir")).toBeVisible();
    await evidencia(page, "confirmacion-pedida");

    await page.getByTestId("senda-confirmar-no").click();
    await expect(page.getByTestId("senda-confirmar-sustituir")).toHaveCount(0);
    await expect(page.getByTestId("senda-continuar")).toBeVisible();
    expect(await page.evaluate((k) => window.localStorage.getItem(k), CLAVE_SENDA)).toBe(
      serializeRun(vieja),
    );
    await evidencia(page, "cancelado-se-conserva");

    await page.getByTestId("senda-nueva").click();
    await page.getByTestId("senda-confirmar-si").click();
    await expect(page.getByTestId("senda-companias")).toHaveAttribute("data-semilla", "777");
    // Hasta elegir compañía, la guardada sigue ahí.
    expect((await leerGuardado(page)).seed).toBe(SEMILLA);
    const id = ctx.config.companias[0]?.id ?? "";
    await page.getByTestId(`senda-compania-${id}`).click();
    await expect(page.getByTestId("senda-mapa")).toBeVisible();
    expect((await leerGuardado(page)).seed).toBe(777);
    await evidencia(page, "confirmado-senda-nueva");
  });

  test("TC-470 recargar en el mapa y «Continuar» devuelve la misma compañía, día, tramo y provisiones", async ({
    page,
    evidencia,
  }) => {
    await inyectar(page, nueva(SEMILLA));
    await page.goto(`/?modo=senda&${RAPIDO}`);
    await page.getByTestId("senda-continuar").click();
    await expect(page.getByTestId("senda-mapa")).toBeVisible();
    // Una acción que cambia el reloj y las provisiones: hacer un alto.
    await page.getByTestId("senda-descansar").click();
    await page.getByTestId("senda-descanso-alto").click();
    await expect(page.getByTestId("senda-mapa")).toBeVisible();
    const antes = {
      reloj: await page.getByTestId("senda-reloj").textContent(),
      provisiones: await page.getByTestId("senda-provisiones").getAttribute("data-valor"),
      compania: await page.getByTestId("senda-compania-resumen").textContent(),
    };
    await evidencia(page, "mapa-antes-de-recargar");

    await page.reload();
    await expect(page.getByTestId("senda-inicio")).toBeVisible();
    await evidencia(page, "inicio-tras-recargar");
    await page.getByTestId("senda-continuar").click();
    await expect(page.getByTestId("senda-mapa")).toBeVisible();
    await expect(page.getByTestId("senda-reloj")).toHaveText(antes.reloj ?? "");
    await expect(page.getByTestId("senda-provisiones")).toHaveAttribute(
      "data-valor",
      antes.provisiones ?? "",
    );
    await expect(page.getByTestId("senda-compania-resumen")).toHaveText(antes.compania ?? "");
    await expect(page.getByTestId("senda-descansar")).toBeDisabled();
    await evidencia(page, "mapa-tras-continuar");
  });

  test("TC-471 [alternativo] guardados que no se pueden cargar avisan y permiten empezar otra senda", async ({
    page,
    evidencia,
  }) => {
    const ctx = sendaCtx();
    const buena = nueva(SEMILLA);
    const casos = [
      { code: "FORMATO", texto: "{esto no es una senda" },
      { code: "VERSION", texto: JSON.stringify({ ...buena, version: 3 }) },
      { code: "CONFIG_DISTINTA", texto: JSON.stringify({ ...buena, configHash: "sha256:otra" }) },
    ] as const;
    await inyectar(page, casos[0].texto);
    await page.goto(`/?modo=senda&${RAPIDO}`);
    for (const [i, c] of casos.entries()) {
      if (i > 0) {
        await reemplazar(page, c.texto);
        await page.reload();
      }
      const aviso = page.getByTestId("senda-guardado-invalido");
      await expect(aviso).toHaveAttribute("data-code", c.code);
      if (c.code === "CONFIG_DISTINTA")
        await expect(aviso).toContainText("Esta senda se guardó con otra versión de las reglas");
      else await expect(aviso).not.toContainText("otra versión de las reglas");
      await expect(page.getByTestId("senda-continuar")).toHaveCount(0);
      // El guardado no se borra hasta que se empieza otra senda.
      expect(await page.evaluate((k) => window.localStorage.getItem(k), CLAVE_SENDA)).toBe(c.texto);
      await evidencia(page, `aviso-${c.code.toLowerCase()}`);
    }
    await page.getByTestId("senda-nueva").click();
    await expect(page.getByTestId("senda-confirmar-sustituir")).toHaveCount(0);
    const id = ctx.config.companias[0]?.id ?? "";
    await page.getByTestId(`senda-compania-${id}`).click();
    await expect(page.getByTestId("senda-mapa")).toBeVisible();
    expect((await leerGuardado(page)).version).toBe(2);
    await evidencia(page, "otra-senda-empezada");
  });
});

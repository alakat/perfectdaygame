// La Senda v2, carril C (R1, C1-02): guardado con claves v2 (la senda, v3 desde DEC-137) y descarte de las sendas de la versión 1 (BRIEF-C,
// reglas cerradas 6 y 7; ESP-012 §12, regla 15; DEC-080). Los números se leen del guardado y del núcleo.
import { expect, test } from "./evidence";
import {
  CLAVE_BATALLA_V1,
  CLAVE_CRONICA,
  CLAVE_SENDA,
  CLAVE_SENDA_V1,
  continuar,
  inyectar,
  leerGuardado,
  nueva,
  RAPIDO,
} from "./senda-fixtures";

test.describe("La Senda v2: guardado", () => {
  test("TC-621 una senda se guarda con la clave v3 y se continúa tras recargar", async ({
    page,
    evidencia,
  }) => {
    const run = nueva();
    await inyectar(page, run);
    await page.goto(`/?modo=senda&${RAPIDO}`);
    await expect(page.getByTestId("senda-continuar")).toBeVisible();
    await expect(
      page.getByTestId("senda-guardada-resumen").getByTestId("sello-modo"),
    ).toHaveAttribute("data-modo", "permanente");
    await expect(page.getByTestId("senda-descartada")).toHaveCount(0);
    await evidencia(page, "inicio-con-senda-guardada");

    await page.getByTestId("senda-continuar").click();
    await expect(page.getByTestId("senda-reloj")).toHaveAttribute("data-reloj", String(run.reloj));
    const elegible = page.locator('[data-testid^="senda-nodo-"][data-estado="elegible"]').first();
    await elegible.click();
    await page.getByTestId("senda-marchar").click();
    await expect(page.getByTestId("senda-juego")).not.toHaveAttribute("data-fase", "mapa");
    const tras = await leerGuardado(page);
    expect(tras.version).toBe(3); // DEC-137: RunState v3, clave `…run.v3`
    expect(tras.reloj).toBeGreaterThan(run.reloj);
    await evidencia(page, "tras-marchar");

    await page.reload();
    await continuar(page);
    await expect(page.getByTestId("senda-reloj")).toHaveAttribute("data-reloj", String(tras.reloj));
    await expect(page.getByTestId("senda-juego")).toHaveAttribute("data-fase", tras.fase);
    const claves = await page.evaluate(
      ([v2, v1]) => [window.localStorage.getItem(v2) !== null, window.localStorage.getItem(v1)],
      [CLAVE_SENDA, CLAVE_SENDA_V1] as const,
    );
    expect(claves).toEqual([true, null]);
    await evidencia(page, "continuada-tras-recargar");
  });

  test("TC-622 [alternativo] con claves v1 (válida o con basura) se borran, se avisa una vez y la crónica v1 se conserva", async ({
    page,
    evidencia,
  }) => {
    const cronicaV1 = JSON.stringify({
      version: 1,
      sendas: 1,
      victorias: 0,
      diasPerfectos: 0,
      sendasPerfectas: 0,
      mejores: [
        {
          seed: 7,
          companyId: "guardia",
          ascension: 0,
          dia: null,
          resultado: "abandono",
          puntos: 42,
          diasPerfectos: 0,
          sendaPerfecta: false,
          reloj: 900,
        },
      ],
      epitafios: [],
      desbloqueos: [],
      mejoresDelDia: {},
      firmas: ["7:guardia:0::abandono:900:3"],
    });
    // Solo en la primera carga (sessionStorage sobrevive a la recarga): así se comprueba que el aviso sale una vez.
    await page.addInitScript(
      ([run1, bat1, cron, valCron]) => {
        if (window.sessionStorage.getItem("pd-v1") !== null) return;
        window.sessionStorage.setItem("pd-v1", "1");
        window.localStorage.setItem(run1, "{basura que no es json");
        window.localStorage.setItem(
          bat1,
          JSON.stringify({ paradaId: "a1e1p0", seed: 1, eventos: [] }),
        );
        window.localStorage.setItem(cron, valCron);
      },
      [CLAVE_SENDA_V1, CLAVE_BATALLA_V1, CLAVE_CRONICA, cronicaV1] as const,
    );
    await page.goto(`/?modo=senda&${RAPIDO}`);
    const aviso = page.getByTestId("senda-descartada");
    await expect(aviso).toHaveText(
      /Había una senda guardada de una versión anterior y se ha descartado/,
    );
    await expect(page.getByTestId("senda-continuar")).toHaveCount(0);
    const tras = await page.evaluate(
      ([a, b, c]) => [
        window.localStorage.getItem(a),
        window.localStorage.getItem(b),
        window.localStorage.getItem(c),
      ],
      [CLAVE_SENDA_V1, CLAVE_BATALLA_V1, CLAVE_CRONICA] as const,
    );
    expect(tras).toEqual([null, null, cronicaV1]);
    // La crónica v1 se lee: su entrada sale como modo clásico.
    await expect(page.getByTestId("senda-cronica-mejor-0")).toHaveAttribute("data-puntos", "42");
    await expect(page.getByTestId("senda-cronica-mejor-0-modo")).toHaveAttribute(
      "data-modo",
      "clasico",
    );
    await expect(page.getByTestId("senda-cronica-mejor-0")).toContainText(
      "de una versión anterior",
    );
    await evidencia(page, "aviso-de-senda-descartada");

    await page.reload();
    await expect(page.getByTestId("senda-inicio")).toBeVisible();
    await expect(page.getByTestId("senda-descartada")).toHaveCount(0);
    expect(await page.evaluate((k) => window.localStorage.getItem(k), CLAVE_CRONICA)).toBe(
      cronicaV1,
    );
    await evidencia(page, "sin-aviso-al-recargar");
  });
});

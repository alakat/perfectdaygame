// Ola 2, carril F: enciclopedia autogenerada (DEC-051) y tutorial jugable (DEC-052).
// La enciclopedia no necesita sesión; con el servidor falso (?falso=1) el catálogo vigente trae la
// unidad de la comunidad publicada por Carla al arrancar.
import { expect, test } from "./evidence";

test.describe("DEC-051 enciclopedia autogenerada", () => {
  test("TC-401 enciclopedia desde la portada: secciones generadas del catálogo, buscador y rejilla de alcance", async ({
    page,
    evidencia,
  }) => {
    await page.goto("/?falso=1");
    await page.getByTestId("enciclopedia").click();
    const pantalla = page.getByTestId("enciclopedia-pantalla");
    await expect(pantalla).toBeVisible();
    await expect(pantalla).toHaveAttribute("data-origen", "vigente");
    // 8 unidades originales + la de Carla; el resto, lo que hay en el catálogo embebido.
    await expect(page.getByTestId("enc-pestana-unidades")).toHaveAttribute("data-resultados", "9");
    await expect(page.getByTestId("enc-pestana-hechizos")).toHaveAttribute("data-resultados", "3");
    await expect(page.getByTestId("enc-pestana-apoyos")).toHaveAttribute("data-resultados", "3");
    await expect(page.getByTestId("enc-pestana-estados")).toHaveAttribute("data-resultados", "2");
    await expect(page.getByTestId("enc-pestana-terrenos")).toHaveAttribute("data-resultados", "3");
    const arquero = page.locator('[data-entrada="unidades:unit.archer"]');
    await expect(arquero.getByTestId("enc-nombre")).toHaveText("Arquero");
    await expect(arquero).toContainText("Clase Arquero");
    await expect(arquero).toContainText("18 puntos");
    await expect(arquero.locator('[data-atributo="MOV"]')).toHaveText("4");
    await expect(arquero.locator("svg[data-arte]")).toBeVisible();
    await expect(arquero.getByTestId("enc-autor")).toHaveAttribute("data-autor", "PerfectDay");
    await evidencia(page, "unidades");

    for (const s of ["armas", "hechizos", "apoyos", "estados", "terrenos"]) {
      await page.getByTestId(`enc-pestana-${s}`).click();
      await expect(page.getByTestId("enc-lista")).toHaveAttribute("data-seccion", s);
      await expect(page.getByTestId("enc-entrada").first()).toBeVisible();
      await evidencia(page, `seccion-${s}`);
    }

    // Buscador sin acentos: «canon» encuentra el Cañón y salta a su sección; su rejilla sale de los datos.
    await page.getByTestId("enciclopedia-buscar").fill("canon");
    await expect(page.getByTestId("enc-lista")).toHaveAttribute("data-seccion", "armas");
    await expect(page.getByTestId("enc-entrada")).toHaveCount(1);
    await expect(page.getByTestId("enc-nombre")).toHaveText("Cañón");
    const rejilla = page.getByTestId("enc-rejilla-weapon.cannon");
    await expect(rejilla).toHaveAttribute("data-alcance", "4");
    await page.getByTestId("enc-rejilla-weapon.cannon-4-3").click();
    await expect(rejilla).not.toHaveAttribute("data-area", "0");
    await evidencia(page, "busqueda-canon-con-rejilla");

    await page.getByTestId("enciclopedia-volver").click();
    await expect(page.getByTestId("inicio")).toBeVisible();
  });

  test("TC-402 búsqueda sin resultados y servidor caído: aviso y catálogo embebido", async ({
    page,
    evidencia,
  }) => {
    await page.route(/\/api\//, (r) => r.abort());
    await page.goto("/?modo=enciclopedia");
    const pantalla = page.getByTestId("enciclopedia-pantalla");
    await expect(pantalla).toBeVisible();
    await expect(pantalla).toHaveAttribute("data-origen", "embebido");
    await expect(page.getByTestId("enc-pestana-unidades")).toHaveAttribute("data-resultados", "8");
    await evidencia(page, "catalogo-embebido");

    await page.getByTestId("enciclopedia-buscar").fill("dragón de tres cabezas");
    await expect(page.getByTestId("enciclopedia-sin-resultados")).toBeVisible();
    await expect(page.getByTestId("enc-entrada")).toHaveCount(0);
    for (const s of ["unidades", "armas", "hechizos", "apoyos", "estados", "terrenos"])
      await expect(page.getByTestId(`enc-pestana-${s}`)).toHaveAttribute("data-resultados", "0");
    await evidencia(page, "sin-resultados");

    await page.getByTestId("enciclopedia-buscar").fill("");
    await expect(page.getByTestId("enciclopedia-sin-resultados")).toHaveCount(0);
    await expect(page.getByTestId("enc-entrada")).toHaveCount(8);
    await evidencia(page, "busqueda-borrada");
  });

  test("TC-403 enlaces cruzados: de la unidad a su arma y del arma a las unidades que la usan", async ({
    page,
    evidencia,
  }) => {
    await page.goto("/?modo=enciclopedia&falso=1");
    const lancero = page.locator('[data-entrada="unidades:unit.lancer"]');
    await expect(lancero).toBeVisible();
    await lancero.locator('[data-destino="armas:weapon.spear"]').click();
    await expect(page.getByTestId("enc-lista")).toHaveAttribute("data-seccion", "armas");
    const lanza = page.locator('[data-entrada="armas:weapon.spear"]');
    await expect(lanza).toHaveAttribute("data-destacada", "true");
    await expect(lanza.getByTestId("enc-nombre")).toHaveText("Lanza");
    await expect(page.getByTestId("enc-rejilla-weapon.spear")).toBeVisible();
    await evidencia(page, "de-lancero-a-lanza");

    const usan = lanza.locator('[data-grupo="La usan"]');
    await expect(usan.locator('[data-destino="unidades:unit.lancer"]')).toBeVisible();
    await usan.locator('[data-destino="unidades:unit.lancer"]').click();
    await expect(page.getByTestId("enc-lista")).toHaveAttribute("data-seccion", "unidades");
    await expect(lancero).toHaveAttribute("data-destacada", "true");
    // Del lancero a su apoyo, y del apoyo a quien lo da.
    await lancero.locator('[data-destino="apoyos:support.shields"]').click();
    const muro = page.locator('[data-entrada="apoyos:support.shields"]');
    await expect(muro).toHaveAttribute("data-destacada", "true");
    await expect(muro.locator('[data-destino="unidades:unit.lancer"]')).toBeVisible();
    await evidencia(page, "de-lancero-a-su-apoyo");
  });

  test("TC-404 unidad de la comunidad en el catálogo vigente: autor, versión y su arma nueva", async ({
    page,
    evidencia,
  }) => {
    await page.goto("/?modo=enciclopedia&falso=1");
    await expect(page.getByTestId("enciclopedia-pantalla")).toHaveAttribute(
      "data-origen",
      "vigente",
    );
    await page.getByTestId("enciclopedia-buscar").fill("guardia de carla");
    const guardia = page.getByTestId("enc-entrada");
    await expect(guardia).toHaveCount(1);
    await expect(guardia).toHaveAttribute("data-comunidad", "true");
    const autor = guardia.getByTestId("enc-autor");
    await expect(autor).toHaveAttribute("data-autor", "Carla");
    await expect(autor).toHaveAttribute("data-version", "1");
    await expect(autor).toContainText("Unidad de la comunidad, por Carla");
    await expect(guardia.locator("svg[data-arte='sprite.soldier.3']")).toBeVisible();
    await evidencia(page, "unidad-de-la-comunidad");

    // Su arma nueva (publicada con la unidad) también tiene entrada y enlaza de vuelta.
    await guardia.locator('[data-grupo="Acciones"] [data-testid="enc-enlace"]').first().click();
    const alabarda = page.locator('[data-destacada="true"]');
    await expect(alabarda.getByTestId("enc-nombre")).toHaveText("Alabarda");
    await expect(alabarda.locator('[data-grupo="La usan"]')).toContainText("Guardia de Carla");
    await evidencia(page, "arma-de-la-comunidad");
  });
});

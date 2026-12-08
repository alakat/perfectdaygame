// F3 carril C (T3.4): pantallas de cuentas, lobby, preparación y partida con el servidor FALSO en
// memoria (?falso=1, sin servidor de F3). Parte cliente de TC-148..TC-159; los mismos casos contra el
// servidor real (dos navegadores, proveedor OAuth falso) se hacen al integrar con el carril S.
import type { Page } from "@playwright/test";
import { expect, test } from "./evidence";
import { abrirEnLinea } from "./portada";

type Cell = readonly [number, number];

declare global {
  interface Window {
    __pdTablero?: { cellToClient(x: number, y: number): { x: number; y: number } };
  }
}

/** Servidor falso: rival Bruno con reacciones cada 300 ms, IA rápida y semilla fija. */
// EXP-CARTUCHO: la rama pinta isométrico por defecto; estos casos prueban el flujo en línea (no la vista) y el
// despliegue a mano pulsa casillas que en isométrica quedan detrás de una figura ya colocada: vista cenital.
const FALSO = "/?falso=1&retardo=300&ia=40&anim=0&semilla=7&vista=cenital";

async function entrar(page: Page, url = FALSO, alias = "Ana"): Promise<void> {
  await page.goto(url);
  await abrirEnLinea(page); // DEC-094: la cuenta vive en la ventana «En línea»
  await page.getByTestId("login-fake-nombre").fill(alias);
  await page.getByTestId("login-fake").click();
  // El alias se pide la primera vez en este navegador.
  const confirmar = page.getByTestId("alias-confirmar");
  await expect(confirmar.or(page.getByTestId("entrar-lobby"))).toBeVisible();
  if (await confirmar.isVisible()) await confirmar.click();
  await page.getByTestId("entrar-lobby").click();
  await expect(page.getByTestId("lobby")).toBeVisible();
}

async function crear(page: Page, modo: "publica" | "privada" | "ia", presupuesto?: number) {
  await page.getByTestId(`crear-${modo}`).check();
  if (presupuesto) await page.getByTestId("crear-presupuesto").fill(String(presupuesto));
  await page.getByTestId("crear-partida").click();
  await expect(page.getByTestId("sala")).toBeVisible();
}

const fase = (page: Page) => page.getByTestId("sala");

async function hastaFase(page: Page, f: string, timeout = 10_000) {
  await expect(fase(page)).toHaveAttribute("data-fase", f, { timeout });
}

async function anadir(page: Page, unitId: string, rango: number) {
  await page.getByTestId("rango-nuevo").selectOption(String(rango));
  await page.getByTestId(`anadir-${unitId}`).click();
}

/** Ejército de TC-154: capitán arquero (32) + mago sargento (24) + arquero sargento (22) + mago (20) = 98. */
async function ejercito98(page: Page) {
  await anadir(page, "unit.archer", 4);
  await anadir(page, "unit.mage", 2);
  await anadir(page, "unit.archer", 2);
  await anadir(page, "unit.mage", 1);
}

async function clicCelda(page: Page, c: Cell): Promise<void> {
  const p = await page.evaluate(([x, y]) => {
    const t = window.__pdTablero;
    if (!t) throw new Error("tablero no montado");
    return t.cellToClient(x, y);
  }, c);
  await page.mouse.click(p.x, p.y);
}

/** De INVITADO a DESPLIEGUE con el ejército de 98 y el mapa elegido (anfitrión). */
async function hastaDespliegue(page: Page, mapa = "map.vado_12x9") {
  await hastaFase(page, "INVITADO");
  await page.getByTestId("aceptar").click();
  await hastaFase(page, "EJERCITOS");
  await ejercito98(page);
  await page.getByTestId("enviar-ejercito").click();
  await hastaFase(page, "MAPA");
  await page.getByTestId(`mapa-${mapa}`).click();
  await hastaFase(page, "DESPLIEGUE");
}

test.describe("F3 cliente con servidor falso", () => {
  test("TC-300 [cliente, servidor falso] la portada avisa si el servidor no ofrece proveedores", async ({
    page,
    evidencia,
  }) => {
    await page.goto("/?falso=1&proveedores=ninguno");
    await expect(page.getByTestId("portada-escaramuza")).toBeVisible();
    await abrirEnLinea(page); // DEC-094
    await expect(page.getByTestId("login")).toBeVisible();
    await expect(page.getByTestId("login-sin-proveedores")).toContainText(".env");
    await expect(page.getByTestId("login-google")).toHaveCount(0);
    await expect(page.getByTestId("login-discord")).toHaveCount(0);
    await evidencia(page, "portada-sin-proveedores");
  });

  test("TC-148 [cliente, servidor falso] inicio de sesión con el proveedor de pruebas, alias y lobby", async ({
    page,
    evidencia,
  }) => {
    await page.goto(FALSO);
    // Práctica y hot-seat siguen disponibles sin cuenta (DEC-094: en el submenú Escaramuza).
    await page.getByTestId("portada-escaramuza").click();
    await expect(page.getByTestId("iniciar-practica")).toBeVisible();
    await expect(page.getByTestId("iniciar-hotseat")).toBeVisible();
    await page.getByTestId("portada-volver").click();
    await abrirEnLinea(page); // DEC-094
    await expect(page.getByTestId("login")).toBeVisible();
    await expect(page.getByTestId("login-google")).toHaveText("Entrar con Google");
    await expect(page.getByTestId("login-discord")).toHaveText("Entrar con Discord");
    await evidencia(page, "portada-login");
    await page.getByTestId("login-fake-nombre").fill("ana");
    await page.getByTestId("login-fake").click();
    await expect(page.getByTestId("elegir-alias")).toBeVisible();
    await page.getByTestId("alias-texto").fill("A");
    await expect(page.getByTestId("alias-invalido")).toBeVisible();
    await expect(page.getByTestId("alias-confirmar")).toBeDisabled();
    await page.getByTestId("alias-texto").fill("Carla"); // ocupado en el servidor falso
    await page.getByTestId("alias-confirmar").click();
    await expect(page.getByTestId("alias-error")).toContainText("ALIAS_OCUPADO");
    await page.getByTestId("alias-texto").fill("Ana");
    await evidencia(page, "elegir-alias");
    await page.getByTestId("alias-confirmar").click();
    await expect(page.getByTestId("alias")).toHaveText("Ana");
    await evidencia(page, "sesion-iniciada");
    await page.getByTestId("entrar-lobby").click();
    await expect(page.getByTestId("lobby-alias")).toHaveText("Ana");
    await expect(page.getByTestId("sala")).toHaveCount(0);
    await expect(page.getByTestId("conectado").first()).toContainText("Ana");
    await expect(page.getByTestId("salas")).toContainText("Carla");
    await evidencia(page, "lobby");
  });

  test("TC-150 [cliente, servidor falso] sala privada con código, sala pública en la lista y unirse desde la lista", async ({
    page,
    evidencia,
  }) => {
    // El rival simulado entra a los 8 s: deja ver la fase LOBBY aunque la sala (pantalla con carga diferida, más
    // pesada desde F4 por el catálogo en línea) tarde varios segundos en pintarse en un navegador recién abierto
    // contra el servidor de desarrollo de Vite (con 3 s, el rival llegaba antes que la pantalla).
    await entrar(page, `${FALSO.replace("retardo=300", "retardo=8000")}`);
    await expect(page.getByTestId("sala")).toHaveCount(0);
    const salas = page.getByTestId("salas");
    await expect(salas).toContainText("Carla");
    await crear(page, "privada");
    await expect(page.getByTestId("esperando-rival")).toBeVisible();
    const codigo = (await page.getByTestId("codigo-partida").textContent()) ?? "";
    expect(codigo).toMatch(/^FALSA-\d{3}$/);
    await evidencia(page, "sala-privada-codigo");
    await hastaFase(page, "INVITADO", 20_000);
    await expect(page.getByTestId("rival")).toContainText("Bruno");
    await evidencia(page, "rival-entra");
    await page.getByTestId("cancelar-sala").click();
    await expect(page.getByTestId("aviso-lobby")).toContainText("Has cancelado");
    // Unirse desde la lista pública.
    await page.getByTestId("unirse-SALA-CARLA").click();
    await hastaFase(page, "INVITADO");
    await expect(page.getByTestId("yo")).toContainText("bando B");
    await expect(page.getByTestId("rival")).toContainText("Carla");
    await evidencia(page, "unido-a-carla");
  });

  test("TC-151 [cliente, servidor falso] código inválido y cuenta ya en partida se rechazan con mensaje claro", async ({
    page,
    evidencia,
  }) => {
    await entrar(page);
    await page.getByTestId("codigo-sala").fill("ZZZZ");
    await page.getByTestId("unirse-codigo").click();
    await expect(page.getByTestId("error-unirse")).toHaveAttribute(
      "data-motivo",
      "CODIGO_INVALIDO",
    );
    await evidencia(page, "codigo-invalido");
    await entrar(page, `${FALSO}&enPartida=1`, "Bea");
    await page.getByTestId("crear-partida").click();
    await expect(page.getByTestId("error-unirse")).toHaveAttribute("data-motivo", "YA_EN_PARTIDA");
    await expect(page.getByTestId("lobby")).toBeVisible();
    await evidencia(page, "ya-en-partida");
  });

  test("TC-152 [cliente, servidor falso] la preparación recorre todas las fases y la partida empieza (despliegue a mano, ejército de 98)", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(90_000);
    await entrar(page);
    await crear(page, "publica");
    await hastaFase(page, "INVITADO");
    await expect(page.getByTestId("plazo")).toBeVisible();
    await evidencia(page, "invitacion");
    await page.getByTestId("aceptar").click();
    await hastaFase(page, "EJERCITOS");
    // TC-154: composición con previsualización de coste.
    await ejercito98(page);
    await expect(page.getByTestId("coste-ejercito")).toHaveAttribute("data-coste", "98");
    await expect(page.getByTestId("error-ejercito")).toHaveCount(0);
    await evidencia(page, "ejercito-98");
    await page.getByTestId("enviar-ejercito").click();
    await hastaFase(page, "MAPA");
    await evidencia(page, "mapa");
    await page.getByTestId("mapa-map.vado_12x9").click();
    await hastaFase(page, "DESPLIEGUE");
    // TC-156: despliegue a mano en la zona propia (columnas 0-2 del vado 12×9).
    const zona = JSON.parse(
      (await page.getByTestId("tablero-despliegue").getAttribute("data-zona")) ?? "[]",
    ) as Cell[];
    expect(zona.every(([x]) => x <= 2)).toBe(true);
    await clicCelda(page, [10, 4]); // zona rival: no coloca (TC-157 en el cliente)
    await expect(page.getByTestId("despliegue")).toHaveAttribute("data-colocadas", "0");
    for (const c of [
      [2, 3],
      [2, 5],
      [1, 4],
      [0, 4],
    ] as const)
      await clicCelda(page, c);
    await expect(page.getByTestId("despliegue")).toHaveAttribute("data-colocadas", "4");
    await clicCelda(page, [0, 4]); // retirar y volver a colocar
    await expect(page.getByTestId("despliegue")).toHaveAttribute("data-colocadas", "3");
    await clicCelda(page, [1, 2]);
    await evidencia(page, "despliegue-a-mano");
    await page.getByTestId("confirmar-despliegue").click();
    // El rival ya desplegó: se pasa a LISTOS (con un rival lento se vería «desplegado, esperando»).
    await hastaFase(page, "LISTOS");
    await evidencia(page, "despliegue-confirmado-listos");
    await page.getByTestId("listo").click();
    await expect(page.getByTestId("partida")).toBeVisible({ timeout: 15_000 });
    // Al empezar se ven las 4 unidades propias y las 5 del rival.
    await expect(page.getByTestId("pila")).toBeVisible();
    await expect(page.getByTestId("chat-partida")).toBeVisible();
    await expect(page.getByTestId("tablero")).toHaveAttribute("data-animando", "false");
    await evidencia(page, "partida-empieza");
  });

  test("TC-153 [cliente, servidor falso] rechazo, cancelación y tiempo límite devuelven al lobby con aviso", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(60_000);
    await entrar(page);
    await crear(page, "privada");
    await hastaFase(page, "INVITADO");
    await page.getByTestId("rechazar").click();
    await expect(page.getByTestId("aviso-lobby")).toContainText("rechazado la partida");
    await evidencia(page, "rechazo");
    await crear(page, "publica");
    await hastaFase(page, "INVITADO");
    await page.getByTestId("aceptar").click();
    await hastaFase(page, "EJERCITOS");
    await page.getByTestId("cancelar-sala").click();
    await expect(page.getByTestId("aviso-lobby")).toContainText("Has cancelado la preparación");
    await evidencia(page, "cancelacion");
    // Tiempo límite de 3 s por fase.
    await entrar(page, `${FALSO}&plazo=3`, "Ana");
    await crear(page, "ia");
    await hastaFase(page, "INVITADO");
    await expect(page.getByTestId("plazo")).toHaveAttribute("data-segundos", /^[0-3]$/);
    await evidencia(page, "contador");
    await expect(page.getByTestId("aviso-lobby")).toContainText("se agotó el tiempo", {
      timeout: 10_000,
    });
    await evidencia(page, "tiempo-agotado");
  });

  test("TC-155 [cliente, servidor falso] un ejército fuera de presupuesto o de reglas muestra los errores y no se puede confirmar", async ({
    page,
    evidencia,
  }) => {
    await entrar(page);
    await crear(page, "ia");
    await hastaFase(page, "INVITADO");
    await page.getByTestId("aceptar").click();
    await hastaFase(page, "EJERCITOS");
    await ejercito98(page);
    await anadir(page, "unit.soldier", 1); // 108 > 100
    await expect(page.getByTestId("coste-ejercito")).toHaveAttribute("data-coste", "108");
    await expect(page.getByTestId("error-ejercito").first()).toHaveAttribute(
      "data-codigo",
      "PRESUPUESTO_SUPERADO",
    );
    await expect(page.getByTestId("enviar-ejercito")).toBeDisabled();
    await evidencia(page, "presupuesto-superado");
    await page.getByTestId("quitar-4").click();
    await page.getByTestId("rango-0").selectOption("5");
    await page.getByTestId("rango-1").selectOption("6");
    await expect(page.getByTestId("errores-ejercito")).toContainText("héroes");
    await evidencia(page, "demasiados-heroes");
  });

  test("TC-156 [cliente, servidor falso] despliegue automático: el rival no se ve hasta empezar", async ({
    page,
    evidencia,
  }) => {
    test.setTimeout(60_000);
    await entrar(page);
    await crear(page, "ia");
    await hastaDespliegue(page, "map.colinas_14x10");
    await evidencia(page, "antes-de-desplegar");
    // Durante el despliegue el tablero solo muestra las unidades propias colocadas.
    await page.getByTestId("despliegue-auto").click();
    await hastaFase(page, "LISTOS");
    await expect(page.getByTestId("yo")).toContainText("desplegado ✔");
    await evidencia(page, "despliegue-automatico-listos");
    await page.getByTestId("listo").click();
    await expect(page.getByTestId("partida")).toBeVisible({ timeout: 15_000 });
    await expect(page.getByTestId("tablero")).toHaveAttribute("data-animando", "false");
    await evidencia(page, "ambos-ejercitos-visibles");
  });

  test("TC-158 [cliente, servidor falso] el chat de partida y el del lobby van por canales distintos", async ({
    page,
    evidencia,
  }) => {
    await entrar(page);
    await page.getByTestId("chat-lobby-texto").fill("¿Alguien para una partida?");
    await page.getByTestId("chat-lobby-enviar").click();
    await expect(page.getByTestId("chat-lobby")).toContainText("Ana: ¿Alguien para una partida?");
    await evidencia(page, "chat-lobby");
    await crear(page, "privada");
    await hastaFase(page, "INVITADO");
    await expect(page.getByTestId("chat-partida")).toContainText("Bruno: ¡Hola!");
    await page.getByTestId("chat-partida-texto").fill("buena jugada");
    await page.getByTestId("chat-partida-enviar").click();
    await expect(page.getByTestId("chat-partida")).toContainText("Ana: buena jugada");
    await expect(page.getByTestId("chat-partida")).not.toContainText("¿Alguien para una partida?");
    await evidencia(page, "chat-partida");
  });

  test("TC-159 [cliente, servidor falso] mensajes demasiado largos o en ráfaga se rechazan con aviso al emisor", async ({
    page,
    evidencia,
  }) => {
    await entrar(page);
    await page.getByTestId("chat-lobby-texto").fill("x".repeat(201));
    await page.getByTestId("chat-lobby-enviar").click();
    await expect(page.getByTestId("chat-rechazo")).toHaveAttribute("data-motivo", "ESQUEMA");
    await evidencia(page, "mensaje-largo");
    for (let i = 1; i <= 6; i++) {
      await page.getByTestId("chat-lobby-texto").fill(`mensaje ${i}`);
      await page.getByTestId("chat-lobby-enviar").click();
    }
    await expect(page.getByTestId("chat-rechazo")).toHaveAttribute(
      "data-motivo",
      "CHAT_DEMASIADO_RAPIDO",
    );
    await expect(page.getByTestId("chat-mensaje")).toHaveCount(5);
    await evidencia(page, "rafaga");
  });
});

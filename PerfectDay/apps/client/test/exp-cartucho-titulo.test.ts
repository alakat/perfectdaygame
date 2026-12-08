// DEC-094: lógica del menú de la pantalla de título «mesa de guerra» (TC-916, unitario): foco inicial con y sin senda
// guardada, navegación que salta CONTINUAR deshabilitada, submenús Escaramuza y Opciones con «Volver» y Esc, y el
// marcado de la portada con sus `data-testid` y el respaldo sin escena.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { arteImagen } from "../src/art/assets";
import {
  elegir,
  entradasMenu,
  estadoInicial,
  moverSeleccion,
  seleccionar,
  volver,
} from "../src/ui/portadaMenu";
import { Portada } from "../src/ui/Portada";

const textos = (v: Parameters<typeof entradasMenu>[0], senda = true) =>
  entradasMenu(v, senda).map((e) => e.texto.toUpperCase());

describe("DEC-094 menú de la pantalla de título", () => {
  it("TC-916 el menú principal tiene las seis entradas aprobadas, en orden", () => {
    expect(textos("principal")).toEqual([
      "CONTINUAR",
      "NUEVA SENDA",
      "RETO DIARIO",
      "ESCARAMUZA",
      "EN LÍNEA",
      "OPCIONES",
    ]);
  });

  it("TC-916 con senda guardada el foco inicial es CONTINUAR; sin ella, CONTINUAR va deshabilitada y el foco pasa a NUEVA SENDA", () => {
    expect(estadoInicial(true)).toEqual({ vista: "principal", sel: 0 });
    const sin = entradasMenu("principal", false);
    expect(sin[0]).toMatchObject({ accion: "continuar", deshabilitada: true });
    expect(estadoInicial(false)).toEqual({ vista: "principal", sel: 1 });
  });

  it("TC-916 ↑/↓ dan la vuelta y saltan la entrada deshabilitada", () => {
    const sin = entradasMenu("principal", false);
    expect(moverSeleccion(sin, 1, -1)).toBe(5); // de NUEVA SENDA hacia arriba: salta CONTINUAR y da la vuelta
    expect(moverSeleccion(sin, 5, 1)).toBe(1); // de OPCIONES hacia abajo: salta CONTINUAR
    const con = entradasMenu("principal", true);
    expect(moverSeleccion(con, 5, 1)).toBe(0);
    expect(moverSeleccion(con, 0, 1)).toBe(1);
  });

  it("TC-916 el ratón no puede seleccionar CONTINUAR deshabilitada, y elegirla no hace nada", () => {
    const s = estadoInicial(false);
    expect(seleccionar(s, 0, false)).toBe(s);
    expect(seleccionar(s, 3, false)).toEqual({ vista: "principal", sel: 3 });
    expect(elegir(s, 0, false)).toEqual({ estado: s, accion: null });
  });

  it("TC-916 Escaramuza abre su submenú y «Volver» o Esc regresan con la selección en ESCARAMUZA", () => {
    const r = elegir(estadoInicial(true), 3, true);
    expect(r).toEqual({ estado: { vista: "escaramuza", sel: 0 }, accion: null });
    expect(entradasMenu("escaramuza", true).map((e) => e.testId)).toEqual([
      "iniciar-practica",
      "iniciar-hotseat",
      "puzles",
      "portada-volver",
    ]);
    expect(elegir(r.estado, 1, true).accion).toBe("hotseat");
    expect(elegir(r.estado, 3, true)).toEqual({
      estado: { vista: "principal", sel: 3 },
      accion: null,
    });
    expect(volver(r.estado, true)).toEqual({ vista: "principal", sel: 3 });
  });

  it("TC-916 Opciones abre Tutorial y Enciclopedia; Esc en el menú principal no cambia nada", () => {
    const r = elegir(estadoInicial(false), 5, false);
    expect(r.estado.vista).toBe("opciones");
    expect(textos("opciones")).toEqual(["TUTORIAL JUGABLE", "ENCICLOPEDIA", "VOLVER"]);
    expect(elegir(r.estado, 0, false).accion).toBe("tutorial");
    expect(elegir(r.estado, 1, false).accion).toBe("enciclopedia");
    expect(volver(r.estado, false)).toEqual({ vista: "principal", sel: 5 });
    const p = estadoInicial(false);
    expect(volver(p, false)).toBe(p);
  });

  it("TC-916 las entradas que navegan devuelven su acción", () => {
    const s = estadoInicial(true);
    expect(elegir(s, 0, true).accion).toBe("continuar");
    expect(elegir(s, 1, true).accion).toBe("senda");
    expect(elegir(s, 2, true).accion).toBe("reto");
    expect(elegir(s, 4, true).accion).toBe("en-linea");
  });
});

describe("DEC-094 marcado de la portada", () => {
  const nada = () => undefined;
  const props = {
    onSenda: nada,
    onContinuarSenda: nada,
    onPractica: nada,
    onHotseat: nada,
    onReto: nada,
    onPuzles: nada,
    onTutorial: nada,
    onEnciclopedia: nada,
    reto: null,
    enLinea: null,
  };

  it("TC-916 pinta la escena de título con el logotipo y las seis placas, sin el lema ni la cinta antiguos", () => {
    expect(arteImagen("escena-titulo-mesa")).toMatchObject({ w: 1600, h: 900 });
    const html = renderToStaticMarkup(createElement(Portada, props));
    expect(html).toContain('data-escena="escena-titulo-mesa"');
    expect(html).toContain('data-objeto="logo-perfectday"');
    for (const id of [
      "portada-continuar-senda",
      "senda",
      "portada-reto",
      "portada-escaramuza",
      "portada-en-linea",
      "portada-opciones",
    ])
      expect(html).toContain(`data-testid="${id}"`);
    expect(html).not.toContain("Remake táctico");
    expect(html).not.toContain("portada-logo-cinta");
    // Sin senda guardada (sin almacenamiento en Node), CONTINUAR va deshabilitada.
    expect(html).toMatch(
      /aria-disabled="true"[^>]*data-testid="portada-continuar-senda"|data-testid="portada-continuar-senda"[^>]*aria-disabled="true"/,
    );
  });
});

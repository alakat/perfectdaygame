/**
 * DEC-094: lógica (pura, sin React) del menú de la pantalla de título «mesa de guerra». Seis entradas en el menú
 * principal y dos submenús (Escaramuza y Opciones) con «Volver». La selección se mueve con ↑/↓ saltando las
 * entradas deshabilitadas (CONTINUAR sin senda guardada) y da la vuelta; Esc o «Volver» regresan al menú principal
 * con la selección en la entrada que abrió el submenú.
 */

export type VistaMenu = "principal" | "escaramuza" | "opciones";

/** Lo que hace la pantalla al elegir una entrada. */
export type AccionMenu =
  | "continuar"
  | "senda"
  | "reto"
  | "escaramuza"
  | "en-linea"
  | "opciones"
  | "practica"
  | "hotseat"
  | "puzles"
  | "tutorial"
  | "enciclopedia"
  | "volver";

export interface EntradaMenu {
  readonly accion: AccionMenu;
  /** `data-testid` del botón (se conservan los de la portada anterior). */
  readonly testId: string;
  readonly texto: string;
  readonly deshabilitada: boolean;
}

export interface EstadoMenu {
  readonly vista: VistaMenu;
  /** Índice de la entrada seleccionada en la vista actual. */
  readonly sel: number;
}

const e = (
  accion: AccionMenu,
  testId: string,
  texto: string,
  deshabilitada = false,
): EntradaMenu => ({
  accion,
  testId,
  texto,
  deshabilitada,
});

/** Entradas de una vista. Sin senda guardada, CONTINUAR se ve pero va deshabilitada. */
export function entradasMenu(vista: VistaMenu, haySenda: boolean): readonly EntradaMenu[] {
  switch (vista) {
    case "principal":
      return [
        e("continuar", "portada-continuar-senda", "Continuar", !haySenda),
        e("senda", "senda", "Nueva senda"),
        e("reto", "portada-reto", "Reto diario"),
        e("escaramuza", "portada-escaramuza", "Escaramuza"),
        e("en-linea", "portada-en-linea", "En línea"),
        e("opciones", "portada-opciones", "Opciones"),
      ];
    case "escaramuza":
      return [
        e("practica", "iniciar-practica", "Práctica contra la IA"),
        e("hotseat", "iniciar-hotseat", "Hot-seat (dos jugadores)"),
        e("puzles", "puzles", "Puzles tácticos"),
        e("volver", "portada-volver", "Volver"),
      ];
    case "opciones":
      return [
        e("tutorial", "tutorial", "Tutorial jugable"),
        e("enciclopedia", "enciclopedia", "Enciclopedia"),
        e("volver", "portada-volver", "Volver"),
      ];
  }
}

/** Primera entrada habilitada (CONTINUAR si hay senda; si no, NUEVA SENDA). */
export function primeraHabilitada(entradas: readonly EntradaMenu[]): number {
  const i = entradas.findIndex((x) => !x.deshabilitada);
  return i < 0 ? 0 : i;
}

/** Estado inicial: menú principal con el foco en la primera entrada habilitada. */
export function estadoInicial(haySenda: boolean): EstadoMenu {
  return { vista: "principal", sel: primeraHabilitada(entradasMenu("principal", haySenda)) };
}

/** Siguiente entrada habilitada en la dirección `paso` (+1 abajo, −1 arriba), dando la vuelta. */
export function moverSeleccion(
  entradas: readonly EntradaMenu[],
  sel: number,
  paso: 1 | -1,
): number {
  const n = entradas.length;
  for (let k = 1; k <= n; k++) {
    const i = (((sel + paso * k) % n) + n) % n;
    if (!entradas[i]?.deshabilitada) return i;
  }
  return sel;
}

/** Selección directa (ratón): solo si la entrada existe y está habilitada. */
export function seleccionar(estado: EstadoMenu, i: number, haySenda: boolean): EstadoMenu {
  const x = entradasMenu(estado.vista, haySenda)[i];
  return x && !x.deshabilitada ? { ...estado, sel: i } : estado;
}

const ORIGEN: Readonly<Record<Exclude<VistaMenu, "principal">, AccionMenu>> = {
  escaramuza: "escaramuza",
  opciones: "opciones",
};

/** Vuelve al menú principal con la selección en la entrada que abrió el submenú (Esc / «Volver»). */
export function volver(estado: EstadoMenu, haySenda: boolean): EstadoMenu {
  if (estado.vista === "principal") return estado;
  const origen = ORIGEN[estado.vista];
  const sel = entradasMenu("principal", haySenda).findIndex((x) => x.accion === origen);
  return { vista: "principal", sel };
}

/**
 * Elegir la entrada `i`: los submenús y «Volver» cambian el estado; el resto devuelve la acción para que la
 * pantalla la ejecute (navegar, abrir una ventana). Una entrada deshabilitada no hace nada.
 */
export function elegir(
  estado: EstadoMenu,
  i: number,
  haySenda: boolean,
): { readonly estado: EstadoMenu; readonly accion: AccionMenu | null } {
  const x = entradasMenu(estado.vista, haySenda)[i];
  if (!x || x.deshabilitada) return { estado, accion: null };
  if (x.accion === "escaramuza" || x.accion === "opciones")
    return { estado: { vista: x.accion, sel: 0 }, accion: null };
  if (x.accion === "volver") return { estado: volver(estado, haySenda), accion: null };
  return { estado: { ...estado, sel: i }, accion: x.accion };
}

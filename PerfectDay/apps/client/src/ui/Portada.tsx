/**
 * DEC-094: pantalla de título «mesa de guerra» (mockup «Portada D: mesa de guerra — más oscuro», elegido por Miki).
 * Fondo a pantalla completa `escena-titulo-mesa` (la escena del mockup sin logotipo ni menú), el logotipo PNG vivo
 * sobre el estandarte vacío y, a la izquierda, sobre la madera lisa, el menú de consola de seis placas: CONTINUAR,
 * NUEVA SENDA, RETO DIARIO, ESCARAMUZA (submenú), EN LÍNEA (ventana) y OPCIONES (submenú). Ratón (pasar por encima
 * selecciona) y teclado (↑/↓, Enter, Esc en submenús). La lógica del menú está en `portadaMenu.ts`.
 *
 * Respaldo (DEC-091, regla 2): sin `escena-titulo-mesa`, la escena anterior `escena-portada` con la compañía en el
 * camino; sin ninguna escena, el diorama isométrico procedural (DEC-039). Se conservan los `data-testid` de la
 * portada anterior en las entradas equivalentes (los de Escaramuza y Opciones, dentro de sus submenús).
 */
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { effectiveConfig } from "@perfectday/senda";
import { browserStorage } from "../game/dailyChallenge";
import { sendaContext } from "../game/senda/context";
import { formatFranja } from "../game/senda/format";
import { loadRun } from "../game/senda/storage";
import { Popup } from "./base/Popup";
import { SelloMuerte, SpriteUnidad } from "./cartucho";
import { EscenaIso } from "./cartucho/EscenaIso";
import { EnEscena, EscenaFondo, Objeto, useArte } from "./cartucho/Arte";
import {
  elegir,
  entradasMenu,
  estadoInicial,
  moverSeleccion,
  seleccionar,
  volver,
  type AccionMenu,
  type EstadoMenu,
} from "./portadaMenu";

/** Puntos de apoyo sobre el camino de `escena-portada` (px de la imagen, 1600×900), de cerca a lejos. */
const CAMINO_PORTADA: readonly (readonly [number, number])[] = [
  [842, 808],
  [900, 712],
  [972, 628],
  [1046, 544],
];

/**
 * DEC-094: hueco del logotipo sobre el estandarte vacío de `escena-titulo-mesa` (px de la imagen): el estandarte
 * ocupa x≈455-1180, y≈20-270; el logotipo, como en el mockup, unos 640 px de ancho centrado en la tela.
 */
const LOGO_ESTANDARTE = { x: 497, y: 38, ancho: 640 } as const;

/** DEC-094: la escena se ancla a la izquierda (el menú cae sobre la madera) y algo arriba (el estandarte se ve). */
const ANCLA_TITULO = { x: 0, y: 0.2 } as const;

export interface PortadaProps {
  readonly onSenda: () => void;
  /** Retoma la senda guardada directamente (sin pasar por el inicio de La Senda). */
  readonly onContinuarSenda: () => void;
  readonly onPractica: () => void;
  readonly onHotseat: () => void;
  readonly onReto: () => void;
  readonly onPuzles: () => void;
  readonly onTutorial: () => void;
  readonly onEnciclopedia: () => void;
  /** Ventana del reto diario (RetoPortada): se abre al elegir RETO DIARIO. */
  readonly reto: ReactNode;
  /** Juego en línea: cuenta, lobby de F2 o aviso de error (null si no hay nada que enseñar). */
  readonly enLinea: ReactNode;
  /** Abre la ventana «En línea» al entrar (al volver del lobby o del editor). */
  readonly abrirEnLinea?: boolean;
}

/** Senda guardada en curso (para CONTINUAR), o null. */
function useSendaGuardada() {
  return useMemo(() => {
    const r = sendaContext();
    if (!r.ok) return { ctx: null, run: null };
    const g = loadRun(browserStorage(), r.ctx);
    const run = g.kind === "valido" && g.run.fase !== "fin" ? g.run : null;
    return { ctx: r.ctx, run };
  }, []);
}

type Ventanita = "reto" | "en-linea" | null;

const EDITABLE = "input, textarea, select, [contenteditable='true']";

/** DEC-094: en pantallas estrechas o verticales el menú va centrado y el logotipo sale de la escena. */
const CONSULTA_ESTRECHA = "(max-width: 820px), (max-aspect-ratio: 1/1)";

function useEstrecha(): boolean {
  const mq = () =>
    typeof window !== "undefined" && typeof window.matchMedia === "function"
      ? window.matchMedia(CONSULTA_ESTRECHA)
      : null;
  const [estrecha, setEstrecha] = useState(() => mq()?.matches ?? false);
  useEffect(() => {
    const m = mq();
    if (!m) return;
    const cambio = () => setEstrecha(m.matches);
    m.addEventListener("change", cambio);
    return () => m.removeEventListener("change", cambio);
  }, []);
  return estrecha;
}

export function Portada(p: PortadaProps) {
  const { ctx, run } = useSendaGuardada();
  const haySenda = run !== null && ctx !== null;
  // Escena del respaldo: las unidades de la primera compañía de La Senda (si no hay configuración, ninguna).
  const actores = useMemo(() => {
    const c = ctx?.config.companias[0];
    if (!ctx || !c) return [];
    return c.units.slice(0, 4).flatMap((ref) => {
      const def = ctx.catalog.units[ref.unitId];
      return def ? [{ id: ref.unitId, def }] : [];
    });
  }, [ctx]);
  const conTitulo = useArte("escena-titulo-mesa"); // DEC-094
  const conPortada = useArte("escena-portada"); // DEC-091: respaldo
  const modo = conTitulo ? "titulo" : conPortada ? "portada" : "procedural";
  const estrecha = useEstrecha();
  const logoEnEscena = modo === "titulo" && !estrecha;

  const [estado, setEstado] = useState<EstadoMenu>(() => estadoInicial(haySenda));
  const [ventana, setVentana] = useState<Ventanita>(p.abrirEnLinea ? "en-linea" : null);
  const botones = useRef<(HTMLButtonElement | null)[]>([]);
  const entradas = entradasMenu(estado.vista, haySenda);

  const ejecutar = useCallback(
    (accion: AccionMenu) => {
      switch (accion) {
        case "continuar":
          return p.onContinuarSenda();
        case "senda":
          return p.onSenda();
        case "reto":
          // DEC-094: el reto no tiene pantalla propia antes de empezar; su ventana (estado, racha, «Jugar») se abre aquí.
          return setVentana("reto");
        case "en-linea":
          return setVentana("en-linea");
        case "practica":
          return p.onPractica();
        case "hotseat":
          return p.onHotseat();
        case "puzles":
          return p.onPuzles();
        case "tutorial":
          return p.onTutorial();
        case "enciclopedia":
          return p.onEnciclopedia();
        default:
          return undefined;
      }
    },
    [p],
  );

  const activar = useCallback(
    (i: number) => {
      const r = elegir(estado, i, haySenda);
      setEstado(r.estado);
      if (r.accion) ejecutar(r.accion);
    },
    [estado, haySenda, ejecutar],
  );

  // El foco del documento sigue a la selección (como en una consola: Enter actúa sobre lo seleccionado).
  useEffect(() => {
    if (ventana) return;
    botones.current[estado.sel]?.focus({ preventScroll: true });
  }, [estado, ventana]);

  // Teclado: ↑/↓ mueven la selección, Enter elige, Esc vuelve del submenú. Con una ventana abierta manda ella.
  useEffect(() => {
    if (ventana) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.target instanceof Element && e.target.closest(EDITABLE)) return;
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        const paso = e.key === "ArrowDown" ? 1 : -1;
        setEstado((s) => ({
          ...s,
          sel: moverSeleccion(entradasMenu(s.vista, haySenda), s.sel, paso),
        }));
      } else if (e.key === "Escape") {
        setEstado((s) => volver(s, haySenda));
      } else if (e.key === "Enter") {
        // Si el foco está en una placa, el botón ya actúa solo; si no, se elige la seleccionada.
        if (document.activeElement?.closest(".portada-menu")) return;
        e.preventDefault();
        activar(estado.sel);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [ventana, haySenda, activar, estado.sel]);

  const logo = (
    <Objeto
      id="logo-perfectday"
      className="portada-logo-png"
      etiqueta="PerfectDay"
      respaldo={<span className="portada-logo-titulo">PerfectDay</span>}
    />
  );
  const franja = haySenda ? formatFranja(effectiveConfig(ctx, run.ascension), run.reloj) : "";
  const tituloSubmenu =
    estado.vista === "escaramuza" ? "Escaramuza" : estado.vista === "opciones" ? "Opciones" : null;

  return (
    <main
      className={`inicio portada portada--${modo}${estrecha ? " portada--estrecha" : ""}`}
      data-testid="inicio"
      data-portada={modo}
    >
      {modo === "titulo" && (
        // DEC-094: el logotipo vive dentro de la escena, en coordenadas de la imagen: queda sobre el estandarte a
        // cualquier tamaño de pantalla.
        <EscenaFondo
          id="escena-titulo-mesa"
          fijo
          ancla={ANCLA_TITULO}
          atenuar={estrecha ? 0.35 : 0}
          testId="portada-escena"
        >
          {logoEnEscena && (
            <div
              className="portada-logo portada-logo--estandarte"
              style={{
                left: LOGO_ESTANDARTE.x,
                top: LOGO_ESTANDARTE.y,
                width: LOGO_ESTANDARTE.ancho,
              }}
            >
              {logo}
            </div>
          )}
        </EscenaFondo>
      )}
      {modo === "portada" && (
        <EscenaFondo id="escena-portada" fijo atenuar={0.12} testId="portada-escena">
          {actores.map((a, i) => {
            const [x, y] = CAMINO_PORTADA[i] ?? [0, 0];
            return (
              <EnEscena key={i} x={x} y={y} className="portada-actor">
                <SpriteUnidad
                  unit={a.def}
                  unitId={a.id}
                  size={96}
                  proporcional
                  color="azul"
                  etiqueta={a.def.name}
                />
              </EnEscena>
            );
          })}
        </EscenaFondo>
      )}
      {modo === "procedural" && (
        <div className="portada-escena c-escenario" aria-hidden="true">
          <EscenaIso cols={9} filas={7} semilla={11} className="portada-diorama">
            {actores.map((a, i) => (
              <SpriteUnidad
                key={i}
                unit={a.def}
                unitId={a.id}
                size={128}
                resolucion={32}
                bando="compania"
                espejo={i % 2 === 1}
                etiqueta={a.def.name}
              />
            ))}
          </EscenaIso>
        </div>
      )}
      {!logoEnEscena && <div className="portada-logo portada-logo--libre">{logo}</div>}

      <nav
        className={`portada-menu portada-menu--${estado.vista}`}
        aria-label={tituloSubmenu ?? "Menú principal"}
        data-testid="portada-menu"
        data-vista={estado.vista}
      >
        {tituloSubmenu && (
          <p className="portada-menu-titulo" aria-hidden="true">
            {tituloSubmenu}
          </p>
        )}
        <ul className="portada-placas">
          {entradas.map((x, i) => {
            const sel = i === estado.sel;
            const continuar = x.accion === "continuar";
            return (
              <li
                key={`${estado.vista}-${x.accion}`}
                className="portada-placa-fila"
                data-testid={continuar && haySenda ? "portada-senda-guardada" : undefined}
              >
                <button
                  ref={(b) => {
                    botones.current[i] = b;
                  }}
                  type="button"
                  className={`portada-placa${sel ? " portada-placa--sel" : ""}`}
                  data-testid={x.testId}
                  data-sel={sel ? "si" : undefined}
                  aria-current={sel ? "true" : undefined}
                  aria-disabled={x.deshabilitada ? "true" : undefined}
                  tabIndex={sel ? 0 : -1}
                  title={continuar && haySenda ? `Continuar senda · ${franja}` : undefined}
                  onMouseEnter={() => setEstado((s) => seleccionar(s, i, haySenda))}
                  onClick={() => activar(i)}
                >
                  <span className="portada-placa-texto">{x.texto}</span>
                  {continuar && haySenda && (
                    <>
                      <span className="pd-sr"> · {franja}</span>
                      <SelloMuerte
                        permanente={run.muertePermanente}
                        compacto
                        testId="portada-sello-modo"
                      />
                    </>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <Popup
        titulo="Reto diario"
        abierto={ventana === "reto"}
        onCerrar={() => setVentana(null)}
        testId="portada-reto-ventana"
        ancho={560}
      >
        {p.reto}
      </Popup>
      <Popup
        titulo="En línea"
        abierto={ventana === "en-linea"}
        onCerrar={() => setVentana(null)}
        testId="portada-en-linea-ventana"
        ancho={620}
      >
        {p.enLinea ?? (
          <p data-testid="portada-en-linea-no-disponible">
            El juego en línea no está disponible: esta partida no tiene servidor de juego en línea
            configurado.
          </p>
        )}
      </Popup>
    </main>
  );
}

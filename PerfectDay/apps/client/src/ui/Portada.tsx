/**
 * EXP-CARTUCHO carril C (DEC-086, mockup pixel-A-isometrico/01-portada): portada y menú del juego. A la izquierda,
 * el logo pixelado «PerfectDay / La Senda» y el menú vertical de modos con icono; a la derecha, una escena
 * isométrica con los sprites de la primera compañía (DEC-087), la tarjeta «Continuar senda» con el sello del modo
 * (si hay una senda guardada) y las ventanas del reto diario y del juego en línea. Conserva todas las opciones y
 * los `data-testid` de la portada anterior.
 *
 * EXP-ARTE (DEC-089): la escena aprobada `escena-portada` cubre toda la pantalla (el menú queda sobre el follaje
 * oscuro de la izquierda, como se pidió al generarla) y la compañía sube por el camino hacia la ciudadela con sus
 * sprites; el logotipo es la PNG `logo-perfectday`. Sin assets, la escena isométrica procedural de respaldo.
 */
import { useMemo, type ReactNode } from "react";
import { effectiveConfig } from "@perfectday/senda";
import { browserStorage } from "../game/dailyChallenge";
import { sendaContext } from "../game/senda/context";
import { formatFranja } from "../game/senda/format";
import { loadRun } from "../game/senda/storage";
import { Icono } from "./base/Icono";
import { SelloMuerte, SpriteUnidad, Ventana } from "./cartucho";
import { EscenaIso } from "./cartucho/EscenaIso";
import { EnEscena, EscenaFondo, Objeto, useArte } from "./cartucho/Arte";

/** Puntos de apoyo sobre el camino de `escena-portada` (px de la imagen, 1600×900), de cerca a lejos. */
const CAMINO_PORTADA: readonly (readonly [number, number])[] = [
  [842, 808],
  [900, 712],
  [972, 628],
  [1046, 544],
];

interface OpcionMenu {
  readonly testId: string;
  readonly texto: string;
  readonly icono: string;
  readonly sello?: string;
  readonly onClick: () => void;
}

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
  /** Ventana del reto diario (RetoPortada). */
  readonly reto: ReactNode;
  /** Juego en línea: cuenta, lobby de F2 o aviso de error (null si no hay nada que enseñar). */
  readonly enLinea: ReactNode;
}

/** Senda guardada en curso (para «Continuar senda»), o null. */
function useSendaGuardada() {
  return useMemo(() => {
    const r = sendaContext();
    if (!r.ok) return { ctx: null, run: null };
    const g = loadRun(browserStorage(), r.ctx);
    const run = g.kind === "valido" && g.run.fase !== "fin" ? g.run : null;
    return { ctx: r.ctx, run };
  }, []);
}

export function Portada(p: PortadaProps) {
  const { ctx, run } = useSendaGuardada();
  // Escena: las unidades de la primera compañía de La Senda (si no hay configuración, ninguna).
  const actores = useMemo(() => {
    const c = ctx?.config.companias[0];
    if (!ctx || !c) return [];
    return c.units.slice(0, 4).flatMap((ref) => {
      const def = ctx.catalog.units[ref.unitId];
      return def ? [{ id: ref.unitId, def }] : [];
    });
  }, [ctx]);
  const enLineaVisible = p.enLinea !== null;
  const conEscena = useArte("escena-portada"); // DEC-089
  const menu: OpcionMenu[] = [
    {
      testId: "senda",
      texto: "La Senda",
      icono: "ui.combate.espada",
      sello: "Roguelite",
      onClick: p.onSenda,
    },
    {
      testId: "iniciar-practica",
      texto: "Práctica contra la IA",
      icono: "ui.senda.batalla",
      onClick: p.onPractica,
    },
    {
      testId: "iniciar-hotseat",
      texto: "Hot-seat (dos jugadores)",
      icono: "ui.recurso.compania",
      onClick: p.onHotseat,
    },
    {
      testId: "portada-reto",
      texto: "Reto diario",
      icono: "ui.tiempo.plazo",
      onClick: p.onReto,
    },
    {
      testId: "puzles",
      texto: "Puzles tácticos",
      icono: "ui.senda.encrucijada",
      onClick: p.onPuzles,
    },
    {
      testId: "tutorial",
      texto: "Tutorial jugable",
      icono: "ui.senda.ensenanza",
      onClick: p.onTutorial,
    },
    {
      testId: "enciclopedia",
      texto: "Enciclopedia",
      icono: "ui.reliquia.grimorio",
      onClick: p.onEnciclopedia,
    },
  ];
  return (
    <main className={`inicio portada${conEscena ? " portada--escena" : ""}`} data-testid="inicio">
      <div className="portada-izq">
        <div className="portada-logo" role="img" aria-label="PerfectDay · La Senda">
          <Objeto
            id="logo-perfectday"
            className="portada-logo-png"
            respaldo={
              <span className="portada-logo-titulo" aria-hidden="true">
                PerfectDay
              </span>
            }
          />
          <span className="portada-logo-cinta" aria-hidden="true">
            La Senda
          </span>
        </div>
        <p className="portada-lema">Remake táctico con línea de tiempo.</p>
        <nav className="portada-menu" aria-label="Modos de juego">
          {menu.map((o) => (
            <button
              key={o.testId}
              type="button"
              className="portada-opcion"
              data-testid={o.testId}
              onClick={o.onClick}
            >
              <span className="portada-opcion-icono" aria-hidden="true">
                <Icono id={o.icono} size={28} />
              </span>
              <span className="portada-opcion-texto">{o.texto}</span>
              {o.sello && <span className="portada-opcion-sello">{o.sello}</span>}
            </button>
          ))}
          {enLineaVisible && (
            <a className="portada-opcion portada-opcion--enlace" href="#portada-en-linea">
              <span className="portada-opcion-icono" aria-hidden="true">
                <Icono id="ui.senda.asalto" size={28} />
              </span>
              <span className="portada-opcion-texto">Partida en línea</span>
            </a>
          )}
        </nav>
      </div>
      {conEscena && (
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
      <div className="portada-der">
        <div className={`portada-escena c-escenario${conEscena ? " portada-escena--png" : ""}`}>
          {!conEscena && (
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
          )}
          {run && ctx && (
            <div className="portada-continuar" data-testid="portada-senda-guardada">
              <SelloMuerte permanente={run.muertePermanente} testId="portada-sello-modo" />
              <button
                type="button"
                className="c-boton portada-continuar-boton"
                data-testid="portada-continuar-senda"
                onClick={p.onContinuarSenda}
              >
                <Icono id="ui.senda.jefe" size={32} />
                <span>
                  Continuar senda · {formatFranja(effectiveConfig(ctx, run.ascension), run.reloj)}
                </span>
              </button>
            </div>
          )}
        </div>
        <div className="portada-ventanas">
          <Ventana titulo="Reto diario" className="portada-reto">
            {p.reto}
          </Ventana>
          {enLineaVisible && (
            <Ventana titulo="Partida en línea" id="portada-en-linea" className="portada-en-linea">
              {p.enLinea}
            </Ventana>
          )}
        </div>
      </div>
    </main>
  );
}

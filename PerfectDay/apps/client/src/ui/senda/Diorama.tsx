/**
 * Ola 4, P-13 (mockup D «selección», DEC-110 propuesta): diorama isométrico flotante con las minis de la compañía a
 * tamaño grande. Mismo suelo que el despliegue y el tablero (DEC-091: losetas y cortado de la región con
 * `SueloArteSvg`, obstáculos con su asset y sprites PNG a escala real); el lienzo del mundo se escala entero a su
 * caja, así que sprites y suelo se mueven juntos. Sin assets, la escena procedural de DEC-039 (`EscenaIso`).
 */
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import type { GameMap } from "@perfectday/content";
import {
  anclaObstaculo,
  escalaObstaculo,
  imagenObjeto,
  obstaculoDe,
  type Region,
} from "../../board/arteTablero";
import { isometrica, TESELA_ISO } from "../../board/projection";
import { EscenaIso } from "../cartucho/EscenaIso";
import { DIORAMA, puestosDiorama, TERRENO_DIORAMA } from "./dioramaPlan";
import { haySueloArte, SueloArteSvg } from "./sueloArteSvg";

export interface ActorDiorama {
  readonly key: string;
  /**
   * La mini, pintada por quien llama con el lado que le pasa el diorama (96 a escala real, 192 a doble escala); se
   * ancla por los pies a su puesto.
   */
  readonly nodo: (lado: number) => ReactNode;
}

const MAPA: Pick<GameMap, "width" | "height" | "terrain"> = {
  width: DIORAMA.cols,
  height: DIORAMA.filas,
  terrain: TERRENO_DIORAMA,
};

export function Diorama({
  actores,
  region = "marca",
  testId,
  className,
}: {
  readonly actores: readonly ActorDiorama[];
  readonly region?: Region;
  readonly testId?: string;
  readonly className?: string;
}) {
  const caja = useRef<HTMLDivElement>(null);
  const [escala, setEscala] = useState(1);
  const [fallo, setFallo] = useState(false);
  const { escala: factor, puestos } = puestosDiorama(actores.length);
  // Rombo de 128 px (DEC-091) con aire arriba para las minis a doble escala y un cortado corto que se funde abajo.
  const proj = isometrica({ cols: MAPA.width, rows: MAPA.height }, TESELA_ISO, {
    top: factor === 2 ? 130 : 60,
    relief: TESELA_ISO * 1.2,
  });
  // La mitad baja del cortado ya es casi negra: se deja fuera del encuadre para que el bloque salga más grande.
  const mundo = { w: proj.width, h: Math.round(proj.height - proj.relief * 0.45) };
  useLayoutEffect(() => {
    const c = caja.current;
    if (!c) return;
    const medir = () => {
      const s = Math.min(c.clientWidth / mundo.w, c.clientHeight / mundo.h);
      setEscala(s > 0 ? s : 1);
    };
    medir();
    if (typeof ResizeObserver === "undefined") return;
    const o = new ResizeObserver(medir);
    o.observe(c);
    return () => o.disconnect();
  }, [mundo.w, mundo.h]);
  const conArte = haySueloArte(region) && !fallo;
  if (!conArte) {
    return (
      <div className={["n4-diorama", className].filter(Boolean).join(" ")} data-testid={testId}>
        <EscenaIso cols={7} filas={7} cortado={36} semilla={31} className="n4-diorama-respaldo">
          <ul className="n4-diorama-fila">
            {actores.map((a) => (
              <li key={a.key}>{a.nodo(96)}</li>
            ))}
          </ul>
        </EscenaIso>
      </div>
    );
  }
  // Medio alto del rombo (rombo 2:1 de TESELA_ISO).
  const hh = TESELA_ISO / 4;
  const pies = Math.round(hh * 0.3);
  const centro = proj.cellToWorld([(MAPA.width - 1) / 2, (MAPA.height - 1) / 2]);
  const obstaculos = TERRENO_DIORAMA.flatMap((fila, y) =>
    fila.flatMap((t, x) => {
      const id = obstaculoDe(region, t);
      const im = id ? imagenObjeto(id) : undefined;
      if (!id || !im) return [];
      const c = proj.cellToWorld([x, y]);
      const k = escalaObstaculo(id) * (id.endsWith("-alto") ? 1.3 : 1); // el árbol, algo mayor: es decorado
      return [{ id, im, x, y, c, w: im.w * k, h: im.h * k, base: anclaObstaculo(id, hh) }];
    }),
  );
  return (
    <div
      ref={caja}
      className={["n4-diorama", className].filter(Boolean).join(" ")}
      data-testid={testId}
      data-arte="assets"
    >
      <div
        className="n4-diorama-mundo"
        style={{
          width: mundo.w,
          height: mundo.h,
          transform: `translate(-50%, -50%) scale(${escala})`,
        }}
      >
        <svg
          className="n4-diorama-suelo"
          width={proj.width}
          height={proj.height}
          viewBox={`0 0 ${proj.width} ${proj.height}`}
          aria-hidden="true"
        >
          <SueloArteSvg
            mapa={MAPA as GameMap}
            proj={proj}
            region={region}
            id="n4d"
            onFallo={() => setFallo(true)}
          />
        </svg>
        {obstaculos.map((o) => (
          <img
            key={`${o.x},${o.y}`}
            src={o.im.src}
            alt=""
            aria-hidden="true"
            draggable={false}
            className="c-pixel-img n4-diorama-obstaculo"
            data-objeto={o.id}
            width={Math.round(o.w)}
            height={Math.round(o.h)}
            style={{
              left: o.c.x - o.w / 2,
              top: o.c.y + o.base - o.h,
              zIndex: 100 + Math.round(o.c.y + o.base),
            }}
          />
        ))}
        {actores.map((a, i) => {
          const p = puestos[i];
          if (!p) return null;
          const x = centro.x + p.dx * proj.width;
          // Un rombo por delante del centro: la fila de minis queda en primer plano y deja ver el fondo del bloque.
          const y = centro.y + pies + (p.dy + 1.4) * hh;
          return (
            <div
              key={a.key}
              className="n4-diorama-actor"
              style={{ left: x, top: y, zIndex: 100 + Math.round(y) }}
            >
              {a.nodo(96 * factor)}
            </div>
          );
        })}
      </div>
    </div>
  );
}

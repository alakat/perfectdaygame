/**
 * EXP-CARTUCHO carril C (DEC-086 reglas 2 y 3, DEC-087): escena isométrica sencilla para las pantallas que no son
 * el tablero (portada, elegir compañía, victoria, ascenso y fin de la senda). Un bloque de césped en rombo, con
 * baldosas a cuadros y los bordes que caen en un cortado infinito hacia la oscuridad; unas piedras y flores
 * deterministas (por `semilla`) y, encima, los actores (sprites de la compañía) en fila sobre la diagonal ancha.
 * Todo es SVG con bordes duros (`crispEdges`): no hay arte de IA. `Lapida` es la tumba pixelada de los caídos.
 */
import type { CSSProperties, ReactNode } from "react";
import { Objeto } from "./Arte";

/** Paleta del terreno: césped claro/oscuro, borde, tierra del cortado y estratos. */
const TONOS = {
  pradera: ["#5aa13f", "#4c9136", "#7cc451", "#6b4426", "#4a2d1a"],
  ocaso: ["#6b8f3c", "#5d7f33", "#a7b24f", "#6d3f2b", "#46241b"],
  noche: ["#2f6a63", "#285c56", "#4f9a86", "#3a2e48", "#241c30"],
  piedra: ["#6f7488", "#62677a", "#9096ab", "#4b3a36", "#2e2324"],
} as const;

export type TonoEscena = keyof typeof TONOS;

export interface EscenaIsoProps {
  /** Baldosas a lo ancho (eje que baja a la derecha). Por defecto 8. */
  readonly cols?: number;
  /** Baldosas a lo hondo (eje que baja a la izquierda). Por defecto 8. */
  readonly filas?: number;
  readonly tono?: TonoEscena;
  /** Semilla de la decoración (piedras y flores): la misma escena siempre igual. */
  readonly semilla?: number;
  /** Alto del cortado en unidades del dibujo (la baldosa mide 32×16). */
  readonly cortado?: number;
  /** Sin piedras ni flores (fondo más tranquilo). */
  readonly liso?: boolean;
  /** Actores sobre el bloque: se colocan en fila sobre la diagonal ancha del rombo. */
  readonly children?: ReactNode;
  readonly className?: string;
  readonly style?: CSSProperties;
  readonly testId?: string;
}

const TW = 32;
const TH = 16;

/** Generador pseudoaleatorio pequeño y determinista (mulberry32). */
function azar(semilla: number): () => number {
  let a = semilla >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function EscenaIso({
  cols = 8,
  filas = 8,
  tono = "pradera",
  semilla = 7,
  cortado = 44,
  liso = false,
  children,
  className,
  style,
  testId,
}: EscenaIsoProps) {
  const [claro, oscuro, borde, tierra, estrato] = TONOS[tono];
  const x0 = (filas * TW) / 2;
  const ancho = ((cols + filas) * TW) / 2;
  const altoCara = ((cols + filas) * TH) / 2;
  const alto = altoCara + cortado;
  const p = (i: number, j: number): [number, number] => [
    x0 + ((i - j) * TW) / 2,
    ((i + j) * TH) / 2,
  ];
  const pts = (l: readonly [number, number][]) => l.map(([x, y]) => `${x},${y}`).join(" ");
  const izq = p(0, filas);
  const abajo = p(cols, filas);
  const der = p(cols, 0);
  const baldosas: ReactNode[] = [];
  for (let i = 0; i < cols; i++)
    for (let j = 0; j < filas; j++)
      baldosas.push(
        <polygon
          key={`${i}-${j}`}
          points={pts([p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)])}
          fill={(i + j) % 2 === 0 ? claro : oscuro}
        />,
      );
  // Estratos del cortado: franjas horizontales cada 8 unidades, más oscuras al bajar.
  const estratos: ReactNode[] = [];
  for (let y = 8; y < cortado; y += 8)
    estratos.push(
      <polyline
        key={y}
        points={pts([
          [izq[0], izq[1] + y],
          [abajo[0], abajo[1] + y],
          [der[0], der[1] + y],
        ])}
        fill="none"
        stroke={estrato}
        strokeWidth={2}
        opacity={0.7}
      />,
    );
  // Decoración determinista: piedras en el borde y flores sueltas, lejos de la diagonal donde van los actores.
  const deco: ReactNode[] = [];
  if (!liso) {
    const r = azar(semilla);
    const n = Math.max(3, Math.round((cols * filas) / 10));
    for (let k = 0; k < n; k++) {
      const i = r() * cols;
      const j = r() * filas;
      // Fuera de la franja central (|i - j| pequeño queda en el centro vertical, no estorba: lo que estorba es
      // la diagonal ancha i + j ≈ (cols + filas) / 2).
      if (Math.abs(i + j - (cols + filas) / 2) < Math.min(cols, filas) * 0.3) continue;
      const [x, y] = p(i, j);
      if (r() < 0.45) {
        const s = 4 + Math.round(r() * 4);
        deco.push(
          <g key={`p${k}`}>
            <rect x={x - s} y={y - s} width={s * 2} height={s} fill="#7b7f8f" />
            <rect x={x - s + 2} y={y - s - 3} width={s * 2 - 4} height={3} fill="#9da1b0" />
            <rect x={x - s} y={y - 1} width={s * 2} height={2} fill="#3d3f4c" />
          </g>,
        );
      } else {
        const c = ["#f4e4a1", "#f29bb5", "#ffffff", "#c9a3f5"][Math.floor(r() * 4)];
        deco.push(
          <g key={`f${k}`} fill={c}>
            <rect x={x - 3} y={y - 2} width={2} height={2} />
            <rect x={x + 1} y={y} width={2} height={2} />
            <rect x={x - 1} y={y + 2} width={2} height={2} />
          </g>,
        );
      }
    }
  }
  const gid = `c-escena-${tono}-${cols}-${filas}`;
  return (
    <div
      className={["c-escena", className].filter(Boolean).join(" ")}
      style={{ aspectRatio: `${ancho} / ${alto}`, ...style }}
      data-testid={testId}
    >
      <svg
        className="c-escena-terreno"
        viewBox={`0 0 ${ancho} ${alto}`}
        preserveAspectRatio="xMidYMid meet"
        shapeRendering="crispEdges"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={tierra} />
            <stop offset="0.55" stopColor={estrato} />
            <stop offset="1" stopColor="#080a16" stopOpacity="0" />
          </linearGradient>
        </defs>
        {/* Cortado infinito: las dos caras del bloque caen y se funden con el fondo. */}
        <polygon
          points={pts([izq, abajo, [abajo[0], abajo[1] + cortado], [izq[0], izq[1] + cortado]])}
          fill={`url(#${gid})`}
        />
        <polygon
          points={pts([abajo, der, [der[0], der[1] + cortado], [abajo[0], abajo[1] + cortado]])}
          fill={`url(#${gid})`}
          opacity={0.78}
        />
        {estratos}
        {baldosas}
        {/* Filo de césped sobre el cortado. */}
        <polyline points={pts([izq, abajo, der])} fill="none" stroke={borde} strokeWidth={3} />
        {deco}
      </svg>
      {children !== undefined && (
        <div
          className="c-escena-actores"
          style={{ height: `${(altoCara / alto) * 100}%` }}
          data-actores=""
        >
          {children}
        </div>
      )}
    </div>
  );
}

/**
 * Lápida de los caídos con muerte permanente. EXP-ARTE (DEC-089): la PNG aprobada `objeto-lapida` (con el casco
 * colgado), de `size` px de alto; si falta, la piedra gris con cruz procedural.
 */
export function Lapida({ size = 56, className }: { size?: number; className?: string }) {
  return (
    <Objeto
      id="objeto-lapida"
      alto={size}
      className={["c-lapida", className].filter(Boolean).join(" ")}
      respaldo={<LapidaProcedural size={size} className={className} />}
    />
  );
}

function LapidaProcedural({ size, className }: { size: number; className?: string | undefined }) {
  return (
    <svg
      className={["c-lapida", className].filter(Boolean).join(" ")}
      width={size}
      height={size}
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <rect x="4" y="3" width="8" height="11" fill="#8d92a3" />
      <rect x="5" y="2" width="6" height="1" fill="#8d92a3" />
      <rect x="4" y="3" width="1" height="11" fill="#b4b8c6" />
      <rect x="11" y="3" width="1" height="11" fill="#5d6172" />
      <rect x="7" y="5" width="2" height="6" fill="#4b4f5e" />
      <rect x="5.5" y="6.5" width="5" height="1.5" fill="#4b4f5e" />
      <rect x="2" y="14" width="12" height="1" fill="#2c5a2a" />
      <rect x="3" y="13" width="2" height="1" fill="#4c9136" />
      <rect x="11" y="13" width="2" height="1" fill="#4c9136" />
      <rect x="12" y="12" width="1" height="1" fill="#f4e4a1" />
    </svg>
  );
}

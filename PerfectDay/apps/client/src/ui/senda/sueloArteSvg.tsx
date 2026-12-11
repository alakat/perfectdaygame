/**
 * EXP-ARTE, carril T (DEC-086 regla 2, DEC-089): suelo del despliegue de La Senda con los assets aprobados, en SVG
 * (convive con las casillas-botón y la cámara del despliegue). Es el mismo diorama que el tablero Phaser
 * (`board/sueloArte.ts`): rombos de loseta de la región (a/b y espejo deterministas por casilla) y, bajo los bordes
 * delanteros, la tira del cortado repetida y cizallada al talud de cada borde, fundida hacia la oscuridad. Si una
 * imagen no carga, `onFallo` avisa para que quien llama vuelva al arte procedural (DEC-039).
 */
import type { GameMap } from "@perfectday/content";
import {
  claveRombo,
  cortadoDe,
  imagenObjeto,
  imagenRombo,
  losetaDe,
  type Region,
} from "../../board/arteTablero";
import type { Point, Projection } from "../../board/projection";

/** Color de fondo de la meseta por región (tapa las juntas de un píxel entre rombos). */
const FONDO: Readonly<Record<Region, string>> = {
  marca: "#6a9c35",
  paso: "#7c8590",
  ciudadela: "#3f414c",
};
/** Ancho de la tira del cortado (px de la textura, a escala 1). */
const ANCHO_TIRA = 192;
const INICIO_FUNDIDO = 0.62;
/** Talud del borde isométrico 2:1, en grados (atan 0,5). */
const TALUD = (Math.atan(0.5) * 180) / Math.PI;

const pts = (ps: readonly Point[]) => ps.map((p) => `${p.x},${p.y}`).join(" ");

/** ¿Están todas las imágenes del suelo de la región? (si no, el procedural). */
export function haySueloArte(region: Region): boolean {
  return (
    !!imagenRombo(`loseta-${region}-suelo-a`) &&
    !!imagenRombo(`loseta-${region}-suelo-b`) &&
    !!imagenObjeto(cortadoDe(region))
  );
}

export function SueloArteSvg({
  mapa,
  proj,
  region,
  id,
  onFallo,
}: {
  readonly mapa: GameMap;
  readonly proj: Projection;
  readonly region: Region;
  readonly id: string;
  readonly onFallo: (clave: string) => void;
}) {
  const a = imagenRombo(`loseta-${region}-suelo-a`);
  const b = imagenRombo(`loseta-${region}-suelo-b`);
  const tira = imagenObjeto(cortadoDe(region));
  if (!a || !b || !tira) return null;
  const R = proj.relief;
  const W = mapa.width;
  const H = mapa.height;
  const w0 = proj.cellPolygon([0, H - 1])[3] as Point;
  const [, e1, s1] = proj.cellPolygon([W - 1, H - 1]) as [Point, Point, Point];
  const hw = e1.x - s1.x;
  const hh = hw / 2;
  const n0 = proj.cellPolygon([0, 0])[0] as Point;
  const e0 = proj.cellPolygon([W - 1, 0])[1] as Point;
  const meseta = [n0, e0, { x: s1.x, y: s1.y }, w0];
  const largoIzq = W * hw;
  const largoDer = H * hw;
  /** Cara del cortado: polígono, patrón cizallado desde `p0` y máscara de fundido con la misma cizalla. */
  const cara = (lado: "izq" | "der", p0: Point, largo: number, talud: number, sombra: number) => {
    const fin = { x: p0.x + largo, y: p0.y + talud * largo };
    const poly = [p0, fin, { x: fin.x, y: fin.y + R }, { x: p0.x, y: p0.y + R }];
    const sesgo = `translate(${p0.x} ${p0.y}) skewY(${talud > 0 ? TALUD : -TALUD})`;
    return (
      <g key={lado}>
        <defs>
          <pattern
            id={`${id}-tira-${lado}`}
            patternUnits="userSpaceOnUse"
            width={ANCHO_TIRA}
            height={R + 2}
            patternTransform={`${sesgo} translate(${lado === "der" ? -ANCHO_TIRA / 3 : 0} 0)`}
          >
            <image
              href={tira.src}
              width={tira.w}
              height={tira.h}
              style={{ imageRendering: "pixelated" }}
              onError={() => onFallo(cortadoDe(region))}
            />
          </pattern>
          <linearGradient
            id={`${id}-fundido-${lado}`}
            gradientUnits="userSpaceOnUse"
            x1="0"
            y1={R * INICIO_FUNDIDO}
            x2="0"
            y2={R}
            gradientTransform={sesgo}
          >
            <stop offset="0" stopColor="#fff" />
            <stop offset="1" stopColor="#000" />
          </linearGradient>
          <mask id={`${id}-mascara-${lado}`} maskUnits="userSpaceOnUse">
            <polygon points={pts(poly)} fill={`url(#${id}-fundido-${lado})`} />
          </mask>
        </defs>
        <g mask={`url(#${id}-mascara-${lado})`}>
          <polygon points={pts(poly)} fill={`url(#${id}-tira-${lado})`} />
          {sombra > 0 && <polygon points={pts(poly)} fill={`rgba(4, 6, 14, ${sombra})`} />}
        </g>
      </g>
    );
  };
  return (
    <g className="cdp-suelo-arte" aria-hidden="true" data-region={region}>
      {R > 0 && cara("izq", w0, largoIzq, 0.5, 0)}
      {R > 0 && cara("der", s1, largoDer, -0.5, 0.32)}
      <polygon points={pts(meseta)} fill={FONDO[region]} />
      {mapa.terrain.flatMap((fila, y) =>
        fila.map((_, x) => {
          const l = losetaDe(region, x, y);
          const img = l.assetId.endsWith("-b") ? b : a;
          const c = proj.cellToWorld([x, y]);
          return (
            <image
              key={`${x},${y}`}
              href={img.src}
              x={-hw}
              y={-hh}
              width={hw * 2}
              height={hh * 2}
              transform={`translate(${c.x} ${c.y})${l.espejo ? " scale(-1 1)" : ""}`}
              style={{ imageRendering: "pixelated" }}
              onError={() => onFallo(claveRombo(l.assetId))}
            />
          );
        }),
      )}
      <polyline
        points={pts([w0, n0, e0])}
        fill="none"
        stroke="rgba(235, 240, 200, 0.35)"
        strokeWidth={2}
      />
    </g>
  );
}

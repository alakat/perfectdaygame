/**
 * EXP-CARTUCHO, carril B (DEC-086): piezas isométricas en SVG para las pantallas de La Senda fuera del combate
 * (mapa, despliegue, descanso). Mismo lenguaje que el diorama de `board/iso.ts` (bloque flotante, bisel, cortado
 * infinito que cae hacia la oscuridad), pero en SVG para que conviva con React, el foco y los data-testid. Solo
 * presentación: ninguna regla sale de aquí.
 */
import type { ReactNode } from "react";

/** Pseudoaleatorio estable (mismo que `board/iso.ts`, copiado para no cargar Phaser en estas pantallas). */
export const ruido = (x: number, y: number, k: number) => {
  const s = Math.sin(x * 12.9898 + y * 78.233 + k * 37.719) * 43758.5453;
  return s - Math.floor(s);
};

/** Aclara (f > 0) u oscurece (f < 0) un color 0xRRGGBB. */
export function tono(c: number, f: number): number {
  const ch = (s: number) => {
    const v = (c >> s) & 0xff;
    const w = f >= 0 ? v + (255 - v) * f : v * (1 + f);
    return Math.max(0, Math.min(255, Math.round(w))) << s;
  };
  return ch(16) | ch(8) | ch(0);
}

export interface P {
  readonly x: number;
  readonly y: number;
}

export const hex = (c: number) => `#${c.toString(16).padStart(6, "0")}`;

/** Puntos de un polígono para el atributo `points`. */
export const pts = (ps: readonly P[]) =>
  ps.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");

/** Rombo de semiejes `hw`×`hh` centrado en `c`: norte, este, sur, oeste. */
export const rombo = (c: P, hw: number, hh: number): [P, P, P, P] => [
  { x: c.x, y: c.y - hh },
  { x: c.x + hw, y: c.y },
  { x: c.x, y: c.y + hh },
  { x: c.x - hw, y: c.y },
];

/** Degradados que usan los cortados (una vez por SVG). `id` distingue varios SVG en la misma página. */
export function DefsIso({ id }: { readonly id: string }) {
  return (
    <defs>
      <linearGradient id={`${id}-cortado-izq`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={hex(tono(0x8a5a34, -0.12))} />
        <stop offset="0.45" stopColor={hex(tono(0x8a5a34, -0.45))} stopOpacity="0.85" />
        <stop offset="1" stopColor="#0a0b16" stopOpacity="0" />
      </linearGradient>
      <linearGradient id={`${id}-cortado-der`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={hex(tono(0x8a5a34, -0.42))} />
        <stop offset="0.45" stopColor={hex(tono(0x8a5a34, -0.66))} stopOpacity="0.85" />
        <stop offset="1" stopColor="#0a0b16" stopOpacity="0" />
      </linearGradient>
    </defs>
  );
}

/**
 * Cara de cortado bajo el borde a→b (en caída de `h` px) con tiras de largo irregular, labio de hierba y grietas.
 * `k` siembra el ruido.
 */
export function Cortado({
  a,
  b,
  h,
  lado,
  k,
  id,
  hierba = 0x4f8a32,
}: {
  readonly a: P;
  readonly b: P;
  readonly h: number;
  readonly lado: "izq" | "der";
  readonly k: number;
  readonly id: string;
  readonly hierba?: number;
}) {
  const N = 3;
  const tiras: ReactNode[] = [];
  for (let i = 0; i < N; i++) {
    const t0 = i / N;
    const t1 = (i + 1) / N;
    const p0 = { x: a.x + (b.x - a.x) * t0, y: a.y + (b.y - a.y) * t0 };
    const p1 = { x: a.x + (b.x - a.x) * t1, y: a.y + (b.y - a.y) * t1 };
    const largo = h * (0.55 + 0.45 * ruido(k, i, 13));
    tiras.push(
      <polygon
        key={i}
        points={pts([p0, p1, { x: p1.x, y: p1.y + largo }, { x: p0.x, y: p0.y + largo }])}
        fill={`url(#${id}-cortado-${lado})`}
      />,
    );
  }
  const labio = Math.max(3, h * 0.07);
  return (
    <g className="cs-cortado">
      {tiras}
      <polygon
        points={pts([a, b, { x: b.x, y: b.y + labio }, { x: a.x, y: a.y + labio }])}
        fill={hex(tono(hierba, lado === "izq" ? -0.1 : -0.4))}
      />
      <line
        x1={a.x}
        y1={a.y + h * 0.22}
        x2={b.x}
        y2={b.y + h * 0.22}
        stroke={hex(tono(0x8a5a34, -0.7))}
        strokeWidth={1.5}
        opacity={0.7}
      />
    </g>
  );
}

/** Cara de arriba de una casilla de terreno con bisel claro arriba-izquierda y sombra abajo-derecha. */
export function Losa({
  c,
  hw,
  hh,
  color,
  k,
  className,
  detalle = true,
}: {
  readonly c: P;
  readonly hw: number;
  readonly hh: number;
  readonly color: number;
  readonly k: number;
  readonly className?: string;
  readonly detalle?: boolean;
}) {
  const [n, e, s, w] = rombo(c, hw, hh);
  const motas: ReactNode[] = [];
  if (detalle)
    for (let i = 0; i < 4; i++) {
      const dx = (ruido(k, i, 1) - 0.5) * 2;
      const dy = (ruido(k, i, 2) - 0.5) * 2;
      if (Math.abs(dx) + Math.abs(dy) > 0.75) continue;
      motas.push(
        <rect
          key={i}
          x={c.x + dx * hw}
          y={c.y + dy * hh}
          width={2}
          height={2.5}
          fill={hex(tono(color, ruido(k, i, 3) > 0.5 ? 0.2 : -0.22))}
        />,
      );
    }
  return (
    <g className={className}>
      <polygon points={pts([n, e, s, w])} fill={hex(color)} />
      {motas}
      <polyline
        points={pts([w, n, e])}
        fill="none"
        stroke={hex(tono(color, 0.22))}
        strokeWidth={1.2}
        opacity={0.8}
      />
      <polyline
        points={pts([e, s, w])}
        fill="none"
        stroke={hex(tono(color, -0.35))}
        strokeWidth={1.2}
        opacity={0.8}
      />
    </g>
  );
}

/** Bloque isométrico (pedestal, cofre, tocón): tapa + cara izquierda + cara derecha. */
export function Bloque({
  c,
  hw,
  hh,
  alto,
  color,
  className,
}: {
  readonly c: P;
  readonly hw: number;
  readonly hh: number;
  readonly alto: number;
  readonly color: number;
  readonly className?: string;
}) {
  const [n, e, s, w] = rombo({ x: c.x, y: c.y - alto }, hw, hh);
  const abajo = (p: P) => ({ x: p.x, y: p.y + alto });
  return (
    <g className={className}>
      <polygon points={pts([w, s, abajo(s), abajo(w)])} fill={hex(tono(color, -0.25))} />
      <polygon points={pts([s, e, abajo(e), abajo(s)])} fill={hex(tono(color, -0.5))} />
      <polygon points={pts([n, e, s, w])} fill={hex(color)} />
      <polyline
        points={pts([w, n, e])}
        fill="none"
        stroke={hex(tono(color, 0.3))}
        strokeWidth={1.5}
      />
    </g>
  );
}

/** Árbol pixelado con el pie en `c` (mismo dibujo que `board/iso.ts`, en SVG). `apagado` < 0 lo oscurece. */
export function Arbol({
  c,
  hw,
  k,
  apagado = 0,
}: {
  c: P;
  hw: number;
  k: number;
  apagado?: number;
}) {
  const t = (x: number) => hex(tono(x, apagado));
  const H = hw * (1.15 + ruido(k, 1, 1) * 0.25);
  const R = hw * 0.46;
  const tw = Math.max(3, hw * 0.13);
  const cy = c.y - H + R;
  return (
    <g className="cs-arbol" aria-hidden="true">
      <ellipse cx={c.x} cy={c.y} rx={hw * 0.5} ry={hw * 0.22} fill="#000" opacity={0.28} />
      <rect x={c.x - tw / 2} y={c.y - H * 0.42} width={tw} height={H * 0.42} fill={t(0x6b4a2b)} />
      <circle cx={c.x} cy={cy + R * 0.18} r={R} fill={t(0x23521f)} />
      <circle cx={c.x - R * 0.55} cy={cy + R * 0.42} r={R * 0.62} fill={t(0x23521f)} />
      <circle cx={c.x + R * 0.58} cy={cy + R * 0.4} r={R * 0.6} fill={t(0x23521f)} />
      <circle cx={c.x - R * 0.12} cy={cy} r={R * 0.82} fill={t(0x2f6b2a)} />
      <circle cx={c.x - R * 0.3} cy={cy - R * 0.22} r={R * 0.46} fill={t(0x3f8a36)} />
    </g>
  );
}

/** Rocas con cara iluminada y cara en sombra, pie en `c`. */
export function Rocas({
  c,
  hw,
  k,
  apagado = 0,
}: {
  c: P;
  hw: number;
  k: number;
  apagado?: number;
}) {
  const t = (x: number) => hex(tono(x, apagado));
  const pena = (cx: number, cy: number, s: number, key: number) => {
    const p = (dx: number, dy: number) => ({ x: cx + dx * s, y: cy + dy * s });
    return (
      <g key={key}>
        <polygon
          points={pts([p(-1, 0), p(-0.55, -1.05), p(0.05, -0.95), p(0.1, 0.35), p(-0.6, 0.4)])}
          fill={t(0x8f8a80)}
        />
        <polygon
          points={pts([p(0.05, -0.95), p(0.9, -0.5), p(1, 0.15), p(0.1, 0.35)])}
          fill={t(0x5f5a52)}
        />
        <polygon
          points={pts([p(-0.55, -1.05), p(0.05, -1.25), p(0.6, -0.85), p(0.05, -0.95)])}
          fill={t(0xbab5ab)}
        />
      </g>
    );
  };
  const s = hw * 0.32;
  return (
    <g className="cs-rocas" aria-hidden="true">
      <ellipse
        cx={c.x}
        cy={c.y + hw * 0.05}
        rx={hw * 0.52}
        ry={hw * 0.2}
        fill="#000"
        opacity={0.25}
      />
      {pena(c.x - hw * 0.22, c.y, s * (0.9 + ruido(k, 2, 2) * 0.25), 0)}
      {pena(c.x + hw * 0.25, c.y + hw * 0.08, s * 0.75, 1)}
    </g>
  );
}

/**
 * Terreno isométrico de casillas sueltas (`celdas`, centros en coordenadas de mundo de una rejilla isométrica de
 * semiejes `hw`×`hh`): losas y, bajo cada borde delantero sin vecina, el cortado infinito. Las casillas vecinas
 * se buscan por su centro (`clave`).
 */
export function Meseta({
  celdas,
  hw,
  hh,
  caida,
  id,
  color,
  hierba,
}: {
  readonly celdas: readonly { readonly c: P; readonly k: number; readonly color?: number }[];
  readonly hw: number;
  readonly hh: number;
  readonly caida: number;
  readonly id: string;
  readonly color: number;
  readonly hierba?: number;
}) {
  const clave = (p: P) => `${Math.round(p.x)},${Math.round(p.y)}`;
  const hay = new Set(celdas.map((x) => clave(x.c)));
  const orden = [...celdas].sort((a, b) => a.c.y - b.c.y || a.c.x - b.c.x);
  return (
    <g className="cs-meseta" aria-hidden="true">
      {orden.map(({ c, k }) => {
        const [, e, s, w] = rombo(c, hw, hh);
        const izq = !hay.has(clave({ x: c.x - hw, y: c.y + hh }));
        const der = !hay.has(clave({ x: c.x + hw, y: c.y + hh }));
        return (
          <g key={`c-${clave(c)}`}>
            {izq && (
              <Cortado a={w} b={s} h={caida} lado="izq" k={k} id={id} hierba={hierba ?? color} />
            )}
            {der && (
              <Cortado
                a={s}
                b={e}
                h={caida}
                lado="der"
                k={k + 50}
                id={id}
                hierba={hierba ?? color}
              />
            )}
          </g>
        );
      })}
      {orden.map(({ c, k, color: propio }) => (
        <Losa key={`l-${clave(c)}`} c={c} hw={hw} hh={hh} color={propio ?? color} k={k} />
      ))}
    </g>
  );
}

/** Centros de una rejilla isométrica escalonada que cubren el rectángulo [x0,x1]×[y0,y1]. */
export function rejilla(x0: number, y0: number, x1: number, y1: number, hw: number, hh: number) {
  const out: { c: P; i: number; j: number }[] = [];
  const filas = Math.ceil((y1 - y0) / hh) + 1;
  for (let j = 0; j <= filas; j++) {
    const y = y0 + j * hh;
    const off = j % 2 === 0 ? 0 : hw;
    for (let i = 0; x0 + off + i * 2 * hw <= x1; i++)
      out.push({ c: { x: x0 + off + i * 2 * hw, y }, i, j });
  }
  return out;
}

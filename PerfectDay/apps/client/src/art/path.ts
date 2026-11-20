/**
 * Aproximación a polígonos de la primitiva `path` de la biblioteca de arte (DEC-076), para quien no
 * pinta SVG (Phaser). Admite solo los comandos absolutos `M`, `L`, `H`, `V`, `Z`, `C` y `Q`; cada curva
 * se parte en `PATH_SEGMENTOS` segmentos. Un comando distinto es un error como valor: lo detecta el test
 * que recorre la biblioteca, no la ejecución. Función pura.
 */

export const PATH_COMANDOS = ["M", "L", "H", "V", "Z", "C", "Q"] as const;
export const PATH_SEGMENTOS = 8;

export type Punto = readonly [number, number];

export type PathPlano =
  | { readonly ok: true; readonly polys: readonly (readonly Punto[])[] }
  | {
      readonly ok: false;
      readonly code: "COMANDO_NO_ADMITIDO" | "TRAZADO_INVALIDO";
      readonly at: string;
    };

const TOKEN = /([A-Za-z])|([-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?)/g;
const ARGS: Readonly<Record<string, number>> = { M: 2, L: 2, H: 1, V: 1, Z: 0, C: 6, Q: 4 };

/** Parte `d` en subtrazados cerrados (uno por `M`), con las curvas aproximadas. */
export function flattenPath(d: string, segmentos = PATH_SEGMENTOS): PathPlano {
  const tokens: (string | number)[] = [];
  let fin = 0;
  for (const m of d.matchAll(TOKEN)) {
    const hueco = d.slice(fin, m.index);
    if (!/^[\s,]*$/.test(hueco)) return { ok: false, code: "TRAZADO_INVALIDO", at: hueco };
    tokens.push(m[1] ?? Number(m[2]));
    fin = m.index + m[0].length;
  }
  if (!/^[\s,]*$/.test(d.slice(fin)))
    return { ok: false, code: "TRAZADO_INVALIDO", at: d.slice(fin) };

  const polys: Punto[][] = [];
  let actual: Punto[] = [];
  let x = 0;
  let y = 0;
  let inicio: Punto = [0, 0];
  let cmd = "";
  let i = 0;
  const cerrar = () => {
    if (actual.length >= 3) polys.push(actual);
    actual = [];
  };
  while (i < tokens.length) {
    const t = tokens[i];
    if (typeof t === "string") {
      if (!(PATH_COMANDOS as readonly string[]).includes(t))
        return { ok: false, code: "COMANDO_NO_ADMITIDO", at: t };
      cmd = t;
      i += 1;
      if (cmd === "Z") {
        x = inicio[0];
        y = inicio[1];
        cerrar();
        continue;
      }
    } else if (cmd === "" || cmd === "Z") {
      return { ok: false, code: "TRAZADO_INVALIDO", at: String(t) };
    }
    const n = ARGS[cmd] ?? 0;
    const a = tokens.slice(i, i + n);
    if (a.length < n || a.some((v) => typeof v !== "number"))
      return { ok: false, code: "TRAZADO_INVALIDO", at: cmd };
    const v = a as number[];
    i += n;
    switch (cmd) {
      case "M":
        cerrar();
        x = v[0] ?? 0;
        y = v[1] ?? 0;
        inicio = [x, y];
        actual.push(inicio);
        cmd = "L"; // pares de más tras M son líneas (sintaxis SVG)
        break;
      case "L":
        x = v[0] ?? 0;
        y = v[1] ?? 0;
        actual.push([x, y]);
        break;
      case "H":
        x = v[0] ?? 0;
        actual.push([x, y]);
        break;
      case "V":
        y = v[0] ?? 0;
        actual.push([x, y]);
        break;
      case "C": {
        const [x1 = 0, y1 = 0, x2 = 0, y2 = 0, x3 = 0, y3 = 0] = v;
        for (let k = 1; k <= segmentos; k++) {
          const s = k / segmentos;
          const u = 1 - s;
          actual.push([
            u * u * u * x + 3 * u * u * s * x1 + 3 * u * s * s * x2 + s * s * s * x3,
            u * u * u * y + 3 * u * u * s * y1 + 3 * u * s * s * y2 + s * s * s * y3,
          ]);
        }
        x = x3;
        y = y3;
        break;
      }
      case "Q": {
        const [x1 = 0, y1 = 0, x2 = 0, y2 = 0] = v;
        for (let k = 1; k <= segmentos; k++) {
          const s = k / segmentos;
          const u = 1 - s;
          actual.push([
            u * u * x + 2 * u * s * x1 + s * s * x2,
            u * u * y + 2 * u * s * y1 + s * s * y2,
          ]);
        }
        x = x2;
        y = y2;
        break;
      }
    }
  }
  cerrar();
  return { ok: true, polys };
}

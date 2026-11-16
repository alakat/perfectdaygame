/**
 * Lector de ficheros .properties de Java (subconjunto usado por PerfectDay_MinisDatabase):
 * comentarios # y !, separadores = : o espacio, continuaciones con \ y escapes \uXXXX.
 */

export class MigrationError extends Error {
  constructor(
    readonly file: string,
    readonly reason: string,
  ) {
    super(`${file}: ${reason}`);
    this.name = "MigrationError";
  }
}

export type Props = ReadonlyMap<string, string>;

function unescape(s: string): string {
  return s.replace(/\\(u[0-9a-fA-F]{4}|.)/g, (_m, g: string) => {
    if (g.startsWith("u") && g.length === 5) return String.fromCharCode(parseInt(g.slice(1), 16));
    if (g === "t") return "\t";
    if (g === "n") return "\n";
    return g;
  });
}

export function parseProperties(text: string, file: string): Props {
  const out = new Map<string, string>();
  const rawLines = text.split(/\r?\n/);
  const lines: { text: string; n: number }[] = [];
  for (let i = 0; i < rawLines.length; i++) {
    let line = (rawLines[i] ?? "").replace(/^\s+/, "");
    const n = i + 1;
    if (line === "" || line.startsWith("#") || line.startsWith("!")) continue;
    while (/(^|[^\\])(\\\\)*\\$/.test(line) && i + 1 < rawLines.length) {
      line = line.slice(0, -1) + (rawLines[++i] ?? "").replace(/^\s+/, "");
    }
    lines.push({ text: line, n });
  }
  for (const { text: line, n } of lines) {
    const m = /^((?:\\.|[^=:\s\\])+)\s*(?:[=:]\s*|\s+)?(.*)$/.exec(line);
    if (!m?.[1]) throw new MigrationError(file, `línea ${n} ilegible: "${line}"`);
    const key = unescape(m[1]);
    if (out.has(key)) throw new MigrationError(file, `clave duplicada "${key}" en la línea ${n}`);
    out.set(key, unescape((m[2] ?? "").trim()));
  }
  return out;
}

/** Acceso tipado con errores que identifican el fichero (HU-015: nunca un catálogo parcial). */
export class PropReader {
  constructor(
    readonly props: Props,
    readonly file: string,
  ) {}

  str(key: string): string {
    const v = this.props.get(key);
    if (v === undefined || v === "")
      throw new MigrationError(this.file, `falta la clave "${key}" o está vacía`);
    return v;
  }

  opt(key: string): string | undefined {
    const v = this.props.get(key);
    return v === undefined || v === "" ? undefined : v;
  }

  int(key: string): number {
    const v = this.str(key);
    if (!/^-?\d+$/.test(v))
      throw new MigrationError(this.file, `"${key}" debe ser un entero y vale "${v}"`);
    return Number(v);
  }

  num(key: string): number {
    const v = this.str(key);
    if (!/^-?\d+(\.\d+)?$/.test(v))
      throw new MigrationError(this.file, `"${key}" debe ser un número y vale "${v}"`);
    return Number(v);
  }

  bool(key: string): boolean {
    const v = this.str(key).toLowerCase();
    if (v !== "true" && v !== "false") {
      throw new MigrationError(this.file, `"${key}" debe ser True/False y vale "${v}"`);
    }
    return v === "true";
  }
}

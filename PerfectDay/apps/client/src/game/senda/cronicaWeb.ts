/**
 * Ola 4, P-12 (DEC-111 propuesta): la crónica de una senda terminada (`sendaChronicle` del núcleo) viaja en el
 * fragmento del enlace `/cronica#v1.<datos>`, sin servidor ni cuenta: el fragmento no se envía al servidor y la página
 * lo lee en el navegador. Formato: la crónica en tuplas (JSON compacto), comprimida con deflate-raw y en base64url.
 * La senda no se re-simula: las batallas las juega una persona y no caben en un enlace; se guarda lo ya resumido.
 * Decodificar nunca lanza: un enlace dañado da un error con su causa para enseñar un aviso amable.
 */
import type { CronicaSenda, HechoCronica, ParadaCronica, UnidadCronica } from "@perfectday/senda";

/** Longitud máxima de un enlace de crónica que se considera razonable (cabe en cualquier red social o chat). */
export const MAX_ENLACE = 4096;
/** Ruta de la web de la crónica dentro del cliente. */
export const RUTA_CRONICA = "/cronica";

const VERSION = "v1";
const TIPOS = ["batalla", "elite", "jefe", "encrucijada", "campamento", "mercado"] as const;
const FRANJAS = ["alba", "dia", "ocaso", "noche"] as const;
const LUCES = ["dia", "crepusculo", "noche"] as const;
const MOTIVOS = ["victoria", "derrota", "empate", "atascada"] as const;
const RESULTADOS = ["victoria", "derrota", "abandono"] as const;

export type ErrorCronica = "vacia" | "formato" | "version";
export type LecturaEnlace =
  | { readonly ok: true; readonly cronica: CronicaSenda }
  | { readonly ok: false; readonly error: ErrorCronica };

/* ---- Tuplas ---- */

type Cable = readonly unknown[];

function hechoACable(h: HechoCronica, u: (k: string) => number): Cable {
  switch (h.k) {
    case "batalla":
      return [
        "b",
        h.rival,
        h.ganada ? 1 : 0,
        MOTIVOS.indexOf(h.motivo),
        LUCES.indexOf(h.luz),
        h.asaltos,
        h.unidad === null ? -1 : u(h.unidad),
        h.participantes.map(u),
      ];
    case "compra":
      return ["c", h.texto, h.precio];
    case "botin":
      return ["p", h.texto];
    case "opcion":
      return ["o", h.encuentro, h.texto];
    case "malEncuentro":
      return ["m", h.texto, h.origen === "marcha" ? 0 : 1];
    case "campamento":
      return ["k", h.texto];
    case "descanso":
      return ["z", h.texto];
    case "ascenso":
      return ["a", u(h.unidad), h.rango];
    case "caida":
      return ["f", u(h.unidad)];
    case "muerte":
      return ["x", u(h.unidad)];
    case "cicatriz":
      return ["s", u(h.unidad)];
    case "reliquia":
      return ["r", h.texto];
    case "recluta":
      return ["n", u(h.unidad)];
    case "ensenanza":
      return ["e", u(h.unidad), h.texto];
    case "dia":
      return ["d", h.dia, h.perfecto ? 1 : 0];
  }
}

function aCable(c: CronicaSenda): Cable {
  const indice = new Map(c.unidades.map((x, i) => [x.key, i]));
  const u = (k: string) => indice.get(k) ?? -1;
  return [
    c.compania.id,
    c.compania.nombre,
    c.seed,
    c.dia ?? "",
    c.ascension,
    c.muertePermanente ? 1 : 0,
    RESULTADOS.indexOf(c.resultado),
    c.puntos,
    c.multiplicador,
    c.puntuacion.map((l) => [l.concepto, l.cantidad, l.puntos]),
    c.diasPerfectos,
    c.diasCerrados,
    [c.fin.dia, FRANJAS.indexOf(c.fin.franja)],
    c.unidades.map((x) => [x.key, x.nombre, x.unitId, x.rango, x.viva ? 1 : 0, x.masValiosa]),
    c.paradas.map((p) => [
      TIPOS.indexOf(p.tipo),
      p.acto,
      p.etapa,
      p.dia,
      FRANJAS.indexOf(p.franja),
      p.provisiones,
      p.hechos.map((h) => hechoACable(h, u)),
    ]),
  ];
}

/** Lectura estricta: cualquier forma inesperada lanza `Malo` y se convierte en el error «formato». */
class Malo extends Error {}
const arr = (x: unknown): readonly unknown[] => {
  if (!Array.isArray(x)) throw new Malo();
  return x;
};
const num = (x: unknown): number => {
  if (typeof x !== "number" || !Number.isFinite(x)) throw new Malo();
  return x;
};
const ent = (x: unknown): number => {
  const n = num(x);
  if (!Number.isInteger(n)) throw new Malo();
  return n;
};
const txt = (x: unknown): string => {
  if (typeof x !== "string") throw new Malo();
  return x;
};
const de = <T>(lista: readonly T[], x: unknown): T => {
  const v = lista[ent(x)];
  if (v === undefined) throw new Malo();
  return v;
};

function deCable(x: unknown): CronicaSenda {
  const a = arr(x);
  if (a.length !== 15) throw new Malo();
  const unidades: UnidadCronica[] = arr(a[13]).map((y) => {
    const t = arr(y);
    return {
      key: txt(t[0]),
      nombre: txt(t[1]),
      unitId: txt(t[2]),
      rango: ent(t[3]),
      viva: ent(t[4]) === 1,
      masValiosa: ent(t[5]),
    };
  });
  const u = (i: unknown): string => de(unidades, i).key;
  const hecho = (y: unknown): HechoCronica => {
    const t = arr(y);
    switch (txt(t[0])) {
      case "b": {
        const mvp = ent(t[6]);
        return {
          k: "batalla",
          rival: txt(t[1]),
          ganada: ent(t[2]) === 1,
          motivo: de(MOTIVOS, t[3]),
          luz: de(LUCES, t[4]),
          asaltos: ent(t[5]),
          unidad: mvp === -1 ? null : u(mvp),
          participantes: arr(t[7]).map(u),
        };
      }
      case "c":
        return { k: "compra", texto: txt(t[1]), precio: num(t[2]) };
      case "p":
        return { k: "botin", texto: txt(t[1]) };
      case "o":
        return { k: "opcion", encuentro: txt(t[1]), texto: txt(t[2]) };
      case "m":
        return {
          k: "malEncuentro",
          texto: txt(t[1]),
          origen: ent(t[2]) === 0 ? "marcha" : "acampada",
        };
      case "k":
        return { k: "campamento", texto: txt(t[1]) };
      case "z":
        return { k: "descanso", texto: txt(t[1]) };
      case "a":
        return { k: "ascenso", unidad: u(t[1]), rango: ent(t[2]) };
      case "f":
        return { k: "caida", unidad: u(t[1]) };
      case "x":
        return { k: "muerte", unidad: u(t[1]) };
      case "s":
        return { k: "cicatriz", unidad: u(t[1]) };
      case "r":
        return { k: "reliquia", texto: txt(t[1]) };
      case "n":
        return { k: "recluta", unidad: u(t[1]) };
      case "e":
        return { k: "ensenanza", unidad: u(t[1]), texto: txt(t[2]) };
      case "d":
        return { k: "dia", dia: ent(t[1]), perfecto: ent(t[2]) === 1 };
      default:
        throw new Malo();
    }
  };
  const paradas: ParadaCronica[] = arr(a[14]).map((y) => {
    const t = arr(y);
    return {
      tipo: de(TIPOS, t[0]),
      acto: txt(t[1]),
      etapa: ent(t[2]),
      dia: ent(t[3]),
      franja: de(FRANJAS, t[4]),
      provisiones: num(t[5]),
      hechos: arr(t[6]).map(hecho),
    };
  });
  const fin = arr(a[12]);
  const dia = txt(a[3]);
  return {
    version: 1,
    compania: { id: txt(a[0]), nombre: txt(a[1]) },
    seed: ent(a[2]),
    dia: dia === "" ? null : dia,
    ascension: ent(a[4]),
    muertePermanente: ent(a[5]) === 1,
    resultado: de(RESULTADOS, a[6]),
    puntos: num(a[7]),
    multiplicador: num(a[8]),
    puntuacion: arr(a[9]).map((y) => {
      const t = arr(y);
      return { concepto: txt(t[0]), cantidad: num(t[1]), puntos: num(t[2]) };
    }),
    diasPerfectos: ent(a[10]),
    diasCerrados: ent(a[11]),
    fin: { dia: ent(fin[0]), franja: de(FRANJAS, fin[1]) },
    unidades,
    paradas,
  };
}

/* ---- Compresión y base64url ---- */

async function transformar(datos: Uint8Array, flujo: CompressionStream | DecompressionStream) {
  const salida = new Blob([datos as BlobPart]).stream().pipeThrough(flujo);
  return new Uint8Array(await new Response(salida).arrayBuffer());
}

function aBase64Url(b: Uint8Array): string {
  let s = "";
  for (const x of b) s += String.fromCharCode(x);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function deBase64Url(s: string): Uint8Array {
  if (!/^[A-Za-z0-9_-]+$/.test(s)) throw new Malo();
  const b = atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4));
  return Uint8Array.from(b, (c) => c.charCodeAt(0));
}

/** Fragmento `v1.<datos>` de la crónica. */
export async function codificarCronica(c: CronicaSenda): Promise<string> {
  const json = new TextEncoder().encode(JSON.stringify(aCable(c)));
  return `${VERSION}.${aBase64Url(await transformar(json, new CompressionStream("deflate-raw")))}`;
}

/** Lee un fragmento (con o sin `#`). Nunca lanza. */
export async function decodificarCronica(fragmento: string): Promise<LecturaEnlace> {
  const f = fragmentoDeEnlace(fragmento);
  if (f === "") return { ok: false, error: "vacia" };
  const m = /^v(\d+)\.(.*)$/s.exec(f);
  if (!m) return { ok: false, error: "formato" };
  if (`v${m[1]}` !== VERSION) return { ok: false, error: "version" };
  try {
    const bytes = await transformar(
      deBase64Url(m[2] ?? ""),
      new DecompressionStream("deflate-raw"),
    );
    return {
      ok: true,
      cronica: deCable(JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes))),
    };
  } catch {
    return { ok: false, error: "formato" };
  }
}

/** El fragmento de un `location.hash` o de un texto suelto (sin el `#`). */
export function fragmentoDeEnlace(hashOTexto: string): string {
  return hashOTexto.startsWith("#") ? hashOTexto.slice(1) : hashOTexto;
}

/** Enlace completo a la web de la crónica: `<origen>/cronica#<fragmento>`. */
export function enlaceCronica(origen: string, fragmento: string): string {
  return `${origen.replace(/\/+$/, "")}${RUTA_CRONICA}#${fragmento}`;
}

/** ¿Es esta ruta la de la web de la crónica? (`/cronica`, con o sin barra final). */
export function esRutaCronica(pathname: string): boolean {
  return /\/cronica\/?$/.test(pathname);
}

/** Pantallas de «aprender» de la portada que no son una partida (DEC-051, DEC-052). Función pura. */
import { parseLesson } from "./tutorial";

export type LearnScreen =
  | { readonly kind: "enciclopedia" }
  /** Menú de lecciones; `desconocida` = la URL pedía una lección que no existe. */
  | { readonly kind: "tutorial"; readonly desconocida: boolean };

/**
 * Pantalla pedida por URL: ?modo=enciclopedia, o ?modo=tutorial sin lección válida (menú de lecciones).
 * Con una lección válida (?modo=tutorial&leccion=N) devuelve null: es una partida.
 */
export function learnScreenFromSearch(search: string): LearnScreen | null {
  const q = new URLSearchParams(search);
  if (q.get("modo") === "enciclopedia") return { kind: "enciclopedia" };
  if (q.get("modo") !== "tutorial") return null;
  const lesson = parseLesson(q.get("leccion"));
  if (lesson === null) return { kind: "tutorial", desconocida: false };
  return lesson === "desconocida" ? { kind: "tutorial", desconocida: true } : null;
}

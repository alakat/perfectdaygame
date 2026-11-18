/** Pantallas de «aprender» de la portada que no son una partida (DEC-051). Función pura. */
export type LearnScreen = { readonly kind: "enciclopedia" };

/** Pantalla pedida por URL (?modo=enciclopedia), o null si la URL pide otra cosa. */
export function learnScreenFromSearch(search: string): LearnScreen | null {
  const q = new URLSearchParams(search);
  return q.get("modo") === "enciclopedia" ? { kind: "enciclopedia" } : null;
}

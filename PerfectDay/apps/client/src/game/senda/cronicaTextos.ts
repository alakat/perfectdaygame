/**
 * Ola 4, P-12 (DEC-111 propuesta): textos de la web de la crónica, generados de la crónica del núcleo
 * (`CronicaSenda`). Funciones puras: la página solo los pinta. Vocabulario del juego, nombres y no códigos.
 */
import type { CronicaSenda, HechoCronica, ParadaCronica } from "@perfectday/senda";
import { FRANJA_NOMBRE, LUZ_TEXTO } from "./format";
import type { ErrorCronica } from "./cronicaWeb";

export const TIPO_PARADA_TEXTO: Readonly<Record<ParadaCronica["tipo"], string>> = {
  batalla: "Batalla",
  elite: "Élite",
  jefe: "Jefe",
  encrucijada: "Encrucijada",
  campamento: "Campamento",
  mercado: "Mercado",
};

/** Conceptos de la puntuación (los mismos rótulos que el fin de senda). */
export const CONCEPTO_PUNTOS: Readonly<Record<string, string>> = {
  batalla: "Batallas ganadas",
  elite: "Élites vencidas",
  jefe: "Jefes vencidos",
  diaPerfecto: "Días perfectos",
  // DEC-137: ya no se puntúa; se queda para las crónicas compartidas antes de quitar el plazo.
  tramoDeMargen: "Tramos de margen antes del plazo",
  plazaSinComprar: "Plazas sin comprar",
  unidadViva: "Unidades vivas",
  cicatriz: "Cicatrices",
  maldicion: "Maldiciones",
  muerte: "Muertes",
};

const MOTIVO: Readonly<Record<string, string>> = {
  victoria: "victoria",
  derrota: "derrota",
  empate: "empate (cuenta como derrota)",
  atascada: "batalla atascada (cuenta como derrota)",
};

/** Nombre de la unidad `key` de la crónica (o «alguien» si el enlace no la trae). */
export function nombreDe(c: CronicaSenda, key: string | null): string {
  return c.unidades.find((u) => u.key === key)?.nombre ?? "alguien";
}

/** Título de la crónica: la compañía y cómo terminó. */
export function tituloCronica(c: CronicaSenda): string {
  const ultima = [...c.paradas]
    .reverse()
    .flatMap((p) => p.hechos)
    .find((h) => h.k === "batalla");
  const rival = ultima?.k === "batalla" ? ultima.rival : "";
  if (c.resultado === "victoria") return `${c.compania.nombre} completó La Senda`;
  if (c.resultado === "derrota")
    return rival
      ? `${c.compania.nombre} cayó ante ${rival}`
      : `${c.compania.nombre} cayó en La Senda`;
  return `${c.compania.nombre} abandonó La Senda`;
}

/** Subtítulo: modo, ascensión, semilla o día y cuándo terminó. */
export function subtituloCronica(c: CronicaSenda): string {
  const partes = [
    c.muertePermanente ? "Muerte permanente" : "Sin muerte permanente",
    c.ascension > 0 ? `Ascensión ${c.ascension}` : null,
    c.dia ? `Senda del día ${c.dia}` : `Semilla ${c.seed}`,
    `Terminó el día ${c.fin.dia}, ${FRANJA_NOMBRE[c.fin.franja].toLowerCase()}`,
  ];
  return partes.filter((x): x is string => x !== null).join(" · ");
}

/** Cabecera de una parada: «Batalla · La Marca, etapa 3 · Día 1, alba». */
export function cabeceraParada(p: ParadaCronica): string {
  return `${TIPO_PARADA_TEXTO[p.tipo]} · ${p.acto}, etapa ${p.etapa} · Día ${p.dia}, ${FRANJA_NOMBRE[
    p.franja
  ].toLowerCase()}`;
}

/** Frase de un hecho de la crónica. */
export function textoHecho(c: CronicaSenda, h: HechoCronica): string {
  const n = (k: string | null) => nombreDe(c, k);
  switch (h.k) {
    case "batalla":
      return `Contra ${h.rival}: ${MOTIVO[h.motivo] ?? h.motivo}${
        h.asaltos > 1 ? ` en ${h.asaltos} asaltos` : ""
      }, con luz de ${LUZ_TEXTO[h.luz].toLowerCase()}.${
        h.ganada && h.unidad ? ` La más valiosa: ${n(h.unidad)}.` : ""
      }`;
    case "compra":
      return `Compró «${h.texto}» por ${h.precio} provisiones.`;
    case "botin":
      return `Eligió como premio «${h.texto}».`;
    case "opcion":
      return `${h.encuentro}: eligió «${h.texto}».`;
    case "malEncuentro":
      return `Mal encuentro ${h.origen === "marcha" ? "de camino" : "en la acampada"}: ${h.texto}.`;
    case "campamento":
      return `En el campamento: ${h.texto.toLowerCase()}.`;
    case "descanso":
      return `${h.texto}.`;
    case "ascenso":
      return `${n(h.unidad)} sube a rango ${h.rango}.`;
    case "caida":
      return `${n(h.unidad)} cae en combate.`;
    case "muerte":
      return `${n(h.unidad)} muere y no vuelve.`;
    case "cicatriz":
      return `${n(h.unidad)} se queda con una cicatriz.`;
    case "reliquia":
      return `Reliquia conseguida: «${h.texto}».`;
    case "recluta":
      return `Se une a la compañía ${n(h.unidad)}.`;
    case "ensenanza":
      return `${n(h.unidad)} aprende «${h.texto}».`;
    case "dia":
      return h.perfecto ? `Cierra el día ${h.dia}: ¡día perfecto!` : `Cierra el día ${h.dia}.`;
  }
}

/** Icono de un hecho (de la biblioteca de iconos de interfaz, DEC-076). */
export function iconoHecho(h: HechoCronica): string {
  switch (h.k) {
    case "batalla":
      return h.ganada ? "ui.senda.batalla" : "ui.recurso.muerte";
    case "compra":
      return "ui.senda.mercado";
    case "botin":
      return "ui.senda.cofre";
    case "opcion":
      return "ui.senda.encrucijada";
    case "malEncuentro":
      return "ui.senda.malencuentro";
    case "campamento":
      return "ui.senda.campamento";
    case "descanso":
      return "ui.tiempo.descanso";
    case "ascenso":
      return "ui.recurso.rango";
    case "caida":
      return "ui.recurso.herida";
    case "muerte":
      return "ui.recurso.muerte";
    case "cicatriz":
      return "ui.recurso.cicatriz";
    case "reliquia":
      return "ui.senda.reliquia";
    case "recluta":
      return "ui.senda.recluta";
    case "ensenanza":
      return "ui.senda.ensenanza";
    case "dia":
      return "ui.tiempo.alba";
  }
}

/** Unidad que protagoniza un hecho (para pintar su sprite al lado), o null. */
export function unidadDeHecho(h: HechoCronica): string | null {
  switch (h.k) {
    case "ascenso":
    case "caida":
    case "muerte":
    case "cicatriz":
    case "recluta":
    case "ensenanza":
      return h.unidad;
    case "batalla":
      return h.ganada ? h.unidad : null;
    default:
      return null;
  }
}

/** Aviso amable para un enlace de crónica que no se puede leer. */
export function textoErrorCronica(e: ErrorCronica): {
  readonly titulo: string;
  readonly texto: string;
} {
  switch (e) {
    case "vacia":
      return {
        titulo: "Este enlace no trae ninguna crónica",
        texto:
          "Las crónicas de La Senda se comparten al terminar una senda, con el botón «Compartir». Pide a quien te lo mandó que copie el enlace entero.",
      };
    case "version":
      return {
        titulo: "Esta crónica es de otra versión del juego",
        texto:
          "El enlace se hizo con una versión de PerfectDay que esta no sabe leer. Mientras tanto, puedes jugar tu propia senda.",
      };
    case "formato":
      return {
        titulo: "Este enlace de crónica está dañado o incompleto",
        texto:
          "Puede que se cortara al copiarlo o pegarlo. Pide que te lo vuelvan a mandar entero; mientras tanto, puedes jugar tu propia senda.",
      };
  }
}

/**
 * Tabla única de nombres y textos de ayuda de los iconos de interfaz (DEC-075, DEC-078; ESP-011 §4).
 * Los tooltips (`Ayuda`) y la leyenda (`Leyenda`) leen de aquí: una sola fuente. Los textos de los
 * grupos de ESP-011 §4 son literales; los del grupo «accion» (controles de interfaz, sin fila en
 * ESP-011 §4) son propios del carril A.
 */
import type { Attr, Franja, TipoParada } from "@perfectday/content";

export type GrupoAyuda = "attr" | "recurso" | "tiempo" | "combate" | "senda" | "accion";

export interface EntradaAyuda {
  readonly id: string;
  readonly grupo: GrupoAyuda;
  readonly nombre: string;
  readonly texto: string;
}

/** Grupos de la leyenda en su orden (ESP-011 §5.9); «accion» no sale en la leyenda. */
export const GRUPOS_LEYENDA: readonly { readonly grupo: GrupoAyuda; readonly titulo: string }[] = [
  { grupo: "attr", titulo: "Atributos" },
  { grupo: "recurso", titulo: "Unidad y recursos" },
  { grupo: "tiempo", titulo: "Tiempo y luz" },
  { grupo: "combate", titulo: "Combate" },
  { grupo: "senda", titulo: "La senda" },
];

const FILAS: readonly (readonly [GrupoAyuda, string, string, string])[] = [
  // Atributos
  [
    "attr",
    "atq",
    "Ataque (ATQ)",
    "Puntería: sube la probabilidad de acertar tus golpes contra la Defensa del rival.",
  ],
  ["attr", "def", "Defensa (DEF)", "Esquiva y parada: baja la probabilidad de que te acierten."],
  [
    "attr",
    "fue",
    "Fuerza (FUE)",
    "Daño de tus armas: cada punto suma daño a cada golpe que acierta.",
  ],
  ["attr", "res", "Resistencia (RES)", "Aguante: resta daño de cada golpe que recibes."],
  [
    "attr",
    "ini",
    "Iniciativa (INI)",
    "Rapidez: actúas antes al empezar y tus acciones cuestan menos UT.",
  ],
  ["attr", "vit", "Vitalidad (VIT)", "Vida máxima: cada punto son 100 PV."],
  [
    "attr",
    "am",
    "Afinidad mágica (AM)",
    "Magia: cada punto son 100 PM y más potencia de hechizos.",
  ],
  ["attr", "mov", "Movimiento (MOV)", "Casillas que recorres por cada acción de mover."],
  // Unidad y recursos
  ["recurso", "pv", "PV", "Puntos de vida actuales; a 0 la unidad cae."],
  ["recurso", "pm", "PM", "Puntos de magia para lanzar hechizos."],
  [
    "recurso",
    "exp",
    "Experiencia",
    "Se gana participando en batallas ganadas; al llenar la barra, la unidad asciende.",
  ],
  ["recurso", "rango", "Rango", "Veteranía de la unidad, de 1 a 5 (héroe)."],
  [
    "recurso",
    "prov",
    "Provisiones",
    "El único recurso: se gana en batallas y se gasta en mercado, descansos y plazas.",
  ],
  [
    "recurso",
    "plaza",
    "Plaza de despliegue",
    "Cuántas unidades puedes llevar a una batalla; se compran.",
  ],
  ["recurso", "compania", "Compañía", "Tus unidades en esta senda: desplegadas y reserva."],
  [
    "recurso",
    "herida",
    "Malherida",
    "Menos de la mitad de sus PV. Sin muerte permanente, si cae así se lleva una cicatriz.",
  ],
  ["recurso", "cicatriz", "Cicatriz", "−1 permanente a un atributo; la tercera es la muerte."],
  [
    "recurso",
    "afliccion",
    "Aflicción",
    "Penalización temporal; dura unas batallas o se quita en mercado o campamento.",
  ],
  [
    "recurso",
    "muerte",
    "Muerte permanente",
    "Quien cae en combate no vuelve. Se elige al empezar la senda; viene activada.",
  ],
  // Tiempo y luz
  ["tiempo", "alba", "Alba", "Primera franja del día: 10 tramos con luz de crepúsculo."],
  ["tiempo", "dia", "Día", "10 tramos con luz de día; favorece a las unidades diurnas."],
  ["tiempo", "ocaso", "Ocaso", "10 tramos de crepúsculo antes de la noche."],
  [
    "tiempo",
    "noche",
    "Noche",
    "10 tramos; favorece a las nocturnas; marchar tiene riesgo y las armas largas pierden alcance.",
  ],
  ["tiempo", "neutra", "Afinidad neutra", "La luz no cambia sus atributos."],
  [
    "tiempo",
    "tramo",
    "Tramo",
    "Unidad del reloj de la senda: 10 por franja, 40 por día. Marchar, descansar y combatir los gastan.",
  ],
  [
    "tiempo",
    "plazo",
    "Plazo",
    "La bandera marca el tramo límite: después, los rivales traen refuerzos.",
  ],
  [
    "tiempo",
    "vigilia",
    "Vela de la vigilia",
    "Tramos sin acampar; a los 40 la compañía sufre Agotamiento.",
  ],
  ["tiempo", "descanso", "Descanso", "Gasta tramos y provisiones para curar a la compañía."],
  [
    "tiempo",
    "ut",
    "Unidad de tiempo (UT)",
    "Lo que cuesta cada acción en batalla. Cada 10 UT de batalla gastan un tramo.",
  ],
  ["tiempo", "carga", "Preparación", "Un ataque preparado empieza ahora y golpea más tarde."],
  ["tiempo", "impacto", "Impacto", "El momento en que golpea un ataque preparado."],
  // Combate
  ["combate", "mov", "Mover", "Acción de mover; el alcance se ve azul con puntos."],
  ["combate", "alcance", "Alcance", "Casillas a las que llega un arma; naranja rayado."],
  ["combate", "espada", "Espada", "Arma cuerpo a cuerpo de golpe inmediato."],
  ["combate", "lanza", "Lanza", "Arma que alcanza una casilla más lejos."],
  ["combate", "arco", "Arco", "Arma a distancia."],
  ["combate", "hacha", "Hacha", "Arma con preparación y mucho daño."],
  ["combate", "daga", "Daga", "Arma rápida; algunas envenenan o paralizan."],
  ["combate", "hechizo", "Hechizo", "Gasta PM; puede fallar."],
  ["combate", "apoyo", "Apoyo", "Aura que mejora a los aliados cercanos."],
  [
    "combate",
    "peligro",
    "Zona de peligro",
    "Casillas donde el rival puede alcanzarte en su próxima activación.",
  ],
  ["combate", "esperar", "Esperar", "Pasa un poco de tiempo sin actuar."],
  ["combate", "cargar", "¡A por ellos!", "Tirada para moverte más; si falla, pierdes tiempo."],
  ["combate", "terminar", "Terminar", "Acaba la activación."],
  // La senda
  ["senda", "batalla", "Batalla", "Parada de combate normal."],
  ["senda", "elite", "Élite", "Combate duro con reliquia de premio."],
  ["senda", "jefe", "Jefe del acto", "Última parada de cada acto."],
  ["senda", "campamento", "Campamento", "Descanso barato y seguro; entrenar."],
  ["senda", "mercado", "Mercado", "Reclutas, reliquias, enseñanzas, cuidados y plazas."],
  ["senda", "encrucijada", "Encrucijada", "Una decisión con consecuencias."],
  ["senda", "malencuentro", "Mal encuentro", "Riesgo de marchar de noche o acampar al raso."],
  ["senda", "cofre", "Botín", "Recompensa a elegir entre tres."],
  ["senda", "reliquia", "Reliquia", "Objeto de la compañía: solo ayuda."],
  ["senda", "pacto", "Pacto", "Ventaja fuerte con contrapartida; no se puede quitar."],
  [
    "senda",
    "maldicion",
    "Maldición",
    "Reliquia maldita; se quita en el mercado o venciendo a un jefe.",
  ],
  ["senda", "ensenanza", "Enseñanza", "Una unidad aprende un arma, hechizo o apoyo."],
  ["senda", "recluta", "Recluta", "Unidad nueva para la compañía."],
  ["senda", "curar", "Curar", "Recupera PV."],
  [
    "senda",
    "asalto",
    "Asalto",
    "Cada batalla encadenada de una parada: los PV y las bajas se arrastran.",
  ],
  // Controles de interfaz (BRIEF-V2-A, regla cerrada 3)
  ["accion", "cerrar", "Cerrar", "Cierra esta ventana. También con Escape."],
  ["accion", "flecha", "Siguiente", "Avanza o lleva a otra pantalla."],
  ["accion", "candado", "Bloqueado", "Todavía no está disponible."],
  ["accion", "info", "Información", "Abre el detalle."],
  ["accion", "mas", "Añadir", "Suma uno."],
  ["accion", "menos", "Quitar", "Resta uno."],
  ["accion", "copiar", "Copiar", "Copia el dato al portapapeles."], // DEC-084
];

/** Clave = id `ui.<grupo>.<nombre>`. */
export const AYUDA: Readonly<Record<string, EntradaAyuda>> = Object.fromEntries(
  FILAS.map(([grupo, clave, nombre, texto]) => {
    const id = `ui.${grupo}.${clave}`;
    return [id, { id, grupo, nombre, texto }];
  }),
);

/** Ids de la tabla en el orden de ESP-011 §4 (y los de «accion» al final). */
export const IDS_AYUDA: readonly string[] = FILAS.map(([g, c]) => `ui.${g}.${c}`);

const GRUPOS: readonly GrupoAyuda[] = ["attr", "recurso", "tiempo", "combate", "senda", "accion"];

/**
 * Grupo de un id `ui.*`, si se deduce de su segundo segmento. Los glifos de reliquias, pactos y
 * maldiciones (`ui.reliquia.<id>`, ESP-011 §3.3) son del grupo «senda».
 */
export function grupoDe(id: string): GrupoAyuda | undefined {
  const seg = /^ui\.([a-z]+)\./.exec(id)?.[1];
  if (seg === "reliquia") return "senda";
  return GRUPOS.find((g) => g === seg);
}

/** Entrada de ayuda; con un id desconocido, su id como nombre, sin texto y su grupo si se deduce. */
export function ayudaDe(id: string): EntradaAyuda {
  const e = AYUDA[id];
  if (e) return e;
  return { id, grupo: grupoDe(id) ?? "accion", nombre: id, texto: "" };
}

/** Icono genérico de cada grupo, para un concepto sin icono propio (ESP-011 §4, nota final). */
export const ICONO_GENERICO: Readonly<Record<GrupoAyuda, string>> = {
  attr: "ui.recurso.rango",
  recurso: "ui.recurso.afliccion",
  tiempo: "ui.tiempo.ut",
  combate: "ui.combate.peligro",
  senda: "ui.senda.reliquia",
  accion: "ui.accion.info",
};

export const ICONO_ATRIBUTO: Readonly<Record<Attr, string>> = {
  ATQ: "ui.attr.atq",
  DEF: "ui.attr.def",
  FUE: "ui.attr.fue",
  RES: "ui.attr.res",
  INI: "ui.attr.ini",
  VIT: "ui.attr.vit",
  AM: "ui.attr.am",
  MOV: "ui.attr.mov",
};

export const ICONO_FRANJA: Readonly<Record<Franja, string>> = {
  alba: "ui.tiempo.alba",
  dia: "ui.tiempo.dia",
  ocaso: "ui.tiempo.ocaso",
  noche: "ui.tiempo.noche",
};

export const ICONO_PARADA: Readonly<Record<TipoParada, string>> = {
  batalla: "ui.senda.batalla",
  elite: "ui.senda.elite",
  jefe: "ui.senda.jefe",
  encrucijada: "ui.senda.encrucijada",
  campamento: "ui.senda.campamento",
  mercado: "ui.senda.mercado",
};

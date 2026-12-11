/**
 * P-07: explicación de cada dato de la cabecera de La Senda (qué es, para qué sirve y cómo se gana o se gasta), para
 * el popup que sale al pasar el ratón, al enfocarlo con el teclado o al tocarlo. Los textos siguen el glosario y las
 * decisiones de La Senda (DEC-060 provisiones, DEC-065 reloj por tramos, plazo y vigilia, DEC-059 y DEC-071 luz,
 * DEC-069 plazas, DEC-080 muerte permanente, DEC-058 semilla). Las cifras salen de la configuración efectiva de la
 * senda (con su ascensión): aquí no se calcula ninguna regla, solo se citan datos. DEC-079.
 */
import type { SendaConfig } from "@perfectday/senda";
import { formatTramos } from "./format";

export type RecursoCabecera =
  | "reloj"
  | "luz"
  | "plazo"
  | "sinAcampar"
  | "vigilia"
  | "ascension"
  | "sendaDelDia"
  | "provisiones"
  | "diaPerfecto"
  | "plazas"
  | "modo"
  | "semilla"
  | "compania";

export interface ExplicacionRecurso {
  readonly titulo: string;
  /** Qué es. */
  readonly que: string;
  /** Para qué sirve. */
  readonly sirve: string;
  /** Cómo se gana o se gasta (o cómo cambia). */
  readonly cambia: string;
}

/** Orden en que salen los datos en la cabecera (el de los tests). */
export const RECURSOS_CABECERA: readonly RecursoCabecera[] = [
  "reloj",
  "luz",
  "plazo",
  "sinAcampar",
  "vigilia",
  "ascension",
  "sendaDelDia",
  "provisiones",
  "plazas",
  "modo",
  "semilla",
  "compania",
];

const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

/** «de 2 a 3 tramos» (o «2 tramos» si todas las marchas duran lo mismo). */
function rangoMarchas(marchas: readonly number[]): string {
  const min = Math.min(...marchas);
  const max = Math.max(...marchas);
  return min === max ? formatTramos(min) : `de ${min} a ${formatTramos(max)}`;
}

/** Explicación de cada dato de la cabecera con las cifras de `config` (la configuración efectiva de la senda). */
export function explicacionesCabecera(
  config: SendaConfig,
): Readonly<Record<RecursoCabecera, ExplicacionRecurso>> {
  const r = config.reloj;
  const porDia = r.tramosPorFranja * r.franjas.length;
  const recargo = r.recargo;
  const plazasCompradas = config.compania.plazasMax - config.compania.plazasIniciales;
  return {
    reloj: {
      titulo: "Reloj de la senda",
      que: `El día de la senda y su franja (alba, día, ocaso y noche). Cada día tiene ${formatTramos(porDia)}, ${r.tramosPorFranja} por franja; la barra enseña los tramos de la franja en curso.`,
      sirve:
        "Decide con qué luz luchas y cuánto te queda hasta el plazo. Al elegir una marcha o un descanso, la barra marca dónde acabarías.",
      cambia: `Avanza al marchar (${rangoMarchas(r.marchas)} según el camino), al descansar y al luchar (1 tramo por cada ${r.utPorTramo} UT de batalla).`,
    },
    luz: {
      titulo: "Luz",
      que: "La luz de la franja actual: día, crepúsculo (alba y ocaso) o noche.",
      sirve:
        "Una batalla se libra con la luz del tramo en que empieza y no cambia mientras dura. Las unidades diurnas, nocturnas o crepusculares ganan o pierden atributos según la luz, y de noche las armas largas pierden alcance.",
      cambia:
        "Cambia con el reloj de la senda: elige cuándo marchar o descansar para luchar con la luz que más te convenga.",
    },
    plazo: {
      titulo: "Plazo",
      que: "Los tramos que quedan hasta el plazo de la senda (la bandera).",
      sirve:
        "Llegar a tiempo evita que los rivales se refuercen. La senda sigue aunque venza el plazo.",
      cambia: `Baja con cada tramo que pasa. Vencido el plazo, cada batalla trae 1 unidad rival de refuerzo por cada ${formatTramos(recargo.tramosPorUnidad)} de retraso, hasta ${plural(recargo.maxUnidades, "refuerzo", "refuerzos")}.`,
    },
    sinAcampar: {
      titulo: "Sin acampar (vela de la vigilia)",
      que: `Los tramos seguidos que lleva la compañía sin acampar, sobre ${formatTramos(r.vigilia.tramos)}.`,
      sirve: `Si se pasa de ${formatTramos(r.vigilia.tramos)}, empieza la vigilia y toda la compañía sufre Agotamiento.`,
      cambia:
        "Sube con cada tramo que pasa sin acampar (marchas, batallas y altos). Acampar hasta el alba o hasta el ocaso la pone a cero.",
    },
    vigilia: {
      titulo: "Vigilia",
      que: `La compañía lleva más de ${formatTramos(r.vigilia.tramos)} sin acampar.`,
      sirve: "Mientras dura, todas las unidades de la compañía sufren Agotamiento.",
      cambia: "Termina en cuanto la compañía acampa (en el mapa o en un campamento).",
    },
    ascension: {
      titulo: "Ascensión",
      que: "El nivel de dificultad de esta senda.",
      sirve: "Cada nivel añade dificultad a la senda y se suma a los anteriores.",
      cambia:
        "Se elige al empezar la senda y no cambia durante ella; vencer un nivel desbloquea el siguiente.",
    },
    sendaDelDia: {
      titulo: "Senda del día",
      que: "Esta senda es la senda del día: la misma semilla para todos los jugadores ese día.",
      sirve:
        "Sirve para comparar tu resultado con el de otros jugadores en igualdad de condiciones.",
      cambia: "No cambia durante la senda: cada día hay una senda del día nueva.",
    },
    provisiones: {
      titulo: "Provisiones",
      que: "El único recurso de la senda.",
      sirve:
        "Pagan el mercado (reclutas, reliquias, enseñanzas, curas y quitar penalizaciones), las plazas de despliegue y cada descanso, que cuesta provisiones por unidad (la mitad en un campamento). Sin provisiones se puede descansar, pero no cura.",
      cambia: `Se ganan al vencer batallas (más de noche), en el botín, en algunos encuentros y con cada día perfecto (${plural(r.diaPerfecto.provisiones, "provisión", "provisiones")}). Se gastan en el mercado, en las plazas y en los descansos.`,
    },
    // Ola 4, A-18 (DEC-112 propuesta): el progreso del día perfecto (en la placa del acto del mapa; no va en la
    // cabecera, que a 1 440 px ya va justa: DEC-084).
    diaPerfecto: {
      titulo: "Día perfecto",
      que: `El progreso del día en curso: un día es perfecto si la compañía gana ${plural(r.diaPerfecto.batallas, "batalla", "batallas")} ${
        r.diaPerfecto.maxBajas === 0
          ? "sin ninguna baja"
          : `con ${plural(r.diaPerfecto.maxBajas, "baja", "bajas")} como mucho`
      } antes del alba siguiente.`,
      sirve: `Cada día perfecto da ${plural(r.diaPerfecto.provisiones, "provisión", "provisiones")} al cerrarse y suma puntos al final de la senda.`,
      cambia:
        "Cuenta las batallas ganadas y las bajas del día; vuelve a cero cada alba, cuando el día se cierra.",
    },
    plazas: {
      titulo: "Plazas de despliegue",
      que: `Cuántas unidades de la compañía puedes desplegar en cada batalla, sobre un máximo de ${config.compania.plazasMax}.`,
      sirve:
        "Las unidades que no caben se quedan en la reserva: no luchan ni ganan Experiencia, pero pueden relevar entre asaltos.",
      cambia: `Se empieza con ${config.compania.plazasIniciales}; las ${plazasCompradas} restantes se compran con provisiones en mercados y campamentos, cada una más cara que la anterior. Son de la compañía, no de una unidad.`,
    },
    modo: {
      titulo: "Modo de la senda",
      que: "Con muerte permanente o en el modo clásico. Se elige al empezar la senda.",
      sirve: `Con muerte permanente, la unidad que cae en una batalla ganada muere y deja la compañía, y la puntuación se multiplica por ${String(config.modos.muertePermanente.multPuntuacion).replace(".", ",")}. En el modo clásico, la unidad caída vuelve con parte de sus PV y puede sufrir cicatrices.`,
      cambia: "No cambia durante la senda. En los dos modos, perder una batalla termina la senda.",
    },
    semilla: {
      titulo: "Semilla",
      que: "El número del que salen el mapa, los rivales y todos los sorteos de esta senda.",
      sirve: "Con la misma semilla y la misma compañía se repite la misma senda: compártela.",
      cambia: "No cambia nunca. El botón la copia al portapapeles.",
    },
    compania: {
      titulo: "Compañía",
      que: `Tus unidades (como máximo ${config.compania.max}), con su nombre, sus PV actuales (la barra) y sus aflicciones.`,
      sirve:
        "Las heridas se arrastran de batalla en batalla: una unidad que empieza malherida corre más riesgo. El botón «i» abre su ficha.",
      cambia:
        "Los PV se recuperan descansando o con curas del mercado; la compañía crece con reclutas y pierde las unidades que mueren. La Experiencia se gana luchando y hace subir de rango.",
    },
  };
}

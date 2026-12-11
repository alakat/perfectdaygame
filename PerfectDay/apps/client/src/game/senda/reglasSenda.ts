/**
 * Ola 4, A-22 (DEC-117 propuesta): reglas de La Senda para la enciclopedia y para el popup de explicación único de la
 * senda. Todas las cifras salen de la configuración efectiva (`effectiveConfig`, con su ascensión): cambiar
 * `senda.json` o el conjunto de reglas cambia el texto. Aquí no se calcula ninguna regla nueva (DEC-079): se citan los
 * parámetros tal cual y, para el plazo, el reloj del núcleo (`clockParts`).
 */
import type { Afinidad, AjusteLuz, Luz, SendaConfig } from "@perfectday/content";
import { clockParts } from "@perfectday/senda";
import { normalizeText } from "../encyclopedia";
import { FRANJA_NOMBRE, LUZ_TEXTO } from "./format";

export interface ReglaSenda {
  /** Id estable (para abrir el popup en una entrada concreta). */
  readonly id: IdReglaSenda;
  readonly titulo: string;
  /** Icono de la biblioteca de interfaz (DEC-076). */
  readonly icono: string;
  readonly parrafos: readonly string[];
}

export const IDS_REGLAS_SENDA = [
  "senda",
  "reloj",
  "plazo",
  "vigilia",
  "luz",
  "dia-perfecto",
  "provisiones",
  "descansos",
  "modos",
  "experiencia",
  "plazas",
  "paradas",
  "asaltos",
  "refuerzo",
  "malos-encuentros",
  "puntuacion",
] as const;
export type IdReglaSenda = (typeof IDS_REGLAS_SENDA)[number];

export interface OpcionesReglas {
  /** UT de batalla por tramo efectivas en esta senda (`utPerStretch`, con reliquias); sin él, las de la configuración. */
  readonly utPorTramo?: number;
}

const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;
const pct = (x: number) => `${Math.round(x * 100)} %`;
const coma = (x: number) => String(x).replace(".", ",");
const signo = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : "0");
const lista = (xs: readonly string[]) =>
  xs.length <= 1 ? (xs[0] ?? "") : `${xs.slice(0, -1).join(", ")} y ${xs[xs.length - 1]}`;

const AFINIDAD_NOMBRE: Readonly<Record<Afinidad, string>> = {
  diurna: "Diurnas",
  nocturna: "Nocturnas",
  crepuscular: "Crepusculares",
  neutra: "Neutras",
};

function ajustesTexto(ajustes: readonly AjusteLuz[]): string {
  if (ajustes.length === 0) return "no cambian con la luz";
  const de = (l: Luz) => (l === "crepusculo" ? "con crepúsculo" : `de ${LUZ_TEXTO[l]}`);
  const propios = ajustes.filter((a) => a.attr === "propio");
  const otros = ajustes.filter((a) => a.attr !== "propio");
  return lista([
    ...(propios.length > 0
      ? [`atributo de luz ${lista(propios.map((a) => `${signo(a.delta)} ${de(a.luz)}`))}`]
      : []),
    ...otros.map((a) => `${a.attr} ${signo(a.delta)} ${de(a.luz)}`),
  ]);
}

/** Las entradas de reglas de La Senda con las cifras de `config` (la configuración efectiva). */
export function reglasSenda(config: SendaConfig, opts: OpcionesReglas = {}): readonly ReglaSenda[] {
  const r = config.reloj;
  const porDia = r.tramosPorFranja * r.franjas.length;
  const plazo = clockParts(config, r.plazo);
  const nombreRival = (id: string) => config.rivales.catalogo.units[id]?.name ?? id;
  const afliccion = (id: string) => config.aflicciones.lista.find((a) => a.id === id)?.name ?? id;
  const marchaMin = Math.min(...r.marchas);
  const marchaMax = Math.max(...r.marchas);
  const conAsaltos = config.rivales.plantillas.filter((p) => p.asaltos.length > 1);
  const arrastran = conAsaltos.some((p) => p.asaltos.some((a) => a.arrastraSupervivientes));
  const ref = config.rivales.refuerzoDiario;
  const umbrales = Object.entries(config.experiencia.umbrales)
    .map(([rango, exp]) => [Number(rango), exp] as const)
    .sort((a, b) => a[0] - b[0]);
  const pts = config.puntuacion;
  const mp = config.modos.muertePermanente;
  const d = config.descansos;
  const cu = config.curaciones; // DEC-124
  const e = config.economia;
  return [
    {
      id: "senda",
      titulo: "Qué es La Senda",
      icono: "ui.senda.batalla",
      parrafos: [
        `Llevas una compañía de batalla en batalla por ${plural(config.actos.length, "acto", "actos")}: ${lista(
          config.actos.map((a) => `${a.name} (${plural(a.etapas, "etapa", "etapas")})`),
        )}. En el mapa eliges la siguiente parada entre las que salen de la actual.`,
        "Ganas la senda si vences al jefe final; la pierdes si pierdes (o empatas) una batalla.",
        `La compañía tiene como mucho ${plural(config.compania.max, "unidad", "unidades")}.`,
      ],
    },
    {
      id: "reloj",
      titulo: "El reloj: franjas y tramos",
      icono: "ui.tiempo.tramo",
      parrafos: [
        `Cada día tiene ${plural(r.franjas.length, "franja", "franjas")} (${lista(
          r.franjas.map((f) => `${FRANJA_NOMBRE[f.id]} con luz de ${LUZ_TEXTO[f.luz]}`),
        )}) de ${plural(r.tramosPorFranja, "tramo", "tramos")}: ${porDia} tramos por día.`,
        marchaMin === marchaMax
          ? `Marchar a una parada cuesta ${plural(marchaMin, "tramo", "tramos")}.`
          : `Marchar a una parada cuesta de ${marchaMin} a ${plural(marchaMax, "tramo", "tramos")}; el mapa dice cuánto antes de elegir.`,
        `En batalla, cada ${opts.utPorTramo ?? r.utPorTramo} UT gastadas pasan un tramo (como mínimo, ${plural(
          r.tramosMinBatalla,
          "tramo",
          "tramos",
        )} por batalla). La franja en que empieza la batalla fija su luz.`,
      ],
    },
    {
      id: "plazo",
      titulo: "El plazo",
      icono: "ui.tiempo.plazo",
      parrafos: [
        `Hay que llegar al jefe final antes del día ${plazo.dia}, ${FRANJA_NOMBRE[plazo.franja].toLowerCase()} (tramo ${r.plazo} desde el primer alba). Los tramos que sobran puntúan.`,
        `Pasado el plazo, los rivales reciben 1 ${nombreRival(r.recargo.unidad)} de rango 1 más por cada ${plural(
          r.recargo.tramosPorUnidad,
          "tramo",
          "tramos",
        )} de retraso, hasta ${r.recargo.maxUnidades}.`,
      ],
    },
    {
      id: "vigilia",
      titulo: "Vigilia y agotamiento",
      icono: "ui.tiempo.vigilia",
      parrafos: [
        `Si pasan más de ${plural(r.vigilia.tramos, "tramo", "tramos")} sin acampar, la compañía entra en vigilia y sufre ${afliccion(
          r.vigilia.afliccion,
        )} hasta que acampe.`,
      ],
    },
    {
      id: "luz",
      titulo: "La luz y las afinidades",
      icono: "ui.tiempo.dia",
      parrafos: [
        "Cada unidad tiene una afinidad de luz y un atributo de luz; la luz de la batalla lo sube o lo baja:",
        ...(Object.keys(config.luz.reglas) as Afinidad[]).map(
          (a) => `${AFINIDAD_NOMBRE[a]}: ${ajustesTexto(config.luz.reglas[a])}.`,
        ),
        `De noche se ve peor: las armas de alcance ${config.luz.alcanceNoche.desde} o más pierden ${-config.luz.alcanceNoche.delta} de alcance.`,
        config.luz.botinNoche > 0
          ? `Ganar de noche da ${pct(config.luz.botinNoche)} más de provisiones.`
          : "Ganar de noche no da provisiones extra.",
      ],
    },
    {
      id: "dia-perfecto",
      titulo: "Día perfecto",
      icono: "ui.tiempo.alba",
      parrafos: [
        `Un día es perfecto si ganas al menos ${plural(r.diaPerfecto.batallas, "batalla", "batallas")} con ${
          r.diaPerfecto.maxBajas === 0
            ? "ninguna baja"
            : `${plural(r.diaPerfecto.maxBajas, "baja", "bajas")} como mucho`
        }. Al cerrarse, da ${r.diaPerfecto.provisiones} provisiones y puntúa.`,
      ],
    },
    {
      id: "provisiones",
      titulo: "Provisiones",
      icono: "ui.recurso.prov",
      parrafos: [
        "Son el único recurso: se ganan en las batallas y se gastan en el mercado, los descansos y las plazas.",
        `Ganar da ${e.batalla} en una batalla, ${e.elite} en una élite y ${e.jefe} en un jefe, más un bono de rapidez de hasta ${e.rapidezMax}: 1 por cada ${e.rapidezPaso} UT por debajo de ${e.rapidezUtReferencia}.`,
      ],
    },
    {
      id: "descansos",
      titulo: "Descansos y campamento",
      icono: "ui.tiempo.descanso",
      parrafos: [
        `Alto en el camino: ${plural(d.alto.tramos, "tramo", "tramos")}, cura el ${pct(d.alto.cura)} de los PV y cuesta ${d.alto.costePorUnidad} por unidad.`,
        `Acampar (hasta el alba o el ocaso): cura el ${pct(d.acampar.cura)} y cuesta ${d.acampar.costePorUnidad} por unidad; si dura menos de ${plural(d.acampar.minimoTramos, "tramo", "tramos")}, cuenta como un alto. Acampar quita la vigilia.`,
        `En un campamento, descansar cuesta el ${pct(d.campamento.factorCoste)} y quita ${plural(
          d.campamento.quitaAflicciones,
          "aflicción",
          "aflicciones",
        )}; entrenar cuesta ${d.campamento.entrenar.coste} provisiones y ${plural(
          d.campamento.entrenar.tramos,
          "tramo",
          "tramos",
        )} y da ${d.campamento.entrenar.experiencia} de experiencia.`,
        // DEC-124 (ola 7): la cura del campamento y el límite de curaciones por acto, leídos de la configuración.
        ...(d.campamento.cura
          ? [
              `En un campamento el alto cura el ${pct(d.campamento.cura.alto)} y acampar, el ${pct(d.campamento.cura.acampar)}.`,
            ]
          : []),
        ...(cu
          ? [
              `Curaciones: como mucho ${plural(cu.maxPorActo, "curación", "curaciones")} por acto (${lista(
                cu.cuentan.map((k) =>
                  k === "campamento"
                    ? "el campamento"
                    : k === "descanso"
                      ? "los descansos al raso"
                      : `el botín «${config.botin.tabla.find((b) => `botin.${b.id}` === k)?.name ?? k}»`,
                ),
              )}). Cada camino del acto pasa por ${
                cu.campamentosPorCamino[0] === cu.campamentosPorCamino[1]
                  ? plural(cu.campamentosPorCamino[0], "campamento", "campamentos")
                  : `entre ${cu.campamentosPorCamino[0]} y ${cu.campamentosPorCamino[1]} campamentos`
              }; lo demás solo se ofrece si aún cabe.`,
            ]
          : []),
      ],
    },
    {
      id: "modos",
      titulo: "Muerte permanente o modo clásico",
      icono: "ui.recurso.muerte",
      parrafos: [
        `Con muerte permanente, quien cae en combate no vuelve, y la puntuación vale × ${coma(mp.multPuntuacion)}.`,
        `Sin ella (modo clásico), quien cae vuelve con el ${pct(config.caidas.pvRetorno)} de sus PV. Si empezó la batalla con menos del ${pct(
          config.caidas.umbralMalherida,
        )} de sus PV (malherida), se lleva una cicatriz: −1 permanente a un atributo. Con ${plural(
          config.caidas.maxCicatrices,
          "cicatriz",
          "cicatrices",
        )}, si vuelve a caer malherida, muere.`,
        "El modo se elige al empezar la senda y no cambia.",
      ],
    },
    {
      id: "experiencia",
      titulo: "Experiencia y rangos",
      icono: "ui.recurso.exp",
      parrafos: [
        `Al ganar una batalla, cada unidad que participó gana ${config.experiencia.porBatalla}; la más valiosa, ${config.experiencia.masValiosa} más; en una élite, ${config.experiencia.elite} más y en un jefe, ${config.experiencia.jefe} más.`,
        `Participa quien ataca, contraataca o lanza un hechizo, y quien recibe un ataque o un hechizo del rival${
          config.experiencia.participaApoyo ? ", o cubre con un apoyo a una aliada atacada" : ""
        }. Moverse o esperar no cuenta.`,
        `Para subir de rango hace falta: ${lista(umbrales.map(([rango, exp]) => `${exp} para el rango ${rango}`))}. El rango ${config.compania.rangoHeroe} es el de héroe.`,
      ],
    },
    {
      id: "plazas",
      titulo: "Plazas de despliegue",
      icono: "ui.recurso.plaza",
      parrafos: [
        `Cuántas unidades llevas a cada batalla: empiezas con ${config.compania.plazasIniciales} y se compran hasta ${config.compania.plazasMax}${
          config.compania.preciosPlaza.length > 0
            ? `, por ${lista(config.compania.preciosPlaza.map(String))} provisiones`
            : ""
        }. Cada plaza que no compras puntúa al final.`,
      ],
    },
    {
      id: "paradas",
      titulo: "Tipos de parada",
      icono: "ui.senda.encrucijada",
      parrafos: [
        `Batalla: tras ganar eliges premio entre ${config.botin.opciones} cartas.`,
        `Élite: rivales más duros; ofrece ${plural(config.recompensaElite.reliquias, "reliquia", "reliquias")} y ${plural(
          config.recompensaElite.pactos,
          "pacto",
          "pactos",
        )}.`,
        `Jefe: cierra un acto; ofrece ${plural(config.recompensaJefe.reliquias, "reliquia", "reliquias")} y ${plural(
          config.recompensaJefe.pactos,
          "pacto",
          "pactos",
        )}, cura el ${pct(
          config.recompensaJefe.cura,
        )} de los PV y quita ${plural(config.recompensaJefe.quitaMaldiciones, "maldición", "maldiciones")}.`,
        "Mercado: cada compra se aplica al momento (reclutas, reliquias, enseñanzas, curas y plazas).",
        "Campamento: descansar más barato, entrenar o seguir.",
        "Encrucijada: un encuentro con varias opciones; algunas tienen azar y lo dicen.",
      ],
    },
    {
      id: "asaltos",
      titulo: "Asaltos y relevo",
      icono: "ui.senda.asalto",
      parrafos: [
        `Algunas batallas tienen varios asaltos (${plural(conAsaltos.length, "plantilla", "plantillas")} de rivales). Al ganar un asalto la parada sigue: no vuelves al mapa y despliegas para el siguiente (relevo).`,
        `En el relevo, las unidades que cayeron en esta parada no pueden volver a entrar; las demás conservan sus PV.${
          arrastran
            ? " En algunos asaltos, los rivales supervivientes también pasan al siguiente con sus PV."
            : ""
        }`,
        config.rivales.jefeFinal.asaltosExtra > 0
          ? `El jefe final suma ${plural(config.rivales.jefeFinal.asaltosExtra, "asalto", "asaltos")} más.`
          : "El jefe final no suma asaltos extra.",
      ],
    },
    {
      id: "refuerzo",
      titulo: "Los rivales se refuerzan cada día",
      icono: "ui.senda.elite",
      parrafos: [
        config.rivales.escaladoPorDia > 0
          ? `Cada alba desde el día 2, los rivales tienen un ${pct(config.rivales.escaladoPorDia)} más de presupuesto (más o mejores unidades).`
          : "El presupuesto de los rivales no crece con los días.",
        ref && ref.porDia > 0
          ? `Además, su vida sube un ${pct(ref.porDia)} por día desde el segundo (${
              ref.forma === "lineal" ? "sin acumular" : "acumulado"
            }), hasta × ${coma(ref.max)}. El parte del alba lo avisa.`
          : "Con estas reglas, la vida de los rivales no sube con los días.",
      ],
    },
    {
      id: "malos-encuentros",
      titulo: "Malos encuentros",
      icono: "ui.senda.malencuentro",
      parrafos: [
        `Marchar de noche tiene un ${pct(config.malosEncuentros.probMarchaNocturna)} de riesgo de mal encuentro, y acampar al raso, un ${pct(
          config.malosEncuentros.probAlRaso,
        )}. Como mucho ${plural(config.malosEncuentros.maxPorActo, "mal encuentro", "malos encuentros")} por acto.`,
      ],
    },
    {
      id: "puntuacion",
      titulo: "Puntuación",
      icono: "ui.recurso.rango",
      parrafos: [
        `Batalla ganada ${signo(pts.batalla)}, élite ${signo(pts.elite)}, jefe ${signo(pts.jefe)}, día perfecto ${signo(
          pts.diaPerfecto,
        )}, tramo de margen antes del plazo ${signo(pts.tramoDeMargen)} (hasta ${pts.tramosDeMargenMax}), plaza sin comprar ${signo(
          pts.plazaSinComprar,
        )} y unidad viva ${signo(pts.unidadViva)}.`,
        `Restan: cicatriz ${signo(pts.cicatriz)}, maldición ${signo(pts.maldicion)} y muerte ${signo(pts.muerte)}. Con muerte permanente, el total vale × ${coma(
          mp.multPuntuacion,
        )}.`,
      ],
    },
  ];
}

/** Entradas cuyo título o texto contienen la búsqueda (sin acentos ni mayúsculas); vacía = todas. */
export function buscarReglas(reglas: readonly ReglaSenda[], q: string): ReglaSenda[] {
  const n = normalizeText(q.trim());
  if (!n) return [...reglas];
  return reglas.filter((r) => normalizeText([r.titulo, ...r.parrafos].join(" ")).includes(n));
}

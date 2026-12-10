/**
 * Previsión de golpes para la pantalla de combate (D-6 y D-8; DEC-095, DEC-079).
 *
 * Todo lo que hay aquí es PRESENTACIÓN de `previewStrike` del núcleo: tramos de la barra de vida, textos del
 * bocadillo y la frase corta del desglose. No hay fórmulas ni se resuelve el motor: las cifras son las que da el
 * núcleo y aquí solo se eligen, se redondean y se ponen en palabras.
 *
 * Nada supone el tamaño de las cifras ni que haya banda: si `min == max` se enseña un solo número (la ola siguiente
 * quita la aleatoriedad del daño y reescala los PV).
 */
import type { Attr, Catalog } from "@perfectday/content";
import {
  inBounds,
  manhattan,
  previewStrike,
  shapeCells,
  unitAt,
  type Cell,
  type CritCause,
  type CritReason,
  type DesgloseGolpe,
  type MatchState,
  type PreviewSources,
  type PrevisionGolpe,
  type StrikePreviewOk,
  type Sumando,
  type UnitState,
} from "@perfectday/rules-core";

// ---- Caché ---------------------------------------------------------------------------------------------------------

/**
 * D-8: la previsión se pide en cada repintado (menú de acciones, ventana de la unidad, bocadillo, barras). El estado
 * de la partida es inmutable, así que se guarda por identidad del estado y se libera con él.
 */
const CACHE = new WeakMap<MatchState, Map<string, StrikePreviewOk | null>>();

export interface PeticionPrevision {
  readonly attackerId: string;
  readonly actionId: string;
  readonly target: Cell;
  /** Casilla hipotética desde la que golpea (por defecto, la suya). */
  readonly from?: Cell;
  readonly fuentes?: PreviewSources | undefined;
}

/** Previsión del núcleo (con desglose), o null si el motor rechazaría la intención. DEC-095 */
export function prevision(
  state: MatchState,
  catalog: Catalog,
  p: PeticionPrevision,
): StrikePreviewOk | null {
  let porEstado = CACHE.get(state);
  if (!porEstado) {
    porEstado = new Map();
    CACHE.set(state, porEstado);
  }
  const clave = `${p.attackerId}|${p.actionId}|${p.target[0]},${p.target[1]}|${p.from ? `${p.from[0]},${p.from[1]}` : ""}|${p.fuentes ? "f" : ""}`;
  const hit = porEstado.get(clave);
  if (hit !== undefined) return hit;
  const r = previewStrike(state, catalog, {
    attackerId: p.attackerId,
    actionId: p.actionId,
    target: p.target,
    ...(p.from ? { from: p.from } : {}),
    ...(p.fuentes ? { fuentes: p.fuentes } : {}),
  });
  const out = r.ok ? r : null;
  porEstado.set(clave, out);
  return out;
}

// ---- Tramos de la barra de vida (D-6) -----------------------------------------------------------------------------

export type MarcaLetal = "seguro" | "posible" | "no";

/**
 * D-6: lo que un golpe previsto le hace a la barra de vida de una unidad, en PV y en fracción de su vida máxima.
 * De izquierda a derecha la barra queda: `queda` (lo que conserva seguro) · `posible` (rayado) · `seguro` (sólido)
 * y, vacío, lo que ya había perdido. En una cura, tras la vida actual van `seguro` y `posible` como vida que gana.
 */
export interface TramosBarra {
  readonly unitId: string;
  readonly pv: number;
  readonly maxPv: number;
  readonly cura: boolean;
  /** PV que pierde (o gana) seguro y PV de más que puede perder (o ganar) en lo normal. */
  readonly seguroPv: number;
  readonly posiblePv: number;
  /** Fracciones de la vida máxima (0..1). */
  readonly queda: number;
  readonly seguro: number;
  readonly posible: number;
  readonly letal: MarcaLetal;
  /** Probabilidad de que muera (0..1), contando que el golpe puede no ocurrir. */
  readonly letalProb: number;
  /** Ataque preparado o contraataque condicionado: el golpe no es inmediato o puede no llegar. */
  readonly diferidoUt: number | null;
  /** Probabilidad de que el golpe ocurra (1 para el objetivo de un arma). */
  readonly prob: number;
  /** Sin banda: daño mínimo y máximo coinciden. */
  readonly unico: boolean;
}

const EPS = 1e-9;
const frac = (v: number, max: number) => (max > 0 ? Math.max(0, Math.min(1, v / max)) : 0);

/**
 * D-6: tramos de la barra para un golpe previsto.
 *
 * Decisión: el tramo sólido es el daño seguro (`min`) y el rayado llega hasta el tope de la banda típica (`p90`, lo
 * que pasa 9 de cada 10 veces), no hasta `max`. Con la fórmula actual el máximo es un crítico raro que casi siempre
 * vacía la barra entera: pintarlo como «posible» diría lo mismo en todos los golpes y no ayudaría a decidir. El caso
 * extremo no se esconde: lo cubre la marca de «puede derribarlo» (`letal: "posible"`) y la frase «Quita entre A y B».
 * Si el golpe puede no ocurrir (fallo del hechizo, contraataque que depende de que el rival sobreviva), nada es
 * seguro: todo el daño pasa al tramo rayado y la marca letal, como mucho, es «posible».
 */
export function tramosBarra(
  g: PrevisionGolpe,
  opts: { readonly diferidoUt?: number | null } = {},
): TramosBarra {
  const prob = Math.max(0, Math.min(1, g.probabilidad));
  const cierto = prob >= 1 - EPS;
  if (g.cura) {
    const hueco = Math.max(0, g.maxPv - g.pv);
    const seguroPv = cierto ? Math.min(g.min, hueco) : 0;
    const hasta = Math.min(g.tipico.p90, hueco);
    const posiblePv = Math.max(0, hasta - seguroPv);
    return {
      unitId: g.unitId,
      pv: g.pv,
      maxPv: g.maxPv,
      cura: true,
      seguroPv,
      posiblePv,
      queda: frac(g.pv, g.maxPv),
      seguro: frac(seguroPv, g.maxPv),
      posible: frac(posiblePv, g.maxPv),
      letal: "no",
      letalProb: 0,
      diferidoUt: opts.diferidoUt ?? null,
      prob,
      unico: g.min === g.max,
    };
  }
  const seguroPv = cierto ? Math.min(g.min, g.pv) : 0;
  const hasta = Math.min(Math.max(g.tipico.p90, g.min), g.pv);
  const posiblePv = Math.max(0, hasta - seguroPv);
  const letal: MarcaLetal =
    g.letal.seguro && cierto ? "seguro" : g.letal.posible ? "posible" : "no";
  return {
    unitId: g.unitId,
    pv: g.pv,
    maxPv: g.maxPv,
    cura: false,
    seguroPv,
    posiblePv,
    queda: frac(g.pv - seguroPv - posiblePv, g.maxPv),
    seguro: frac(seguroPv, g.maxPv),
    posible: frac(posiblePv, g.maxPv),
    letal,
    letalProb: prob * g.letal.probabilidad,
    diferidoUt: opts.diferidoUt ?? null,
    prob,
    unico: g.min === g.max,
  };
}

/** D-6 (petición de Miki): la barra de vida es verde SOLO con la vida completa; roja en cuanto falta algo. */
export function tonoVida(pv: number, maxPv: number): "completa" | "herida" {
  return maxPv > 0 && Math.round(pv) >= Math.round(maxPv) ? "completa" : "herida";
}

/** Colores de la barra de vida (tablero y ventana de la unidad). */
export const COLOR_VIDA = { completa: 0x55d16a, herida: 0xe2533f } as const;
/** Los mismos colores para CSS (barras de la compañía en la cabecera de La Senda). */
export const COLOR_VIDA_CSS = { completa: "#55d16a", herida: "#e2533f" } as const;

/** D-6: barras de vida a pintar para una previsión: el objetivo, el resto de afectados y el atacante (contraataque). */
export function barrasPrevistas(p: StrikePreviewOk): readonly TramosBarra[] {
  const ut = p.preparado?.ut ?? null;
  const out: TramosBarra[] = [];
  const add = (g: PrevisionGolpe | null) => {
    if (!g || out.some((b) => b.unitId === g.unitId)) return;
    if (g.max <= 0 && g.estados.length === 0) return;
    out.push(tramosBarra(g, { diferidoUt: ut }));
  };
  add(p.objetivo);
  for (const g of p.otros) add(g);
  if (p.contraataque && p.contraataque.probabilidad > 0) add(p.contraataque);
  return out;
}

// ---- Textos (D-8) --------------------------------------------------------------------------------------------------

const n = (v: number) => String(Math.round(v));

/** «A–B», o un solo número si coinciden (PV enteros, DEC-018). */
export function banda(a: number, b: number): string {
  const [x, y] = [Math.round(a), Math.round(b)];
  return x === y ? String(x) : `${Math.min(x, y)}–${Math.max(x, y)}`;
}

/** Cifra principal del bocadillo y del menú: lo normal (banda típica), o un solo número sin banda. */
export function cifraPrincipal(g: PrevisionGolpe): string {
  return g.min === g.max ? n(g.min) : banda(g.tipico.p10, g.tipico.p90);
}

/** Ola 3.1: cifra principal sin pasar de la vida que le queda al objetivo (bocadillo del pronóstico). */
export function cifraRecortada(g: PrevisionGolpe): string {
  if (g.cura) return cifraPrincipal(g);
  const tope = (v: number) => Math.min(v, g.pv);
  return g.min === g.max ? n(tope(g.min)) : banda(tope(g.tipico.p10), tope(g.tipico.p90));
}

/**
 * D-8: «Quita entre A y B PV (lo normal: C–D)». Sin banda, «Quita A PV»; si lo normal coincide con los extremos, se
 * omite el paréntesis. En una cura, «Cura …».
 */
export function textoImporte(g: PrevisionGolpe): string {
  const verbo = g.cura ? "Cura" : "Quita";
  if (g.max <= 0) return g.cura ? "No cura nada" : "No hace daño";
  // Ola 3.1: no se promete más daño del que le queda al objetivo («Quita 60 PV (de 135)»); el golpe entero, entre
  // paréntesis. Solo presentación de las cifras del núcleo (DEC-079), como la pastilla de intención (DEC-098).
  if (!g.cura && Math.round(g.max) > Math.round(g.pv)) {
    const pv = Math.round(g.pv);
    const entero = banda(g.min, g.max);
    if (Math.round(g.min) >= pv) return `Quita ${pv} PV (de ${entero})`;
    const normal = banda(g.tipico.p10, g.tipico.p90);
    const extra = normal === entero ? "" : `; lo normal: ${normal}`;
    return `Quita entre ${n(g.min)} y ${pv} PV (golpe de ${entero}${extra})`;
  }
  if (Math.round(g.min) === Math.round(g.max)) return `${verbo} ${n(g.min)} PV`;
  const normal = banda(g.tipico.p10, g.tipico.p90);
  const extremos = banda(g.min, g.max);
  return normal === extremos
    ? `${verbo} entre ${n(g.min)} y ${n(g.max)} PV`
    : `${verbo} entre ${n(g.min)} y ${n(g.max)} PV (lo normal: ${normal})`;
}

const pct = (p: number) => {
  const v = Math.round(p * 100);
  return p > 0 && v === 0 ? "menos del 1 %" : p < 1 && v === 100 ? "más del 99 %" : `${v} %`;
};

/**
 * D-8: cómo queda la unidad. «Lo derriba» si muere seguro; «Puede derribarlo (N %)» si muere con alguna tirada;
 * si no, «Lo deja en X–Y PV» (lo normal). `propia`: la unidad es la del jugador («Te derriba», «Te deja en…»).
 */
export function textoResultado(g: PrevisionGolpe, propia = false): string {
  const t = tramosBarra(g);
  if (g.cura) return `${propia ? "Te" : "Lo"} deja en ${restante(g)} PV`;
  if (t.letal === "seguro") return propia ? "Te derriba" : "Lo derriba";
  if (t.letal === "posible")
    return `${propia ? "Puede derribarte" : "Puede derribarlo"} (${pct(g.letal.probabilidad * t.prob)})`;
  return `${propia ? "Te" : "Lo"} deja en ${restante(g)} PV`;
}

function restante(g: PrevisionGolpe): string {
  const r = g.pvRestantes;
  return g.min === g.max ? n(r.min) : banda(r.tipico.p10, r.tipico.p90);
}

/** Nombres cortos de los atributos para la frase del desglose. */
export const NOMBRE_ATRIBUTO: Readonly<Record<Attr, string>> = {
  ATQ: "Ataque",
  DEF: "Defensa",
  FUE: "Fuerza",
  RES: "Resistencia",
  INI: "Iniciativa",
  VIT: "Vitalidad",
  AM: "Magia",
  MOV: "Movimiento",
};

/** Número de la frase: entero tal cual; con decimales, uno y coma. */
const num = (v: number) => {
  const r = Math.round(v * 10) / 10;
  return Number.isInteger(r) ? String(r) : r.toFixed(1).replace(".", ",");
};
const signoPct = (f: number) => `${f >= 0 ? "+" : "−"}${Math.round(Math.abs(f) * 100)} %`;

/** Quién mira: de quién es la unidad del jugador en el golpe («tu»), o de nadie (ambos por su nombre genérico). */
export type Voz = "atacante" | "defensor";

export interface CausaDesglose {
  readonly clave:
    "critico" | "base" | "ventaja" | "apoyo" | "estado" | "ajuste" | "distancia" | "minimo";
  readonly texto: string;
  /** Peso relativo en el resultado (para elegir las de mayor peso). */
  readonly peso: number;
}

export interface FraseDesglose {
  /** Una sola frase corta, en lenguaje natural, con como mucho tres causas. */
  readonly frase: string;
  readonly causas: readonly CausaDesglose[];
  /** DEC-096: «Crítico: …» si el golpe es crítico por una condición visible; va al principio de la frase. */
  readonly critico: string | null;
  /** La frase sin su parte de crítico. */
  readonly resto: string;
}

// ---- Crítico condicional (DEC-096) --------------------------------------------------------------------------------

/** Cómo se dice que una unidad lleva un estado: «está Envenenado», «está En llamas», «sufre Veneno fuerte». */
function llevaEstado(nombre: string): string {
  const adjetivo = /^En /.test(nombre) || (/(ado|ido)$/.test(nombre) && !nombre.includes(" "));
  return `${adjetivo ? "está" : "sufre"} ${nombre}`;
}

/**
 * DEC-096 (D-2): POR QUÉ el golpe será crítico, con las causas que da el núcleo (`criticoMotivos` de
 * `previewStrike`; aquí no se evalúa ninguna condición, DEC-079): «Crítico: ataque preparado», «Crítico: el
 * objetivo está Envenenado», «Crítico: te apoya Elvira». Las causas no se acumulan, así que se dice una sola, la
 * primera. Null si el golpe no es crítico o el crítico va por tirada (reglas originales).
 */
export function textoCritico(g: PrevisionGolpe, voz: Voz = "atacante"): string | null {
  const m: CritReason | undefined = g.criticoMotivos[0];
  if (!m) return null;
  switch (m.causa) {
    case "preparado":
      return "Crítico: ataque preparado";
    case "estado": {
      const quien = voz === "atacante" ? "el objetivo" : "tu unidad";
      const st = m.estados[0];
      return st
        ? `Crítico: ${quien} ${llevaEstado(st.nombre)}`
        : `Crítico: ${quien} tiene un estado alterado`;
    }
    case "apoyo": {
      const a = m.apoyos[0];
      const quien = voz === "atacante" ? "te" : "lo";
      return a ? `Crítico: ${quien} apoya ${a.nombre}` : "Crítico: golpe con apoyo";
    }
  }
}

/** D-8: como mucho tres causas en la frase. */
export const MAX_CAUSAS = 3;

/**
 * D-8 (petición de Miki: «sencillo, aunque sea un resumen o verdad a medias»): una frase corta que explica lo
 * esencial del golpe a partir del `desglose` del núcleo. La primera causa es siempre la base («Espada 3 + tu Fuerza 2
 * − su Resistencia 2»); después, las de mayor peso entre la ventaja de ataque sobre defensa, apoyos, estados,
 * ajustes (rango, reliquias, luz…) y la distancia. Crítico, roce y suerte se dejan para el detalle completo.
 * `voz`: de quién es la unidad del jugador («tu»); la otra es «su». `nombres`: nombre de cada unidad de la partida.
 */
export function fraseDesglose(
  g: PrevisionGolpe,
  voz: Voz = "atacante",
  nombres: Readonly<Record<string, string>> = {},
): FraseDesglose {
  const d = g.desglose;
  // DEC-096: el crítico condicional abre la frase y cuenta como una de sus causas.
  const critico = textoCritico(g, voz);
  if (!d) return conCritico(critico, []);
  const tu = (lado: "atacante" | "defensor") => (lado === voz ? "tu" : "su");
  switch (d.formula) {
    case "estado":
      return una(
        g.estados.length > 0
          ? `No hace daño: aplica ${lista(g.estados.map((e) => e.nombre))}`
          : "No hace daño",
      );
    case "muerte":
      return una("Mata al objetivo si el hechizo sale");
    case "porcentajeVit":
      return una(d.sumandos[0]?.etiqueta ? `Quita el ${d.sumandos[0].etiqueta}` : "Daño fijo");
    case "plano":
    case "cura": {
      const s = d.sumandos[0];
      const attr = s?.attr ? `${tu("atacante")} ${NOMBRE_ATRIBUTO[s.attr]}` : "el hechizo";
      return una(
        d.formula === "cura"
          ? `Cura según ${attr}, como mucho lo que ha perdido`
          : `Daño fijo según ${attr}: no depende de su defensa`,
      );
    }
    case "golpe":
      break;
  }

  const bruto = d.sumandos.filter((s) => s.parte === "bruto");
  const suma = (xs: readonly Sumando[]) => xs.reduce((t, s) => t + s.valor, 0);
  const arma = bruto.find((s) => s.clave === "arma");
  const deLado = (lado: "atacante" | "defensor") =>
    bruto.filter((s) => s.lado === lado && s.attr !== null && s.clave !== "arma");
  const att = deLado("atacante");
  const def = deLado("defensor");
  const suelo = bruto.find((s) => s.clave === "suelo");

  // Base: «Espada 3 + tu Fuerza 2 − su Resistencia 2» (los ajustes de cada atributo van ya sumados en él).
  const partes: string[] = [];
  if (arma) partes.push(`${arma.origen?.nombre ?? "Arma"} ${num(arma.valor)}`);
  const attAttr = att[0]?.attr;
  if (attAttr && Math.abs(suma(att)) > EPS)
    partes.push(`+ ${tu("atacante")} ${NOMBRE_ATRIBUTO[attAttr]} ${num(suma(att))}`);
  const defAttr = def[0]?.attr;
  if (defAttr && Math.abs(suma(def)) > EPS)
    partes.push(`− ${tu("defensor")} ${NOMBRE_ATRIBUTO[defAttr]} ${num(-suma(def))}`);
  let base = partes.join(" ");
  if (suelo && Math.abs(suelo.valor) > EPS)
    base = base
      ? `${base} (se queda en el mínimo, ${num(d.bruto ?? 0)})`
      : `Daño mínimo ${num(d.bruto ?? 0)}`;
  const causas: CausaDesglose[] = [];
  if (base) causas.push({ clave: "base", texto: base, peso: Infinity });

  const otras: CausaDesglose[] = [];
  // Ventaja de ataque sobre defensa: mueve el multiplicador de impacto.
  const v = d.ventaja;
  if (v && Math.abs(v.efecto) > EPS) {
    const a = NOMBRE_ATRIBUTO[v.ataque.attr];
    const b = NOMBRE_ATRIBUTO[v.defensa.attr];
    otras.push({
      clave: "ventaja",
      texto:
        v.efecto > 0
          ? `${tu("atacante")} ${a} supera a ${tu("defensor")} ${b} (${signoPct(v.efecto)})`
          : `${tu("defensor")} ${b} supera a ${tu("atacante")} ${a} (${signoPct(v.efecto)})`,
      peso: Math.abs(v.efecto),
    });
  }
  // Apoyos, estados y ajustes: agrupados por su origen; su peso es lo que mueven el resultado.
  const brutoTotal = Math.max(Math.abs(d.bruto ?? 0), 0.5);
  const grupos = new Map<
    string,
    { s: Sumando; bruto: number; impacto: number; attrs: Set<Attr> }
  >();
  for (const s of d.sumandos) {
    if (s.clave !== "apoyo" && s.clave !== "estado" && s.clave !== "ajuste") continue;
    // El rango y el mínimo de un atributo son parte de la unidad (ya van en «tu Fuerza 2»): no son una causa aparte.
    if (s.origen?.causa === "rango" || s.origen?.causa === "suelo") continue;
    const k = `${s.clave}|${s.origen?.id ?? s.etiqueta}|${s.origen?.unitId ?? ""}|${s.lado ?? ""}`;
    const gr = grupos.get(k) ?? { s, bruto: 0, impacto: 0, attrs: new Set<Attr>() };
    if (s.parte === "bruto") gr.bruto += s.valor;
    else if (s.parte === "impacto") gr.impacto += s.valor;
    if (s.attr) gr.attrs.add(s.attr);
    grupos.set(k, gr);
  }
  for (const gr of grupos.values()) {
    const peso = Math.abs(gr.bruto) / brutoTotal + Math.abs(gr.impacto);
    if (peso <= EPS) continue;
    const efecto = [
      Math.abs(gr.impacto) > EPS ? signoPct(gr.impacto) : "",
      Math.abs(gr.bruto) > EPS ? `${gr.bruto > 0 ? "+" : "−"}${num(Math.abs(gr.bruto))}` : "",
    ]
      .filter(Boolean)
      .join(", ");
    const o = gr.s.origen;
    const nombre = o?.nombre ?? gr.s.etiqueta;
    // De quién es el estado o el ajuste: «tu Marchito (−2)», «su Coraza arcana (−30 %)».
    const de = gr.s.lado ? `${tu(gr.s.lado)} ` : "";
    const texto =
      gr.s.clave === "apoyo"
        ? `apoyo de ${(o?.unitId ? nombres[o.unitId] : undefined) ?? nombre} (${efecto})`
        : `${de}${nombre} (${efecto})`;
    otras.push({ clave: gr.s.clave as "apoyo" | "estado" | "ajuste", texto, peso });
  }
  const dist = d.sumandos.filter((s) => s.clave === "distancia");
  const distBruto = suma(dist.filter((s) => s.parte === "bruto"));
  const distImp = suma(dist.filter((s) => s.parte === "impacto"));
  if (Math.abs(distBruto) > EPS || Math.abs(distImp) > EPS)
    otras.push({
      clave: "distancia",
      texto: "pierde fuerza con la distancia",
      peso: Math.abs(distBruto) / brutoTotal + Math.abs(distImp),
    });
  otras.sort((a, b) => b.peso - a.peso);
  // Quien da el apoyo ya sale en «Crítico: te apoya…»: no se repite como causa aparte.
  const porApoyo = g.criticoMotivos[0]?.causa === "apoyo";
  const resto = porApoyo ? otras.filter((c) => c.clave !== "apoyo") : otras;
  causas.push(...resto.slice(0, MAX_CAUSAS - causas.length - (critico ? 1 : 0)));
  return conCritico(critico, causas);
}

/** Monta la frase: «Crítico: … · causa; causa» (sin crítico, solo las causas). */
function conCritico(critico: string | null, causas: readonly CausaDesglose[]): FraseDesglose {
  const resto = causas.map((c) => c.texto).join("; ");
  return {
    frase: [critico, resto].filter(Boolean).join(" · "),
    causas: critico
      ? [{ clave: "critico", texto: critico, peso: Infinity }, ...causas]
      : [...causas],
    critico,
    resto,
  };
}

const una = (texto: string): FraseDesglose =>
  conCritico(null, [{ clave: "base", texto, peso: Infinity }]);

function lista(xs: readonly string[]): string {
  if (xs.length <= 1) return xs[0] ?? "";
  return `${xs.slice(0, -1).join(", ")} y ${xs.at(-1) ?? ""}`;
}

/** D-8: frase del desglose con los nombres de la partida (quién da cada apoyo). */
export function fraseDeGolpe(state: MatchState, g: PrevisionGolpe, voz: Voz): FraseDesglose {
  return fraseDesglose(
    g,
    voz,
    Object.fromEntries(Object.values(state.units).map((u) => [u.id, u.name])),
  );
}

/** D-8: el detalle completo del desglose (popup de ayuda opcional), una línea por sumando. */
export function detalleDesglose(d: DesgloseGolpe | null): readonly string[] {
  if (!d) return [];
  const out: string[] = [];
  const linea = (s: Sumando) =>
    s.parte === "impacto"
      ? `${s.etiqueta}: ${signoPct(s.valor)}`
      : `${s.etiqueta}: ${s.valor >= 0 ? "+" : "−"}${num(Math.abs(s.valor))}`;
  const bruto = d.sumandos.filter((s) => s.parte === "bruto");
  const impacto = d.sumandos.filter((s) => s.parte === "impacto");
  const plano = d.sumandos.filter((s) => s.parte === "plano");
  if (bruto.length > 0) {
    out.push(`Fuerza del golpe: ${num(d.bruto ?? 0)}`);
    out.push(...bruto.map((s) => `· ${linea(s)}`));
  }
  if (impacto.length > 0) {
    out.push(`Impacto: ×${num2(d.impacto ?? 1)}`);
    out.push(...impacto.map((s) => `· ${linea(s)}`));
  }
  for (const s of plano) out.push(s.etiqueta);
  if (d.suerte && Math.abs(d.suerte.max - d.suerte.min) > EPS)
    out.push(`Suerte: el impacto va de ×${num2(d.suerte.min)} a ×${num2(d.suerte.max)}`);
  // DEC-096: con el crítico condicional no hay probabilidad: el golpe es crítico o no.
  if (d.critico && d.critico.probabilidad >= 1 - EPS)
    out.push(`Crítico: ×${num2(d.critico.multiplicador)}`);
  else if (d.critico && d.critico.probabilidad > 0)
    out.push(`Crítico (${pct(d.critico.probabilidad)}): ×${num2(d.critico.multiplicador)}`);
  if (d.roce && d.roce.probabilidad > 0)
    out.push(`Roce (${pct(d.roce.probabilidad)}): ×${num2(d.roce.multiplicador)}`);
  // DEC-096: sin tiradas, la cifra central ES el resultado (crítico incluido); con ellas, el punto medio.
  const conAzar =
    (d.suerte !== null && Math.abs(d.suerte.max - d.suerte.min) > EPS) ||
    (d.critico !== null && d.critico.probabilidad > EPS && d.critico.probabilidad < 1 - EPS) ||
    (d.roce !== null && d.roce.probabilidad > EPS);
  if (d.formula === "golpe")
    out.push(`${conAzar ? "Sin suerte ni crítico" : "Resultado"}: ${n(d.central)} PV`);
  return out;
}

const num2 = (v: number) => {
  const r = Math.round(v * 100) / 100;
  return Number.isInteger(r) ? String(r) : r.toFixed(2).replace(/0$/, "").replace(".", ",");
};

/** D-8: «El hechizo puede fallar (10 %)», solo si el acierto es menor que el 100 % (el fallo de un hechizo). */
export function textoAcierto(p: StrikePreviewOk): string | null {
  const falla = p.fallo?.probabilidad ?? 0;
  if (falla <= EPS) return null;
  return `El hechizo puede fallar (${pct(falla)})`;
}

// ---- Objetivos que recibirían crítico (DEC-096) ---------------------------------------------------------------------

export interface ObjetivoCritico {
  readonly unitId: string;
  readonly cell: Cell;
  /** «Crítico: el objetivo está Envenenado» (para el `title` y el lector de pantalla). */
  readonly texto: string;
  readonly causa: CritCause;
}

/**
 * DEC-096 (D-2): al elegir un arma o un hechizo, qué unidades de las casillas objetivo recibirían un golpe crítico
 * y por qué. Lo dice `previewStrike` casilla a casilla (DEC-079, DEC-095); con el crítico por tirada no marca a
 * nadie.
 */
export function objetivosCriticos(
  state: MatchState,
  catalog: Catalog,
  attackerId: string,
  actionId: string,
  cells: readonly Cell[],
  fuentes?: PreviewSources,
): readonly ObjetivoCritico[] {
  const out: ObjetivoCritico[] = [];
  for (const cell of cells) {
    const u = unitAt(state, cell);
    if (!u?.alive) continue;
    const g = prevision(state, catalog, { attackerId, actionId, target: cell, fuentes })?.objetivo;
    const causa = g?.criticoMotivos[0]?.causa;
    const texto = g ? textoCritico(g) : null;
    if (!g || !causa || !texto || g.unitId !== u.id || g.max <= 0) continue;
    out.push({ unitId: u.id, cell, texto, causa });
  }
  return out;
}

// ---- Daño de un arma o hechizo en el menú (D-8) --------------------------------------------------------------------

export interface DanoAccion {
  /** Físico (arma), mágico (hechizo que daña), cura o estado (no cambia los PV). */
  readonly tipo: "fisico" | "magico" | "cura" | "estado";
  /** Cifra corta: lo normal («165–442») o un número; en un estado, su nombre. */
  readonly texto: string;
  /** Contra quién está calculado. */
  readonly contraId: string;
  readonly contra: string;
  /** No hay objetivo señalado: es el daño de referencia contra el enemigo más cercano. */
  readonly referencia: boolean;
  /** Golpea desde donde está (false: calculado como si estuviera a su alcance). */
  readonly alAlcance: boolean;
  /** Frase completa para el `title` y el lector de pantalla. */
  readonly frase: string;
}

/** Icono de cada tipo de daño (D-8: físico o mágico, nunca solo el color). */
export const ICONO_DANO: Readonly<Record<DanoAccion["tipo"], string>> = {
  fisico: "ui.attr.fue",
  magico: "ui.attr.am",
  cura: "ui.senda.curar",
  estado: "ui.recurso.afliccion",
};

const ETIQUETA_DANO: Readonly<Record<DanoAccion["tipo"], string>> = {
  fisico: "Daño físico",
  magico: "Daño mágico",
  cura: "Cura",
  estado: "Estado",
};

/** Casilla libre (o la propia) más cercana al atacante desde la que la acción alcanza `target`. */
function casillaDeGolpe(
  state: MatchState,
  catalog: Catalog,
  u: UnitState,
  actionId: string,
  target: Cell,
): Cell | null {
  const reach = (catalog.weapons[actionId] ?? catalog.spells[actionId])?.reach;
  if (!reach) return null;
  // Las formas de alcance son simétricas: las casillas desde las que se alcanza `target` son las de la forma
  // centrada en él.
  const libres = shapeCells(reach, target, state.map).filter((c) => {
    if (!inBounds(state.map, c)) return false;
    const occ = unitAt(state, c);
    if (occ && occ.id !== u.id) return false;
    const tid = state.map.terrain[c[1]]?.[c[0]];
    return tid !== undefined && catalog.terrains[tid]?.passable === true;
  });
  libres.sort((a, b) => manhattan(a, u.pos) - manhattan(b, u.pos));
  return libres[0] ?? null;
}

/** Unidad de referencia de una acción: el enemigo vivo más cercano (para una cura, el aliado más cercano). */
function objetivoDeReferencia(state: MatchState, u: UnitState, cura: boolean): UnitState | null {
  const cands = state.unitOrder
    .map((id) => state.units[id])
    .filter((x): x is UnitState => !!x?.alive && x.id !== u.id && (x.side === u.side) === cura);
  cands.sort((a, b) => manhattan(a.pos, u.pos) - manhattan(b.pos, u.pos));
  return cands[0] ?? null;
}

/**
 * D-8: daño de un arma o hechizo de `unitId` para el menú de acciones y la ventana de la unidad: contra la unidad
 * señalada o, sin ella, contra el enemigo más cercano (daño de referencia). Si no la alcanza desde donde está, se
 * calcula desde la casilla libre más cercana que sí la alcanza (`previewStrike` admite una casilla hipotética).
 * Sale entero del núcleo (DEC-079, DEC-095); null si no hay contra quién calcularlo.
 */
export function danoDeAccion(
  state: MatchState,
  catalog: Catalog,
  unitId: string,
  actionId: string,
  objetivoId: string | null = null,
  fuentes?: PreviewSources,
): DanoAccion | null {
  const u = state.units[unitId];
  if (!u?.alive || state.status !== "playing") return null;
  const spell = catalog.spells[actionId];
  const cura = spell?.effect.kind === "heal";
  const senalada = objetivoId ? state.units[objetivoId] : undefined;
  // La señalada vale si la acción va con ella: un arma, contra un rival; una cura, sobre un aliado.
  const valida =
    senalada?.alive && senalada.id !== u.id && (senalada.side === u.side) === cura
      ? senalada
      : null;
  const t = valida ?? objetivoDeReferencia(state, u, cura);
  if (!t) return null;
  let p = prevision(state, catalog, { attackerId: u.id, actionId, target: t.pos, fuentes });
  let alAlcance = true;
  if (!p) {
    const from = casillaDeGolpe(state, catalog, u, actionId, t.pos);
    if (!from) return null;
    p = prevision(state, catalog, { attackerId: u.id, actionId, target: t.pos, from, fuentes });
    alAlcance = false;
  }
  const g = p?.objetivo;
  if (!p || !g) return null;
  const tipo: DanoAccion["tipo"] = g.cura
    ? "cura"
    : g.max <= 0
      ? "estado"
      : p.tipo === "hechizo"
        ? "magico"
        : "fisico";
  // DEC-120: como el pronóstico (DEC-104), la cifra del menú no pasa de la vida que le queda al objetivo.
  const texto = tipo === "estado" ? (g.estados[0]?.nombre ?? "sin daño") : cifraRecortada(g);
  const referencia = valida === null;
  const donde = alAlcance ? "" : " si lo tuviera a su alcance";
  const frase =
    tipo === "estado"
      ? `${p.nombre} no hace daño: aplica ${lista(g.estados.map((e) => e.nombre)) || "un estado"} a ${t.name}`
      : `${ETIQUETA_DANO[tipo]} de ${p.nombre} contra ${t.name}${referencia ? (cura ? " (el aliado más cercano)" : " (el enemigo más cercano)") : ""}${donde}: ${textoImporte(g).replace(/^(Quita|Cura) /, "")}`;
  return {
    tipo,
    texto,
    contraId: t.id,
    contra: t.name,
    referencia,
    alAlcance,
    frase,
  };
}

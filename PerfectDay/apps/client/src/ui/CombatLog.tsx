/**
 * Registro de combate textual no bloqueante (HU-037): se desplaza solo, sin modales; detalle de tiradas.
 * DEC-077: cada línea lleva el icono del inventario de ESP-011 §4 que corresponde a su suceso.
 * DEC-084: va bajo el tablero, ocupa todo el ancho y distingue cada línea por categoría (icono en una
 * pastilla de su color y filete), por bando (nombres en el color del bando: propio azul, rival rojo) y por
 * tipografía (nombres y PV en negrita, detalle en letra menor). El texto no cambia: solo se segmenta.
 * P-08: los nombres ya no llevan el código de la partida; pasar el ratón (o enfocar) un nombre señala esa unidad en
 * el tablero (`onHover`, el mismo resalte que la línea de tiempo) y su id queda en `data-unidad`.
 */
import { useEffect, useRef } from "react";
import type { Side } from "@perfectday/content";
import type { LogLine } from "../game/combatLog";
import { Icono } from "./base/Icono";

/** Icono de una línea del registro, por su tono y su texto (el registro no cambia de formato). */
export function iconoLinea(l: LogLine): string {
  if (l.tone === "muerte") return "ui.recurso.muerte";
  if (l.tone === "fin") return "ui.senda.jefe";
  const t = l.text;
  if (/«¡A por ellos!»/.test(t)) return "ui.combate.cargar";
  // A-14 (ola 6): el movimiento ya no lleva coordenadas («se mueve · 8 UT»); se reconoce por su tipo o su texto.
  if (l.kind === "UnitMoved" || / se mueve( a | ·)/.test(t)) return "ui.combate.mov";
  if (/ prepara |ataque preparado/.test(t)) return "ui.tiempo.carga";
  if (/ lanza | falla .*PM/.test(t)) return "ui.combate.hechizo";
  // A-08: aplicar, sufrir el efecto periódico y perder un estado llevan el icono de estado.
  if (/ sufre | gana .* UT\)$| se libra de | se queda sin | PV por /.test(t))
    return "ui.recurso.afliccion";
  if (/termina su activación/.test(t)) return "ui.combate.terminar";
  if (/^Se activa /.test(t)) return "ui.tiempo.ut";
  if (l.tone === "combate") return /cura|recupera/.test(t) ? "ui.senda.curar" : "ui.combate.espada";
  return "ui.accion.info";
}

/** Categoría visual de una línea (DEC-084): decide el color de su icono y de su filete. */
export type CategoriaLinea =
  | "golpe"
  | "cura"
  | "muerte"
  | "mover"
  | "preparar"
  | "hechizo"
  | "estado"
  | "turno"
  | "fin"
  | "info";

export function categoriaLinea(l: LogLine): CategoriaLinea {
  if (l.tone === "muerte") return "muerte";
  if (l.tone === "fin") return "fin";
  const t = l.text;
  switch (iconoLinea(l)) {
    case "ui.combate.mov":
    case "ui.combate.cargar":
      return "mover";
    case "ui.tiempo.carga":
      return "preparar";
    case "ui.combate.hechizo":
      return / recibe .* de /.test(t) ? "golpe" : "hechizo";
    case "ui.recurso.afliccion":
      return "estado";
    case "ui.combate.terminar":
    case "ui.tiempo.ut":
      return "turno";
    case "ui.senda.curar":
      return "cura";
    case "ui.combate.espada":
      return / pierde /.test(t) || / recibe /.test(t) || / de daño/.test(t) ? "golpe" : "estado";
    default:
      return "info";
  }
}

interface Segmento {
  readonly texto: string;
  /** null: texto normal; «actor»/«objetivo»: nombre de unidad; «pv»: cantidad de PV. */
  readonly tipo: "actor" | "objetivo" | "pv" | null;
  readonly lado?: Side;
  /** P-08: id de la unidad en la partida (para señalarla en el tablero). */
  readonly unidad?: string;
}

/**
 * Parte el texto de una línea en segmentos: los nombres de sus unidades (para pintarlos del color de su
 * bando) y las cantidades de PV (en negrita). Concatenados dan el texto original exacto.
 */
export function segmentosLinea(l: LogLine): readonly Segmento[] {
  const marcas: { ini: number; fin: number; seg: Segmento }[] = [];
  const marcar = (
    label: string,
    tipo: "actor" | "objetivo",
    lado: Side,
    unidad: string | undefined,
    desde = 0,
  ) => {
    const i = l.text.indexOf(label, desde);
    if (i < 0 || marcas.some((m) => i < m.fin && i + label.length > m.ini)) return;
    const seg: Segmento = { texto: label, tipo, lado, ...(unidad ? { unidad } : {}) };
    marcas.push({ ini: i, fin: i + label.length, seg });
  };
  if (l.actor) marcar(l.actor.label, "actor", l.actor.side, l.actor.id);
  if (l.target)
    marcar(
      l.target.label,
      "objetivo",
      l.target.side,
      l.target.id,
      l.actor ? l.text.indexOf(l.actor.label) + l.actor.label.length : 0,
    );
  for (const m of l.text.matchAll(/\d+ PV/g)) {
    const ini = m.index;
    const fin = ini + m[0].length;
    if (!marcas.some((x) => ini < x.fin && fin > x.ini))
      marcas.push({ ini, fin, seg: { texto: m[0], tipo: "pv" } });
  }
  marcas.sort((a, b) => a.ini - b.ini);
  const out: Segmento[] = [];
  let pos = 0;
  for (const m of marcas) {
    if (m.ini > pos) out.push({ texto: l.text.slice(pos, m.ini), tipo: null });
    out.push(m.seg);
    pos = m.fin;
  }
  if (pos < l.text.length) out.push({ texto: l.text.slice(pos), tipo: null });
  return out;
}

export function CombatLog({
  lines,
  ladoPropio = "A",
  onHover,
}: {
  readonly lines: readonly LogLine[];
  /** Bando del jugador local: sus nombres van en azul y los del otro en rojo (DEC-084). */
  readonly ladoPropio?: Side;
  /** P-08: unidad cuyo nombre está bajo el puntero (null al salir), para señalarla en el tablero. */
  readonly onHover?: (unitId: string | null) => void;
}) {
  const box = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const el = box.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [lines]);
  const bando = (lado: Side | undefined) =>
    lado === undefined ? "" : lado === ladoPropio ? "compania" : "rival";
  return (
    <section className="panel combate-registro" data-testid="panel-registro">
      <h2>
        <Icono id="ui.accion.info" size={14} /> Registro de combate
      </h2>
      <ol className="registro" data-testid="registro-combate" ref={box} aria-live="polite">
        {lines.map((l, i) => {
          const icono = iconoLinea(l);
          const cat = categoriaLinea(l);
          return (
            <li
              key={i}
              className={`registro-linea tono-${l.tone} registro--${cat}`}
              data-testid="registro-linea"
              data-tono={l.tone}
              data-icono={icono}
              data-categoria={cat}
              data-bando={bando(l.actor?.side)}
              data-destino={l.destino} // A-14 (ola 6): el destino, como dato y no en el texto
            >
              <span className="registro-icono" aria-hidden="true">
                <Icono id={icono} size={14} />
              </span>
              <span className="registro-texto">
                {segmentosLinea(l).map((s, k) =>
                  s.tipo === null ? (
                    <span key={k}>{s.texto}</span>
                  ) : s.tipo === "pv" ? (
                    <strong key={k} className="registro-pv">
                      {s.texto}
                    </strong>
                  ) : (
                    <strong
                      key={k}
                      className={`registro-unidad registro-unidad--${bando(s.lado)}`}
                      data-testid="registro-unidad"
                      data-bando={bando(s.lado)}
                      data-unidad={s.unidad}
                      onMouseEnter={
                        s.unidad && onHover ? () => onHover(s.unidad ?? null) : undefined
                      }
                      onMouseLeave={s.unidad && onHover ? () => onHover(null) : undefined}
                    >
                      {s.texto}
                    </strong>
                  ),
                )}
                {l.detail && (
                  <span className="registro-detalle" data-testid="registro-detalle">
                    {l.detail}
                  </span>
                )}
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/**
 * Registro de combate textual no bloqueante (HU-037): se desplaza solo, sin modales; detalle de tiradas.
 * DEC-077: cada línea lleva el icono del inventario de ESP-011 §4 que corresponde a su suceso.
 */
import { useEffect, useRef } from "react";
import type { LogLine } from "../game/combatLog";
import { Icono } from "./base/Icono";

/** Icono de una línea del registro, por su tono y su texto (el registro no cambia de formato). */
export function iconoLinea(l: LogLine): string {
  if (l.tone === "muerte") return "ui.recurso.muerte";
  if (l.tone === "fin") return "ui.senda.jefe";
  const t = l.text;
  if (/«¡A por ellos!»/.test(t)) return "ui.combate.cargar";
  if (/ se mueve a /.test(t)) return "ui.combate.mov";
  if (/ prepara |ataque preparado/.test(t)) return "ui.tiempo.carga";
  if (/ lanza | falla .*PM/.test(t)) return "ui.combate.hechizo";
  if (/ sufre | se libra de /.test(t)) return "ui.recurso.afliccion";
  if (/termina su activación/.test(t)) return "ui.combate.terminar";
  if (/^Se activa /.test(t)) return "ui.tiempo.ut";
  if (l.tone === "combate") return /cura/.test(t) ? "ui.senda.curar" : "ui.combate.espada";
  return "ui.accion.info";
}

export function CombatLog({ lines }: { readonly lines: readonly LogLine[] }) {
  const box = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const el = box.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [lines]);
  return (
    <section className="panel">
      <h2>Registro de combate</h2>
      <ol className="registro" data-testid="registro-combate" ref={box} aria-live="polite">
        {lines.map((l, i) => {
          const icono = iconoLinea(l);
          return (
            <li
              key={i}
              className={`tono-${l.tone}`}
              data-testid="registro-linea"
              data-tono={l.tone}
              data-icono={icono}
            >
              <Icono id={icono} size={14} className="registro-icono" />
              {l.text}
              {l.detail && (
                <span className="registro-detalle" data-testid="registro-detalle">
                  {l.detail}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/**
 * Datos de la pantalla de botín y Experiencia (ESP-011 §5.8; BRIEF-C, C2-07): los eventos de la última batalla
 * (sacados de la crónica de la senda, para que la pantalla se pueda pintar también tras recargar) y «qué pasaría» al
 * elegir una opción: la acción se aplica a una copia con `applyAction` y no se guarda. La interfaz no recalcula
 * reglas: compara el estado de antes con el que devuelve el núcleo. DEC-079.
 */
import {
  applyAction,
  previewExperience,
  unitMaxPv,
  type PrevisionExperiencia,
  type RunAction,
  type RunEvent,
  type RunState,
  type SendaCtx,
} from "@perfectday/senda";

/** Eventos de la última batalla resuelta: desde su `batallaResuelta` (el primero que emite) hasta el final. */
export function eventosUltimaBatalla(run: RunState): readonly RunEvent[] {
  for (let i = run.cronica.length - 1; i >= 0; i--)
    if (run.cronica[i]?.tipo === "batallaResuelta") return run.cronica.slice(i);
  return [];
}

/** Cambio de una unidad de la compañía entre el antes y el después de una acción. */
export interface CambioUnidad {
  readonly key: string;
  readonly nombre: string;
  readonly pvAntes: number | null;
  readonly pvDespues: number | null;
  readonly pvMaxAntes: number | null;
  readonly pvMaxDespues: number | null;
  readonly expAntes: number | null;
  readonly expDespues: number | null;
  /** P-04: experiencia final sobre el umbral y si asciende, tal como la da el núcleo; null si no gana experiencia. */
  readonly experiencia: PrevisionExperiencia | null;
  /** Ids de las enseñanzas que aprendería. */
  readonly aprende: readonly string[];
  /** Entra en la compañía (recluta) o sale de ella. */
  readonly entra: boolean;
  readonly sale: boolean;
}

export type QuePasaria =
  | {
      readonly ok: true;
      readonly provisiones: { readonly antes: number; readonly despues: number };
      readonly plazas: { readonly antes: number; readonly despues: number };
      readonly unidades: readonly CambioUnidad[];
      readonly reliquiasGanadas: readonly string[];
      readonly reliquiasPerdidas: readonly string[];
      readonly tramos: number;
    }
  | { readonly ok: false; readonly code: string };

/** Lo que cambiaría en la compañía al aplicar `action` (sin guardar nada): solo las unidades que cambian. */
export function quePasaria(ctx: SendaCtx, run: RunState, action: RunAction): QuePasaria {
  const r = applyAction(ctx, run, action);
  if (!r.ok) return { ok: false, code: r.code };
  const despues = r.run;
  // P-04: la experiencia final y el ascenso los da el núcleo (`previewExperience`), no se deducen aquí (DEC-079).
  const prevision = previewExperience(ctx, run, action);
  const experiencias = prevision.ok ? prevision.unidades : [];
  const keys = [
    ...run.compania.map((u) => u.key),
    ...despues.compania.map((u) => u.key).filter((k) => !run.compania.some((u) => u.key === k)),
  ];
  const unidades = keys.flatMap((key): CambioUnidad[] => {
    const a = run.compania.find((u) => u.key === key);
    const d = despues.compania.find((u) => u.key === key);
    const c: CambioUnidad = {
      key,
      nombre: d?.nombre ?? a?.nombre ?? key,
      pvAntes: a ? a.pv : null,
      pvDespues: d ? d.pv : null,
      pvMaxAntes: a ? unitMaxPv(ctx, run, key) : null,
      pvMaxDespues: d ? unitMaxPv(ctx, despues, key) : null,
      expAntes: a ? a.experiencia : null,
      expDespues: d ? d.experiencia : null,
      experiencia: experiencias.find((x) => x.unidad === key) ?? null,
      aprende: d
        ? d.ensenanzas
            .filter((e) => !a?.ensenanzas.some((x) => x.id === e.id && x.tipo === e.tipo))
            .map((e) => e.id)
        : [],
      entra: !a && !!d,
      sale: !!a && !d,
    };
    const cambia =
      c.entra ||
      c.sale ||
      c.pvAntes !== c.pvDespues ||
      c.pvMaxAntes !== c.pvMaxDespues ||
      c.expAntes !== c.expDespues ||
      c.aprende.length > 0;
    return cambia ? [c] : [];
  });
  return {
    ok: true,
    provisiones: { antes: run.provisiones, despues: despues.provisiones },
    plazas: { antes: run.plazas, despues: despues.plazas },
    unidades,
    reliquiasGanadas: despues.reliquias.filter((id) => !run.reliquias.includes(id)),
    reliquiasPerdidas: run.reliquias.filter((id) => !despues.reliquias.includes(id)),
    tramos: despues.reloj - run.reloj,
  };
}

/**
 * P-04: experiencia final de una unidad en una decisión que da experiencia, con el formato que pidió Miki:
 * «acumulada + ganada → total/umbral» y, si asciende, «¡Ascenso a rango N!». Los números son los del núcleo.
 */
export function textoExperienciaFinal(p: PrevisionExperiencia): string {
  const total = p.umbral === null ? `${p.despues}` : `${p.despues}/${p.umbral}`;
  const ascenso = p.asciende
    ? ` · ¡Ascenso a rango ${p.rangoNuevo}!`
    : p.umbral === null
      ? " · ya tiene el rango máximo"
      : ` · no asciende todavía (faltan ${p.faltan})`;
  return `${p.antes} + ${p.ganada} → ${total}${ascenso}`;
}

/**
 * P-04: experiencia final de `unidad` si se aplicara `action` (entrenar, una opción de encuentro o de botín que da
 * experiencia). Null si la acción no es válida o esa unidad no ganaría experiencia.
 */
export function experienciaFinal(
  ctx: SendaCtx,
  run: RunState,
  action: RunAction,
  unidad: string,
): PrevisionExperiencia | null {
  const r = previewExperience(ctx, run, action);
  return r.ok ? (r.unidades.find((x) => x.unidad === unidad) ?? null) : null;
}

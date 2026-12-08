/**
 * Contexto de La Senda en el navegador (ESP-009 §3.2, BRIEF-C §4): catálogo, mapas empaquetados y
 * `senda.json` validado con `parseSendaConfig`. Se construye una sola vez. DEC-054.
 */
import { parseSendaConfig, type SendaCtx } from "@perfectday/senda";
import sendaJson from "../../../../../packages/content/data/senda.json";
import { bundledMaps } from "../maps";
import { loadContent } from "../setup";

export type SendaContextResult =
  | { readonly ok: true; readonly ctx: SendaCtx }
  | { readonly ok: false; readonly errors: readonly string[] };

let cached: SendaContextResult | null = null;

/** Contexto a partir de una configuración en bruto (los tests pasan una copia modificada). */
export function buildSendaContext(raw: unknown): SendaContextResult {
  const { catalog } = loadContent();
  // DEC-096: senda.json se resuelve para el conjunto de reglas del catálogo.
  const r = parseSendaConfig(raw, catalog.rules.reglas);
  if (!r.ok) return { ok: false, errors: r.errors };
  return { ok: true, ctx: { catalog, maps: [...bundledMaps().values()], config: r.config } };
}

/** Contexto con la configuración empaquetada. Si no valida, la pantalla de La Senda muestra los errores. */
export function sendaContext(): SendaContextResult {
  cached ??= buildSendaContext(sendaJson as unknown);
  return cached;
}

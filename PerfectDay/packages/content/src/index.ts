/** Catálogo de contenido data-driven (DEC-005, ESP-004). */
export * from "./types";
export * from "./schema";
export * from "./catalog";
export * from "./tiled";
export * from "./pointBuy"; // ESP-006 §3.1
export * from "./unitBundle"; // ESP-006 §3.1
export * from "./unitValidation"; // DEC-037, DEC-038
export { canonicalJson, sha256Hex, stableHash } from "./hash";
export const CONTENT_SCHEMA_VERSION = 1;
export * from "./puzzle"; // DEC-050
export * from "./senda"; // ESP-009 §3.1, DEC-054
export * from "./reglas"; // DEC-096

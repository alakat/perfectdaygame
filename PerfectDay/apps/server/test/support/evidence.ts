// Evidencias de los tests de integración del servidor (DEC-023): tests/evidence/<AAAA-MM-DD>/<TC>/<nombre>.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const PROJECT = resolve(dirname(fileURLToPath(import.meta.url)), "../../../..");

export function evidence(tc: string, name: string, content: unknown): string {
  const file = join(PROJECT, "tests/evidence", new Date().toISOString().slice(0, 10), tc, name);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(
    file,
    typeof content === "string" ? content : `${JSON.stringify(content, null, 2)}\n`,
  );
  return file;
}

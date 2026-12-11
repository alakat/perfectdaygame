// Reporter que deja tests/results/e2e.json para que tests/run_tests.py lo incluya en report.html.
import type { Reporter, TestCase, TestResult } from "@playwright/test/reporter";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

interface Fila {
  tc: string;
  titulo: string;
  estado: string;
  duracionMs: number;
  evidencias: string[];
  error?: string;
}

export default class EvidenceReporter implements Reporter {
  private filas: Fila[] = [];

  onTestEnd(test: TestCase, result: TestResult): void {
    const fila: Fila = {
      tc: /^(TC-\d{3,4})/.exec(test.title)?.[1] ?? "TC-???",
      titulo: test.title,
      estado: result.status,
      duracionMs: result.duration,
      evidencias: result.annotations
        .filter((a) => a.type === "evidencia" && a.description)
        .map((a) => relative(ROOT, a.description ?? "")),
    };
    if (result.error?.message) fila.error = result.error.message;
    this.filas.push(fila);
  }

  onEnd(): void {
    const out = resolve(ROOT, "tests/results/e2e.json");
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(
      out,
      JSON.stringify({ generado: new Date().toISOString(), tests: this.filas }, null, 2),
    );
  }
}

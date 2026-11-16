import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { Scheduler } from "../src/net/LocalConnection";

const PROJECT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");

/** Evidencia en tests/evidence/<AAAA-MM-DD>/<TC>/<nombre> (DEC-023). */
export function evidence(tc: string, name: string, content: unknown): void {
  const file = join(PROJECT, "tests/evidence", new Date().toISOString().slice(0, 10), tc, name);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(
    file,
    typeof content === "string" ? content : `${JSON.stringify(content, null, 2)}\n`,
  );
}

/** Planificador manual: las tareas de la IA se ejecutan solo al llamar a run(). */
export function manualScheduler(): Scheduler & { pending: () => number; run: () => void } {
  const tasks: (() => void)[] = [];
  const schedule: Scheduler = (fn) => {
    tasks.push(fn);
    return () => {
      const i = tasks.indexOf(fn);
      if (i >= 0) tasks.splice(i, 1);
    };
  };
  return Object.assign(schedule, {
    pending: () => tasks.length,
    run: () => tasks.shift()?.(),
  });
}

/** Reloj virtual: las tareas se ejecutan en orden de tiempo al avanzar (servidor falso con plazos). */
export function virtualClock(): {
  scheduler: Scheduler;
  now: () => number;
  advance: (ms: number) => void;
  pending: () => number;
} {
  let t = 1_700_000_000_000;
  let seq = 0;
  const tasks: { at: number; seq: number; fn: () => void }[] = [];
  const scheduler: Scheduler = (fn, ms) => {
    const task = { at: t + ms, seq: seq++, fn };
    tasks.push(task);
    return () => {
      const i = tasks.indexOf(task);
      if (i >= 0) tasks.splice(i, 1);
    };
  };
  const advance = (ms: number) => {
    const end = t + ms;
    for (;;) {
      tasks.sort((a, b) => a.at - b.at || a.seq - b.seq);
      const next = tasks[0];
      if (!next || next.at > end) break;
      tasks.shift();
      t = Math.max(t, next.at);
      next.fn();
    }
    t = end;
  };
  return { scheduler, now: () => t, advance, pending: () => tasks.length };
}

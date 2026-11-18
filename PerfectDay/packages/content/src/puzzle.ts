/**
 * Formato en datos de un puzle táctico «gana en N activaciones» (DEC-050): posiciones fijas, semilla,
 * objetivo y límite de activaciones propias. Solo valida la FORMA; que las unidades y el mapa existan y
 * que el puzle tenga solución lo comprueban el constructor del estado y el solucionador (packages/ai).
 */
import { z } from "zod";

const cell = z.tuple([z.number().int().min(0).max(63), z.number().int().min(0).max(63)]);

const puzzleUnit = z.strictObject({
  unitId: z.string().min(1).max(80),
  rank: z.number().int().min(1).max(6),
  pos: cell,
  /** PV iniciales (escala ×100, DEC-018); sin indicar, los máximos de la unidad. */
  pv: z.number().int().min(1).max(100_000).optional(),
});

const objective = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("eliminar-todas") }),
  /** Ids de instancia del rival: «B1» es su primera unidad, «B2» la segunda… */
  z.strictObject({
    kind: z.literal("eliminar"),
    targets: z
      .array(z.string().regex(/^B[1-9]\d?$/))
      .min(1)
      .max(8),
  }),
]);

export const puzzleSchema = z
  .strictObject({
    id: z
      .string()
      .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/)
      .max(40),
    title: z.string().trim().min(1).max(60),
    statement: z.string().trim().min(1).max(400),
    /** Qué enseña del juego (una frase). */
    lesson: z.string().trim().min(1).max(200),
    mapId: z.string().min(1).max(80),
    seed: z.number().int().min(0).max(2_147_483_647),
    /** Bando A: lo mueve el jugador. */
    player: z.array(puzzleUnit).min(1).max(6),
    /** Bando B: lo mueve la IA por defecto si llega a activarse. */
    enemy: z.array(puzzleUnit).min(1).max(6),
    objective,
    /** Límite de activaciones propias. */
    limit: z.number().int().min(1).max(6),
  })
  .superRefine((p, ctx) => {
    const seen = new Set<string>();
    for (const u of [...p.player, ...p.enemy]) {
      const k = `${u.pos[0]},${u.pos[1]}`;
      if (seen.has(k)) ctx.addIssue({ code: "custom", message: `casilla repetida: ${k}` });
      seen.add(k);
    }
    if (p.objective.kind === "eliminar") {
      for (const t of p.objective.targets) {
        if (Number(t.slice(1)) > p.enemy.length) {
          ctx.addIssue({ code: "custom", message: `objetivo inexistente: ${t}` });
        }
      }
    }
  });

export type Puzzle = z.infer<typeof puzzleSchema>;
export type PuzzleUnit = z.infer<typeof puzzleUnit>;

export type PuzzleParse =
  | { readonly ok: true; readonly puzzle: Puzzle }
  | { readonly ok: false; readonly errors: readonly string[] };

/** Valida un puzle escrito a mano; nunca lanza. */
export function parsePuzzle(raw: unknown): PuzzleParse {
  const r = puzzleSchema.safeParse(raw);
  if (r.success) return { ok: true, puzzle: r.data };
  return {
    ok: false,
    errors: r.error.issues.map((i) => `${i.path.join(".") || "(raíz)"}: ${i.message}`),
  };
}

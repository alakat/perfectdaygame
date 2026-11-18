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

const unitRef = z.string().regex(/^[AB][1-9]\d?$/);

/**
 * Una intención de la solución precalculada (DEC-050): misma forma que las intenciones del núcleo de reglas.
 * Se guarda en los datos para que «Ver solución» no tenga que buscar en el navegador.
 */
const solutionIntent = z.discriminatedUnion("type", [
  z.strictObject({ type: z.literal("Move"), unitId: unitRef, to: cell }),
  z.strictObject({
    type: z.literal("Attack"),
    unitId: unitRef,
    actionId: z.string().min(1).max(80),
    target: cell,
  }),
  z.strictObject({
    type: z.literal("Cast"),
    unitId: unitRef,
    spellId: z.string().min(1).max(80),
    target: cell,
  }),
  z.strictObject({ type: z.literal("Wait"), unitId: unitRef }),
  z.strictObject({ type: z.literal("EndActivation"), unitId: unitRef }),
  z.strictObject({ type: z.literal("Charge"), unitId: unitRef }),
]);

/** Resultado del solucionador guardado con el puzle; un test comprueba que coincide con el recalculado. */
const precomputed = z.strictObject({
  /** Una solución (la más corta en intenciones, en el orden determinista del solucionador). */
  solution: z.array(solutionIntent).min(1).max(40),
  /** Secuencias distintas que resuelven el puzle dentro del límite. */
  solutions: z.number().int().min(1),
  /** Posiciones exploradas por la búsqueda exhaustiva: mide la dificultad. */
  nodes: z.number().int().min(1),
});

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
    /**
     * Intenciones que el puzle no permite (DEC-050). «Charge»: cada intento de «¡A por ellos!» gasta una
     * tirada aunque falle y cambia las de los golpes siguientes; sin prohibirla, el puzle se resolvería
     * «eligiendo» tirada en vez de con la idea que enseña.
     */
    prohibidas: z
      .array(z.enum(["Charge", "Wait"]))
      .min(1)
      .max(2)
      .optional(),
    /** Solución precalculada (DEC-050); sin ella, el cliente no puede mostrar «Ver solución». */
    solved: precomputed.optional(),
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
export type PuzzleSolvedData = z.infer<typeof precomputed>;
export type PuzzleIntent = z.infer<typeof solutionIntent>;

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

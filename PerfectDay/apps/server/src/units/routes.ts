// F4 (ESP-006 §3.2, T4.1/T4.5): API HTTP de unidades y catálogo vigente (contrato en packages/protocol/src/units.ts).
// Mismo prefijo que las cuentas (nginx/Vite publican el servidor bajo /api). Errores (salvo 422) { code, message }.
// DEC-036: GET /catalog con ETag = hash del catálogo vigente. DEC-037: publicar crea versiones inmutables; solo el
// autor publica versiones nuevas (403 NO_ES_AUTOR). DEC-038: el servidor recalcula el coste mínimo (point-buy).
import type { FastifyError, FastifyInstance, FastifyReply } from "fastify";
import { validateUnitBundle } from "@perfectday/content";
import {
  HISTORY_LIMIT_DEFAULT,
  HISTORY_LIMIT_MAX,
  POPULAR_LIMIT_DEFAULT,
  POPULAR_LIMIT_MAX,
  clampLimit,
  type PopularUnit,
  UNIT_ROUTES,
  type CatalogResponse,
  type Publication,
  type PublicationItem,
  type MyUnitSummary,
  type PublishUnitResponse,
  type UnitErrorCode,
  type UnitErrorResponse,
  type UnitVersionSummary,
  type ValidateUnitResponse,
} from "@perfectday/protocol";
import type { Accounts } from "../auth/accounts";
import { requireUser } from "../auth/routes";
import type { CatalogService } from "./CatalogService";
import type { UsageService } from "./UsageService";

/** Límite de tamaño del cuerpo de las rutas de unidades (un paquete completo cabe holgado en 32 KiB). */
export const UNIT_BODY_LIMIT = 32 * 1024;

export interface UnitDeps {
  readonly accounts: Accounts;
  readonly catalogs: CatalogService;
  /** Ola 1 (DEC-047): usos de unidades publicadas en partidas; sin él no hay GET /units/popular. */
  readonly usage?: UsageService;
  readonly log?: (line: string) => void;
}

const fail = (
  reply: FastifyReply,
  status: number,
  code: UnitErrorCode | "NO_AUTENTICADO",
  message: string,
) => reply.code(status).send({ code, message });

/** Registra las rutas en un ámbito que ya tiene el plugin de cookies (authRoutes). */
export async function unitRoutes(app: FastifyInstance, deps: UnitDeps): Promise<void> {
  const { catalogs } = deps;
  const auth = requireUser(deps.accounts);

  // 413 con el cuerpo del contrato (Fastify lanza FST_ERR_CTP_BODY_TOO_LARGE antes del manejador).
  app.setErrorHandler((error: FastifyError, _req, reply) => {
    if (error.statusCode === 413 || error.code === "FST_ERR_CTP_BODY_TOO_LARGE") {
      return fail(
        reply,
        413,
        "CUERPO_DEMASIADO_GRANDE",
        `cuerpo mayor de ${UNIT_BODY_LIMIT} bytes`,
      );
    }
    if (error.statusCode !== undefined && error.statusCode < 500) {
      return reply.code(error.statusCode).send({ code: "ESQUEMA", message: error.message });
    }
    deps.log?.(`error en ruta de unidades: ${String(error)}`);
    return reply.code(500).send({ code: "ERROR_INTERNO", message: "error interno" });
  });

  // DEC-036: catálogo vigente con ETag; If-None-Match igual → 304 sin cuerpo.
  app.get(UNIT_ROUTES.catalog, async (req, reply) => {
    const { catalog, hash } = catalogs.vigente();
    const etag = `"${hash}"`;
    reply.header("ETag", etag).header("Cache-Control", "no-cache");
    if (req.headers["if-none-match"] === etag) return reply.code(304).send();
    const body: CatalogResponse = { hash, catalog };
    return body;
  });

  const bodyOpts = { bodyLimit: UNIT_BODY_LIMIT, preHandler: auth };

  app.post(UNIT_ROUTES.validate, bodyOpts, async (req): Promise<ValidateUnitResponse> => {
    const r = validateUnitBundle(req.body, catalogs.base.catalog);
    if (r.ok) return { ok: true, minCost: r.minCost, breakdown: r.breakdown, errors: [] };
    return {
      ok: false,
      minCost: r.minCost ?? null,
      ...(r.breakdown ? { breakdown: r.breakdown } : {}),
      errors: [...r.errors],
    };
  });

  /** Valida contra el catálogo BASE (DEC-037: solo referencias al base y a los borradores propios) y publica. */
  const publish = (
    body: unknown,
    reply: FastifyReply,
    user: { id: string; alias: string },
    unitId?: string,
  ) => {
    const r = validateUnitBundle(body, catalogs.base.catalog);
    if (!r.ok) {
      const res: UnitErrorResponse = {
        code: "UNIDAD_INVALIDA",
        message: `la unidad no es válida (${r.errors.length} error${r.errors.length === 1 ? "" : "es"})`,
        errors: [...r.errors],
      };
      return reply.code(422).send(res);
    }
    // DEC-041: descripciones de armas, hechizos y apoyos nuevos (no entran en el catálogo resuelto).
    const draftNotes: Record<string, string> = {};
    for (const it of [
      ...(r.bundle.weapons ?? []),
      ...(r.bundle.spells ?? []),
      ...(r.bundle.supports ?? []),
    ]) {
      if (it.id && it.description) draftNotes[it.id] = it.description;
    }
    const p = catalogs.publish({
      authorId: user.id,
      authorAlias: user.alias,
      resolved: r.resolved,
      minCost: r.minCost,
      draftNotes,
      ...(unitId ? { unitId } : {}),
    });
    const res: PublishUnitResponse = {
      unitId: p.unitId,
      version: p.version,
      minCost: r.minCost,
      catalogHash: p.catalog.hash,
    };
    return reply.code(201).send(res); // PUT: igual que POST (ESP-006 §3.2)
  };

  app.post(UNIT_ROUTES.publish, bodyOpts, async (req, reply) => {
    const u = req.sessionUser;
    if (!u) return fail(reply, 401, "NO_AUTENTICADO", "sin sesión válida");
    return publish(req.body, reply, u);
  });

  app.put<{ Params: { unitId: string } }>("/units/:unitId", bodyOpts, async (req, reply) => {
    const u = req.sessionUser;
    if (!u) return fail(reply, 401, "NO_AUTENTICADO", "sin sesión válida");
    const latest = catalogs.latest(req.params.unitId);
    if (!latest) return fail(reply, 404, "UNIDAD_DESCONOCIDA", `${req.params.unitId} no existe`);
    if (latest.authorId !== u.id) {
      return fail(reply, 403, "NO_ES_AUTOR", "solo el autor puede publicar versiones nuevas");
    }
    return publish(req.body, reply, u, latest.unitId);
  });

  app.get(UNIT_ROUTES.mine, { preHandler: auth }, async (req): Promise<MyUnitSummary[]> =>
    catalogs.mine(req.sessionUser?.id ?? "").map((v) => ({
      unitId: v.unitId,
      name: v.bundle.unit.name,
      classId: v.bundle.unit.classId,
      version: v.version,
      minCost: v.minCost,
      baseCost: v.bundle.unit.baseCost,
      createdAt: v.createdAt,
    })),
  );

  // DEC-041: historial de publicaciones (lobby). Público, como las versiones: la autoría es visible (DEC-016).
  app.get<{ Querystring: { limit?: string } }>(
    UNIT_ROUTES.history,
    async (req): Promise<Publication[]> => {
      const n = Number.parseInt(req.query.limit ?? "", 10);
      const limit =
        Number.isFinite(n) && n > 0 ? Math.min(n, HISTORY_LIMIT_MAX) : HISTORY_LIMIT_DEFAULT;
      return catalogs.history(limit).map((v) => {
        const note = (id: string) => v.notes[id] ?? "";
        const items: PublicationItem[] = [
          {
            kind: "unit",
            id: v.unitId,
            name: v.bundle.unit.name,
            description: v.bundle.unit.description,
          },
          ...v.bundle.weapons.map((w) => ({
            kind: "weapon" as const,
            id: w.id,
            name: w.name,
            description: note(w.id),
          })),
          ...v.bundle.spells.map((s) => ({
            kind: "spell" as const,
            id: s.id,
            name: s.name,
            description: note(s.id),
          })),
          ...v.bundle.supports.map((s) => ({
            kind: "support" as const,
            id: s.id,
            name: s.name,
            description: note(s.id),
          })),
        ];
        return {
          unitId: v.unitId,
          version: v.version,
          authorAlias: v.bundle.unit.authorAlias ?? "",
          createdAt: v.createdAt,
          items,
        };
      });
    },
  );

  // DEC-047: unidades publicadas más usadas en partidas en línea. Pública, como el historial.
  const usage = deps.usage;
  if (usage) {
    app.get<{ Querystring: { limit?: string } }>(
      UNIT_ROUTES.popular,
      async (req): Promise<PopularUnit[]> =>
        usage.popular(clampLimit(req.query.limit, POPULAR_LIMIT_DEFAULT, POPULAR_LIMIT_MAX)),
    );
  }

  app.get<{ Params: { unitId: string } }>("/units/:unitId/versions", async (req, reply) => {
    const versions = catalogs.versions(req.params.unitId);
    if (versions.length === 0) {
      return fail(reply, 404, "UNIDAD_DESCONOCIDA", `${req.params.unitId} no existe`);
    }
    const out: UnitVersionSummary[] = versions.map((v) => ({
      unitId: v.unitId,
      version: v.version,
      name: v.bundle.unit.name,
      authorId: v.authorId,
      authorAlias: v.bundle.unit.authorAlias ?? "",
      minCost: v.minCost,
      baseCost: v.bundle.unit.baseCost,
      createdAt: v.createdAt,
    }));
    return out;
  });
}

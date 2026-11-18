/**
 * Servidor de F3 FALSO en memoria (T3.4): cuentas, lobby, preparación de partida con rival simulado
 * y partida con LocalConnection. Sirve para desarrollar y probar la interfaz sin servidor (?falso=1);
 * imita el contrato de lobby.ts, no al servidor real: la autoridad de verdad es el carril S.
 *  - El rival simulado (Bruno, o el anfitrión de la sala a la que te unes) acepta, compone un ejército
 *    válido, despliega en automático y se declara listo; en la partida juega la IA de packages/ai.
 *  - Escenarios por opción: rival «nadie» (nadie entra), «rechaza» (el rival rechaza en INVITADO),
 *    plazo por fase corto (tiempo límite), cuenta «ya en partida» (YA_EN_PARTIDA).
 *  - ESP-006 §3.3: API de catálogo vigente y de unidades en memoria: publicar (versión 1 o siguiente),
 *    versiones, mis unidades y catálogo vigente con autoría. Arranca con una unidad publicada por
 *    Carla (autoría visible en la creación de ejército). Cada preparación fija una instantánea de
 *    catálogo (`catalogHash` en el estado) y el rival simulado usa en su ejército la última unidad
 *    publicada durante la sesión (la ve en el catálogo compartido, DEC-016).
 */
import {
  catalogHash,
  renameBundleIds,
  validateUnitBundle,
  type Catalog,
  type FieldError,
  type GameMap,
  type Side,
  type Unit,
  type UnitBundleInput,
} from "@perfectday/content";
import {
  AliasSchema,
  type CatalogResponse,
  type MyRanking,
  type MyUnitSummary,
  type PopularUnit,
  type Publication,
  type PublicationItem,
  type PublishUnitResponse,
  type RankingEntry,
  type UnitVersionSummary,
  type ValidateUnitResponse,
  DEFAULT_ARMY_RULES,
  PrepPayloads,
  type Army,
  type ArmyRules,
  type ChatMessage,
  type LobbyState,
  type MatchRoomConfig,
  type Me,
  type PrepState,
} from "@perfectday/protocol";
import type { ArmyInput, Cell } from "@perfectday/rules-core";
import { previewArmy } from "../../game/armyPreview";
import { autoPlacement, deploymentProblem } from "../../game/deploy";
import { ApiError, type AccountApi, type Provider } from "../api";
import type { GameConnection } from "../GameConnection";
import {
  JoinError,
  type LobbyConnection,
  type LobbyUpdate,
  type OnlineBackend,
  type PrepConnection,
  type PrepMessageType,
  type PrepPayload,
  type PrepUpdate,
} from "../LobbyConnection";
import { LocalConnection, type Scheduler } from "../LocalConnection";

export type FakeRival = "bruno" | "nadie" | "rechaza";

export interface FakeOptions {
  readonly catalog: Catalog;
  readonly maps: readonly GameMap[];
  readonly rival?: FakeRival;
  /** Retardo de cada reacción del rival simulado (ms). */
  readonly rivalDelayMs?: number;
  /** Tiempo límite de cada fase de preparación (ms). */
  readonly phaseMs?: number;
  /** La cuenta ya está en otra partida activa (YA_EN_PARTIDA al crear o unirse). */
  readonly alreadyInMatch?: boolean;
  /** Proveedores anunciados por GET /auth/providers. */
  readonly providers?: readonly Provider[];
  readonly seed?: number;
  readonly aiDelayMs?: number;
  /** Ráfaga de chat: máximo de mensajes en `chatWindowMs` (contrato: CHAT_DEMASIADO_RAPIDO). */
  readonly chatBurst?: number;
  readonly chatWindowMs?: number;
  readonly scheduler?: Scheduler;
  readonly now?: () => number;
  /** Publicar al arrancar la unidad de ejemplo de Carla (por defecto, sí). */
  readonly seedUnits?: boolean;
  /**
   * POST /units/validate aplica también las comprobaciones de servidor (filtro de nombres). Con
   * false solo valida el esquema, como un validador desactualizado: la publicación es la que
   * rechaza con 422 (para probar los errores del servidor por campo al publicar).
   */
  readonly serverChecksOnValidate?: boolean;
  /**
   * Ola 1 (DEC-046): la cuenta ya ha jugado una partida puntuada (victoria, +16) y aparece en la
   * clasificación. Por defecto no: se ve la fila propia sin partidas.
   */
  readonly ranked?: boolean;
}

/** Clasificación de ejemplo del servidor falso (DEC-046): otros jugadores con partidas puntuadas. */
const FAKE_RANKING: readonly Omit<RankingEntry, "position">[] = [
  { alias: "Carla", rating: 1048, wins: 4, losses: 1, draws: 0, games: 5 },
  { alias: "Dani", rating: 1015, wins: 2, losses: 1, draws: 1, games: 4 },
  { alias: "Eva", rating: 984, wins: 1, losses: 2, draws: 0, games: 3 },
  { alias: "Bruno", rating: 953, wins: 0, losses: 3, draws: 1, games: 4 },
];

/** Palabras que el filtro de nombres y descripciones del servidor falso rechaza (DEC-016). */
export const FAKE_BLOCKED_WORDS = ["idiota", "tonto", "basura"] as const;

/** Comprobaciones que solo hace el servidor (aquí, el filtro de textos) sobre un paquete válido. */
function serverChecks(bundle: UnitBundleInput): FieldError[] {
  const errors: FieldError[] = [];
  const check = (path: string, text: string | undefined) => {
    const t = (text ?? "").toLowerCase();
    const bad = FAKE_BLOCKED_WORDS.find((w) => t.includes(w));
    if (bad)
      errors.push({
        path,
        code: "TEXTO_NO_PERMITIDO",
        message: `El texto contiene una palabra no permitida («${bad}»).`,
      });
  };
  check("unit.name", bundle.unit.name);
  check("unit.description", bundle.unit.description);
  (bundle.weapons ?? []).forEach((w, i) => check(`weapons[${i}].name`, w.name));
  (bundle.spells ?? []).forEach((w, i) => check(`spells[${i}].name`, w.name));
  (bundle.supports ?? []).forEach((w, i) => check(`supports[${i}].name`, w.name));
  return errors;
}

/** Autor de una publicación en el servidor falso. */
interface FakeAuthor {
  readonly id: string;
  readonly alias: string;
}

/** Unidad de ejemplo de otra jugadora (Carla) con un arma propia: autoría visible (DEC-016). */
const CARLA_BUNDLE: UnitBundleInput = {
  unit: {
    name: "Guardia de Carla",
    classId: "class.soldier",
    baseAttrs: { ATQ: 2, DEF: 3, FUE: 2, RES: 2, INI: 1, VIT: 2, AM: 1, MOV: 3 },
    actions: ["draft.alabarda", "weapon.knife"],
    counterAction: "draft.alabarda",
    supportId: null,
    baseCost: 14,
    spriteId: "sprite.soldier.3",
    iconId: "icon.soldier.3",
    description: "Guardia con alabarda: alcance 1-2 en cruz.",
  },
  weapons: [
    {
      id: "draft.alabarda",
      name: "Alabarda",
      strength: 3,
      reach: { kind: "cross", min: 1, max: 2 },
      hit: {
        base: 1,
        attrCoef: 0.1,
        attack: "ATQ",
        defense: "DEF",
        luck: 1,
        min: 0.1,
        distanceFalloff: 0,
      },
      damage: {
        source: "FUE",
        sourceCoef: 1,
        defense: "RES",
        min: 1,
        critAt: 0.9,
        critMult: 2,
        weakAt: 0.1,
        weakMult: 0.5,
        distanceFalloff: 0,
      },
      preparationUt: 0,
    },
  ],
};

const timeoutScheduler: Scheduler = (fn, ms) => {
  const id = setTimeout(fn, ms);
  return () => clearTimeout(id);
};

class Emitter<T> {
  private readonly set = new Set<(u: T) => void>();
  add(l: (u: T) => void): () => void {
    this.set.add(l);
    return () => this.set.delete(l);
  }
  emit(u: T): void {
    for (const l of [...this.set]) l(u);
  }
}

interface WaitingRoom {
  roomId: string;
  host: string;
  budget: number;
  visibility: "publica" | "privada";
  /** Sala del propio jugador (no se puede entrar en ella desde otra pestaña falsa). */
  mine: boolean;
}

/**
 * Ejército válido del rival simulado (cabe en cualquier presupuesto ≥ 20). Con `preferred`, empieza
 * por esas unidades (las publicadas durante la sesión: el rival las ve en el catálogo compartido).
 */
function rivalArmy(catalog: Catalog, rules: ArmyRules, preferred: readonly string[] = []): Army {
  const wanted = [
    ...preferred.filter((id) => catalog.units[id]),
    "unit.soldier",
    "unit.archer",
    "unit.lancer",
    "unit.goliath",
    "unit.healer",
  ];
  const units: Army["units"][number][] = [];
  for (const unitId of wanted) {
    const next = { units: [...units, { unitId, rank: 1 }] };
    if (units.length >= rules.maxUnits) break;
    if (previewArmy(next, rules, catalog).cost <= rules.budget) units.push({ unitId, rank: 1 });
  }
  return { units };
}

/** Versión publicada en el servidor falso (ESP-006 §3.3). */
interface FakeUnitVersion {
  readonly unit: Unit;
  readonly authorId: string;
  readonly authorAlias: string;
  readonly minCost: number;
  readonly createdAt: string;
  /** DEC-041: lo que trae la publicación (unidad y sus armas, hechizos y apoyos nuevos), con descripción. */
  readonly items: readonly PublicationItem[];
}

/** Fragmento de id a partir de un texto: minúsculas, dígitos y _ (DEC-037: `unit.p<autor>_<slug>`). */
function slugOf(text: string, max: number): string {
  const s = text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  return (s || "x").slice(0, max);
}

export class FakeOnline implements OnlineBackend {
  readonly api: AccountApi;
  /** Catálogo vigente: el embebido + las unidades publicadas en memoria (DEC-036). */
  catalog: Catalog;
  /** Versiones publicadas por id de unidad, de la 1 a la última. */
  readonly unitVersions = new Map<string, FakeUnitVersion[]>();
  readonly maps: readonly GameMap[];
  readonly opts: Required<Omit<FakeOptions, "catalog" | "maps">>;
  /** Unidades publicadas durante la sesión (sin la de ejemplo), de la más reciente a la más antigua. */
  readonly sessionPublished: string[] = [];
  me: Me | null = null;
  readonly rooms: WaitingRoom[] = [
    { roomId: "SALA-CARLA", host: "Carla", budget: 100, visibility: "publica", mine: false },
    { roomId: "SALA-DANI", host: "Dani", budget: 150, visibility: "publica", mine: false },
  ];
  readonly lobbyChat: ChatMessage[] = [];
  readonly lobbyEvents = new Emitter<LobbyUpdate>();
  active: FakePrepConnection | null = null;
  private nextRoom = 1;
  private chatTimes: number[] = [];

  constructor(o: FakeOptions) {
    this.catalog = o.catalog;
    this.maps = o.maps;
    this.opts = {
      rival: o.rival ?? "bruno",
      rivalDelayMs: o.rivalDelayMs ?? 700,
      phaseMs: o.phaseMs ?? 120_000,
      alreadyInMatch: o.alreadyInMatch ?? false,
      providers: o.providers ?? ["google", "discord", "fake"],
      seed: o.seed ?? 7,
      aiDelayMs: o.aiDelayMs ?? 400,
      chatBurst: o.chatBurst ?? 5,
      chatWindowMs: o.chatWindowMs ?? 10_000,
      scheduler: o.scheduler ?? timeoutScheduler,
      now: o.now ?? (() => Date.now()),
      seedUnits: o.seedUnits ?? true,
      serverChecksOnValidate: o.serverChecksOnValidate ?? true,
      ranked: o.ranked ?? false,
    };
    this.api = new FakeAccountApi(this);
    if (this.opts.seedUnits)
      this.publishAs({ id: "fake-carla", alias: "Carla" }, null, CARLA_BUNDLE);
  }

  /** Solo pruebas: ejército del rival simulado en una sala de este servidor. */
  rivalArmyOf(prep: PrepConnection): Army | null {
    return prep instanceof FakePrepConnection ? prep.rivalArmy() : null;
  }

  later(fn: () => void, ms: number): () => void {
    return this.opts.scheduler(fn, ms);
  }

  alias(): string {
    return this.me?.alias ?? "?";
  }

  lobbyState(): LobbyState {
    const inMatch = this.active !== null && !this.active.finished();
    return {
      rooms: this.rooms
        .filter((r) => r.visibility === "publica")
        .map((r) => ({
          roomId: r.roomId,
          host: r.host,
          players: 1,
          phase: "LOBBY",
          budget: r.budget,
        })),
      online: [
        { alias: this.alias(), inMatch },
        { alias: "Carla", inMatch: false },
        { alias: "Dani", inMatch: false },
        { alias: "Eva", inMatch: true },
      ],
    };
  }

  publishLobby(): void {
    this.lobbyEvents.emit({ kind: "lobby", state: this.lobbyState() });
  }

  /** Límite de frecuencia del chat (lobby y partida comparten cuenta, como haría el servidor). */
  chatAllowed(): boolean {
    const now = this.opts.now();
    this.chatTimes = this.chatTimes.filter((t) => now - t < this.opts.chatWindowMs);
    if (this.chatTimes.length >= this.opts.chatBurst) return false;
    this.chatTimes.push(now);
    return true;
  }

  chatMessage(channel: ChatMessage["channel"], from: string, text: string): ChatMessage {
    return { channel, from, text, at: new Date(this.opts.now()).toISOString() };
  }

  openLobby(): Promise<LobbyConnection> {
    if (!this.me) return Promise.reject(new JoinError("NO_AUTENTICADO", "inicia sesión primero"));
    return Promise.resolve(new FakeLobbyConnection(this));
  }

  resume(): Promise<PrepConnection | null> {
    return Promise.resolve(null);
  }

  openMatch(
    how: { kind: "create"; config: MatchRoomConfig } | { kind: "join"; code: string },
  ): Promise<PrepConnection> {
    if (!this.me) return Promise.reject(new JoinError("NO_AUTENTICADO", "inicia sesión primero"));
    if (this.opts.alreadyInMatch || (this.active && !this.active.finished()))
      return Promise.reject(
        new JoinError("YA_EN_PARTIDA", "ya estás en una partida activa: termínala o abandónala"),
      );
    if (how.kind === "create") {
      const roomId = `FALSA-${String(this.nextRoom++).padStart(3, "0")}`;
      const budget = how.config.budget ?? DEFAULT_ARMY_RULES.budget;
      if (!how.config.vsAi)
        this.rooms.push({
          roomId,
          host: this.alias(),
          budget,
          visibility: how.config.visibility,
          mine: true,
        });
      this.active = new FakePrepConnection(this, {
        roomId,
        side: "A",
        isHost: true,
        visibility: how.config.visibility,
        vsAi: how.config.vsAi,
        budget,
        rivalAlias: how.config.vsAi ? "IA" : "Bruno",
      });
    } else {
      const room = this.rooms.find((r) => r.roomId === how.code && !r.mine);
      if (!room)
        return Promise.reject(
          new JoinError("CODIGO_INVALIDO", `no hay ninguna partida con el código «${how.code}»`),
        );
      this.rooms.splice(this.rooms.indexOf(room), 1);
      this.active = new FakePrepConnection(this, {
        roomId: room.roomId,
        side: "B",
        isHost: false,
        visibility: room.visibility,
        vsAi: false,
        budget: room.budget,
        rivalAlias: room.host,
      });
    }
    this.publishLobby();
    return Promise.resolve(this.active);
  }

  removeRoom(roomId: string): void {
    const i = this.rooms.findIndex((r) => r.roomId === roomId);
    if (i >= 0) this.rooms.splice(i, 1);
  }

  // ── Catálogo vigente y unidades (ESP-006 §3.3; mínimo, lo completa el carril C) ──

  catalogResponse(): CatalogResponse {
    return { hash: catalogHash(this.catalog), catalog: this.catalog };
  }

  validateUnit(bundle: UnitBundleInput): ValidateUnitResponse {
    const r = validateUnitBundle(bundle, this.catalog);
    if (!r.ok) return { ok: false, minCost: null, errors: [...r.errors] };
    const extra = this.opts.serverChecksOnValidate ? serverChecks(bundle) : [];
    return { ok: extra.length === 0, minCost: r.minCost, breakdown: r.breakdown, errors: extra };
  }

  /** Publica la versión 1 (unitId null) o la siguiente de una unidad propia. */
  publishUnit(unitId: string | null, bundle: UnitBundleInput): PublishUnitResponse {
    const me = this.me;
    if (!me) throw new ApiError("NO_AUTENTICADO", "sin sesión", 401);
    const r = this.publishAs(me, unitId, bundle);
    this.sessionPublished.unshift(r.unitId);
    return r;
  }

  private publishAs(
    me: FakeAuthor,
    unitId: string | null,
    bundle: UnitBundleInput,
  ): PublishUnitResponse {
    const prev = unitId === null ? undefined : this.unitVersions.get(unitId);
    if (unitId !== null && !prev)
      throw new ApiError("UNIDAD_DESCONOCIDA", `no existe la unidad ${unitId}`, 404);
    if (prev && prev[0]?.authorId !== me.id)
      throw new ApiError("NO_ES_AUTOR", "solo el autor puede publicar versiones", 403);
    const r = validateUnitBundle(bundle, this.catalog);
    if (!r.ok) throw new ApiError("UNIDAD_INVALIDA", "la unidad no es válida", 422, [...r.errors]);
    const extra = serverChecks(bundle);
    if (extra.length > 0)
      throw new ApiError("UNIDAD_INVALIDA", "la unidad no es válida", 422, extra);
    // Ids como DEC-037: `unit.p<autor>_<slug>`; armas, apoyos y hechizos nuevos derivan de la unidad.
    const newId = (): string => {
      const base = `unit.p${slugOf(me.id, 8)}_${slugOf(r.resolved.unit.name, 24)}`;
      let id = base;
      for (let n = 2; this.unitVersions.has(id) || this.catalog.units[id]; n++) id = `${base}_${n}`;
      return id;
    };
    const finalUnitId = unitId ?? newId();
    const tail = finalUnitId.slice("unit.".length);
    const notes = new Map<string, string>();
    const named = renameBundleIds(r.resolved, (draft, kind) => {
      const id =
        kind === "unit"
          ? finalUnitId
          : `${kind}.${tail}_${slugOf(draft.slice("draft.".length), 30)}`;
      const it = [
        ...(bundle.weapons ?? []),
        ...(bundle.spells ?? []),
        ...(bundle.supports ?? []),
      ].find((x) => x.id === draft);
      if (it?.description) notes.set(id, it.description);
      return id;
    });
    const version = (prev?.length ?? 0) + 1;
    const unit: Unit = { ...named.unit, version, authorId: me.id, authorAlias: me.alias };
    const byId = <T extends { id: string }>(xs: readonly T[]) =>
      Object.fromEntries(xs.map((x) => [x.id, x]));
    this.catalog = {
      ...this.catalog,
      units: { ...this.catalog.units, [unit.id]: unit },
      weapons: { ...this.catalog.weapons, ...byId(named.weapons) },
      spells: { ...this.catalog.spells, ...byId(named.spells) },
      supports: { ...this.catalog.supports, ...byId(named.supports) },
    };
    const entry: FakeUnitVersion = {
      unit,
      authorId: me.id,
      authorAlias: me.alias,
      minCost: r.minCost,
      createdAt: new Date(this.opts.now()).toISOString(),
      items: [
        { kind: "unit", id: unit.id, name: unit.name, description: unit.description },
        ...named.weapons.map((w) => ({
          kind: "weapon" as const,
          id: w.id,
          name: w.name,
          description: notes.get(w.id) ?? "",
        })),
        ...named.spells.map((x) => ({
          kind: "spell" as const,
          id: x.id,
          name: x.name,
          description: notes.get(x.id) ?? "",
        })),
        ...named.supports.map((x) => ({
          kind: "support" as const,
          id: x.id,
          name: x.name,
          description: notes.get(x.id) ?? "",
        })),
      ],
    };
    this.unitVersions.set(unit.id, [...(prev ?? []), entry]);
    return { unitId: unit.id, version, minCost: r.minCost, catalogHash: catalogHash(this.catalog) };
  }

  myUnits(): MyUnitSummary[] {
    const me = this.me;
    if (!me) throw new ApiError("NO_AUTENTICADO", "sin sesión", 401);
    return [...this.unitVersions.values()]
      .map((vs) => vs[vs.length - 1])
      .filter((v): v is FakeUnitVersion => v !== undefined && v.authorId === me.id)
      .map((v) => ({
        unitId: v.unit.id,
        name: v.unit.name,
        classId: v.unit.classId,
        version: v.unit.version,
        minCost: v.minCost,
        baseCost: v.unit.baseCost,
        createdAt: v.createdAt,
      }));
  }

  /** DEC-041: historial de publicaciones, lo más reciente primero (en empate, la última publicada). */
  history(limit: number): Publication[] {
    const all = [...this.unitVersions.values()].flat().map((v, order) => ({ v, order }));
    return all
      .sort((a, b) => b.v.createdAt.localeCompare(a.v.createdAt) || b.order - a.order)
      .slice(0, limit)
      .map(({ v }) => ({
        unitId: v.unit.id,
        version: v.unit.version,
        authorAlias: v.authorAlias,
        createdAt: v.createdAt,
        items: [...v.items],
      }));
  }

  /** DEC-046: clasificación de ejemplo; la cuenta propia entra solo con la opción `ranked`. */
  rankingRows(): RankingEntry[] {
    const mine =
      this.me && this.opts.ranked
        ? [{ alias: this.me.alias, rating: 1016, wins: 1, losses: 0, draws: 0, games: 1 }]
        : [];
    return [...FAKE_RANKING, ...mine]
      .sort((a, b) => b.rating - a.rating || b.wins - a.wins)
      .map((r, i) => ({ position: i + 1, ...r }));
  }

  myRanking(): MyRanking {
    const me = this.me;
    if (!me) throw new ApiError("NO_AUTENTICADO", "sin sesión", 401);
    const row = this.rankingRows().find((r) => r.alias === me.alias);
    if (!row || !this.opts.ranked)
      return {
        position: null,
        alias: me.alias,
        rating: 1000,
        wins: 0,
        losses: 0,
        draws: 0,
        games: 0,
        last: null,
      };
    return {
      ...row,
      last: {
        matchId: "PARTIDA-FALSA-1",
        delta: 16,
        rating: row.rating,
        result: "victoria",
        ratedAt: new Date(this.opts.now()).toISOString(),
      },
    };
  }

  /** DEC-047: unidades más usadas de ejemplo: la de Carla (única publicada al arrancar) ya se ha usado. */
  popular(limit: number): PopularUnit[] {
    if (!this.opts.seedUnits) return [];
    const first = [...this.unitVersions.values()][0];
    const v = first?.[first.length - 1];
    if (!v) return [];
    return [
      {
        unitId: v.unit.id,
        name: v.unit.name,
        authorAlias: v.authorAlias,
        version: v.unit.version,
        matches: 3,
        players: 2,
      },
    ].slice(0, limit);
  }

  versionsOf(unitId: string): UnitVersionSummary[] {
    const vs = this.unitVersions.get(unitId);
    if (!vs) throw new ApiError("UNIDAD_DESCONOCIDA", `no existe la unidad ${unitId}`, 404);
    return vs.map((v) => ({
      unitId,
      version: v.unit.version,
      name: v.unit.name,
      authorId: v.authorId,
      authorAlias: v.authorAlias,
      minCost: v.minCost,
      baseCost: v.unit.baseCost,
      createdAt: v.createdAt,
    }));
  }
}

/** Ejecuta `fn` y convierte su resultado o su excepción en promesa. */
function attempt<T>(fn: () => T): Promise<T> {
  try {
    return Promise.resolve(fn());
  } catch (e) {
    return Promise.reject(e instanceof Error ? e : new Error(String(e)));
  }
}

// ── Cuentas ─────────────────────────────────────────────────────────────────────────────────────

class FakeAccountApi implements AccountApi {
  constructor(private readonly s: FakeOnline) {}

  providers(): Promise<Provider[]> {
    return Promise.resolve([...this.s.opts.providers]);
  }

  me(): Promise<Me | null> {
    return Promise.resolve(this.s.me);
  }

  beginOAuth(provider: Exclude<Provider, "fake">): Promise<Me | null> {
    const name = provider === "google" ? "Jugador Google" : "Jugador Discord";
    this.s.me = { id: `${provider}-1`, alias: name, provider };
    return Promise.resolve(this.s.me);
  }

  fakeLogin(name: string): Promise<Me> {
    const alias = AliasSchema.safeParse(name);
    if (!alias.success)
      return Promise.reject(new ApiError("NOMBRE_INVALIDO", "nombre de 3 a 20 caracteres", 400));
    const id = `fake-${alias.data.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
    this.s.me = { id, alias: alias.data, provider: "fake" };
    return Promise.resolve(this.s.me);
  }

  setAlias(alias: string): Promise<Me> {
    const me = this.s.me;
    if (!me) return Promise.reject(new ApiError("NO_AUTENTICADO", "sin sesión", 401));
    const a = AliasSchema.safeParse(alias);
    if (!a.success)
      return Promise.reject(
        new ApiError(
          "ALIAS_INVALIDO",
          "el alias debe tener de 3 a 20 letras, números, espacios, _ o -",
          400,
        ),
      );
    if (["Carla", "Dani", "Eva", "Bruno"].includes(a.data))
      return Promise.reject(
        new ApiError("ALIAS_OCUPADO", `el alias «${a.data}» ya está en uso`, 400),
      );
    this.s.me = { ...me, alias: a.data };
    return Promise.resolve(this.s.me);
  }

  logout(): Promise<void> {
    this.s.me = null;
    return Promise.resolve();
  }

  gameToken(): Promise<{ token: string; expiresAt: string }> {
    if (!this.s.me) return Promise.reject(new ApiError("NO_AUTENTICADO", "sin sesión", 401));
    return Promise.resolve({
      token: "token-falso-0123456789",
      expiresAt: new Date(this.s.opts.now() + 60_000).toISOString(),
    });
  }

  // ── Unidades y catálogo (ESP-006 §3.3) ──
  catalog(): Promise<CatalogResponse> {
    return attempt(() => this.s.catalogResponse());
  }

  validateUnit(bundle: UnitBundleInput): Promise<ValidateUnitResponse> {
    if (!this.s.me) return Promise.reject(new ApiError("NO_AUTENTICADO", "sin sesión", 401));
    return attempt(() => this.s.validateUnit(bundle));
  }

  publishUnit(bundle: UnitBundleInput): Promise<PublishUnitResponse> {
    return attempt(() => this.s.publishUnit(null, bundle));
  }

  publishUnitVersion(unitId: string, bundle: UnitBundleInput): Promise<PublishUnitResponse> {
    return attempt(() => this.s.publishUnit(unitId, bundle));
  }

  myUnits(): Promise<MyUnitSummary[]> {
    return attempt(() => this.s.myUnits());
  }

  unitVersions(unitId: string): Promise<UnitVersionSummary[]> {
    return attempt(() => this.s.versionsOf(unitId));
  }

  unitHistory(limit = 20): Promise<Publication[]> {
    return attempt(() => this.s.history(limit));
  }

  popularUnits(limit = 10): Promise<PopularUnit[]> {
    return attempt(() => this.s.popular(limit));
  }

  // ── Clasificación (DEC-046) ──
  ranking(limit = 20): Promise<RankingEntry[]> {
    return attempt(() => this.s.rankingRows().slice(0, limit));
  }

  myRanking(): Promise<MyRanking> {
    return attempt(() => this.s.myRanking());
  }
}

// ── Lobby ───────────────────────────────────────────────────────────────────────────────────────

class FakeLobbyConnection implements LobbyConnection {
  private readonly off: () => void;
  private readonly local = new Emitter<LobbyUpdate>();
  private closed = false;

  constructor(private readonly s: FakeOnline) {
    this.off = s.lobbyEvents.add((u) => this.local.emit(u));
    // Como el servidor: el estado del lobby llega nada más entrar.
    s.later(() => {
      if (!this.closed) this.local.emit({ kind: "lobby", state: s.lobbyState() });
    }, 0);
  }

  getState(): LobbyState | null {
    return this.s.lobbyState();
  }

  getChat(): readonly ChatMessage[] {
    return this.s.lobbyChat;
  }

  subscribe(listener: (u: LobbyUpdate) => void): () => void {
    return this.local.add(listener);
  }

  sendChat(text: string): void {
    const r = PrepPayloads.chat.safeParse({ text });
    if (!r.success) {
      this.local.emit({
        kind: "rejected",
        rejection: {
          code: "ESQUEMA",
          message: "el mensaje debe tener de 1 a 200 caracteres",
          seq: null,
          type: "chat",
        },
      });
      return;
    }
    if (!this.s.chatAllowed()) {
      this.local.emit({
        kind: "rejected",
        rejection: {
          code: "CHAT_DEMASIADO_RAPIDO",
          message: "espera un poco antes de escribir de nuevo",
          seq: null,
          type: "chat",
        },
      });
      return;
    }
    const m = this.s.chatMessage("lobby", this.s.alias(), r.data.text);
    this.s.lobbyChat.push(m);
    this.s.lobbyEvents.emit({ kind: "chat", message: m });
  }

  createMatch(config: MatchRoomConfig): Promise<PrepConnection> {
    return this.s.openMatch({ kind: "create", config });
  }

  joinMatch(code: string): Promise<PrepConnection> {
    return this.s.openMatch({ kind: "join", code: code.trim() });
  }

  close(): void {
    this.closed = true;
    this.off();
  }
}

// ── Sala de partida ─────────────────────────────────────────────────────────────────────────────

interface RoomSetup {
  roomId: string;
  side: Side;
  isHost: boolean;
  visibility: "publica" | "privada";
  vsAi: boolean;
  budget: number;
  rivalAlias: string;
}

export class FakePrepConnection implements PrepConnection {
  readonly code: string;
  private state: PrepState;
  private readonly chat: ChatMessage[] = [];
  private readonly events = new Emitter<PrepUpdate>();
  private seq = 0;
  private game: LocalConnection | null = null;
  private myPositions: Cell[] = [];
  private rivalArmyValue: Army | null = null;
  private cancelDeadline: (() => void) | null = null;
  private readonly timers = new Set<() => void>();
  private left = false;
  /** Instantánea de catálogo de esta preparación (DEC-036): la partida la usa aunque se publique más. */
  private readonly catalog: Catalog;

  constructor(
    private readonly s: FakeOnline,
    private readonly setup: RoomSetup,
  ) {
    this.code = setup.roomId;
    this.catalog = s.catalog;
    this.state = {
      phase: "LOBBY",
      deadline: null,
      visibility: setup.visibility,
      code: setup.roomId,
      rules: { ...DEFAULT_ARMY_RULES, budget: setup.budget },
      mapId: null,
      availableMaps: s.maps.map((m) => ({ id: m.id, name: m.name })),
      me: {
        side: setup.side,
        alias: s.alias(),
        isHost: setup.isHost,
        accepted: false,
        army: null,
        armyCost: null,
        deployed: false,
        ready: false,
      },
      rival: null,
      cancelled: null,
      catalogHash: catalogHash(this.catalog),
    };
    // Estado inicial al entrar (como el mensaje `prep` del servidor).
    this.after(0, () => this.publish());
    if (setup.vsAi) {
      this.after(0, () => this.rivalJoins(true));
    } else if (!setup.isHost) {
      this.after(0, () => this.rivalJoins(false));
    } else if (s.opts.rival !== "nadie") {
      this.after(s.opts.rivalDelayMs, () => this.rivalJoins(false));
    }
  }

  // ── Utilidades ──
  private after(ms: number, fn: () => void): void {
    const cancel = this.s.later(() => {
      this.timers.delete(cancel);
      if (!this.left) fn();
    }, ms);
    this.timers.add(cancel);
  }

  private get rivalSide(): Side {
    return this.setup.side === "A" ? "B" : "A";
  }

  private map(): GameMap | null {
    return this.s.maps.find((m) => m.id === this.state.mapId) ?? null;
  }

  finished(): boolean {
    return (
      this.left ||
      this.state.phase === "TERMINADA" ||
      (this.state.cancelled !== null && this.state.phase === "LOBBY")
    );
  }

  private publish(): void {
    this.events.emit({ kind: "prep", state: this.state });
  }

  private patch(p: Partial<PrepState>): void {
    this.state = { ...this.state, ...p };
  }

  private patchMe(p: Partial<PrepState["me"]>): void {
    this.state = { ...this.state, me: { ...this.state.me, ...p } };
  }

  private patchRival(p: Partial<NonNullable<PrepState["rival"]>>): void {
    if (this.state.rival) this.state = { ...this.state, rival: { ...this.state.rival, ...p } };
  }

  private enter(phase: PrepState["phase"]): void {
    this.cancelDeadline?.();
    this.cancelDeadline = null;
    const timed = !["LOBBY", "EN_PARTIDA", "TERMINADA"].includes(phase);
    this.patch({
      phase,
      deadline: timed ? new Date(this.s.opts.now() + this.s.opts.phaseMs).toISOString() : null,
    });
    if (timed) {
      this.cancelDeadline = this.s.later(() => {
        if (this.state.phase === phase && !this.left)
          this.cancel("tiempo", `se agotó el tiempo de la fase ${phase}`);
      }, this.s.opts.phaseMs);
    }
    this.publish();
    this.onPhase(phase);
  }

  private cancel(by: "A" | "B" | "tiempo", reason: string): void {
    this.cancelDeadline?.();
    this.cancelDeadline = null;
    for (const t of this.timers) t();
    this.timers.clear();
    this.s.removeRoom(this.code);
    this.patch({ phase: "LOBBY", deadline: null, cancelled: { by, reason } });
    this.publish();
    this.s.publishLobby();
  }

  private reject(type: PrepMessageType, seq: number, code: string, message: string): void {
    this.events.emit({ kind: "rejected", rejection: { code, message, seq, type } });
  }

  // ── Rival simulado ──
  private rivalJoins(isAi: boolean): void {
    this.s.removeRoom(this.code);
    this.s.publishLobby();
    this.patch({
      rival: {
        alias: this.setup.rivalAlias,
        isAi,
        connected: true,
        accepted: isAi,
        armyReady: false,
        deployed: false,
        ready: false,
      },
    });
    this.enter("INVITADO");
    if (!isAi) {
      this.after(this.s.opts.rivalDelayMs, () => {
        if (this.state.phase !== "INVITADO") return;
        if (this.s.opts.rival === "rechaza") {
          this.cancel(this.rivalSide, `${this.setup.rivalAlias} ha rechazado la partida`);
          return;
        }
        this.patchRival({ accepted: true });
        this.publish();
        this.maybeAccepted();
      });
      this.after(this.s.opts.rivalDelayMs / 2, () =>
        this.rivalSays("¡Hola! Suerte en la batalla."),
      );
    }
  }

  private rivalSays(text: string): void {
    const m = this.s.chatMessage("partida", this.setup.rivalAlias, text);
    this.chat.push(m);
    this.events.emit({ kind: "chat", message: m });
  }

  private onPhase(phase: PrepState["phase"]): void {
    const d = this.s.opts.rivalDelayMs;
    switch (phase) {
      case "EJERCITOS":
        this.after(d, () => {
          this.rivalArmyValue = rivalArmy(this.catalog, this.state.rules, this.s.sessionPublished);
          this.patchRival({ armyReady: true });
          this.publish();
          this.maybeArmies();
        });
        break;
      case "MAPA":
        if (!this.state.me.isHost)
          this.after(d, () => {
            const id = this.state.availableMaps[0]?.id ?? null;
            this.patch({ mapId: id });
            this.enter("DESPLIEGUE");
          });
        break;
      case "DESPLIEGUE":
        this.after(d, () => {
          this.patchRival({ deployed: true });
          this.publish();
          this.maybeDeployed();
        });
        break;
      case "LISTOS":
        this.after(d, () => {
          this.patchRival({ ready: true });
          this.publish();
          this.maybeReady();
        });
        break;
      default:
        break;
    }
  }

  private maybeAccepted(): void {
    if (this.state.phase === "INVITADO" && this.state.me.accepted && this.state.rival?.accepted) {
      this.enter("ACEPTADO");
      this.after(0, () => this.state.phase === "ACEPTADO" && this.enter("EJERCITOS"));
    }
  }

  private maybeArmies(): void {
    if (this.state.phase === "EJERCITOS" && this.state.me.army && this.state.rival?.armyReady)
      this.enter("MAPA");
  }

  private maybeDeployed(): void {
    if (this.state.phase === "DESPLIEGUE" && this.state.me.deployed && this.state.rival?.deployed)
      this.enter("LISTOS");
  }

  private maybeReady(): void {
    if (this.state.phase === "LISTOS" && this.state.me.ready && this.state.rival?.ready)
      this.startGame();
  }

  private startGame(): void {
    const map = this.map();
    const myArmy = this.state.me.army;
    if (!map || !myArmy || !this.rivalArmyValue) return;
    const rivalPos = autoPlacement(
      map,
      this.catalog,
      this.rivalSide,
      this.rivalArmyValue.units.length,
    );
    const armies: ArmyInput[] = [
      {
        side: this.setup.side,
        units: myArmy.units.map((u, i) => ({ ...u, pos: this.myPositions[i] as Cell })),
      },
      {
        side: this.rivalSide,
        units: this.rivalArmyValue.units.map((u, i) => ({ ...u, pos: rivalPos[i] as Cell })),
      },
    ];
    armies.sort((a, b) => a.side.localeCompare(b.side));
    this.game = new LocalConnection({
      catalog: this.catalog,
      map,
      armies,
      seed: this.s.opts.seed,
      controllers: this.setup.side === "A" ? { A: "humano", B: "ia" } : { A: "ia", B: "humano" },
      aiDelayMs: this.s.opts.aiDelayMs,
      scheduler: this.s.opts.scheduler,
    });
    this.enter("EN_PARTIDA");
    this.events.emit({ kind: "game" });
    this.game.subscribe(() => {
      if (this.game?.getState().status === "ended" && this.state.phase === "EN_PARTIDA") {
        this.enter("TERMINADA");
        this.s.publishLobby();
      }
    });
  }

  // ── PrepConnection ──
  getState(): PrepState | null {
    return this.state;
  }

  getChat(): readonly ChatMessage[] {
    return this.chat;
  }

  subscribe(listener: (u: PrepUpdate) => void): () => void {
    return this.events.add(listener);
  }

  getGame(): GameConnection | null {
    return this.game;
  }

  leave(): void {
    if (this.left) return;
    if (!this.finished() && this.state.phase !== "EN_PARTIDA")
      this.cancel(this.setup.side, `${this.s.alias()} ha abandonado la preparación`);
    this.left = true;
    for (const t of this.timers) t();
    this.timers.clear();
    this.cancelDeadline?.();
    this.game?.close();
    this.s.removeRoom(this.code);
    if (this.s.active === this) this.s.active = null;
    this.s.publishLobby();
  }

  send<K extends PrepMessageType>(type: K, payload: PrepPayload<K>): number | null {
    const parsed = PrepPayloads[type].safeParse(payload);
    if (!parsed.success) {
      this.events.emit({
        kind: "rejected",
        rejection: {
          code: "ESQUEMA",
          message: parsed.error.issues.map((i) => i.message).join("; "),
          seq: null,
          type,
        },
      });
      return null;
    }
    const seq = ++this.seq;
    this.handle(type, parsed.data as PrepPayload<PrepMessageType>, seq);
    return seq;
  }

  private handle(type: PrepMessageType, payload: PrepPayload<PrepMessageType>, seq: number): void {
    const phase = this.state.phase;
    const wrong = () =>
      this.reject(type, seq, "FASE_INCORRECTA", `${type} no corresponde a la fase ${phase}`);
    switch (type) {
      case "chat": {
        if (!this.s.chatAllowed()) {
          this.reject(
            type,
            seq,
            "CHAT_DEMASIADO_RAPIDO",
            "espera un poco antes de escribir de nuevo",
          );
          return;
        }
        const m = this.s.chatMessage(
          "partida",
          this.s.alias(),
          (payload as PrepPayload<"chat">).text,
        );
        this.chat.push(m);
        this.events.emit({ kind: "chat", message: m });
        return;
      }
      case "cancel":
        if (phase === "EN_PARTIDA" || phase === "TERMINADA") return wrong();
        this.cancel(this.setup.side, `${this.s.alias()} ha cancelado la preparación`);
        return;
      case "accept":
        if (phase !== "INVITADO") return wrong();
        this.patchMe({ accepted: true });
        this.publish();
        this.maybeAccepted();
        return;
      case "decline":
        if (phase !== "INVITADO") return wrong();
        this.cancel(this.setup.side, `${this.s.alias()} ha rechazado la partida`);
        return;
      case "submitArmy": {
        if (phase !== "EJERCITOS") return wrong();
        const army = (payload as PrepPayload<"submitArmy">).army;
        const p = previewArmy(army, this.state.rules, this.catalog);
        if (!p.valid) {
          this.reject(
            type,
            seq,
            p.errors[0]?.code ?? "PRESUPUESTO_SUPERADO",
            p.errors.map((e) => `${e.code}: ${e.message}`).join("; "),
          );
          return;
        }
        this.patchMe({ army, armyCost: p.cost });
        this.publish();
        this.maybeArmies();
        return;
      }
      case "chooseMap": {
        if (phase !== "MAPA") return wrong();
        if (!this.state.me.isHost)
          return this.reject(type, seq, "SOLO_ANFITRION", "solo el anfitrión elige el mapa");
        const id = (payload as PrepPayload<"chooseMap">).mapId;
        if (!this.state.availableMaps.some((m) => m.id === id))
          return this.reject(type, seq, "MAPA_DESCONOCIDO", `mapa desconocido: ${id}`);
        this.patch({ mapId: id });
        this.enter("DESPLIEGUE");
        return;
      }
      case "submitDeployment": {
        if (phase !== "DESPLIEGUE") return wrong();
        const map = this.map();
        const army = this.state.me.army;
        const positions = (payload as PrepPayload<"submitDeployment">).positions;
        if (!map || !army) return wrong();
        if (positions.length !== army.units.length)
          return this.reject(
            type,
            seq,
            "DESPLIEGUE_INVALIDO",
            `hacen falta ${army.units.length} posiciones y llegaron ${positions.length}`,
          );
        const problem = deploymentProblem(map, this.catalog, this.setup.side, positions);
        if (problem) return this.reject(type, seq, "DESPLIEGUE_INVALIDO", problem);
        this.myPositions = positions.map((c) => [c[0], c[1]] as const);
        this.patchMe({ deployed: true });
        this.publish();
        this.maybeDeployed();
        return;
      }
      case "autoDeploy": {
        if (phase !== "DESPLIEGUE") return wrong();
        const map = this.map();
        const army = this.state.me.army;
        if (!map || !army) return wrong();
        this.myPositions = autoPlacement(map, this.catalog, this.setup.side, army.units.length);
        this.patchMe({ deployed: true });
        this.publish();
        this.maybeDeployed();
        return;
      }
      case "ready":
        if (phase !== "LISTOS") return wrong();
        this.patchMe({ ready: true });
        this.publish();
        this.maybeReady();
        return;
    }
  }

  /** Solo pruebas: ejército del rival simulado (null hasta que lo compone). */
  rivalArmy(): Army | null {
    return this.rivalArmyValue;
  }

  /** Solo pruebas: posiciones propias aceptadas. */
  positions(): readonly Cell[] {
    return this.myPositions;
  }
}

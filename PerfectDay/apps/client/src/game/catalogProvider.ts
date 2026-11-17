/**
 * Proveedor de catálogo del cliente (ESP-006 §4 carril C, DEC-036). Los modos locales (práctica,
 * hot-seat) usan el catálogo embebido; en línea se descarga el catálogo vigente con `GET /catalog`
 * y se vuelve a pedir cuando la preparación anuncia un `catalogHash` distinto (instantánea de
 * catálogo de la partida). El catálogo recibido solo se acepta si su hash coincide (DEC-004).
 */
import { catalogHash, type Catalog } from "@perfectday/content";
import type { CatalogResponse } from "@perfectday/protocol";

export interface CatalogSnapshot {
  readonly hash: string;
  readonly catalog: Catalog;
}

export interface CatalogProvider {
  /** En línea (catálogo del servidor) o local (embebido). */
  readonly online: boolean;
  current(): CatalogSnapshot;
  /** Avisa cuando cambia el catálogo actual. */
  subscribe(listener: (c: CatalogSnapshot) => void): () => void;
  /**
   * Garantiza un catálogo cargado y, si se da `hash`, que sea ese (si no, lo vuelve a pedir).
   * Sin `hash`, solo lo descarga la primera vez.
   */
  ensure(hash?: string): Promise<CatalogSnapshot>;
  /** Vuelve a pedir el catálogo vigente (p. ej. tras publicar una unidad). */
  reload(): Promise<CatalogSnapshot>;
}

/** Catálogo fijo (modos locales). */
export function staticCatalogProvider(catalog: Catalog): CatalogProvider {
  const snap: CatalogSnapshot = { hash: catalogHash(catalog), catalog };
  return {
    online: false,
    current: () => snap,
    subscribe: () => () => undefined,
    ensure: () => Promise.resolve(snap),
    reload: () => Promise.resolve(snap),
  };
}

export class OnlineCatalogProvider implements CatalogProvider {
  readonly online = true;
  private snap: CatalogSnapshot;
  private loaded = false;
  private inflight: Promise<CatalogSnapshot> | null = null;
  private readonly listeners = new Set<(c: CatalogSnapshot) => void>();

  constructor(
    private readonly api: { catalog(): Promise<CatalogResponse> },
    fallback: Catalog,
  ) {
    this.snap = { hash: catalogHash(fallback), catalog: fallback };
  }

  current(): CatalogSnapshot {
    return this.snap;
  }

  subscribe(listener: (c: CatalogSnapshot) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  ensure(hash?: string): Promise<CatalogSnapshot> {
    if (this.loaded && (hash === undefined || hash === this.snap.hash))
      return Promise.resolve(this.snap);
    return this.reload();
  }

  reload(): Promise<CatalogSnapshot> {
    this.inflight ??= this.fetch().finally(() => (this.inflight = null));
    return this.inflight;
  }

  private async fetch(): Promise<CatalogSnapshot> {
    const r = await this.api.catalog();
    const real = catalogHash(r.catalog);
    if (real !== r.hash)
      throw new Error(`catálogo recibido con hash ${r.hash.slice(0, 15)}… que no coincide`);
    const changed = real !== this.snap.hash;
    this.snap = { hash: real, catalog: r.catalog };
    this.loaded = true;
    if (changed) for (const l of [...this.listeners]) l(this.snap);
    return this.snap;
  }
}

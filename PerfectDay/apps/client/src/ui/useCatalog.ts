/**
 * Catálogo actual de un proveedor de catálogo (ESP-006 §4): lo descarga la primera vez y, si se da
 * `hash` (instantánea de catálogo de la preparación), lo vuelve a pedir cuando no coincide.
 */
import { useEffect, useState } from "react";
import type { CatalogProvider, CatalogSnapshot } from "../game/catalogProvider";

export function useCatalog(
  provider: CatalogProvider,
  hash?: string,
): CatalogSnapshot & { readonly error: string | null } {
  const [snap, setSnap] = useState<CatalogSnapshot>(() => provider.current());
  const [error, setError] = useState<string | null>(null);
  useEffect(() => provider.subscribe(setSnap), [provider]);
  useEffect(() => {
    let alive = true;
    provider.ensure(hash).then(
      (s) => {
        if (!alive) return;
        setSnap(s);
        setError(null);
      },
      (e: unknown) =>
        alive &&
        setError(`No se pudo cargar el catálogo: ${e instanceof Error ? e.message : String(e)}`),
    );
    return () => {
      alive = false;
    };
  }, [provider, hash]);
  return { ...snap, error };
}

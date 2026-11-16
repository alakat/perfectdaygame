import { useEffect, useState } from "react";
import { HealthSchema, type Health } from "@perfectday/protocol";

type Estado =
  { kind: "cargando" } | { kind: "ok"; health: Health } | { kind: "error"; motivo: string };

export function App() {
  const [estado, setEstado] = useState<Estado>({ kind: "cargando" });

  useEffect(() => {
    fetch("/api/health")
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const parsed = HealthSchema.safeParse(await res.json());
        if (!parsed.success) throw new Error("respuesta fuera de protocolo");
        setEstado({ kind: "ok", health: parsed.data });
      })
      .catch((e: unknown) =>
        setEstado({ kind: "error", motivo: e instanceof Error ? e.message : String(e) }),
      );
  }, []);

  return (
    <main style={{ fontFamily: "system-ui, sans-serif", padding: 24 }}>
      <h1>PerfectDay</h1>
      {estado.kind === "cargando" && (
        <p data-testid="estado-servidor">Conectando con el servidor…</p>
      )}
      {estado.kind === "ok" && (
        <p data-testid="estado-servidor" data-estado="ok">
          Servidor disponible · protocolo v{estado.health.protocol} · rules-core{" "}
          {estado.health.rulesCore}
        </p>
      )}
      {estado.kind === "error" && (
        <p data-testid="estado-servidor" data-estado="error" role="alert">
          Servidor no disponible ({estado.motivo})
        </p>
      )}
    </main>
  );
}

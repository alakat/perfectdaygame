// Comprobación de salud del servidor (TC-020/TC-021): se mantiene en la cabecera de la aplicación.
import { useEffect, useState } from "react";
import { HealthSchema, type Health } from "@perfectday/protocol";

type Estado =
  { kind: "cargando" } | { kind: "ok"; health: Health } | { kind: "error"; motivo: string };

export function ServerHealth() {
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

  if (estado.kind === "cargando") {
    return (
      <p className="salud" data-testid="estado-servidor">
        Conectando con el servidor…
      </p>
    );
  }
  if (estado.kind === "ok") {
    return (
      <p className="salud" data-testid="estado-servidor" data-estado="ok">
        Servidor disponible · protocolo v{estado.health.protocol} · rules-core{" "}
        {estado.health.rulesCore}
      </p>
    );
  }
  return (
    <p className="salud" data-testid="estado-servidor" data-estado="error" role="alert">
      Servidor no disponible ({estado.motivo})
    </p>
  );
}

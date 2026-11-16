---
id: DEC-032
type: decision
title: "La semilla y el generador no salen del servidor"
status: vigente
tags: [decision, reglas, seguridad, nivel-media]
relations:
  traces_to: [REQ-013, REQ-030, REQ-071]
  related: [DEC-008, DEC-003]
---

# DEC-032 — La semilla y el generador no salen del servidor

```text
ID:            DEC-032
Fecha:         2026-11-16
Nivel:         media
Título:        La semilla y el generador no salen del servidor
Decisión:      Instantáneas y eventos se envían a los clientes sin semilla ni estado
               del generador (redactState, redactEvents de packages/protocol); los
               clientes replican solo las tiradas ya registradas en los eventos. La
               coherencia cliente/servidor se compara con publicView (estado sin seed
               ni rng). Elegir la semilla al crear sala solo se permite con
               PD_ALLOW_SEED=1 (desarrollo y tests); en producción la elige el
               servidor y queda en el registro.
Razón:         Aplicación de DEC-008 detectada al integrar T2.2: la semilla viajaba
               en MatchCreated y en el estado, lo que permitía a un cliente
               modificado predecir todas las tiradas, y el creador de sala podía
               elegirla.
Trazabilidad:  Especificación: okf/plan/ESP-002
               Requisitos/HU: REQ-013, REQ-030, REQ-071
               Código: packages/protocol/src/redact.ts, apps/server/src/match/MatchSession.ts, apps/server/src/match/MatchRoom.ts, apps/server/src/config.ts
Relacionadas:  [[DEC-008]], [[DEC-003]]
Estado:        vigente (aprobada por Miki el 2026-11-15)
```

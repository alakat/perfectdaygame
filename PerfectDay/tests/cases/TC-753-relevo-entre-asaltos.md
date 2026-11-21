---
id: TC-753
type: test
title: "Relevo entre asaltos de las políticas"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [REQ-082, HU-052, ESP-012]
  implemented_by: [packages/senda/test/bots-v2-r2-politicas.test.ts]
  related: [DEC-068]
---

# TC-753 — Relevo entre asaltos de las políticas

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[REQ-082]], [[HU-052]] (carril S, BRIEF-S §3 y §5 (S2-01); ESP-012 §4.4, regla 3)
- **Datos de prueba:** La Guardia (semilla 3) con 5 unidades y 3 plazas, en el despliegue del segundo asalto de su primera parada: en el primero se desplegaron u1, u2 y u3 (u2 y u3 arrastran PM) y u1 cayó (bloqueada); u2 por debajo del umbral de relevo (`RELEVO.umbral`), sin herida, o, con muerte permanente, entre el umbral y la mitad de sus PV.
- **Pasos:** pedir la acción de despliegue a las cinco políticas deterministas.
- **Resultado esperado:** todas despliegan u3, u4 y u5: u3 sigue, u4 ocupa la plaza de la caída y u5 releva a u2; sin nadie bajo el umbral siguen u2 y u3 y la reserva solo llena la plaza de la caída; con muerte permanente «cauto» releva también a u2 por debajo de la mitad de sus PV y «codicioso» no.
- **Evidencia:** `tests/evidence/<fecha>/TC-753/relevo.json`.

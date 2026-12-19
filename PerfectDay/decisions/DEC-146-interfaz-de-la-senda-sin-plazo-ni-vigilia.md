---
id: DEC-146
type: decision
title: "Interfaz y motor sin el reloj muerto: descanso, avisos y cabecera compacta"
status: vigente
tags: [decision, senda, interfaz, nivel-media]
relations:
  traces_to: [ESP-011, ESP-015, DEC-137]
  refines: [DEC-137]
  implemented_by: [apps/client/src/ui/senda/Cabecera.tsx, apps/client/src/ui/senda/Descanso.tsx, packages/senda/src/attrs.ts, packages/senda/src/battle.ts, packages/senda/src/rival.ts]
  related: [DEC-084, DEC-112]
---
# DEC-146 — Interfaz y motor sin el reloj muerto: descanso, avisos y cabecera compacta

```text
ID:            DEC-146
Fecha:         2026-12-19
Nivel:         media
Título:        Interfaz y motor sin el reloj muerto: descanso, avisos y cabecera compacta
Decisión:      (1) Si no hay descanso elegido, la pantalla de descanso enseña «Ahora: <momento>»; las pruebas de interfaz y el ejemplo de búsqueda de la enciclopedia usan «descansos». (2) El parámetro `reloj`, ya muerto, se quita también de `isBadlyWounded` y `battleAdjustments`; el aviso de refuerzos sale solo del modificador. (3) En la cabecera compacta, «Acabarías en …» va superpuesto (`position: absolute`) para que la cabecera no crezca ni mueva la pantalla al previsualizar.
Razón:         Sin plazo, la pantalla de descanso no tiene un «hasta cuándo» que enseñar; el momento actual es lo útil. El parámetro `reloj` solo servía a plazo y vigilia, y dejarlo invita a leerlo mal. La cabecera que crece al pasar el ratón desplazaba el botón de «Marchar» (fallo de TC-466).
Trazabilidad:  Especificación: okf/plan/ESP-015-motor-de-eventos-y-senda-sin-plazo.md; okf/plan/PLAN-015a-senda-sin-plazo-y-reliquias.md
               Código: apps/client/src/ui/senda/Cabecera.tsx, Descanso, Mapa, Batalla; packages/senda/src/attrs.ts, battle.ts, rival.ts, core.ts, stops.ts, prevision.ts
Relacionadas:  [[DEC-137]], [[DEC-084]], [[DEC-112]]
Estado:        vigente
```

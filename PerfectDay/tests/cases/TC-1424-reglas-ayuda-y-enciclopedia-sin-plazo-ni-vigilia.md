---
id: TC-1424
type: test
title: "Reglas, ayuda y enciclopedia no nombran el plazo ni la vigilia"
status: vigente
tags: [test, happy-path, nivel-unitario, senda, plan-015a]
relations:
  traces_to: [DEC-137, ESP-015]
  implemented_by: [apps/client/test/senda-sin-plazo.test.ts, apps/client/src/game/senda/reglasSenda.ts, apps/client/src/game/ayuda.ts, apps/client/src/ui/senda/EnciclopediaSenda.tsx]
  depends_on: [DS-OLA7]
---

# TC-1424 — Reglas, ayuda y enciclopedia no nombran el plazo ni la vigilia

- **Tipo:** camino feliz
- **Nivel:** unitario (Vitest)
- **Requisito:** [[DEC-137]] y [[ESP-015]] §3 (La Senda sin plazo ni vigilia).
- **Datos de prueba:** senda.json real y su configuración efectiva con cada ascensión. Dataset: [[DS-OLA7]] (`tests/data/ola7-calibracion.md`, senda.json real). Los textos del borrador en línea (`DraftConnection`, `lobby.ts`) no son de la senda y no entran.
- **Pasos:** generar las reglas con `reglasSenda` (base y cada ascensión); recorrer la tabla de ayuda (`AYUDA`, `ayudaDe` con y sin configuración); leer el fuente de `EnciclopediaSenda.tsx`.
- **Resultado esperado:** ningún id, título, icono ni párrafo de las reglas, ni ningún id, nombre o texto de la ayuda, ni ninguna línea de la enciclopedia contiene «plazo» ni «vigilia» (sin distinguir mayúsculas).
- **Evidencia:** `tests/evidence/<fecha>/TC-1424/` (`reglas-con-plazo-o-vigilia.json`, `ayuda-con-plazo-o-vigilia.json`, `enciclopedia-con-plazo-o-vigilia.json`; listas vacías si pasa).

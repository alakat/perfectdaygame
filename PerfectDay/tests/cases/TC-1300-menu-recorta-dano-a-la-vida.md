---
id: TC-1300
type: test
title: "El menú de acciones recorta el daño a la vida que le queda al objetivo señalado (unitario)"
status: vigente
tags: [test, happy-path, error, nivel-unitario, ola5]
relations:
  traces_to: [ESP-011, PEND-EXP-CARTUCHO]
  implemented_by: [apps/client/test/ola5-combate.test.ts, apps/client/src/game/prevision.ts]
  related: [DEC-079, DEC-104, DEC-120]
---

# TC-1300 — El menú de acciones recorta el daño a la vida que le queda al objetivo señalado (unitario)

- **Tipo:** camino feliz y alternativo
- **Nivel:** unitario (Vitest, v1)
- **Historia de usuario o requisito:** [[ESP-011]]; ola 5 de [[PEND-EXP-CARTUCHO]] (pulido del combate).
- **Datos de prueba:** duelo de práctica (semilla 7): Soldado contra Lancero con la Espada; el Lancero con 3 PV (menos que el golpe más flojo) y con la vida completa.
- **Pasos:** `danoDeAccion` y `armasDe` contra el objetivo señalado; se compara con `cifraRecortada` de la previsión del núcleo.
- **Resultado esperado:** con 3 PV el menú dice «3» (la frase, «3 PV (de …)»), igual que el bocadillo; a vida completa ninguna cifra pasa de su vida máxima y coincide con el bocadillo.
- **Evidencia:** `tests/evidence/<fecha>/TC-1300/menu-recortado.json`.

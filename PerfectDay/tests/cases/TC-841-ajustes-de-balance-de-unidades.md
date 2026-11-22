---
id: TC-841
type: test
title: "Ajustes de balance de unidades en La Senda: el ajuste llega a los catálogos de la senda y a ningún otro"
status: vigente
tags: [test, happy-path, nivel-unitario, senda, senda-v2, ajustes-miki]
relations:
  traces_to: [REQ-082, ESP-012]
  implemented_by: [packages/senda/test/senda2-ajustes-balance.test.ts]
  related: [DEC-085, DEC-083]
---

# TC-841 — Ajustes de balance de unidades en La Senda: el ajuste llega a los catálogos de la senda y a ningún otro

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[REQ-082]] (ajustes de Miki tras jugar La Senda v2, comentario 7: «los asesinos están muy desbalanceados»; [[DEC-085]])
- **Datos de prueba:** `senda.json` real (con `ajustesUnidad`) y la misma configuración sin `ajustesUnidad`; semilla 1; la compañía inicial que lleva asesino.
- **Pasos:** comparar los atributos base de cada unidad ajustada en `rivalCatalog` y `companyCatalog` con los de catalog.json; comparar las demás unidades; crear la senda con y sin ajustes.
- **Resultado esperado:** cada atributo ajustado vale el base más su ajuste (con suelo en 0) en los dos catálogos de la senda; el asesino está entre las unidades ajustadas; las demás unidades y el catálogo global (el de los demás modos) no cambian; el asesino de la compañía nueva sale con el ajuste. El valor del ajuste se lee de la configuración (no se fija en el test). La medida del balance antes y después la hace el simulador (no se comprueba en tests).
- **Evidencia:** `tests/evidence/<fecha>/TC-841/ajustes.json` y las salidas del simulador (antes y después) en la misma carpeta.

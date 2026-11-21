---
id: TC-622
type: test
title: "Con claves v1 se borran sin leerlas, se avisa una vez y la crónica v1 se conserva"
status: vigente
tags: [test, error-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-046, REQ-081, ESP-012]
  implemented_by: [tests/e2e/v2-senda-guardado.spec.ts]
  related: [DEC-080]
---

# TC-622 — Con claves v1 se borran sin leerlas, se avisa una vez y la crónica v1 se conserva

- **Tipo:** camino de error
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-046]]
- **Datos de prueba:** `perfectday.senda.run.v1` con texto que no es JSON, `perfectday.senda.batalla.v1` con un registro y una crónica de la versión 1 con una entrada sin modo (reloj 900 de v1), escritos solo en la primera carga.
- **Pasos:** abrir La Senda; leer las claves; recargar.
- **Resultado esperado:** sale `senda-descartada` («Había una senda guardada de una versión anterior y se ha descartado»), no hay «Continuar», las dos claves v1 ya no existen y el texto de la crónica no ha cambiado; su entrada se lee como modo clásico y «de una versión anterior»; al recargar el aviso no vuelve a salir.
- **Evidencia:** `tests/evidence/<fecha>/TC-622/`: `NN-aviso-de-senda-descartada.png`, `NN-sin-aviso-al-recargar.png`.

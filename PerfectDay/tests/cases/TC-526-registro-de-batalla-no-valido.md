---
id: TC-526
type: test
title: "Registro de batalla de otra parada o que no cabe"
status: vigente
tags: [test, error-path, nivel-e2e, ola-3, senda]
relations:
  traces_to: [HU-043, ESP-009]
  implemented_by: [tests/e2e/ola3-senda-retomar.spec.ts]
  related: [DEC-054]
---

# TC-526 — Registro de batalla de otra parada o que no cabe

- **Tipo:** camino de error
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-043]]
- **Datos de prueba:** despliegue de victoria segura con un registro de batalla de otra parada inyectado; la misma senda con un `setItem` que lanza al escribir la clave de la batalla. Los guardados se construyen en `tests/e2e/senda-fixtures.ts` con createRun, applyAction y serializeRun; lo esperado se lee del núcleo y de la configuración, sin números de balance.
- **Pasos:** desplegar con el registro ajeno y jugar con «IA juega por mí» hasta el final; en otra página, desplegar con el almacenamiento que lanza y jugar.
- **Resultado esperado:** el registro ajeno no se retoma y se rehace con la parada buena; se anota el tamaño en bytes del registro al terminar; con el almacenamiento que lanza se avisa de que recargar reiniciará la batalla, la clave queda vacía y la batalla sigue hasta el final.
- **Evidencia:** `tests/evidence/<fecha>/TC-526/`: `01-registro-ajeno-descartado.png`, `02-batalla-terminada-con-su-registro.png`, `tamano-del-registro.json`, `03-aviso-sin-guardar-la-batalla.png`, `04-la-batalla-sigue-hasta-el-final.png`.

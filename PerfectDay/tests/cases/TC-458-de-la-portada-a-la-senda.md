---
id: TC-458
type: test
title: "De la portada a La Senda: senda nueva, compañía y mapa en el día 1"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda]
relations:
  traces_to: [HU-041, ESP-009]
  implemented_by: [tests/e2e/ola3-senda-inicio.spec.ts]
  related: [DEC-054]
---

# TC-458 — De la portada a La Senda: senda nueva, compañía y mapa en el día 1

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario:** [[HU-041]]
- **Datos de prueba:** almacenamiento vacío; semilla 20261119 escrita en el campo; las provisiones de cada compañía se comparan con createRun en senda-fixtures.ts. Los guardados se construyen en `tests/e2e/senda-fixtures.ts` con createRun, applyAction y serializeRun.
- **Pasos:** pulsar «La Senda» en la portada; comprobar que no hay «Continuar»; escribir la semilla y pulsar «Senda nueva»; elegir la primera compañía; copiar la semilla; volver a entrar por ?modo=senda.
- **Resultado esperado:** la elección de compañía enseña las provisiones de createRun y no guarda nada; al elegir, el mapa está en el día y la hora de reloj.inicio, la cabecera enseña la semilla, el portapapeles la recibe y el guardado tiene esa semilla y compañía; por URL se llega al inicio con «Continuar».
- **Evidencia:** `tests/evidence/<fecha>/TC-458/`: `01-inicio-sin-guardado.png`, `02-eleccion-de-compania.png`, `03-mapa-dia-1-con-semilla-copiada.png`, `04-inicio-por-url-con-continuar.png`.

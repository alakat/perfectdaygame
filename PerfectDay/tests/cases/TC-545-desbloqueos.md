---
id: TC-545
type: test
title: "Desbloqueos y compañías desbloqueables"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda]
relations:
  traces_to: [HU-046, ESP-009]
  implemented_by: [packages/senda/test/unlocks.test.ts]
---

# TC-545 — Desbloqueos y compañías desbloqueables

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario:** [[HU-046]]
- **Datos de prueba:** senda.json real; una senda ganada con La Guardia (batallas con resultados fabricados); la misma crónica con todas las batallas de noche y con la primera de día; la crónica cortada tras el jefe de La Marca; las tres compañías desbloqueables con las semillas 1 a 10.
- **Pasos:** crear las compañías desbloqueables pasando su desbloqueo; llamar a `runUnlocks` en cada estado y con cada ascensión.
- **Resultado esperado:** Los Errantes (3 al azar de rango 1, sin pasar `maxPorClase`), La Vieja Guardia (2 de rango 2) y Los Noctámbulos se crean con sus provisiones; terminar La Marca da Los Errantes; vencer da La Vieja Guardia, la ascensión 1 y el estandarte de la compañía; vencer con al menos el mínimo de batallas ganadas de noche o en el crepúsculo (batallasConLuz, fijado en el test con withConfig a lo que alcanza la senda de prueba si el de `senda.json` es mayor) da Los Noctámbulos y con una menos no; superar la ascensión n da la n + 1.
- **Evidencia:** `tests/evidence/<fecha>/TC-545/desbloqueos.json`.

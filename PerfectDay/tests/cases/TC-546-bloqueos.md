---
id: TC-546
type: test
title: "Compañías y ascensiones bloqueadas"
status: vigente
tags: [test, error-path, nivel-unitario, ola-3, senda]
relations:
  traces_to: [HU-046, ESP-009]
  implemented_by: [packages/senda/test/unlocks.test.ts]
---

# TC-546 — Compañías y ascensiones bloqueadas

- **Tipo:** camino de error
- **Nivel:** unitario (vitest)
- **Historia de usuario:** [[HU-046]]
- **Datos de prueba:** senda.json real; `createRun` con las compañías desbloqueables y las ascensiones 1 a 5 sin su desbloqueo o con otro; ascensiones inexistentes (6, −1 y 1,5) con todos los desbloqueos; sendas perdidas o abandonadas antes y después del primer jefe.
- **Pasos:** crear las sendas; llamar a `runUnlocks` en los estados terminados.
- **Resultado esperado:** `COMPANIA_BLOQUEADA` y `ASCENSION_BLOQUEADA` sin el desbloqueo, sin lanzar; con él, la senda se crea; una ascensión inexistente da `ASCENSION_BLOQUEADA` aunque lleguen todos los desbloqueos; la ascensión 0 siempre vale; una derrota o un abandono antes del primer jefe no desbloquean nada, y una derrota con La Marca terminada solo da Los Errantes.
- **Evidencia:** `tests/evidence/<fecha>/TC-546/bloqueos.json`.

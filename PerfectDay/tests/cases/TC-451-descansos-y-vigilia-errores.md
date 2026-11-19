---
id: TC-451
type: test
title: "Descanso repetido, sin provisiones, acampada corta y vigilia"
status: vigente
tags: [test, error-path, nivel-unitario, ola-3, senda]
relations:
  traces_to: [HU-045, HU-048, ESP-009]
  implemented_by: [packages/senda/test/rest.test.ts]
---

# TC-451 — Descanso repetido, sin provisiones, acampada corta y vigilia

- **Tipo:** camino de error
- **Nivel:** unitario (vitest)
- **Historia de usuario:** [[HU-045]] y [[HU-048]]
- **Datos de prueba:** la configuración de prueba de TC-450; estados a medida sin provisiones, a poco del alba y con más horas despierta que vigilia.horas.
- **Pasos:** descansar dos veces en el tramo; descansar sin provisiones; acampar poco antes del alba; entrar en vigilia con un alto y desplegar.
- **Resultado esperado:** DESCANSO_USADO y vuelta a estar disponible en la parada siguiente; sin provisiones no cobra ni cura pero el reloj avanza; la acampada corta vale como un alto; la vigilia aplica el Agotamiento a toda la compañía en unitAttrs, pendiente.ajustes y battleSetup, y un alto no la quita.
- **Evidencia:** `tests/evidence/<fecha>/TC-451/bordes.json`.

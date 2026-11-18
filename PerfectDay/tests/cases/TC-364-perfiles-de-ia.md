---
id: TC-364
type: test
title: "Los perfiles de IA deciden distinto y el perfil por defecto es idéntico a la IA de siempre"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-1, ia]
relations:
  traces_to: [ESP-007]
  implemented_by: [packages/ai/test/profiles.test.ts]
  related: [DEC-045, DEC-028]
---

# TC-364 — Perfiles de IA

- **Tipo:** camino feliz y alternativo
- **Nivel:** unitario (Vitest, packages/ai)
- **Especificación:** [[ESP-007]] (Ola 1, carril B)
- **Datos de prueba:** catálogo base, mapa original; soldado entre un goliat casi muerto y un curandero sano; curandero con un aliado herido y un enemigo a tiro; ejército de 5 unidades, semillas 1 a 5 y 11 a 13.
- **Pasos:** simular con y sin el perfil equilibrado; pedir la intención a cada perfil en las dos situaciones; simular 3 partidas por perfil.
- **Resultado esperado:** el perfil equilibrado usa el mismo array DEFAULT_EVALUATORS y da el mismo hash de registro; un perfil desconocido es el equilibrado; por defecto se ataca al goliat débil y la cazadora ataca al curandero; la prudente cura y la agresiva y la equilibrada atacan; todas las partidas terminan.
- **Evidencia:** `tests/evidence/<fecha>/TC-364/` (JSON con hashes, decisiones y partidas por perfil).

---
id: TC-690
type: test
title: "Élites y jefes por plantilla; familia distinta en el acto 2"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-052, ESP-012]
  implemented_by: [packages/senda/test/v2-jefes.test.ts]
  related: [DEC-068]
---

# TC-690 — Élites y jefes por plantilla; familia distinta en el acto 2

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[HU-052]]
- **Datos de prueba:** senda.json real sin malos encuentros ni modificadores; semillas 1 a 1 000 (familias), 1 a 300 (asaltos y héroes) y 1 a 100 (llegadas).
- **Pasos:** generateRival de los jefes de acto con las tres luces y de todas las paradas de combate; arrivals y elegirParada del jefe del acto 2.
- **Resultado esperado:** el jefe de cada acto es de la familia de bossFamily con cualquier luz y el del acto 2 es de otra familia que el del acto 1; todo jefe de acto tiene 2 asaltos y el segundo lleva verdugo o campeón; ningún rival lleva más de un héroe; el jefe del acto 2 es el mismo en arrivals y al entrar.
- **Evidencia:** `tests/evidence/<fecha>/TC-690/` (familias.json, jefe-acto-2.json)

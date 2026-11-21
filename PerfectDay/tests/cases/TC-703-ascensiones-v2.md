---
id: TC-703
type: test
title: "Las siete ascensiones v2 como ajustes numéricos por ruta"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-046, HU-052, ESP-012]
  implemented_by: [packages/senda/test/v2-ascensiones.test.ts]
  related: [DEC-072]
---

# TC-703 — Las siete ascensiones v2 como ajustes numéricos por ruta

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[HU-046]] y [[HU-052]]
- **Datos de prueba:** senda.json real; sendas de semillas 1 a 200 con la ascensión cambiada en el estado.
- **Pasos:** effectiveConfig de cada nivel frente al anterior; generateRival de élites, jefes y jefe final con las ascensiones 1, 2, 4, 5 y 7.
- **Resultado esperado:** cada nivel difiere del anterior exactamente en las rutas de su fila de ESP-010 §4.6 y ninguna apunta a una plantilla; hay desbloqueos de las ascensiones 6 y 7; effectiveConfig cambia un elemento de una lista sin tocar el resto; con la 2 élites y jefes traen una unidad más en su primer asalto; con la 5 el jefe final tiene 3 asaltos y la guardia un rango más sin llegar a héroe; con la 7 ningún rival del acto 1 es de rango 1 (salvo la unidad del recargo).
- **Evidencia:** `tests/evidence/<fecha>/TC-703/` (rutas.json)

---
id: TC-773
type: test
title: "La Estratega con Sentencia y hito de Los Noctámbulos en datos"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-052, REQ-082, ESP-012]
  implemented_by: [packages/senda/test/v2-r3-supervivencia.test.ts]
  related: [DEC-083]
---

# TC-773 — La Estratega con Sentencia y hito de Los Noctámbulos en datos

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[HU-052]], [[REQ-082]]
- **Datos de prueba:** senda.json; configuración de prueba con `sentencia.maxJefeFinal` 1 y el resto de unidades del catálogo de rivales con AM 1 como mucho; semillas 1 a 20.
- **Pasos:** comparar el AM del campeón con el coste de «Sentencia»; generar el jefe final; leer el hito de Los Noctámbulos.
- **Resultado esperado:** el campeón tiene PM para lanzar «Sentencia» (sin excepción a la regla de AM) y, cuando es la única candidata, La Estratega la lleva; el mínimo del hito es un entero de senda.json.
- **Evidencia:** `tests/evidence/<fecha>/TC-773/` (estratega.json, hito-noctambulos.json)

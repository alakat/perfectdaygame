---
id: TC-686
type: test
title: "Asaltos encadenados: PV, PM y supervivientes arrastrados"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-052, ESP-012]
  implemented_by: [packages/senda/test/v2-asaltos.test.ts]
  related: [DEC-068]
---

# TC-686 — Asaltos encadenados: PV, PM y supervivientes arrastrados

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[HU-052]]
- **Datos de prueba:** senda.json real sin malos encuentros, modificadores ni ascensos; jefe del acto 1 de la semilla 3 (dos asaltos); una configuración de prueba con todas las plantillas de batalla en tres asaltos (semilla 5).
- **Pasos:** desplegar, resolveBattle con un resultado fabricado (u1 a 7 PV y 40 PM, B1 viva con 9 PV), desplegar el segundo asalto y battleSetup; encadenar tres asaltos ganados.
- **Resultado esperado:** tras el primer asalto, fase despliegue del segundo con utPrevias, pmCompania y pvRival; el reloj, las provisiones y la experiencia no cambian y no hay batallaResuelta sino asaltoResuelto; la superviviente entra la primera en el segundo asalto con sus PV; battleSetup aplica PV y PM arrastrados y cambia la semilla; con tres asaltos, un solo batallaResuelta con la suma de UT tras el tercero.
- **Evidencia:** `tests/evidence/<fecha>/TC-686/` (relevo.json, tres-asaltos.json)

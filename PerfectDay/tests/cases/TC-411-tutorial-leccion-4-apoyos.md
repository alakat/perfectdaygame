---
id: TC-411
type: test
title: "Tutorial: lección 4 «Apoyos» con ataque bajo el aura del Soldado"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-2, tutorial]
relations:
  traces_to: [ESP-007]
  implemented_by: [apps/client/test/ola2-aprender.test.ts]
  related: [DEC-052]
---

# TC-411 — Tutorial: lección 4 «Apoyos» con ataque bajo el aura del Soldado

- **Tipo:** happy path
- **Nivel:** unitario (Vitest, LocalConnection)
- **Especificación:** [[ESP-007]] (Ola 2, O2-1, carril G)
- **Datos de prueba:** lección 4 (semilla 404): Lancero A en [2,2] (INI 3), Soldado A en [5,1] (apoyo «Tormenta de espadas», +2 ATQ en las casillas en cruz pegadas), Goliath B en [6,2].
- **Pasos:** comprobar las casillas resaltadas del paso 1; mover el Lancero a [5,2]; comprobar que se resalta el Goliath; atacar con la lanza a [6,2].
- **Resultado esperado:** las casillas de guía del paso 1 son el aura ([5,2], [6,1], [4,1], [5,0]); al entrar avanza; el ataque lleva ATQ efectivo 4 (2 + 2) y cumple los pasos 2 y 3; con la lección completa no hay casillas de guía.
- **Evidencia:** `tests/evidence/<fecha>/TC-411/leccion-4-ataque-con-apoyo.json`.

---
id: TC-412
type: test
title: "Tutorial: lección 4, atacar fuera del aura no avanza"
status: vigente
tags: [test, error-path, nivel-unitario, ola-2, tutorial]
relations:
  traces_to: [ESP-007]
  implemented_by: [apps/client/test/ola2-aprender.test.ts]
  related: [DEC-052]
---

# TC-412 — Tutorial: lección 4, atacar fuera del aura no avanza

- **Tipo:** camino alternativo
- **Nivel:** unitario (Vitest, LocalConnection y la condición del paso)
- **Especificación:** [[ESP-007]] (Ola 2, O2-1, carril G)
- **Datos de prueba:** lección 4; el Lancero mueve a [4,2], que no está pegada al Soldado, y ataca con la lanza a dos casillas.
- **Pasos:** mover a [4,2]; atacar a [6,2]; evaluar la condición del paso 2 con el ataque real y con el mismo ataque con ATQ 4.
- **Resultado esperado:** mover fuera del aura no cumple el paso 1; el ataque sale con ATQ 2 y tampoco avanza; la condición del paso 2 rechaza el golpe sin apoyo y acepta el que lleva el +2.
- **Evidencia:** sin fichero propio (aserciones del test).

---
id: TC-477
type: test
title: "Argumentos del simulador de La Senda"
status: vigente
tags: [test, error-path, nivel-unitario, ola-3, senda]
relations:
  traces_to: [REQ-075, ESP-009, ESP-012]
  implemented_by: [packages/senda/test/bots-informe.test.ts]
  related: [DEC-038]
---

# TC-477 — Argumentos del simulador de La Senda

- **Tipo:** camino de error
- **Nivel:** unitario (vitest)
- **Requisito:** [[REQ-075]] (carril S, ESP-009 §6)
- **Datos de prueba:** listas de argumentos: vacía, completa y con política desconocida, sendas 0 o no numéricas, semilla negativa, ronda 4, fecha mal formada o inexistente y argumentos de más.
- **Pasos:** llamar a parseSimArgs con cada lista.
- **Resultado esperado:** los valores por defecto (1000, 1, todas, 1, fecha null y, desde v2, modo «ambos», sin `--set` y hilos null) y los válidos se aceptan; cada lista no válida devuelve ok false con el código ARGUMENTO_INVALIDO y un mensaje que nombra el argumento.
- **Evidencia:** `tests/evidence/<fecha>/TC-477/argumentos.json`.

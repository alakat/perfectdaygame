---
id: TC-445
type: test
title: "Derrota, empate, atascada, caídas, cicatrices, muerte y atributos extremos"
status: vigente
tags: [test, error-path, nivel-unitario, ola-3, senda]
relations:
  traces_to: [HU-043, ESP-009]
  implemented_by: [packages/senda/test/battle.test.ts]
---

# TC-445 — Derrota, empate, atascada, caídas, cicatrices, muerte y atributos extremos

- **Tipo:** camino de error
- **Nivel:** unitario (vitest)
- **Historia de usuario:** [[HU-043]]
- **Datos de prueba:** senda.json real (las caídas, cicatrices y pvRetorno, en el modo clásico: `muertePermanente: false`) y una copia con una sola cicatriz de VIT; compañías a medida (malherida, atributos a 1, con maxCicatrices cicatrices, atributos por encima de attrMax).
- **Pasos:** resolver batallas perdidas, empatadas y atascadas; caídas en forma y malheridas; una batalla de otra semilla; jugar batallas con atributos extremos.
- **Resultado esperado:** los tres finales no ganados terminan con derrota; cicatriz con suelo 1 o sin efecto; muerte con la tercera; recorte de PV; BATALLA_AJENA; ninguna excepción con atributos extremos.
- **Evidencia:** `tests/evidence/<fecha>/TC-445/casos.json`.

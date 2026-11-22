---
id: TC-838
type: test
title: "Explicación de los apoyos: qué dan, a quién y cuándo"
status: vigente
tags: [test, happy-path, nivel-unitario, senda, senda-v2, ajustes-miki]
relations:
  traces_to: [HU-062, ESP-011]
  implemented_by: [apps/client/test/senda2-ajustes.test.ts]
  related: [DEC-084]
---

# TC-838 — Explicación de los apoyos: qué dan, a quién y cuándo

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[HU-062]] (ajustes de Miki tras jugar La Senda v2, comentario 6 (cambio 6); [[DEC-084]])
- **Datos de prueba:** catálogo base y `senda.json` reales; partida de hot-seat semilla 7 cuando hace falta un estado.
- **Pasos:** Explicar con `explicarApoyo` todos los apoyos del catálogo base y de los rivales de La Senda.
- **Resultado esperado:** Cada explicación contiene sus modificadores con signo y atributo, su zona de influencia, «aliados» y la condición (al atacar el ofensivo; al ser atacados el defensivo); una variante de luz sin modificadores se dice inactiva; ninguna usa la plantilla del daño contra el rival tipo («rango 1», «le quita», «de daño»).
- **Evidencia:** `tests/evidence/<fecha>/TC-838/` (JSON con los valores comprobados).

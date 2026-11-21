---
id: TC-677
type: test
title: "Catálogo de rivales, tanda 2: recuento, arco de sombras y apoyos de luz"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-052, REQ-078, ESP-012]
  implemented_by: [packages/senda/test/v2-rivales-catalogo.test.ts]
  related: [DEC-067, DEC-071]
---

# TC-677 — Catálogo de rivales, tanda 2: recuento, arco de sombras y apoyos de luz

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[HU-052]] y [[REQ-078]]
- **Datos de prueba:** senda.json real (rivales.catalogo, luz.alcanceNoche.excluidas y luz.apoyosDeLuz); senda de semilla 1.
- **Pasos:** recuento de arquetipos, armas, hechizos y apoyos; runCatalog de día y de noche para el arco de sombras y el arco largo; runCatalog con las tres luces para los apoyos de luz y validateRunCatalog.
- **Resultado esperado:** al menos 13 arquetipos, 22 armas, 10 hechizos (con Sentencia) y 13 apoyos; de noche el arco de sombras conserva su alcance y el arco largo lo pierde; Guardia del alba y Manto nocturno actúan solo con su luz (con otra, su entrada inactiva con el mismo id); el derivado valida con las tres luces.
- **Evidencia:** `tests/evidence/<fecha>/TC-677/` (recuento.json, arco-de-sombras.json, apoyos-de-luz.json)

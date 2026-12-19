---
id: TC-1429
type: test
title: "sinCicatrices: la caída no deja cicatriz negativa ni mata por cicatrices"
status: vigente
tags: [test, happy-path, error-path, nivel-unitario, senda, plan-015a, reliquias]
relations:
  traces_to: [DEC-141, DEC-148, DEC-149, ESP-015]
  implemented_by: [packages/senda/test/relics.test.ts, apps/client/test/senda.test.ts]
  depends_on: [DS-OLA7]
---

# TC-1429 — sinCicatrices: la caída no deja cicatriz negativa ni mata por cicatrices

- **Tipo:** camino feliz y de error
- **Nivel:** unitario (Vitest)
- **Requisito:** [[DEC-141]], [[DEC-148]], [[DEC-149]] y [[ESP-015]] §9.
- **Datos de prueba:** Senda clásica con una unidad malherida que cae en batalla, con y sin la reliquia; senda con muerte permanente en la que cae una unidad; malherida con las cicatrices llenas; configuración de prueba con una única cicatriz positiva (`temple`, ATQ +1) y otra con una única negativa (`brazo_roto`, ATQ −1); el Sudario real de senda.json. Dataset: [[DS-OLA7]].
- **Pasos:** Llamar a addScar, resolver una batalla con una caída malherida y otra con muerte permanente; pedir fallRisks en el despliegue con y sin la reliquia (cicatrices vacías y llenas); resolver la caída de la malherida con las cicatrices llenas; addScar con la cicatriz positiva y con la negativa; leer el soloModo del Sudario; texto del efecto en el cliente.
- **Resultado esperado:** Con sinCicatrices no hay cicatriz ni cambio de atributos, pero la unidad vuelve con los mismos PV y cuenta la caída; sin la reliquia, recibe una cicatriz. Con muerte permanente la reliquia no la salva: la unidad sale de la compañía y aparece en `muertas` con 0 PV y sin cicatriz. Con la reliquia, fallRisks no anuncia nada (sin ella: «cicatriz» o «muerte»); con las cicatrices llenas la unidad no muere, sigue en la compañía con las mismas cicatrices y cuenta la caída; la cicatriz positiva sí se aplica (ATQ +1) y la negativa no; el Sudario tiene soloModo «clasico» y el cliente dice «tus unidades no reciben cicatrices negativas» ([[DEC-149]]).
- **Evidencia:** `tests/evidence/<fecha>/TC-1429/` (sin-cicatrices.json, muerte-permanente.json, prevision-sin-riesgo.json, llenas-no-muere.json, cicatriz-positiva.json, sudario-solo-clasico.json, texto-sin-cicatrices.json).

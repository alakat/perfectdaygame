---
id: TC-770
type: test
title: "Peticiones de R3: despliegue rival, recluta tipo, textos sin números e iconos de reliquias"
status: vigente
tags: [test, happy-path, nivel-unitario, ola-3, senda, senda-v2]
relations:
  traces_to: [HU-052, HU-066, ESP-012]
  implemented_by: [packages/senda/test/v2-r3-peticiones.test.ts]
  related: [DEC-068]
---

# TC-770 — Peticiones de R3: despliegue rival, recluta tipo, textos sin números e iconos de reliquias

- **Tipo:** camino feliz
- **Nivel:** unitario (vitest)
- **Historia de usuario o requisito:** [[HU-052]], [[HU-066]]
- **Datos de prueba:** configuraciones de prueba con todas las plantillas en cada uno de los cuatro despliegues (semillas 1 a 3) y con `mercado.multPrecio` 1,25 (semilla 4); senda.json.
- **Pasos:** comparar `rivalDeployment` (exportada desde `packages/senda`) con las casillas del bando rival de `battleSetup`; pedir `typicalRecruit`; revisar los textos de encuentros y malos encuentros y los `iconId` de las reliquias.
- **Resultado esperado:** las casillas coinciden; el recluta tipo es la unidad de `rivales.rivalTipo` a rango 1 y su precio es su coste por el multiplicador, hacia arriba (el mismo que `recruitPrice`); ningún texto de encuentro lleva números; toda reliquia, pacto y maldición lleva `ui.reliquia.<id>`, sin repetir.
- **Evidencia:** `tests/evidence/<fecha>/TC-770/` (despliegue-rival.json, recluta-tipo.json, textos-encuentros.json, iconos-reliquias.json)

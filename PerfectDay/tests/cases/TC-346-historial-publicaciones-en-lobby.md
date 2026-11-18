---
id: TC-346
type: test
title: "El historial del lobby muestra quién publicó qué, con descripción breve"
status: vigente
tags: [test, happy-path, nivel-e2e, hito-H4, f4, lobby]
relations:
  traces_to: [HU-018, REQ-022, ESP-006]
  implemented_by: [tests/e2e/f4-lobby-historial.spec.ts]
  related: [DEC-041, TC-340]
---

# TC-346 — Historial de publicaciones en el lobby

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright, servidor falso; contra el servidor real lo comprueba [[TC-340]])
- **Historia de usuario:** [[HU-018]]
- **Datos de prueba:** unidad de ejemplo de Carla del servidor falso; Ana duplica el arquero como «Arquera de Ana» con el arma nueva «Arco corto» y una descripción de unos 200 caracteres.
- **Pasos:** Entrar al lobby; abrir el editor desde el lobby, publicar; volver al lobby.
- **Resultado esperado:** al entrar, la entrada más reciente es la de Carla; tras publicar, arriba aparece «Ana publicó Arquera de Ana (v1)» con «Arma nueva: Arco corto — …» y la descripción recortada con «…»; la de Carla queda debajo.
- **Evidencia:** `tests/evidence/<fecha>/TC-346/` (capturas).

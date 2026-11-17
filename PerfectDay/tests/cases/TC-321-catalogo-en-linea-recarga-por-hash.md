---
id: TC-321
type: test
title: "El cliente en línea descarga el catálogo vigente y lo recarga cuando cambia el hash"
status: vigente
tags: [test, happy-path, error-path, nivel-unitario, hito-H4, f4]
relations:
  traces_to: [HU-017, REQ-022, ESP-006]
  depends_on: [DS-006]
  implemented_by: [apps/client/test/f4-editor.test.ts]
  related: [DEC-039, DEC-040]
---

# TC-321 — El cliente en línea descarga el catálogo vigente y lo recarga cuando cambia el hash

- **Tipo:** camino feliz + error
- **Nivel:** unitario (Vitest)
- **Historia de usuario:** [[HU-017]]
- **Hito:** H4 — Creación de unidades (F4, carril C)
- **Datos de prueba:** Servidor falso en memoria + [[DS-006]].
- **Pasos:** Proveedor local (embebido) y proveedor en línea: primera carga, misma huella sin nueva petición, publicación y `ensure(hash nuevo)`; catálogo con hash que no coincide.
- **Resultado esperado:** Local usa el embebido; en línea pide `GET /catalog` una vez, vuelve a pedirlo solo si el hash difiere y avisa a los suscriptores; un hash que no coincide con el catálogo se rechaza y se conserva el anterior.
- **Evidencia:** `tests/evidence/<fecha>/TC-321/` (JSON/TXT generados por el test, cuando aplica).

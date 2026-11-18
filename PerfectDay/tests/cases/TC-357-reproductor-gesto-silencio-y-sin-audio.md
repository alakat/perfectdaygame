---
id: TC-357
type: test
title: "El reproductor espera al gesto, respeta el silencio y no falla sin audio"
status: vigente
tags: [test, happy-path, error-path, nivel-unitario, ola-1, tablero]
relations:
  traces_to: [ESP-007, HU-033]
  implemented_by: [apps/client/test/ola1-tablero.test.ts]
  related: [DEC-042]
---

# TC-357 — El reproductor espera al gesto, respeta el silencio y no falla sin audio

- **Tipo:** camino feliz y de error
- **Nivel:** Unitario (Vitest)
- **Historia de usuario:** [[HU-033]]
- **Datos de prueba:** AudioContext de mentira que cuenta nodos; almacenamiento en memoria; almacenamiento que lanza; fábrica de contexto que lanza; entorno Node sin `window`.
- **Pasos:** pedir un sonido antes y después de `unlock()`; repetirlo en menos de 60 ms; silenciar, recrear el reproductor y volver a activar; usarlo sin AudioContext y con almacenamiento roto.
- **Resultado esperado:** no se crea contexto hasta el gesto; la receta crea sus osciladores y su ruido; el repetido inmediato se descarta; el silencio se guarda en `pd.sonido`, se recupera y no deja sonar; sin audio o con errores no lanza excepción.
- **Evidencia:** `tests/evidence/<fecha>/TC-357/` (`preferencia.json`).

---
id: TC-610
type: test
title: "La portada define la paleta --pd-* y carga las fuentes empaquetadas sin peticiones externas"
status: vigente
tags: [test, happy-path, nivel-e2e, ola-3, senda, senda-v2]
relations:
  traces_to: [REQ-090, REQ-099, ESP-012]
  implemented_by: [tests/e2e/v2-arte.spec.ts]
  related: [DEC-075, DEC-101]
---

# TC-610 — La portada define la paleta --pd-* y carga las fuentes empaquetadas sin peticiones externas

- **Tipo:** camino feliz
- **Nivel:** E2E (Playwright)
- **Historia de usuario o requisito:** [[REQ-090]] y [[REQ-099]] (carril A, ESP-012 §7.1, tarea A1-01)
- **Datos de prueba:** paleta de ESP-011 §3.1 escrita en el test (22 colores) y los cuatro ficheros `woff2` de `apps/client/public/fonts/`.
- **Pasos:** abrir la portada; leer las variables `--pd-*` de `:root`; pedir a `document.fonts` las cuatro caras (Pixelify Sans 400 y 600, Atkinson Hyperlegible 400 y 700); abrir `?modo=pruebas-ui`.
- **Resultado esperado:** las variables valen la paleta, `--pd-fuente-titulo` y `--pd-fuente-texto` nombran Atkinson Hyperlegible y `--pd-fuente-logo` Pixelify Sans ([[DEC-101]]: fuente estándar en toda la interfaz, la pixelada solo en el logotipo) y `--pd-foco` es un borde dorado de 3 px; las cuatro caras se cargan desde `/fonts/*.woff2` del propio cliente; la página de pruebas usa Atkinson Hyperlegible en el texto y en los títulos (DEC-101); ninguna petición sale a un dominio distinto de localhost.
- **Evidencia:** `tests/evidence/<fecha>/TC-610/`: `01-portada.png`, `02-pruebas-ui-con-fuentes.png`, `03-fin.png`.

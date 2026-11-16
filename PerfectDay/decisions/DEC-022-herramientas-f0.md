---
id: DEC-022
type: decision
title: "Versiones y herramientas del monorepo (F0)"
status: vigente
tags: [decision, tecnologia, nivel-media]
relations:
  traces_to: [REQ-073, REQ-070, REQ-072]
  related: [DEC-002, DEC-021]
---

# DEC-022 — Versiones y herramientas del monorepo (F0)

```text
ID:            DEC-022
Fecha:         2026-11-15
Nivel:         media
Título:        Versiones y herramientas del monorepo (F0)
Decisión:      Node 24 LTS (.nvmrc; engines >=24), pnpm 10, TypeScript 6.0 estricto
               (no 7.0), ESLint 10 + typescript-eslint, Prettier, Vitest 5 (proyectos
               por paquete), Playwright 1.65 (Chromium), Vite 8 + React 19, Fastify
               5, Zod 4. Los paquetes del monorepo se consumen como fuente TypeScript
               (exports a src/index.ts), sin paso de compilación; el servidor se
               ejecuta con tsx. Versiones fijadas exactas. La CI (GitHub Actions)
               vive en la raíz del repositorio y solo se dispara con cambios en
               PerfectDay/.
Razón:         TypeScript 7.0 (compilador nativo) aún no es compatible con
               typescript-eslint (peer <6.1), así que se usa 6.0 hasta que lo sea.
               Consumir fuentes evita builds intermedios y mantiene el núcleo de
               reglas compartido sin fricción (DEC-009). tsx en el servidor es
               suficiente hasta F5, donde se revisará un empaquetado para producción.
               El filtro por ruta evita que la CI se dispare con los otros proyectos
               del repositorio (DEC-021). Colyseus no entra en F0: se decide tras el
               spike de F2 (DEC-002).
Trazabilidad:  Especificación: okf/plan/ESP-003 (F0)
               Requisitos/HU: REQ-073, REQ-070, REQ-072
               Código: package.json, pnpm-workspace.yaml, tsconfig.base.json, eslint.config.js, vitest.config.ts, apps/*, packages/*, ../.github/workflows/perfectday.yml
Relacionadas:  [[DEC-002]], [[DEC-021]]
Estado:        vigente (aprobada por Miki el 2026-11-15)
```

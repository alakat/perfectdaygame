---
id: DEC-002
type: decision
title: "Pila TypeScript: Colyseus + Phaser 4 + React"
status: vigente
tags: [decision, tecnologia, nivel-alta]
relations:
  traces_to: [REQ-070, REQ-073, REQ-074]
  related: [DEC-003, DEC-009]
---

# DEC-002 — Pila TypeScript: Colyseus + Phaser 4 + React

```text
ID:            DEC-002
Fecha:         2026-11-07
Nivel:         alta
Título:        Pila TypeScript: Colyseus + Phaser 4 + React
Decisión:      Monorepo TypeScript (pnpm workspaces): núcleo de reglas puro
               compartido, servidor autoritativo Node + Colyseus, cliente web Phaser
               4 (tablero) + React (menús, lobby, editor de unidades), esquemas Zod,
               persistencia SQLite con Drizzle (PostgreSQL cuando haya despliegue
               multiinstancia), Vitest + Playwright, Docker Compose. Antes de cerrar
               el servidor se hace un spike de 1-2 días Colyseus frente a Nakama.
Razón:         Un mismo lenguaje en cliente, servidor, IA, simulador y tests permite
               compartir el núcleo de reglas determinista (resaltados y
               previsualizaciones idénticos a lo que valida el servidor). El
               navegador elimina la instalación y facilita probar el multijugador con
               dos pestañas y Playwright (evidencias). Un editor de unidades es
               esencialmente formularios sobre un esquema: terreno natural de React.
               Alternativas: Godot 4.6 integral (mejor curva para Miki y mejor para
               arte/animación, pero editor y backend más costosos y peor E2E web);
               Nakama (cubre cuentas/chat/matchmaking, pero su runtime TS es una VM
               ES5 sin Node que dificulta compartir el núcleo); Unity (sin ventaja
               proporcional). Segunda opinión de ChatGPT coincidente (A: 9-10 en
               reglas compartidas, editor y tests).
Trazabilidad:  Especificación: okf/plan/ESP-001
               Requisitos/HU: REQ-070, REQ-073, REQ-074
               Código: (futuro) package.json, apps/*, packages/*
Relacionadas:  [[DEC-003]], [[DEC-009]]
Estado:        vigente (aprobada por Miki el 2026-11-15)
```

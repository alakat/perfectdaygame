---
id: DEC-033
type: decision
title: "Cuentas OAuth, sesión y persistencia SQLite"
status: vigente
tags: [decision, multijugador, seguridad, nivel-media]
relations:
  traces_to: [REQ-038, REQ-071, REQ-039]
  related: [DEC-017, DEC-031, DEC-022]
---

# DEC-033 — Cuentas OAuth, sesión y persistencia SQLite

```text
ID:            DEC-033
Fecha:         2026-11-16
Nivel:         media
Título:        Cuentas OAuth, sesión y persistencia SQLite
Decisión:      OAuth de Google y Discord con arctic 3.7.0 (PKCE); cada proveedor solo
               se ofrece si tiene credenciales. Sesión: identificador opaco en cookie
               httpOnly firmada (7 días) y solo su hash en la base de datos. Token de
               juego HMAC de 5 minutos (GET /me/game-token) que las salas Colyseus
               verifican en onAuth (NO_AUTENTICADO, YA_EN_PARTIDA). Alias elegido por
               el jugador, único sin distinguir mayúsculas. Proveedor de identidad
               falso solo con PD_AUTH_FAKE=1; con NODE_ENV=production el arranque se
               aborta si está activo o si falta PD_SESSION_SECRET. Persistencia
               SQLite con node:sqlite (sin módulos nativos) y Drizzle sqlite-proxy;
               los registros de partida pasan a la tabla matches. Configuración en
               .env (ver .env.example); desarrollo con compose.dev.yaml.
Razón:         Concreta DEC-017 sin custodiar contraseñas. node:sqlite evita compilar
               módulos nativos en la imagen alpine. @colyseus/auth se descartó por
               depender de Express. Tomada por el agente de F3 (carril S).
Trazabilidad:  Especificación: okf/plan/ESP-003 (T3.1)
               Requisitos/HU: REQ-038, REQ-071, REQ-039
               Código: apps/server/src/auth/, apps/server/src/db/, compose.yaml, compose.dev.yaml, .env.example
Relacionadas:  [[DEC-017]], [[DEC-031]], [[DEC-022]]
Estado:        vigente (aprobada por Miki el 2026-11-15)
```

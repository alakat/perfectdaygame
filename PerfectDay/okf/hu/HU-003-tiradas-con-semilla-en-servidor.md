---
id: HU-003
type: hu
title: "Tiradas reproducibles con semilla en el servidor"
status: borrador
tags: [hu, reglas, hito-H1, iteracion-1]
relations:
  traces_to: [REQ-013]
  related: [DEC-008, DEC-009]
---

# HU-003 — Tiradas reproducibles con semilla en el servidor

```text
ID:           HU-003
Título:       Tiradas reproducibles con semilla en el servidor
Actor:        Jugador
Acción:       juega sabiendo que todas las tiradas las hace el servidor autoritativo
              con una semilla por partida
Beneficio:    confiar en que ningún rival manipula la aleatoriedad y poder
              reproducir cualquier partida
Descripción:  Toda la aleatoriedad (impacto, daño, crítico, roce, hechizos, «¡A por
              ellos!», progresión por rango) sale de un generador pseudoaleatorio
              con semilla por partida, inyectado en el núcleo de reglas y ejecutado
              solo en el servidor. Cada tirada usada viaja en el evento de dominio
              correspondiente.
Escenario:    Al crear la partida el servidor fija la semilla; durante la partida
              los clientes solo reciben las tiradas ya hechas dentro de los eventos.
Happy Path:   Con la misma semilla y las mismas intenciones, dos ejecuciones
              producen exactamente las mismas tiradas y los mismos eventos.
Errores:      Un cliente que envíe una tirada propia ve su campo ignorado o la
              intención rechazada por esquema; no existe ningún singleton de
              aleatoriedad.
Criterios:    - El generador se inyecta en decide()/advance() (sin estado global).
              - Misma semilla → mismas tiradas en 1000 ejecuciones.
              - Cada tirada usada aparece en su evento de dominio.
Dependencias: Mandatory: —
              Weak: —
```

- **Hito:** H1 — Simulación determinista (fase F1 de [[ESP-003]])
- **Épica:** Núcleo de reglas
- **Requisitos:** [[REQ-013]]
- **Casos de test:** [[TC-104]] (camino feliz, unitario) · [[TC-105]] (camino de error, integracion)
- **Relacionado:** [[DEC-008]], [[DEC-009]]

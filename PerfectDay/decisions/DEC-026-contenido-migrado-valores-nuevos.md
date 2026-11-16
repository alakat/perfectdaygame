---
id: DEC-026
type: decision
title: "Valores nuevos introducidos al migrar el contenido"
status: borrador
tags: [decision, contenido, balance, nivel-media]
relations:
  traces_to: [REQ-014, REQ-012, REQ-034]
  related: [DEC-018, DEC-007]
---

# DEC-026 — Valores nuevos introducidos al migrar el contenido

```text
ID:            DEC-026
Fecha:         2026-11-16
Nivel:         media
Título:        Valores nuevos introducidos al migrar el contenido
Decisión:      Tablas de progresión nuevas: asesino INI 0.20, ATQ 0.15, resto 0.1083;
               sanador AM 0.25, RES 0.15, resto 0.10; mago con terciarios a 0.10 para
               sumar 1. Zonas de despliegue del mapa 10×10 original: bando A columnas
               0-2 y bando B columnas 7-9 (el original no tenía zonas). «¡A por
               ellos!»: p_n = p0·decay^(n−1) con p0 = decay = 0.45 (equivale al
               original 0.5·p_{n−1}·0.9 con p_0 = 1: 0.45, 0.2025, 0.091).
Razón:         DEC-018 pide tablas propias que sumen 1, pero no fija los valores; las
               zonas son necesarias para el despliegue. Valores elegidos por los
               agentes de F1: PENDIENTE de revisión de Miki (pueden ajustarse tras el
               balance por simulación).
Trazabilidad:  Especificación: okf/juego/ANA-006, ANA-002
               Requisitos/HU: REQ-014, REQ-012, REQ-034
               Código: packages/content/scripts/migrate/migrate.ts, packages/content/data/catalog.json
Relacionadas:  [[DEC-018]], [[DEC-007]]
Estado:        propuesta (pendiente de aprobación de Miki; pasa a vigente al aprobarse)
```

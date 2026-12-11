---
id: DEC-083
type: decision
title: "La Senda v2: supervivencia de la compañía y plantillas con relleno por presupuesto"
status: vigente
tags: [decision, roguelite, calibracion, rivales, nivel-alta]
relations:
  traces_to: [ESP-010, ESP-012, REQ-078, REQ-079, REQ-082]
  implemented_by: [packages/content/data/senda.json, packages/content/src/senda.ts, packages/senda/src/catalog.ts, packages/senda/src/rivals.ts, packages/senda/src/bots/informe.ts]
  related: [DEC-082, DEC-074, DEC-067, DEC-068, DEC-064]
---

# DEC-083 — La Senda v2: supervivencia de la compañía y plantillas con relleno por presupuesto

```text
ID:            DEC-083
Fecha:         2026-11-21
Nivel:         alta
Título:        La Senda v2: supervivencia de la compañía y plantillas con relleno por presupuesto
Decisión:      Tras el cierre de R2 se arregla la estructura en vez de relajar
               objetivos. (1) Supervivencia: en La Senda las unidades de la compañía
               no caen de un golpe; se consigue solo en La Senda, a través del
               catálogo derivado y de números de senda.json (configurables y
               calibrables por el carril S), sin tocar catalog.json ni rules-core,
               de modo que los demás modos no cambian. Indicador nuevo 35 (en los dos
               modos): golpes por baja propia (mediana) 2 o más, y bajas propias de un
               solo golpe 35 % como máximo (v1: 59 %). (2) Plantillas de encuentro:
               el tamaño del rival no lo fijan los núcleos; cada asalto tiene un
               núcleo mínimo y el resto es relleno por presupuesto (o núcleos con
               variantes por tamaño), para que los indicadores 10 y 12 dejen de
               chocar con 15, 16, 17 y 1. (3) El hito de Los Noctámbulos sube su
               mínimo hasta que el indicador 34 quede en su rango (número que calibra
               S). (4) La Estratega sube su AM hasta cumplir la regla de AM de
               Sentencia, sin excepción. (5) Las tareas van en R3 como N3-01b, antes
               de la calibración: R3 pasa a lanzar N (N3-01, N3-01b, N3-02 y N3-03)
               y U primero, y después S (partes 1 y 2 seguidas), C y A; orden de
               fusión U, N, A, S y la integración de C. Después S recalibra contra
               los objetivos de DEC-082 y del modo clásico; si no converge, se para
               con datos.
Razón:         Decisión de Miki del 2026-11-21. La calibración de R2 no convergía ni
               con los objetivos de DEC-082 por dos conflictos estructurales que los
               números no pueden resolver: las unidades propias tienen VIT 1 o 2 y el
               daño mínimo es 100 PV (caen de un golpe), y los núcleos fijos de las
               plantillas fijan el tamaño del rival. Relajar objetivos habría
               aceptado combates de moneda al aire.
Trazabilidad:  Especificación: ESP-010 §4.4 y §8.1; ESP-012 §6.3, §7.3 y §9
               Requisitos/HU: REQ-078, REQ-079, REQ-082
               Código: packages/content (senda.ts, senda.json), packages/senda
                       (catálogo derivado, generador de rivales), bots/informe.ts
Relacionadas:  [[DEC-082]], [[DEC-074]], [[DEC-067]], [[DEC-068]], [[DEC-064]]
Estado:        vigente (decisión de Miki del 2026-11-21); sustituida en parte por DEC-096 (2026-12-08), solo con el conjunto de reglas v2; sigue vigente para v1
```

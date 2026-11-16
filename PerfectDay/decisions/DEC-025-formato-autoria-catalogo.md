---
id: DEC-025
type: decision
title: "Formato de autoría del catálogo y mapas"
status: vigente
tags: [decision, contenido, nivel-media]
relations:
  traces_to: [REQ-020, REQ-021, REQ-023, REQ-025, REQ-051]
  related: [DEC-005, DEC-010, DEC-022]
---

# DEC-025 — Formato de autoría del catálogo y mapas

```text
ID:            DEC-025
Fecha:         2026-11-16
Nivel:         media
Título:        Formato de autoría del catálogo y mapas
Decisión:      El catálogo de autoría (packages/content/data/catalog.json) indexa
               cada registro por su id con prefijo de tipo (ids nuevos en inglés
               normalizado, clave original en legacyKey), admite presets
               reutilizables de forma, impacto y daño con {ref, override}, y marca lo
               migrado con migration. loadCatalog valida esquema, ids, referencias y
               coherencia sin lanzar nunca y devuelve el catálogo resuelto (contrato
               types.ts) con un hash sha256 canónico calculado en TypeScript puro.
               Las misiones viven en el catálogo de autoría pero fuera del resuelto.
               Mapas Tiled: tileset embebido con propiedad terrain, capa de tiles
               terrain y capa de objetos deploy con propiedad side; loadTiledMap
               lanza TiledMapError y tryLoadTiledMap devuelve un resultado.
Razón:         Separar autoría (con referencias) y catálogo resuelto (lo que consume
               rules-core) permite un editor de unidades cómodo sin complicar el
               núcleo. El hash en TS puro funciona también en el navegador. Tomada
               por el carril A en F1.
Trazabilidad:  Especificación: okf/plan/ESP-004
               Requisitos/HU: REQ-020, REQ-021, REQ-023, REQ-025, REQ-051
               Código: packages/content/src/{schema,catalog,hash,tiled}.ts, packages/content/data/
Relacionadas:  [[DEC-005]], [[DEC-010]], [[DEC-022]]
Estado:        vigente (aprobada por Miki el 2026-11-15)
```

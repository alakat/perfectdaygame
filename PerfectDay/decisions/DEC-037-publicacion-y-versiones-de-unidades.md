---
id: DEC-037
type: decision
title: "Publicación de paquetes de unidad, ids derivados y versiones inmutables"
status: borrador
tags: [decision, contenido, unidades, seguridad, f4, nivel-media]
relations:
  traces_to: [ESP-006, ESP-004, REQ-022, REQ-023, HU-016, HU-017]
  implemented_by:
    [
      packages/content/src/unitBundle.ts,
      packages/content/src/unitValidation.ts,
      packages/content/data/name-filter.json,
      apps/server/src/units/CatalogService.ts,
      apps/server/src/units/routes.ts,
      apps/server/src/auth/routes.ts,
      apps/server/src/db/schema.ts,
    ]
  related: [DEC-016, DEC-033, DEC-036, DEC-038]
---

# DEC-037 — Publicación de paquetes de unidad, ids derivados y versiones inmutables

```text
ID:            DEC-037
Fecha:         2026-11-17
Nivel:         media
Título:        Publicación de paquetes de unidad, ids derivados y versiones inmutables
Decisión:      Se publica un paquete de unidad: la unidad y sus borradores (armas,
               hechizos y apoyos nuevos) con ids locales draft.<slug> y primitivas EN
               LÍNEA (sin presets {ref, override}); límites del paquete: 4 armas, 4
               hechizos y 1 apoyo (forma del contrato del paso 0). Ids definitivos del
               servidor: unidad unit.<autor>_<slug> y borradores
               <tipo>.<autor>_<slugUnidad>_<slug>, con <autor> = clave de autor
               (p + 10 hex del id del jugador); los borradores pertenecen a su unidad
               y se versionan con ella: la versión vigente trae los suyos y los de
               versiones antiguas solo viven en instantáneas de catálogo. Cada
               publicación inserta una versión inmutable en unit_versions (id,
               unit_id, version, author_id, bundle_json resuelto, min_cost,
               created_at; un trigger impide UPDATE). Solo el autor publica
               versiones nuevas (PUT → 403 NO_ES_AUTOR; 404 si no existe). Rutas de
               UNIT_ROUTES bajo el mismo prefijo que las cuentas, con la sesión
               exportada como preHandler reutilizable (requireUser) y cuerpos de
               error { code, message } (422 con errores por campo; 413
               CUERPO_DEMASIADO_GRANDE por encima de 32 KiB). validateUnitBundle
               completo y compartido con el editor: esquema, referencias SOLO al
               catálogo base y a los borradores del propio paquete (nunca a armas de
               otros jugadores), ids de borrador únicos y usados, coherencia (formas,
               modificadores), límites de rules.balance, filtro de nombres y
               descripciones (lista de palabras en name-filter.json, texto
               normalizado) y baseCost >= coste mínimo. Códigos añadidos al contrato:
               BORRADOR_SIN_USO, FORMA_INVALIDA, MODIFICADOR_VACIO; una validación
               fallida devuelve también minCost y desglose si las referencias
               resuelven (el editor lo muestra junto a COSTE_INSUFICIENTE).
Razón:         Ids derivados del autor evitan colisiones sin coordinación y hacen
               visible la autoría; versionar los borradores con su unidad evita que
               otro jugador dependa de un arma ajena que puede cambiar, y mantener
               solo la última versión en el catálogo vigente lo acota. Validar contra
               el catálogo base cumple «solo referencias al base y a los borradores
               propios». No se borra: «retirar» queda para la iteración 2.
Trazabilidad:  Especificación: okf/plan/ESP-006 §2, §3, §4 (T4.1); ESP-004 §4-5
               Requisitos/HU: REQ-022, REQ-023, HU-016, HU-017
               Código: packages/content/src/{unitBundle,unitValidation}.ts,
               packages/content/data/name-filter.json, apps/server/src/units/,
               apps/server/src/auth/routes.ts, apps/server/src/db/schema.ts
               Tests: TC-133, TC-134, TC-305, TC-306, TC-307, TC-308, TC-309, TC-314
Relacionadas:  [[DEC-016]], [[DEC-033]], [[DEC-036]], [[DEC-038]]
Estado:        propuesta (pendiente de revisión de Miki)
```

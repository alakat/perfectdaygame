---
id: BRIEF-V2-A
type: doc
title: "La Senda v2: encargo del carril A (arte y cimientos visuales)"
status: borrador
tags: [doc, plan, roguelite, agentes, encargo, la-senda, arte, interfaz]
relations:
  refines: [ESP-012]
  related: [ESP-011, BRIEF-V2-COMUN, BRIEF-V2-U, BRIEF-V2-C, DEC-019, DEC-039]
---

# BRIEF-V2-A — Carril A: arte y cimientos visuales

Lee antes [BRIEF-COMUN](BRIEF-COMUN.md). Tu especificación es [[ESP-011]] §3 (lenguaje visual), §4 (inventario de iconos), §5.9 (leyenda) y §7 (accesibilidad).

## 1. Tu carril

Construyes lo que comparten todas las pantallas nuevas: paleta, tipografías, iconos, sprites que faltan y cuatro componentes base. Los carriles U (combate) y C (La Senda) trabajan sobre lo que entregas, así que **los ids y las firmas de este encargo son contrato**: no los cambies.

### 1.1 Ficheros de tu carril

| Fichero | Estado |
|---|---|
| `apps/client/src/art/library.ts` | Existe: `DrawOp` (`circle`, `rect`, `poly`, `line`), `ArtKind` (`"sprite" \| "icon"`), `ArtEntry`, `ART_CLASSES` (las 7 clases del catálogo; el druida **no** es una clase: `unit.druid` es de `class.healer`), `artById`, `defaultArtId`, `spritesForClass`, `iconsForClass`, `artFor` (`artFor(unit: Pick<Unit, "spriteId">): ArtEntry \| undefined`; ninguna unidad del catálogo base declara `spriteId`). **Ninguna de esas funciones cambia de firma ni de comportamiento** (regla cerrada 11): añades `spriteFor`, `SPRITE_POR_UNIDAD` y entradas nuevas |
| `apps/client/src/art/ArtSvg.tsx`, `apps/client/src/board/artPhaser.ts` | Existen: pintan un `ArtEntry` en SVG y en Phaser |
| `apps/client/src/art/ui.ts` | Nuevo: las entradas `ui.*` (para no engordar `library.ts`); `library.ts` las reexporta en `artById` |
| `apps/client/src/ui/tokens.css` | Nuevo: variables de la paleta y de tipografía |
| `apps/client/public/fonts/*.woff2` | Nuevo: Pixelify Sans (400 y 600) y Atkinson Hyperlegible (400 y 700), con su `OFL.txt` |
| `apps/client/src/ui/base/Icono.tsx`, `Ayuda.tsx`, `Retrato.tsx`, `Popup.tsx`, `Leyenda.tsx`, `base.css` | Nuevos |
| `apps/client/src/game/ayuda.ts` | Nuevo: tabla única de nombres y textos de ayuda |
| `apps/client/src/main.tsx` | Existe: solo añades los `import` de CSS (tarea A1-01) |
| `apps/client/src/ui/App.tsx`, `apps/client/src/ui/base/PruebasUi.tsx` | En R1 montas en `App.tsx` la página de pruebas `?modo=pruebas-ui` (tarea A1-05); `PruebasUi.tsx` es nuevo |
| `apps/client/src/ui/combate/combate.css` | Lo creas **vacío** en A1-01 (con un comentario de una línea) para poder importarlo; desde ese momento es del carril U (excepción anotada en ESP-012 §6.4) |
| `apps/client/test/arte.test.ts`, `tests/e2e/v2-arte.spec.ts`, `tests/cases/TC-61x-*.md`, `TC-818..821` | Nuevos |

No tocas: `ui/senda/**`, `ui/MatchScreen.tsx` y demás ficheros de U y C (tampoco `board/Board.ts`: su llamada a `artFor` la cambia U por `spriteFor`), `ui/editor/**`, `apps/client/src/editor/**`, `ui/Enciclopedia.tsx` y **`apps/client/test/f4-editor.test.ts`** (sin dueño: tus cambios en `library.ts` deben dejarlos compilando, funcionando y en verde sin tocarlos), `tests/e2e/*-senda-*.spec.ts`, `packages/**`.

### 1.2 Lectura obligatoria

ESP-011 §2, §3, §4, §5.9 y §7; ESP-012 §4.5; `apps/client/src/art/library.ts` y `ArtSvg.tsx` enteros; el `describe` «TC-325 biblioteca de sprites procedural» de `apps/client/test/f4-editor.test.ts` (fija lo que no puedes cambiar); `apps/client/src/ui/Enciclopedia.tsx` (cómo se usa hoy el arte); DEC-019, DEC-039, DEC-075, DEC-076 y DEC-078.

Puertos de tus E2E: cliente 5193 y servidor 2593. En R3 tu batería es todo menos los E2E de La Senda, que son del carril C (ESP-012 §6.3.1; en R1, la completa: §3): `PD_E2E_CLIENT_PORT=5193 PD_E2E_SERVER_PORT=2593 pnpm e2e $(cd tests/e2e && ls *.spec.ts | grep -v -- '-senda-')`.

## 2. Reglas cerradas de tu carril

1. **Sin librería externa de iconos ni de componentes.** Todo icono es una receta de `DrawOp`. Ningún icono es un carácter ni un emoji.
2. **Fuentes locales**: ficheros `woff2` en `apps/client/public/fonts/`, declarados con `@font-face` en `tokens.css`. Nada se carga de una red externa. Las dos familias tienen licencia SIL OFL 1.1; copia su texto en `apps/client/public/fonts/OFL.txt`. Si no puedes obtener los ficheros sin red, **no los sustituyas por otra fuente**: deja las `@font-face` escritas con los nombres de fichero exactos (`PixelifySans-Regular.woff2`, `PixelifySans-SemiBold.woff2`, `AtkinsonHyperlegible-Regular.woff2`, `AtkinsonHyperlegible-Bold.woff2`), usa `system-ui` como reserva en la pila e infórmalo como petición a la sesión orquestadora.
3. **Ids de icono**: exactamente los de la columna «Id» de ESP-011 §4 (`ui.attr.atq`, `ui.recurso.exp`, `ui.tiempo.tramo`, `ui.senda.asalto`, `ui.recurso.muerte`…), en minúsculas. Añade además, para uso de C y U: `ui.accion.cerrar`, `ui.accion.flecha`, `ui.accion.candado`, `ui.accion.info`, `ui.accion.mas`, `ui.accion.menos`.
4. **Rejilla**: los iconos se diseñan en 24 × 24 con formas macizas y un solo color (`currentColor` en SVG); en `DrawOp` las coordenadas siguen en [-1, 1], como los sprites. Un icono puede llevar una segunda capa al 22 % de opacidad para volumen.
5. **Primitiva nueva**: `{ op: "path"; d: string; fill: number; opacity?: number }`, con `d` en la sintaxis de trazado de SVG y coordenadas en [-1, 1]. En SVG se pinta tal cual; en Phaser (`artPhaser.ts`) se aproxima a polígonos: admite solo los comandos `M`, `L`, `H`, `V`, `Z`, `C` y `Q` en mayúsculas (absolutos), con las curvas partidas en 8 segmentos. Un trazado con otro comando falla en un test, no en ejecución.
6. **`ArtKind`** gana `"ui"`. Una entrada `ui` tiene `classKey: ""` y `variant: 0`.
7. **Variables CSS**: prefijo `--pd-`. Nombres fijados en A1-01; C y U los usan tal cual.
8. **Textos de ayuda**: los de la columna «Texto de ayuda» de ESP-011 §4, literales. Viven solo en `game/ayuda.ts`.
9. **No cambias el aspecto de las pantallas existentes** salvo por las fuentes y los colores base que herede `body`: `tokens.css` define variables, no reglas sobre selectores existentes. Las pantallas las rehacen U y C.
10. **El druida va por unidad, no por clase** (ESP-012 §4.5, punto 2). No añadas `druid` a `ART_CLASSES`. Las entradas `sprite.druid.1` a `sprite.druid.3` e `icon.druid.1` a `icon.druid.3` llevan **`classKey: "druid"`** (no `"healer"`): así `spritesForClass("class.healer")` e `iconsForClass("class.healer")` siguen devolviendo exactamente sus tres entradas y `defaultArtId(kind, classId)` devuelve lo mismo que hoy para las siete clases. `sprite.generica` (figura neutra) lleva `classKey: ""`. `SPRITE_POR_UNIDAD = { "unit.druid": "sprite.druid.1" }` es la única tabla de sprite por unidad. Consecuencia aceptada: el selector de arte del editor no ofrece las figuras del druida.
11. **`artFor` no se toca; la función nueva es `spriteFor`.** `artFor(unit: Pick<Unit, "spriteId">): ArtEntry | undefined` conserva su firma y su comportamiento (devuelve `undefined` sin `spriteId` o con un id desconocido), igual que `ART_CLASSES`, `spritesForClass`, `iconsForClass` y `defaultArtId`. Lo exigen dos `it` de `apps/client/test/f4-editor.test.ts` (TC-325 y «un id desconocido no rompe: el tablero vuelve a la ficha por defecto»), un fichero que no es tuyo: **no lo modificas y debe seguir en verde**. Añades `spriteFor(unit: Pick<Unit, "classId" | "spriteId">, unitId?: string): ArtEntry`, que **nunca devuelve `undefined`**. Orden: `artFor(unit)`; si no, `SPRITE_POR_UNIDAD[unitId]`; si no, la variante 1 de la clase (`defaultArtId("sprite", unit.classId)`); si no, `sprite.generica`. La usan `Retrato` (tuyo) y el tablero (el carril U cambia `artFor(def)` por `spriteFor(def, unit.unitId)` en `Board.ts`); el editor sigue llamando a `artFor(u)` y la enciclopedia a `artById` y `defaultArtId`, sin cambios.
12. **Página de pruebas** (ESP-012 §4.5, punto 4): `?modo=pruebas-ui` monta `PruebasUi`. No se enlaza desde la portada ni desde ningún menú.

## 3. Ronda 1 (TC-610..619)

R1 es secuencial (A → U → N → S → C) y vas **el primero y solo**: recibes un árbol en verde y debes entregarlo en verde. Por eso en R1 tu batería E2E es la **completa**, incluidos los E2E de La Senda (`PD_E2E_CLIENT_PORT=5193 PD_E2E_SERVER_PORT=2593 pnpm e2e`): todavía nadie los ha tocado, así que un rojo ahí sería tuyo (regla cerrada 9).

`traces_to` de tus casos: la tabla de ESP-012 §6.5.1 (HU-063: TC-614 a TC-617). TC-008 falla en el cierre de R1 si falta alguno.

| Tarea | Ficheros | Qué hacer | Hecho cuando | Casos |
|---|---|---|---|---|
| A1-01 Paleta y tipografías | `ui/tokens.css`, `public/fonts/**`, `main.tsx`, `ui/base/base.css`, `ui/combate/combate.css` (vacío) | Variables de ESP-011 §3.1: `--pd-fondo` `#12141c`, `--pd-panel` `#1c2030`, `--pd-panel-alto` `#262b3d`, `--pd-borde` `#3b4260`, `--pd-texto` `#efe9d9`, `--pd-texto-2` `#b4b09f`, `--pd-acento` `#e8c547`, `--pd-aliado` `#5b9bf0`, `--pd-rival` `#ee7a6e`, `--pd-mover` `#3fb0ff`, `--pd-atacar` `#ff9a3d`, `--pd-objetivo` `#ff4d4d`, `--pd-peligro` `#e04aa8`, `--pd-mejora` `#6fd486`, `--pd-empeora` `#ee7a6e`, `--pd-alba` `#f2a65a`, `--pd-dia` `#f6d55c`, `--pd-ocaso` `#e9825a`, `--pd-noche` `#8794e8`, `--pd-reliquia` `#e8c547`, `--pd-pacto` `#b78cf2`, `--pd-maldicion` `#ee7a6e`, `--pd-fuente-titulo` (Pixelify Sans) y `--pd-fuente-texto` (Atkinson Hyperlegible), `--pd-foco` (borde dorado de 3 px). `@font-face` de las cuatro variantes. En `main.tsx`, tras los `import` de CSS existentes: `tokens.css`, `base/base.css`, `combate/combate.css` | Las variables existen en `:root`; `pnpm build` empaqueta las fuentes; ninguna petición de red a un dominio externo al cargar la portada | TC-610 (E2E: variables y fuentes cargadas; sin peticiones externas) |
| A1-02 Primitiva `path` y tipo `ui` | `art/library.ts`, `art/ArtSvg.tsx`, `board/artPhaser.ts` | Reglas cerradas 5 y 6. `ArtSvg` acepta además `color?: string` (por defecto `currentColor`) para entradas `ui`, que ignoran su `fill` y usan ese color; y `title?: string` (si falta, `aria-hidden="true"`) | Un trazado con curvas se pinta igual en SVG y, aproximado, en Phaser; un comando no admitido lo detecta el test que recorre todas las entradas | TC-611 |
| A1-03 Iconos | `art/ui.ts` | Una entrada por cada fila de ESP-011 §4 más los seis de la regla cerrada 3. Dibujo: el de la columna «Icono». Puedes partir de las formas del prototipo si la sesión orquestadora te las pasa en las notas; si no, dibújalos tú con las primitivas | Test que comprueba que **todos** los ids de ESP-011 §4 existen (lista escrita en el test) y que no hay ids repetidos; captura de la leyenda como evidencia visual | TC-612 |
| A1-04 Sprites | `art/library.ts` | Reglas cerradas 10 y 11: sprites e iconos del druida (`classKey: "druid"`), `SPRITE_POR_UNIDAD`, `sprite.generica` y la función nueva `spriteFor`. **No cambies `artFor`** ni lo que devuelven `spritesForClass`, `iconsForClass` y `defaultArtId`. No toques `ui/editor/**` ni `apps/client/test/f4-editor.test.ts` | `spriteFor(u, id)` no devuelve `undefined` para ninguna unidad del catálogo; para `unit.druid` devuelve `sprite.druid.1` y para `unit.healer`, `sprite.healer.1`; una unidad con `spriteId` conserva el suyo y, con un `spriteId` desconocido, cae en su clase; una unidad de una clase sin figura da `sprite.generica`; `artFor(u)` sigue devolviendo `undefined` para una unidad sin `spriteId`; `spritesForClass` e `iconsForClass` devuelven tres entradas por clase y `defaultArtId` lo mismo que antes para las siete (el test compara con la lista escrita). `pnpm exec vitest run apps/client/test/f4-editor.test.ts` y `tests/e2e/f4-editor.spec.ts` en verde, y `git diff --stat` de tu rama no lista `apps/client/test/f4-editor.test.ts`, `apps/client/src/ui/editor` ni `apps/client/src/editor` | TC-613 |
| A1-05 Ayuda y componentes base | `game/ayuda.ts`, `ui/base/Icono.tsx`, `Ayuda.tsx`, `Retrato.tsx`, `Popup.tsx`, `PruebasUi.tsx`, `base.css`, `ui/App.tsx` | Firmas en §3.1. `PruebasUi`: una página con un `Icono` con etiqueta, un `Ayuda` sobre un icono de atributo, un `Retrato` de compañía y otro de rival (uno de ellos, el druida), un botón que abre un `Popup` y el botón de la leyenda (`data-testid="pruebas-ui"` en la raíz). En `App.tsx`, una rama para `?modo=pruebas-ui`, como la de `?modo=enciclopedia` | Tests de componente (render a cadena o con el arnés de `apps/client/test`) y E2E sobre `?modo=pruebas-ui`; la portada no cambia | TC-614 (tabla de ayuda completa: toda entrada `ui.*` de ESP-011 §4 tiene nombre y texto), TC-615 (tooltip con ratón y con foco; se cierra con Escape), TC-616 [alternativo] (id desconocido: icono genérico de su grupo y su id como nombre; popup atrapa el foco y lo devuelve al cerrar) |
| A1-06 Leyenda | `ui/base/Leyenda.tsx` | Popup a pantalla completa con los cinco grupos de ESP-011 §4 y la fila de sprites por clase en sus dos bandos. Exporta `<Leyenda abierta onCerrar />` y el hook `useLeyenda()` (abre con la tecla H y devuelve `{ abierta, abrir, cerrar }`; no abre si el foco está en un campo de texto) | En `?modo=pruebas-ui`: se abre con H y con un botón, se cierra con Escape; el texto de cada icono es el mismo que el de su tooltip | TC-617 |

TC-618 y TC-619: reserva.

### 3.1 Firmas de los componentes (contrato para U y C)

```tsx
// game/ayuda.ts
export interface EntradaAyuda { readonly id: string; readonly grupo: "attr" | "recurso" | "tiempo" | "combate" | "senda" | "accion";
  readonly nombre: string; readonly texto: string }
export const AYUDA: Readonly<Record<string, EntradaAyuda>>;          // clave = id ui.*
export function ayudaDe(id: string): EntradaAyuda;                    // id desconocido: { nombre: id, texto: "" } con su grupo si se deduce
export const ICONO_ATRIBUTO: Readonly<Record<Attr, string>>;         // "ATQ" → "ui.attr.atq", …
export const ICONO_FRANJA: Readonly<Record<Franja, string>>;         // "alba" → "ui.tiempo.alba", …
export const ICONO_PARADA: Readonly<Record<TipoParada, string>>;     // "batalla" → "ui.senda.batalla", …

// ui/base/Icono.tsx — decorativo por defecto; con `etiqueta`, accesible
export function Icono(p: { id: string; size?: number; color?: string; etiqueta?: string; className?: string }): JSX.Element;

// ui/base/Ayuda.tsx — envuelve cualquier cosa y enseña un tooltip al pasar el ratón o al enfocar
export function Ayuda(p: { id?: string; titulo?: string; children: ReactNode; contenido?: ReactNode;
  lado?: "arriba" | "abajo" | "izquierda" | "derecha" }): JSX.Element;
//   con `id`: título y texto de ayudaDe(id); `contenido` se añade debajo (por ejemplo, el desglose de un atributo)

// ui/base/Retrato.tsx — sprite dentro del marco de su bando
export function Retrato(p: { unit: Pick<Unit, "spriteId" | "classId">; unitId?: string; bando: "compania" | "rival"; size?: number;
  apagado?: boolean; etiqueta?: string }): JSX.Element;
//   pinta spriteFor(unit, unitId): pasa `unitId` (id de catálogo) siempre que lo tengas
//   compañía: marco redondeado azul y base ovalada; rival: marco recto rojo y base en rombo (ESP-011 §3.1)

// art/library.ts
export const SPRITE_POR_UNIDAD: Readonly<Record<string, string>>;      // { "unit.druid": "sprite.druid.1" }
export function spriteFor(unit: Pick<Unit, "classId" | "spriteId">, unitId?: string): ArtEntry; // nueva; nunca undefined
// artFor(unit: Pick<Unit, "spriteId">): ArtEntry | undefined — sin cambios (la usa el editor; la fija TC-325)

// ui/base/Popup.tsx — diálogo modal: atrapa el foco, se cierra con Escape y con el aspa, devuelve el foco
export function Popup(p: { titulo: string; abierto: boolean; onCerrar: () => void; children: ReactNode;
  ancho?: number; testId?: string }): JSX.Element | null;
```

`data-testid` fijos: `pruebas-ui` en la página de pruebas, `icono-<id>` en `Icono` con `etiqueta`, `ayuda` en el tooltip visible, `popup` (o `testId`) en el diálogo, `popup-cerrar` en el aspa, `leyenda` en la leyenda y `leyenda-abrir` en su botón.

## 4. Ronda 3 (TC-818..821)

Se te lanza **después** de fusionar en la rama de ronda el carril N de R3, que en su tarea N3-01 pone `iconId: "ui.reliquia.<id>"` a todas las reliquias, pactos y maldiciones de `senda.json`. Tu lista de glifos es cerrada: esos ids.

| Tarea | Ficheros | Qué hacer | Hecho cuando | Casos |
|---|---|---|---|---|
| A3-01 Contraste y glifos de reliquias | `ui/tokens.css`, `art/ui.ts`, `apps/client/test/arte.test.ts` | Test que calcula el contraste de los pares de ESP-011 §3.1 (texto sobre panel 4,5:1; iconos informativos 3:1) con los valores de `tokens.css`. Una entrada `ui.reliquia.<id>` por cada `iconId` de `senda.json`. Puedes compartir dibujo entre reliquias de la misma `familia` cambiando un detalle, pero cada id tiene su entrada. Si al empezar alguna reliquia no tiene `iconId`, no inventes la lista: es una petición al carril N | Los pares cumplen. El test lee `packages/content/data/senda.json` y falla si la lista de `iconId` está vacía, si alguna reliquia, pacto o maldición no tiene `iconId`, o si algún `iconId`, algún valor de `sprites` o el `spriteId` de algún arquetipo de `rivales.catalogo.units` no existe en la biblioteca | TC-818 (contraste), TC-819 (todo id de arte de `senda.json` existe) |

## 5. Anexos de tu informe

- Lista de ids `ui.*` creados.
- Lista de variables `--pd-*`.
- `data-testid` de los componentes base.
- Si las fuentes no se pudieron empaquetar, dilo en la primera línea de «Peticiones».

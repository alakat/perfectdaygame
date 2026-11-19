# Tests de PerfectDay

## Iteración 0 (análisis y plan): validación del OKF

Los casos TC-001..TC-009 comprueban que la base de conocimiento (`okf/`, `decisions/`, `GLOSARIO.md`) es un grafo válido, que el validador detecta los errores (caminos de error con data sets en `tests/data/`), que los generadores son idempotentes, que el OKF se exporta a HTML, que el plan y las historias de usuario cubren todos los requisitos de la iteración 1 (y cada HU tiene TC de camino feliz y de error) y que el validador detecta plantillas HU incompletas (TC-009, E10).

```bash
# desde la raíz del proyecto (PerfectDay/)
python3 tests/run_tests.py          # ejecuta todos los casos, guarda evidencias y genera el informe
python3 tools/validate_okf.py       # solo valida el grafo del OKF
```

Requisitos: Python 3 con PyYAML, Google Chrome (capturas headless) y el conversor `md2html` (`~/.claude/tools/md_to_html/converter.py`).

## Estructura

| Ruta | Contenido | Git |
|---|---|---|
| `tests/cases/` | Definición de casos `TC-NNN-<slug>.md` (type: test) | sí |
| `tests/data/` | Data sets `DS-NNN-<slug>/` y su descriptor `DS-NNN-<slug>.md` | sí |
| `tests/evidence/<AAAA-MM-DD>/<TC>/` | Evidencias: capturas, logs, JSON del validador, HTML exportados | no |
| `tests/results/` | `report.html` (autocontenido, capturas embebidas) y `results-<fecha>.json` | no |

## F0: código (unitarios, E2E y despliegue)

```bash
pnpm install
pnpm run check      # formato, lint, tipos, unitarios (Vitest), build y E2E (Playwright)
pnpm test           # solo unitarios → tests/results/unit.json
pnpm e2e            # solo E2E → capturas en tests/evidence/<fecha>/<TC>/ y tests/results/e2e.json
python3 tests/run_tests.py   # todo, incluido Docker (TC-022), e informe único report.html
```

`run_tests.py` lanza Vitest y Playwright y agrega sus resultados (DEC-023): TC-020/021 (E2E), TC-022 (Docker Compose; sin Docker en marcha queda **NO EJECUTADO**, nunca PASS) y TC-023 (unitarios). En un test E2E, el título empieza por su TC y las capturas se toman con `evidencia(page, "paso")` de `tests/e2e/evidence.ts`. Requisitos adicionales: Node 24+, pnpm 10 y `pnpm exec playwright install chromium`.

## F1: contenido (packages/content)

```bash
pnpm --filter @perfectday/content migrate   # .properties originales → packages/content/data/{catalog.json,maps/*.tmj}
pnpm test                                   # incluye TC-125..130, TC-137..140 (parte de contenido)
```

La migración valida el catálogo y los mapas antes de escribir (nunca deja un catálogo parcial) y deja el informe de diferencias en `tests/evidence/<fecha>/migracion/informe-migracion.md`. Los tests de contenido guardan sus evidencias (JSON de errores, informe, salida de la CLI) en `tests/evidence/<fecha>/<TC>/`.

## F2: cliente mínimo jugable (apps/client, T2.3)

```bash
pnpm test    # TC-024: LocalConnection, registro de combate, pila visible, resaltados, proyección
pnpm e2e     # TC-164..167 (HU-032/HU-033), TC-025 (partida completa contra la IA), TC-026 (botones)
```

Los E2E juegan en el navegador sin servidor de partida (conexión local con rules-core y la IA). Opciones por query string para que las partidas sean reproducibles y rápidas: `modo=practica|hotseat`, `semilla=N`, `anim=0..1` (0 = sin animaciones), `ia=ms` (pausa de la IA), `rechazar=Attack` (el «servidor» de prueba rechaza la siguiente intención de ese tipo, TC-167), `ejercito=soldier,archer`, `vista=iso`. El botón «Jugada de la IA» y la casilla «IA juega por mí» dejan que la IA proponga las intenciones del jugador.

## F2: sala autoritativa (apps/server, T2.2)

```bash
pnpm exec vitest run --project server        # integración: servidor real en memoria + clientes falsos (@colyseus/sdk)
docker compose up -d --build --wait          # despliegue; después, humo a través de nginx:
pnpm --filter @perfectday/server smoke http://localhost:8080/api 5
docker compose down
```

Los tests de integración (`apps/server/test/`) levantan Fastify + Colyseus en un puerto efímero con ventana de reconexión de 2 s (120 s en producción) y clientes falsos que reconstruyen el estado solo con eventos. Cubren TC-142, TC-143 (parte sala), TC-144, TC-145, TC-147 y la parte servidor de TC-103, TC-105 y TC-122; la partida completa con dos clientes IA, caída y vuelta a mitad es la base de TC-141/TC-146 (evidencia en `TC-146/`). Hasta F3 los jugadores entran con un nombre: TC-141 y TC-146 E2E usarán el proveedor OAuth falso cuando exista. Evidencias: logs de mensajes enviados/recibidos y JSON de resultados en `tests/evidence/<fecha>/<TC>/`.

## F3: cliente (apps/client, T3.4) y mapas (T3.6)

```bash
pnpm test    # TC-027 (api, conexiones de lobby/preparación, servidor falso, ejército, despliegue, ficha, barra, registro) y TC-139 (3 mapas + simulador en los nuevos)
pnpm e2e     # f3-cliente.spec.ts (TC-148, 150..153, 155, 156, 158, 159) y f3-partida.spec.ts (TC-168..171, 174, 175)
```

Los E2E de F3 del carril cliente no necesitan el servidor de F3: usan el **servidor falso** en memoria con `?falso=1` (cuentas con proveedor de pruebas, lobby con salas de Carla y Dani, rival simulado Bruno que acepta, compone, despliega y se declara listo; la partida se juega con la conexión local). Opciones: `retardo=ms` (reacción del rival), `rival=nadie|rechaza`, `plazo=s` (tiempo límite por fase), `enPartida=1` (la cuenta ya está en otra partida), además de `semilla`, `ia`, `anim` y `vista`. Los mismos casos contra el servidor real (dos navegadores con el proveedor OAuth falso) se hacen al integrar el carril S. Si el servidor no expone `/auth/providers` (servidor de F2), la portada ofrece la entrada antigua con nombre (TC-141/TC-146).

## F4: creación de unidades, carril S (servidor y reglas)

```bash
pnpm test                                      # TC-119/120 (castUt), TC-133..136, TC-302..312, TC-314, TC-315
pnpm --filter @perfectday/sim calibrate 10 60  # calibración del point-buy → tests/results/pointbuy-calibration.json (TC-136, TC-312)
```

- Unitarios: `packages/content/src/pointBuy.test.ts` (point-buy, filtro de nombres, referencias, límites de balance), `packages/rules-core/test/spells-victory.test.ts` (castUt), `packages/ai/test/duel.test.ts` (duelo asimétrico e IA con hechizos).
- Integración: `apps/server/test/units.test.ts` (API de unidades, catálogo vigente, instantánea, repetición por hash, 403/401/413, unidad manipulada, bot) y `apps/server/test/prep-snapshot.test.ts` (PrepSession con instantánea y revalidación al empezar). Evidencias: `http.log` con cada petición y respuesta, logs de clientes falsos y JSON en `tests/evidence/<fecha>/<TC>/`.
- Data sets: [[DS-006]] y [[DS-007]] en `tests/data/f4/`.

## F4: editor de unidades (apps/client, carril C)

```bash
pnpm test    # TC-320..328: formulario desde el esquema Zod, catálogo en línea con recarga por hash, borradores, rejilla 9×9, calculadora de daño, biblioteca de sprites, ficha y servidor falso
pnpm e2e -g "F4 editor"   # f4-editor.spec.ts: TC-131, TC-132, TC-329..335 con el servidor falso
```

El servidor falso (`?falso=1`) implementa la API de unidades en memoria (publicar, versiones, mis unidades, catálogo vigente con autoría), arranca con una unidad publicada por Carla, aplica un filtro de textos de servidor («idiota», «tonto», «basura») y fija la instantánea de catálogo en cada preparación; el rival simulado usa la última unidad publicada. `validacion=esquema` hace que `POST /units/validate` solo compruebe el esquema, para probar el 422 al publicar. Datos: [[DS-006]] y [[DS-320]]. Para probarlo tú: `pnpm dev`, abre `http://localhost:5173/?falso=1`, entra con el proveedor de pruebas y pulsa «Editor de unidades».

## F4: integración (H4 contra el servidor real)

```bash
pnpm e2e -g "TC-34"   # f4-online.spec.ts: TC-340 (crear, publicar y jugar con dos cuentas), TC-341 (inválida), TC-342 (API manipulada y no autor)
```

Dos navegadores con el proveedor de identidad falso contra el servidor real que levanta Playwright (cuentas Elena, Fede y Gael, distintas de las de `f3-online.spec.ts` para poder correr en paralelo). La base de datos de E2E (`tests/results/e2e.sqlite`) persiste entre ejecuciones, así que cada unidad lleva un sufijo único por ejecución. TC-342 llama a la API con `page.request` (cookie de sesión del navegador) y guarda `http.json` con cada petición y respuesta junto a las capturas. Datos: [[DS-340]] y [[DS-006]].

## Probarlo tú (vertical slice, H2)

Opción A, en desarrollo (recarga en caliente):

```bash
cd PerfectDay
pnpm install
pnpm dev            # servidor en :2567 y cliente en http://localhost:5173
```

Opción B, como en producción (Docker Desktop en marcha):

```bash
cd PerfectDay
docker compose up -d --build --wait     # http://localhost:8080
docker compose down                     # al terminar
```

Partida en línea: abre la URL en dos ventanas (una de ellas en incógnito o en otro navegador, para que cada una tenga su sesión). En la primera escribe un nombre y pulsa **Crear partida**; copia el código que aparece. En la segunda escribe otro nombre, pega el código y pulsa **Unirse**. Para probar la reconexión, recarga o cierra una de las dos durante la partida y vuelve antes de 120 s: la otra verá el aviso de desconexión. «IA juega por mí» deja que la IA juegue tu bando.

También en la portada: **Práctica contra la IA** y **Hot-seat** (dos jugadores en el mismo navegador), sin servidor.

## Probarlo tú (F3: cuentas, lobby y preparación)

Sin credenciales reales, con el proveedor de identidad de pruebas (nunca en producción):

```bash
cd PerfectDay
PD_AUTH_FAKE=1 pnpm dev       # http://localhost:5173
# o, como en producción:  docker compose -f compose.yaml -f compose.dev.yaml up -d --build   → http://localhost:8080
```

Abre dos ventanas (una en incógnito). En cada una: «Proveedor de pruebas» con un nombre → alias → «Entrar al lobby». En la primera crea una partida privada y copia el código; en la segunda pégalo y únete. Acepta la invitación, compón el ejército (presupuesto 100), el anfitrión elige mapa, despliega (a mano o automático), pulsa «Listo» en ambas y juega. También puedes crear una partida «contra la IA».

Credenciales reales (Google y Discord): copia `.env.example` a `.env` (en la raíz) y sigue sus comentarios; `pnpm dev` lo carga al arrancar (con `pnpm dev`, `PD_PUBLIC_URL=http://localhost:5173`; con Docker, `http://localhost:8080`). Si no hay ningún proveedor configurado, la portada lo avisa (TC-300). Google: console.cloud.google.com → APIs y servicios → pantalla de consentimiento (externa, ámbitos `openid` y `profile`) → Credenciales → ID de cliente OAuth (aplicación web) con URI de redirección `<PD_PUBLIC_URL>/api/auth/google/callback`. Discord: discord.com/developers/applications → New Application → OAuth2 → Client ID y Reset Secret, redirección `<PD_PUBLIC_URL>/api/auth/discord/callback`. Genera `PD_SESSION_SECRET` con `openssl rand -base64 48`.

## Probarlo tú (F4: editor de unidades)

Con el servidor real y el proveedor de identidad de pruebas:

```bash
cd PerfectDay
PD_AUTH_FAKE=1 pnpm dev       # servidor en :2567 y cliente en http://localhost:5173
```

1. Abre `http://localhost:5173` en dos ventanas (una en incógnito, para tener dos sesiones). En la primera, «Proveedor de pruebas» con el nombre **Elena** y confirma el alias; en la segunda, **Fede**.
2. **Crear la unidad (ventana de Elena):** pulsa «Editor de unidades» → en «Crear» elige la clase *Soldado* → «Unidad nueva». Ponle nombre (p. ej. «Falangista»).
3. **Arma nueva:** «+ Arma nueva», nombre «Sarisa», alcance forma `cross`, mínimo 1, máximo 2. Mira la rejilla 9×9 y la calculadora de daño. En «Acciones», elige «Sarisa (nueva)» como acción 1. Elige un sprite.
4. **Coste mínimo:** el panel «Coste mínimo» muestra el desglose y el mínimo que calcula el servidor. Si el coste base declarado es menor, pulsa «Ajustar al mínimo». Cuando «Validación» diga «El servidor acepta la unidad», pulsa **Publicar unidad** (debe decir «versión 1»).
5. **Usarla desde la otra cuenta:** Elena vuelve («Volver a mis unidades» → «Volver») y entra al lobby, crea una partida privada y copia el código. Fede entra al lobby, pega el código y se une, acepta. En la creación de ejército, Fede ve la unidad de Elena con «Elena · v1»: la añade con un arquero y envía el ejército; Elena compone el suyo. Elena elige mapa, los dos despliegan («Despliegue automático»), «Listo», y jugad (o marcad «IA juega por mí»). La unidad de Fede aparece en el tablero con el sprite elegido.
6. **Probar una inválida:** en el editor de Elena, unidad nueva de arquero con ATQ 8 (el formulario admite 0–10, pero el límite de balance es 6) y coste base 1: aparecen junto a cada campo «ATQ 8 supera el máximo 6» y «el coste declarado (1) es inferior al coste mínimo», y «Publicar» queda deshabilitado. Con ATQ 15 el error sale ya en el formulario (esquema), sin preguntar al servidor.
7. **Historial y volver al lobby:** abre el editor desde el lobby: tanto «Mis unidades» como «Editar unidad» tienen «Volver al lobby» (en «Editar unidad» pide confirmación, porque el borrador sin publicar se pierde). En el lobby, «Historial de publicaciones» muestra quién publicó cada unidad y sus armas, hechizos y apoyos nuevos, con una descripción breve (armas y hechizos tienen ahora campo «Descripción»). «Actualizar» lo recarga.
8. **Versiones:** en «Mis unidades», «Editar» la unidad publicada, cambia algo y «Publicar versión nueva» (versión 2); «Versiones» muestra el historial. Fede no puede publicar versiones de la unidad de Elena (lo comprueba TC-342 contra la API: 403).

## Probarlo tú (Ola 1 del roadmap, rama experimental)

Solo en la rama `perfectday/fable-creatividad` ([[ESP-007]]). Casos TC-350..TC-379 (`tests/e2e/ola1-*.spec.ts`, `apps/client/test/ola1-*.test.ts`, `apps/server/test/ranking.test.ts`, `packages/ai/test/profiles.test.ts`). Para lanzar los E2E sin parar un `pnpm dev` que ya ocupe 5173/2567: `PD_E2E_CLIENT_PORT=5180 PD_E2E_SERVER_PORT=2570 pnpm e2e`.

1. **Tablero con vida** (práctica, sin servidor): `http://localhost:5173/?modo=practica`. Pulsa «P» o el botón «Zona de peligro»; ataca y mira los números flotantes, el destello y la sacudida en crítico; el botón de sonido silencia los efectos sintetizados.
2. **Reto diario**: en la portada, «Reto diario». Juega (o marca «IA juega por mí»), mira la puntuación, la racha y «Copiar» el resultado; vuelve a la portada y verás el estado de hoy. Otro día: `?modo=reto&dia=2026-11-19`.
3. **Informe de batalla**: al terminar cualquier partida, la tabla por unidad y la unidad más valiosa de cada bando.
4. **Rivales con personalidad**: `?modo=practica&rival=cazadora` (también `agresiva`, `prudente`, `hechicera`).
5. **Clasificación y unidades más usadas** (con `PD_AUTH_FAKE=1 pnpm dev`, dos ventanas): juega una partida en línea entre dos cuentas con una unidad publicada; al volver al lobby verás la variación de puntos, la «Clasificación» y «Unidades más usadas».

## Probarlo tú (Ola 2 del roadmap, rama experimental)

Solo en la rama `perfectday/fable-creatividad` ([[ESP-007]]). Casos TC-380..TC-438 (`tests/e2e/ola2-*.spec.ts`, `apps/client/test/ola2-*.test.ts`). Todo es local: basta el cliente.

1. **Pronóstico de combate y línea de tiempo predictiva**: en una partida (`?modo=practica`), elige un arma y pasa el ratón por un enemigo al alcance: el panel «Pronóstico» da acierto, daño esperado, PV restantes y contraataque, y la pila de activación muestra en una fila fantasma cuándo volverás a actuar.
2. **Puzles tácticos**: portada → «Puzles tácticos» (cuatro puzles con dificultad en estrellas y «Puzle siguiente»). Resuélvelo, falla a propósito para ver «No era por ahí», y prueba «Ver solución».
3. **Enciclopedia**: portada → «Enciclopedia». Busca por nombre y salta de una unidad a su arma y de vuelta; con servidor incluye las unidades de la comunidad.
4. **Tutorial jugable**: portada → «Tutorial jugable»: cinco lecciones (mover y atacar, el tiempo es la moneda, la línea de tiempo, apoyos, hechizos) con la casilla objetivo resaltada en el tablero; al acabar la quinta, «Tutorial completado».
5. **Deshacer el movimiento**: en práctica, mueve una unidad: queda «en borrador» (ves los alcances de sus armas desde el destino); «Deshacer» la devuelve. Se confirma al elegir la siguiente acción. Se desactiva con el conmutador «Deshacer movimiento».
6. **Puzles con acción prohibida**: en «concentrar», «¡A por ellos!» se rechaza con su motivo.

## Probarlo tú (La Senda)

La Senda es el modo roguelite de un jugador ([[ESP-008]], plan en [[ESP-009]]). Casos TC-440..TC-569 (`packages/senda/test/`, `apps/client/test/senda.test.ts`, `tests/e2e/ola3-senda-*.spec.ts`). Es local: basta el cliente; el servidor no hace falta (sin él, la portada dice que no está disponible y La Senda funciona igual). Se arranca en puertos propios para no chocar con tu `pnpm dev` (5173 y 2567):

```bash
cd /Users/miki/Desarrollo/GIT/.claude/worktrees/senda-base/PerfectDay
pnpm install
PD_SERVER_URL=http://localhost:2587 pnpm --filter @perfectday/client exec vite --port 5187 --strictPort
# → http://localhost:5187/?modo=senda
```

El guardado, la crónica y el progreso del tutorial viven en el `localStorage` de `http://localhost:5187`: es otro origen que el de tu `pnpm dev`, así que empiezas sin sendas, sin crónica y sin desbloqueos. Para empezar de cero otra vez: herramientas del navegador → Aplicación → Local Storage → borra las claves `perfectday.senda.*`. Direcciones útiles: `?modo=senda&semilla=<n>` (senda concreta), `?modo=senda&dia=AAAA-MM-DD` (senda del día de esa fecha), `&anim=0` (sin animaciones) e `&ia=0` (la IA rival sin pausa).

1. **Empezar**: portada → «La Senda». Si no has completado el tutorial jugable, el inicio te lo sugiere. «Senda nueva» (semilla opcional; prueba una con letras para ver el aviso), elige compañía (La Guardia es la más fácil; Los Errantes, La Vieja Guardia y Los Noctámbulos salen bloqueadas con lo que hay que hacer para conseguirlas) y aparece el mapa en el día 1 a las 06:00.
2. **Reloj de la senda y luz**: la cabecera lleva el arco de 24 horas con el sol o la luna, el día y la hora, la franja y la luz, las horas hasta el plazo, las horas sin acampar y las provisiones. En el mapa, cada parada elegible dice cuánto dura la marcha y a qué hora, franja y luz llegarías: elige el camino según la luz que le conviene a tu compañía. Antes de cada batalla se lista el ajuste de la afinidad de luz de cada unidad tuya y rival; de noche, además, «de noche se ve peor»: las armas largas de los dos bandos pierden alcance (aviso en la pantalla previa). El tablero se tiñe según la luz.
3. **Descansos, plazo y vigilia**: en el mapa, «Descansar» ofrece un alto, acampar hasta el alba o hasta el ocaso, con su coste, la hora a la que terminan, lo que curan y el riesgo de mal encuentro al raso. Sin acampar más de las horas de vigilia, toda la compañía sufre Agotamiento (la cabecera lo avisa); pasado el plazo, los rivales llegan con el recargo del plazo.
4. **Malos encuentros**: marchar de noche o acampar al raso puede sacar un mal encuentro (el riesgo se ve antes, con su porcentaje). Elige el mal menor entre sus dos opciones; después sigue la marcha o termina el descanso. Hay un tope por acto.
5. **Batalla**: despliega (a mano en tu zona o «Despliegue automático») y juega con la pantalla de partida de siempre; «IA juega por mí» la juega sola. Tras la batalla: informe, caídas y cicatrices, galones y tiempo gastado. Recargar a mitad de batalla la retoma en el mismo punto.
6. **Construir la compañía**: botín (1 de 3), ascensos (2 atributos por punto), campamento, mercado (reclutas, reliquias, **enseñanzas**, curar y quitar aflicciones, maldiciones o cicatrices) y encrucijadas. Una enseñanza se da a la unidad que elijas (las que ya tienen el máximo de acciones salen desactivadas con el motivo); las de luz enseñan su efecto con cada luz, y la ficha de la unidad («Ficha» en la cabecera) y la pantalla previa a la batalla dan sus números con la luz de cada batalla. Tras élites y jefes: reliquias o un pacto.
7. **Fin, crónica y compartir**: al vencer al jefe final, al perder o al abandonar se ven la puntuación desglosada, los días perfectos, los epitafios, los desbloqueos (los nuevos marcados) y el texto para compartir con «Copiar». «Otra senda» vuelve al inicio, donde la crónica guarda las mejores puntuaciones, los epitafios y los desbloqueos: tras terminar el primer acto podrás elegir Los Errantes; al vencer al jefe final, la ascensión 1 (selector «Ascensión» en la elección de compañía; la cabecera la muestra y el plazo se adelanta).
8. **Senda del día**: en el inicio, «Jugar la senda del día»: la misma para todos ese día; el inicio guarda tu mejor puntuación del día. Con `?modo=senda&dia=2026-02-30` se avisa de que el día no es válido y se juega la de hoy.
9. **Continuar otro día**: cierra la pestaña en cualquier momento y vuelve a `?modo=senda`: «Continuar» te devuelve al mismo punto.

## Iteración 1 (desarrollo)

Los casos **TC-100..TC-299** son las definiciones de test de las historias de usuario (`okf/hu/`), generadas por `tools/gen_hu.py` (fuente de verdad: no editarlos a mano). Tienen `status: borrador` y el tag `pendiente-implementacion`: `run_tests.py` solo ejecuta los casos registrados en su lista `CASES` (hoy TC-001..TC-009 y TC-020..TC-023) y el informe lista el resto como "pendiente de implementación". Cada TC indica su nivel (unitario, integración, E2E), su hito y que su evidencia irá a `tests/evidence/<fecha>/<TC>/`; al implementarse se registra en `CASES` (o en el lanzador de Vitest/Playwright) y pasa a `vigente`.

Se añadirán: Vitest (núcleo de reglas, determinismo, protocolo con cliente falso) y Playwright (E2E de dos jugadores con capturas), con el mismo esquema de evidencias e informe (ver [[REQ-072]] en el OKF).

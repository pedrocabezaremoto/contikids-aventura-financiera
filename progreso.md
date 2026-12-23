# CONTIKIDS — Progreso

> Leer esto al empezar cada sesión. Fuente de verdad técnica: `docs/CONTIKIDS_CONTEXTO_LLM.md` (v1.3).
> Puertos y recursos del servidor: `/root/reporte-servidor.md` (fuera del repo).

## Estado al 23 de diciembre de 2026 — Sub-fase 3.3 subida a main, pendiente de verificación visual

El Balance de Comprobación de «Mi puesto de limonada» (`M5_LEMONADE_WEEK`) está implementado y verificado en local. Pasaron `lint`, `typecheck`, 98/98 pruebas unitarias, 28/28 integraciones en `contikids_test` y el `build` completo. En Chrome headless a 360×740 y 1366×768 se completó el ciclo sin desplazamiento horizontal ni peticiones externas. Quedan pendientes la confirmación del despliegue y la revisión de Pedro en producción.

**Pendiente para mañana a primera hora (24 de diciembre). Verificar antes de seguir.**

1. Confirmar el despliegue automático en [producción](https://contikids.pedroservicios.xyz), la salud de los contenedores y el resultado de CI en GitHub Actions para el commit publicado.
2. Revisar en escritorio y móvil (360×740) el ciclo **Diario → Mayor → Balance de Comprobación («¿Cuadra la balanza?»)** con Camila S. de `DEMO-5A`. Usar el PIN demo guardado por separado. Completar el saldo deudor de Caja con Bs. 130, el saldo deudor de Mercancía con Bs. 30 y la suma Haber de Ventas con Bs. 80. Verificar Bs. 330 por lado en sumas, Bs. 180 por lado en saldos y Bs. 60 de ganancia semanal. Comprobar la celebración y volver a entrar para confirmar que los XP se otorgan una sola vez.
3. Obtener la confirmación definitiva de Pedro para **+40 XP** (`GAME_RULES.trialBalanceCompletionXp`). Dejar pendiente la medalla final de M5 hasta completar el módulo.
4. Antes de cerrar la fase, trasladar los detalles históricos de infraestructura de `progreso.md` al reporte privado `reporte-servidor.md` fuera del repositorio y revisar `docs/HOJA_DE_RUTA.md`.
5. Tras la aprobación de la 3.3, continuar con la **Fase 4 — Panel Administrativo Docente (CU-07 a CU-13)**. Mantener pendientes el contenido educativo de M2–M5, los tres ajustes visuales de la Prueba de M1, los retoques de interfaz y la Fase 5.

## 2026-12-23 — 3.3 · Balance de Comprobación (CU-14)

**Implementada y verificada en local, pendiente de aprobación de Pedro.** Sin commit, push ni despliegue. Siguiente paso tras la aprobación de la 3.3 — Fase 4, Panel Docente.

En «Mi puesto de limonada», el mapa y el Mayor llevan a `/balance/:id`. Tanto la consulta como el cierre exigen el Mayor completado por el mismo alumno en ese escenario, incluso en demo. El servidor usa los asientos aprobados, comprueba las tres casillas y los cuatro totales y señala la cuenta y la columna que necesitan revisión. El primer cierre otorga **40 XP provisionales** mediante `GAME_RULES.trialBalanceCompletionXp`, sin medalla final de M5. El repaso muestra el ejercicio resuelto.

**Prueba manual.** Con el perfil avanzado de DEMO-5A, completar Diario y Mayor. En «¿Cuadra la balanza?» indicar Bs. 130 en el saldo deudor de Caja, Bs. 30 en el de Mercancía y Bs. 80 en la suma Haber de Ventas. Comprobar Bs. 330 por lado en sumas y Bs. 180 por lado en saldos. Préstamos queda sin saldo. Ventas menos gastos da Bs. 60 de ganancia.

**Verificación local.** Pasaron lint, typecheck, build y 98 unitarias (24 compartidas, 69 API y 5 web). Pasaron las 28 integraciones en `contikids_test` tras repetir sin el build concurrente por un tiempo de espera agotado en la siembra demo. Se cubrieron permisos, intentos fallidos, diferencias compensadas y cierres simultáneos con un solo premio. En Chrome a 360×740 y 1366×768 se recorrió el bloqueo previo, los seis asientos, las cuentas T, el Balance, la corrección y el repaso desde el mapa. Teclado de al menos 48×48 px, sin desplazamiento horizontal ni solicitudes externas. En móvil se activó la preferencia de movimiento reducido. Se verificaron también la carga, el estado vacío, el error y el reintento con respuestas simuladas en ambos tamaños.

## 2026-12-15 — Diario 3.1 y Libro Mayor 3.2 en producción

**Cierre del 14 de diciembre, 11:38 p. m. de Venezuela.** El webhook completó el despliegue de `99a844d` en [producción](https://contikids.pedroservicios.xyz) a las 11:22 p. m. de Venezuela (15 de diciembre, 04:22 en Berlín). La API confirmó conexión con la base de datos. El commit anterior fue `e252df3`.

**Próxima sesión.** Implementar únicamente la **3.3 — Balance de Comprobación**. Leer la [hoja de ruta y el prompt de inicio](docs/HOJA_DE_RUTA.md) y el [plan del simulador](docs/FASE3_PLAN.md). Dejar los cambios locales para revisión de Pedro, sin commit, push ni despliegue. Después del Balance corresponde la Fase 4, Panel Docente.

**Libro Diario.** Haber indica «Sale / de dónde viene». La tarjeta desplegable «Ver ejemplo» explica paso a paso la venta de una pulsera sin enviar intentos ni otorgar premios. Se actualizaron las seis pistas de la semana y los seis mensajes de error. La migración `20261215090000_lemonade_hints` actualiza las pistas en escenarios ya creados al desplegar, sin repetir el seed.

**Libro Mayor.** Tras los seis asientos aparece «Libro Mayor · Las cajas T» en el Diario y en el mapa. En `/mayor/:id` se trasladan doce renglones por arrastre, toque o teclado. Una cuenta por pantalla en móvil y cuadrícula en escritorio. El alumno compara totales, ve la diferencia y elige deudor, acreedor o sin saldo. El préstamo queda en cero. Waddles guía las correcciones y celebra el cierre con confeti. El botón del Balance queda deshabilitado hasta la 3.3.

**API.** `GET /api/v1/me/scenarios/:id/ledger` y `POST /api/v1/me/scenarios/:id/ledger/complete` comparten los permisos de estudiante y demo del Diario. El servidor agrupa los asientos aprobados por alumno y escenario, mantiene la referencia de origen y comprueba cada línea, cuenta, lado y saldo. Zod valida los contratos compartidos. Pedro aprobó 30 XP por el primer cierre, configurables en `GAME_RULES.ledgerCompletionXp`. El premio único `LEDGER:<id>` sobrevive al reinicio de M1. Los traslados parciales viven en la pantalla hasta el cierre. Al volver tras completarlo se consulta el Mayor resuelto.

**Pruebas locales.** Pasaron lint, typecheck, build completo y el control del lockfile. Pasaron 97 unitarias (24 shared, 5 web y 68 API) y 27 integraciones en `contikids_test`. Se verificaron permisos, intentos fallidos, rechazos de respuestas incompletas, duplicadas o incorrectas y dos cierres concurrentes con un solo premio. Las seis cuentas suman Bs. 330 por lado en movimientos y Bs. 180 por lado en saldos.

**Chrome headless.** Se completó la semana con el perfil avanzado de DEMO-5A en 360×740 y 1366×768 sobre esquemas temporales de `contikids_test`. Se comprobaron el ejemplo antes del Día 1, Haber, las seis pistas, un asiento con cuentas equivocadas, carga, vacío, error y reintento, arrastre y selección, errores de cuenta, lado y saldo, los doce traslados y las seis respuestas. El cierre pasó de 60 a 90 XP y la reapertura desde el mapa mantuvo un solo premio. Controles de al menos 48×48 px, sin desbordamiento horizontal ni solicitudes externas. Las 30 capturas temporales se eliminaron antes del commit.

## 2026-12-02 — Libro Diario validado en producción

Al cierre de las 3:20 p. m. (hora de Venezuela), Pedro confirmó en producción el commit `e252df3`. Entró con Camila S. de `DEMO-5A` y revisó «Mi puesto de limonada» en `/diario/1`. Con esta revisión queda cerrada la 3.1. Las pruebas automatizadas y el caso del asiento cuadrado con cuentas equivocadas se detallan en el cierre local de abajo.

### Recomendaciones de Pedro para la Prueba de M1

- [ ] **Pregunta 3 de 6 · Trueque.** Antes de responder, mostrar a una persona que ofrece una gallina y a otra que la rechaza porque no la necesita.
- [ ] **Pregunta 5 de 6 · Resta.** Mostrar `120 − 50 = ?` junto al enunciado. Reservar el resultado para después de la respuesta del alumno.
- [ ] **Pregunta 6 de 6 · Ahorro.** En el problema de la pelota de Bs. 100 y los Bs. 40 ahorrados, ilustrar a un niño que deposita monedas en la alcancía de Waddles. Mostrar la escena antes de responder, con una imagen colorida y legible para niños de 9 a 11 años.

### Pulido visual pendiente

- [ ] Integrar el logo del menú lateral con fondo transparente o en una tarjeta redondeada con sombra suave.
- [ ] Redondear las barras de progreso de Lección y Quiz siguiendo la de `/mapa/m1`.
- [ ] Engrosar las flechas de los diagramas y ajustar su tamaño al de los iconos Twemoji.
- [ ] Centrar «¡Lección completada!» dentro de una tarjeta blanca destacada.
- [ ] Ajustar el panel turquesa izquierdo del acceso en escritorio según la referencia visual.

### Retomada del 2 de diciembre · entre 8:00 y 8:30 p. m., hora de Venezuela

La próxima sesión se dedica a la **3.2 — Libro Mayor en cuentas T**. La 3.3 — Balance de Comprobación queda para la entrega posterior.

1. Leer el [plan aprobado de la Fase 3](docs/FASE3_PLAN.md), el [contexto técnico, §11.3](docs/CONTIKIDS_CONTEXTO_LLM.md), el esquema Prisma y la implementación del Diario en API y web.
2. En `GET /api/v1/me/scenarios/:id/ledger`, aplicar el mismo permiso de estudiante y acceso demo que en el Diario. Calcular en el servidor los movimientos, totales y saldos de cada cuenta a partir de las líneas de asientos correctos del alumno y del escenario. Conservar la referencia al asiento de origen.
3. Desde el simulador, permitir elegir un renglón del Diario, llevarlo al Debe o al Haber de su cuenta T y elegir el lado del saldo. Mostrar una T por pantalla en móvil y el Diario junto a la cuadrícula de cuentas en escritorio. Usar los colores del plan de cuentas y `formatBs`.
4. Verificar carga, vacío y error, controles de al menos 48 px, ausencia de desbordamiento horizontal y de peticiones a CDN. Ejecutar lint, typecheck, unitarias, integración exclusivamente en `contikids_test`, build y Chrome a 360×740 y 1366×768. Documentar el cierre local y dejar los cambios para revisión antes de publicar.

## 2026-12-02 — Sub-fase 3.1 · Libro Diario cerrada en local

**Acceso demo.** En el mapa de Camila S. de `DEMO-5A` aparece «Libro Diario · Mi puesto de limonada». El permiso abre únicamente `M5_LEMONADE_WEEK` y la API lo comprueba en cada lectura y envío. La configuración de Compose lo habilita para el próximo despliegue. Para revocar la excepción, establecer `JOURNAL_DEMO_ENABLED=0` en la configuración de la API. El acceso académico sigue el desbloqueo normal de M5. En una sección demo nueva, Paola V. empieza M1 al 0 % y Andrés M. tiene el ejemplo de Prueba pendiente. El seed ordinario conserva el historial previo.

**Diario.** La API ofrece `GET /api/v1/me/scenarios`, `GET /api/v1/scenarios/:id`, `GET /api/v1/me/scenarios/:id/journal` y `POST /api/v1/exercises/:id/journal-attempts` al rol `STUDENT`. Cada revisión guarda sus líneas y resultado. Al acertar, una transacción registra el asiento, las líneas y un premio por alumno y operación. Se adoptaron 10 XP por asiento porque el plan no fijaba la cuantía. El reinicio explícito de M1 conserva los premios del Diario.

**Aceptación verificada.**

- El servidor rechazó un asiento cuadrado con cuentas equivocadas. Guardó `WRONG_ACCOUNT` en `JournalAttempt`, devolvió la pista de Waddles y dejó el Diario vacío. Dos correcciones simultáneas y una repetición posterior dejaron un asiento, dos líneas y un premio. También se probaron el permiso revocado, el acceso académico, el alumno bloqueado y el docente.
- Pasaron lint, typecheck, el build completo y la compilación del seed. Pasaron 24 unitarias de shared, 5 de web, 68 de API y 26 de integración. Las integraciones y las comprobaciones visuales con BD usaron exclusivamente `contikids_test`.
- Chrome probó el build en 360×740 y 1366×768 con la API local. En ambos tamaños se verificaron arrastre con dnd-kit, selección por ficha y destino, pista, teclado, balanza nivelada con error, corrección y tabla. La semana acabó con seis asientos, doce líneas, seis premios y Bs. 330 por lado. Se probaron en móvil carga, vacío y error con reintento. Los controles midieron al menos 48 × 48 px, el documento tuvo cero desbordamientos horizontales y la página hizo cero solicitudes a otros orígenes.
- Se guardaron 13 capturas en `node_modules/.cache/journal31/`, fuera del índice. En Git solo está la plantilla `.env.example`. La publicación posterior corresponde al commit `e252df3`.

**Siguiente paso de desarrollo.** Sub-fase 3.2 — Libro Mayor en cuentas T, según el [plan aprobado](docs/FASE3_PLAN.md).

## 2026-12-02 — M1 cerrado en producción y Fase 3 aprobada

**Cerrado hoy.** Se ejecutó una vez el seed ordinario en producción con los reinicios de PIN y progreso desactivados. PostgreSQL confirmó «El mundo del dinero» con 7 pasos (6 pares de diagrama y texto más el consejo de Waddles), 5 preguntas de Quiz y 6 de Prueba final. Paola V. es el perfil de DEMO-5A al 0 % para demostrar M1.

**Aprobado por Pedro.** El [plan completo de la Fase 3](docs/FASE3_PLAN.md) cubre Diario, Mayor y Balance. Para M5_LEMONADE_WEEK quedaron aprobados, en orden, Bs. 100, 30, 80, 50, 50 y 20.

**Agenda al aprobar el plan, completada en el cierre local anterior.** Implementar únicamente la **3.1 — Libro Diario**. En backend, registrar cada revisión en `JournalAttempt` mediante `POST /api/v1/exercises/:id/journal-attempts` y crear de forma idempotente `JournalEntry` y sus `JournalLine` al acertar. En frontend, integrar dnd-kit, selección táctil, teclado numérico propio, balanza en vivo y tabla del Diario. Habilitar el acceso demo al escenario M5 para un perfil avanzado según el plan. Comprobar el caso de asiento cuadrado con cuentas equivocadas, pasar lint y typecheck, ejecutar las pruebas en `contikids_test` y verificar visualmente a 360×740.

## 2026-11-30 — Fase 2 cerrada y publicada en main

El commit `385c118`, publicado en `origin/main`, cierra la Sub-fase 2.6. En local se verificó el recorrido de M1 «Mi alcancía» desde el 0 % hasta obtener «Maestro del Dinero» y abrir M2.

### Agenda registrada el 30 de noviembre (véase el cierre del 2 de diciembre)

1. **Comprobar M1 en producción.** Verificar si la lección ya muestra 7 pasos, el Quiz 5 preguntas y la Prueba 6. Como `deploy.sh` omite el seed en una base poblada, si sigue apareciendo el contenido anterior, confirmar que la imagen desplegada incluye `385c118` y aplicar una vez el seed ordinario con las variables de docente que pasa `deploy.sh`. Mantener desactivados los reinicios de PIN y progreso y localizar el perfil de `DEMO-5A` que quedó en 0 % para la demostración.
2. **Preparar la Fase 3 — Simulador contable (CU-14, M4–M5).** Incorporar el mockup aprobado `libro_diario_propuesta.html`, que falta en `docs/design-refs/`. Queda por diseñar y aprobar el Libro Mayor (cuentas T) y el Balance de Comprobación para móvil y escritorio. Confirmar con Contenido los montos en Bs. de las seis operaciones de `M5_LEMONADE_WEEK`.
3. **Acordar las sub-fases antes de programar.** Seguir el §11 de [CONTIKIDS_CONTEXTO_LLM.md](docs/CONTIKIDS_CONTEXTO_LLM.md). El servidor registra cada revisión del Diario en `JournalAttempt`. Un asiento correcto genera `JournalEntry` y sus `JournalLine`. Esas líneas alimentan el Mayor y el Balance de cada alumno por escenario.

### Contenido y sección DEMO-5A

La lección «El mundo del dinero» contiene siete pasos con trueque, dinero y bolívares, ingreso, gasto, ahorro, necesidad frente a deseo y consejo de Waddles. El Quiz tiene cinco preguntas de opción única. La Prueba contiene dos clasificaciones y cuatro preguntas de opción única. Los diagramas usan Twemoji local y el seed marca el contenido provisional para revisión del equipo.

| Perfil ficticio al inicializar | M1 | XP | Monedas Waddles | Estrellas Quiz / Prueba | Medallas |
|---|---:|---:|---:|---|---:|
| Andrés M. | 0 % | 0 | 0 | — / — | 0 |
| Luisa P. | 33 % | 20 | 0 | — / — | 0 |
| Diego R. | 66 % | 50 | 4 | 1 / — | 0 |
| Paola V. | 66 % | 50 | 5 | 2 / 1 | 0 |
| Gabriel L. | 100 % | 100 | 10 | 2 / 2 | 1 |
| Camila S. | 100 % | 100 | 10 | 3 / 3 | 1 |

Estos valores corresponden a una sección nueva con el umbral habitual del 70 %. Paola puede reintentar la Prueba. Los perfiles completados tienen abierta la lección de M2. Los intentos incluyen las respuestas y sus tiempos. El saldo de cada perfil inicializado coincide con la suma de sus premios en `RewardGrant`.

El seed conserva los PIN y el historial al repetirse. Si Andrés ya jugó, reserva otro perfil disponible para empezar desde cero. Reconoce los saldos ficticios del seed anterior en cuentas sin actividad. El reinicio explícito con `SEED_RESET_DEMO_PROGRESS=1` reconstruye el progreso de M1 de los seis perfiles demo que pertenecen a `DEMO-5A`. La rotación de PIN tiene su propia opción.

### Verificación del cierre

- Pasaron `pnpm lint`, `pnpm typecheck`, el build del monorepo y la compilación del seed usado por Docker.
- Pasaron 24 unitarias de shared, 3 de web, 52 de API y 23 de integración sobre `contikids_test`. Los casos del seed comprueban la repetición con un PIN modificado y un intento abierto, el aislamiento del reinicio y la conservación de preguntas retiradas con respuestas.
- Chrome completó el recorrido con el build de producción, la API local y PostgreSQL en un esquema temporal de `contikids_test`, tanto a 1366×768 como a 360×740. En cada recorrido obtuvo 100 XP, 10 monedas, tres premios y una medalla antes de salir a la bienvenida.
- Se midieron ambas dimensiones de las áreas táctiles y el ancho del documento durante el recorrido. Mínimo de 54 px, cero desbordamientos horizontales y cero solicitudes a otros orígenes. JavaScript cargado de 121 415 bytes con gzip. Se guardaron 11 capturas por tamaño en la caché local, fuera del índice Git.
- A 360×740 se verificaron también carga, vacío o contenido ausente, y error con reintento en Mapa, detalle de M1, Lección, Quiz, Prueba, Recompensas y Perfil mediante respuestas controladas del navegador.
- La comprobación HTTPS de las rutas raíz devolvió 200 para www y Fresh y el 404 documentado para la API de Fresh. La URL asumida para Inmoya (`inmoya.pedroservicios.xyz/`) devolvió 404. El registro histórico indica 200 para «inmoya» sin identificar su URL exacta.

## 2026-11-29 — Pedro validó la 2.5 en producción. La próxima sesión empieza con la 2.6

La Sub-fase 2.5 queda cerrada en producción con el commit `43126e2`. Pedro comprobó ambas pantallas con una cuenta demo de `DEMO-5A`.

- **Recompensas** mostró 7 monedas Waddles, 100 XP y «Maestro del Dinero» con fecha del 28 de noviembre. Las otras cuatro medallas indicaban cómo ganarlas. También se veían las estrellas y el historial de premios.
- **Perfil** mostró el grado y la sección correctos. M1 figuraba al 100 %, con la Lección completada y 3 de 3 estrellas tanto en el Quiz como en la Prueba. M2 estaba abierto, M3–M5 seguían bloqueados y el botón **Salir** funcionó.

### Próxima sesión — Cierre integral de M1 y datos demo (2.6)

El alcance está en la [Sub-fase 2.6 del plan](docs/FASE2_PLAN.md#26--módulo-1-completo-de-punta-a-punta--demo). Para preparar el cambio, revisar también el contexto v1.3, el esquema Prisma y el seed actual.

1. **Completar M1.** Incorporar trueque y necesidad frente a deseo en la lección. Dejar el Quiz con 5 preguntas y la Prueba con 6. Marcar el contenido provisional para que el equipo de Contenido pueda revisarlo.
2. **Preparar la demo.** Dar a los seis alumnos ficticios de `DEMO-5A` distintos puntos de partida, incluido uno sin progreso para la demostración. Las medallas, los premios registrados, las monedas y los XP deben coincidir. Repetir el seed debe conservar el avance. El reinicio explícito mediante `SEED_RESET_DEMO_PROGRESS=1` debe afectar solo a esa sección.
3. **Probar el recorrido completo.** Empezar con el alumno sin progreso y recorrer Mapa → M1 → Lección → Quiz → Prueba → Recompensas → Perfil → Salir. Comprobarlo en escritorio y a 360×740, con capturas, sin scroll horizontal ni solicitudes a CDN. Revisar carga, vacío y error, y comprobar que el JavaScript inicial pesa menos de 200 KB con gzip.
4. **Documentar el cierre.** Ejecutar lint, typecheck, pruebas de shared, web y API, y el build completo. Las pruebas con base de datos deben usar exclusivamente `contikids_test`. Registrar los resultados y revisar los archivos que entrarían en Git. Dejar los cambios para revisión de Pedro antes del commit y el push.

### Entregas pendientes para las fases posteriores

- **Contenido.** Quedan por entregar las actividades definitivas de M2–M5 y el arte de las cinco medallas. Para la Fase 3 falta confirmar los montos en bolívares de las seis operaciones de «Mi puesto de limonada» e incorporar la referencia visual `libro_diario_propuesta.html` antes de implementar el Diario.
- **Fase 4.** El panel docente reunirá cuatro indicadores, gestión de alumnos y restablecimiento de PIN, progreso e intentos del Diario, tiempo activo mediante un registro cada 30 segundos y reportes Excel/PDF.
- **Fase 5.** Probar en un Android real a 360×740 y preparar la presentación en una laptop sin internet con las imágenes de Docker, junto con la PWA, el sonido opcional y el modo oscuro.

## 2026-11-29 — Sub-fase 2.5 implementada y verificada en local

- **Recompensas.** `GET /api/v1/me/rewards` exige rol `STUDENT` y toma el alumno de la sesión. Devuelve monedas Waddles y XP de su saldo, el catálogo completo con la fecha de obtención de cada medalla ganada, las mejores estrellas de Quiz y Prueba por módulo y sus diez premios más recientes. La vitrina muestra cómo ganar las pendientes y usa el rombo SVG local mientras llega el arte definitivo.
- **Perfil.** `GET /api/v1/me/profile` exige el mismo rol. La pantalla muestra avatar, nombre, grado, sección, monedas, XP, medallas ganadas y el avance de M1–M5 con el mismo cálculo del mapa. Al terminar una actividad se actualizan las consultas de ambas pantallas. Salir sigue disponible también durante la carga y ante un error.
- **Pruebas.** Pasaron lint, typecheck y el build completo. Vitest pasó 20 pruebas de shared y 3 de web. Jest pasó 52 unitarias de API y 21 de integración HTTP/Prisma exclusivamente en `contikids_test`. Se cubrieron los permisos de ambas rutas, el aislamiento entre alumnos, el perfil inicial, M1 completado, fechas, estrellas y el límite y orden del historial.
- **Chrome headless.** Con el build local y respuestas HTTP simuladas se comprobaron ambas rutas a 360×740, 390×844, 412×915, 768×1024 y 1366×900. En 360×740 el documento midió 360 px, la menor dimensión táctil fue de 63 px y la vitrina tuvo una columna. En escritorio tuvo tres. Se verificaron carga, alumno sin progreso, catálogo vacío, error con reintento y Salir hasta la bienvenida. Se registraron cero solicitudes externas.
- **Pendiente.** La 2.5 queda para revisión y validación en producción. La 2.6 sigue pendiente e incluye el cierre integral de M1 y los datos demo.

## 2026-11-29 — Sub-fase 2.4 cerrada y verificada en producción (CU-06 / CU-06.1)

- **Prueba de M1.** La tarjeta Prueba abre `/mapa/m1/prueba`. El alumno clasifica cada movimiento como ingreso o gasto, recibe una pista al primer fallo y ve la explicación y la clasificación correcta al cerrar la pregunta. La pantalla aprobada muestra la medalla «Maestro del Dinero», las estrellas, el premio concedido y el regreso al mapa. «Por mejorar» ofrece reintentar desde cero o repasar la lección. El confeti respeta la preferencia de movimiento reducido.
- **Calificación y progreso.** Las cuatro rutas de Quiz admiten EXAM. Exigen rol estudiante, módulo accesible y Quiz completado. El servidor calcula la nota y las estrellas con las reglas compartidas y compara la nota con `SystemSettings.minPassingScore` (70 % por defecto). Un fallo guarda el intento, el tiempo y las mejores marcas. M1 sigue al 66 % hasta el primer aprobado.
- **Primer aprobado.** Una transacción cierra el intento, registra `RewardGrant EXAM:M1` (+50 XP y +5 monedas), asigna la medalla, completa EXAM y M1 al 100 % y abre M2 «La balanza mágica» y su lección provisional. Su Quiz y su Prueba figuran como «Próximamente». Los cierres duplicados y los repasos, incluso fallidos, conservan los premios y el desbloqueo.
- **Verificación local.** Pasaron lint, typecheck y build completo. Vitest pasó 20 pruebas de shared y 3 de web. Jest pasó 48 unitarias de API y 17 de integración HTTP/Prisma exclusivamente en `contikids_test`. Se verificaron el borde 69/70, un cambio del mínimo en BD, fallo y reintento, repaso tras aprobar y cierres simultáneos sobre el mismo intento y sobre dos distintos.
- **Chrome a 360×740.** Sobre el build local, con respuestas HTTP simuladas, se verificaron la entrada desde la tarjeta, la clasificación, la pista, ambos resultados, el reintento, el regreso al mapa y la lección provisional de M2. También se probaron carga, vacío, error recuperable y repaso con movimiento reducido. El documento midió 360 px de ancho en las seis capturas, las categorías quedaron en una columna, el control más pequeño midió 56 px de alto y se registraron cero solicitudes externas.
- **Producción.** Pedro validó el commit `ed591b6`. El primer aprobado concedió +50 XP, el bono de +5 monedas y la medalla «Maestro del Dinero». M1 quedó al 100 % y se desbloqueó M2 «La balanza mágica».

## 2026-11-29 — Sub-fase 2.3 cerrada y verificada en producción (CU-05)

- **Recorrido.** La tarjeta Quiz de M1 abre `/mapa/m1/quiz`. Se presenta una pregunta por pantalla, con el diagrama del seed y las opciones barajadas. El primer fallo muestra la pista de Waddles y conserva la pregunta. Al acertar o agotar el reintento, aparecen la explicación y el diagrama de resultado. Al terminar se muestran nota, estrellas de esfuerzo, monedas y XP y se puede volver a M1.
- **API.** Las cuatro rutas bajo `/api/v1` son `GET /quizzes/:id`, `POST /quizzes/:id/attempts`, `POST /attempts/:id/answers` y `POST /attempts/:id/finish`. Exigen rol estudiante y acceso al módulo y al Quiz. Un intento ajeno devuelve 404. El GET entrega opciones ordenadas y reserva las soluciones para el feedback. El cliente puede reenviar la misma respuesta con `expectedTry` tras un corte de red sin consumir otro intento.
- **Cierre.** El servidor usa `GAME_RULES` para la nota (1 / 0,5 / 0), estrellas, tiempo, monedas y XP. Una transacción guarda el intento, acumula tiempo y actualiza las mejores marcas. El primer cierre concede +30 XP y +1 moneda por pregunta acertada mediante `RewardGrant QUIZ:M1`. Incluso con cero aciertos, M1 llega al 66 % y EXAM queda abierto. Los repasos conservan los premios y el progreso posterior.
- **Pruebas.** Pasaron lint, typecheck y build del monorepo, 20 pruebas de shared, 3 de web, 45 unitarias de API y 15 de integración HTTP/Prisma exclusivamente en `contikids_test`. Se probaron permisos, soluciones ocultas, los dos fallos, reenvío tras una pista, nota y estrellas, cierre incompleto, cierre doble y repasos concurrentes.
- **Móvil.** Chrome headless a 360×740 sobre el build local y con respuestas HTTP simuladas. Se comprobó el recorrido desde la tarjeta, carga, vacío, error con reintento, pista, explicación, premios y regreso a M1 con la Prueba abierta. Las opciones ocupan una columna. El control más pequeño medido fue de 58 px de alto. El ancho del documento fue de 360 px en todos los estados y hubo cero solicitudes a dominios externos.
- **Producción.** Pedro validó el commit `f7080b5` en producción. El Quiz concede +30 XP, monedas por acierto y estrellas, lleva M1 al 66 % y desbloquea la Prueba.

## 2026-11-25 — Sub-fase 2.2 cerrada y verificada en producción (CU-04)

- **Lección de M1.** Desde el mapa se puede entrar a `/mapa/m1/leccion`. Los siete bloques del seed forman cuatro pasos: ingreso, gasto, ahorro y consejo de Waddles. Cada imagen o diagrama conserva las explicaciones que le siguen. La bienvenida y los diagramas usan los SVG locales de Twemoji con atribución en el README.
- **API.** `GET /api/v1/lessons/:id` entrega los bloques ordenados. `POST /api/v1/lessons/:id/complete` recibe `{ timeSecs }` y devuelve `{ xpAwarded }`. Ambas rutas exigen rol estudiante y acceso al módulo. El primer cierre guarda el tiempo, completa la lección, abre el Quiz, lleva M1 al 33 % y suma 20 XP en una transacción con `RewardGrant`. El repaso devuelve 0 XP y conserva el avance posterior.
- **Verificación.** Lint, typecheck y build completo aprobados. Pasaron 20 pruebas de shared (incluidos los diagramas del seed), 2 de web, 34 unitarias de API y 11 de integración HTTP/Prisma exclusivamente en `contikids_test`. Se verificaron dos cierres concurrentes, el repaso y las denegaciones por rol y contenido cerrado.
- **Prueba móvil.** Chrome a 360×740 con el build y respuestas HTTP simuladas: cuatro pasos sin desbordamiento horizontal, Atrás/Siguiente de 56 px, estados de carga, vacío y error, reintento al guardar, celebración con confeti y repaso con movimiento reducido. Regreso a M1 con Quiz abierto. Cero solicitudes a dominios externos.
- **Verificación en producción.** Pedro validó el commit `0a73b9f`. Al completar la lección se otorgaron 20 XP, M1 quedó al 33 % y se abrió la tarjeta Quiz.

## Estado al 2026-11-20 (Fase 2 — sub-fase 2.1 CERRADA y verificada por Pedro; la 2.2 espera su OK)

**Dónde quedamos:** la **2.1 (mapa de islas + base de la Fase 2)** está **cerrada**: desplegada y **probada en el navegador por Pedro** (mapa, zoom a M1, Recompensas, Perfil y Salir: todo bien). **Alumno demo de prueba: Andrés M. (`DEMO-5A`, id 4)**, con un PIN que le puso Pedro (el PIN no se guarda en el repo; los otros 5 alumnos conservan sus PIN originales). **Próximo paso: 2.2 Lección, SOLO con el OK de Pedro; todavía no se empezó.** Antes de seguir, leer `docs/FASE2_PLAN.md` completo (§5 = decisiones de Pedro). **No avanzar a la 2.2 sin el OK de Pedro.**
- **Cambio de orden aprobado por Pedro:** la BD `contikids_test` y el candado de las pruebas se adelantaron de la 2.2 a la 2.1 y se hicieron **antes** de la migración. Twemoji sigue en la 2.2. Plan actualizado.
- **Hecho en la 2.1:**
  1. **`contikids_test`** creada en el mismo contenedor `contikids-postgres`. Pruebas de integración: `pnpm --filter @contikids/api test:int` (archivos `*.int-spec.ts`); leen solo `TEST_DATABASE_URL` (en el `.env` del VPS; plantilla en `.env.example`). **Candado** en `apps/api/src/testing/`: `globalSetup` cancela si la BD no es exactamente `contikids_test`, si falta la variable o si coincide con `DATABASE_URL`; confirma con `current_database()` y `truncateAll` revisa la BD antes de cada `TRUNCATE`. Probado a mano: con la URL de producción cancela. `pnpm test` = solo unitarias (sin BD). CI con servicio `postgres:16-alpine`.
  2. **Migración v1.3** `20261120120000_game_v1_3` (aditiva): `AttemptAnswer.tryNumber`, `Attempt.stars`, `SubmoduleProgress.bestStars`, `AnswerOption.order` (relleno con `ROW_NUMBER()` por pregunta) y tabla `RewardGrant`. Probada antes sobre una copia con los datos reales. **Respaldo de producción previo:** `/root/backups/contikids-pre-v1.3-20261120-0246.sql` (chmod 600, fuera del repo). §8 del contexto → **v1.3** (schema + historial). El seed ahora hace `upsert` de las opciones por `(pregunta, order)`.
  3. **`packages/shared/src/game-rules.ts`**: todos los valores del juego (1/0,5/0, XP 20/30/50, +1 moneda por acierto, bono 5, estrellas, % del módulo, tope 600 s). La api ahora **depende de `@contikids/shared`**: el Dockerfile de la api compila shared antes; en local/CI hace falta `pnpm --filter @contikids/shared build` (o `pnpm build`) antes de typecheck/tests de la api. Los tipos del mapa (`MapData`, `ModuleDetail`…) también están en shared.
  4. **Rate limit para el aula** (`apps/api/src/rate-limit/`, números en `rate-limits.ts`): login de alumno **por alumno** (10/min) + por IP 200/min; perfiles **por sección** (60/min) + por IP 200/min; rutas autenticadas **por usuario** (120/min, un contador para todas sus rutas); resto por IP 2000/min; login docente por IP (10/min). Tests: 40 alumnos distintos desde la misma IP pasan; el 11.º intento al mismo alumno → 429.
  5. **API:** `GET /me/map` y `GET /modules/:ref` (id o código `M1`; módulo cerrado → 403 `CONTENT_LOCKED`; docente → 403). `computeMap` es una función pura (tests). Se quitó `GET /student/home`.
  6. **Web:** TanStack Query (caché vaciada al entrar/salir: varios niños comparten equipo), layout del estudiante con HUD (monedas/XP de `/me/map`) y barra inferior Mapa · Recompensas · Perfil (sidebar en ≥ 1024 px), `/mapa` (camino con 5 islas en rombo), `/mapa/:code` (zoom CSS a Lección/Quiz/Prueba, respeta `prefers-reduced-motion`), Recompensas y Perfil como "próximamente" (Perfil ya tiene Salir). Íconos SVG propios (sin emojis; Twemoji llega en la 2.2). JS inicial **102 KB gzip** (< 200).
- **Deploy 2.1 verificado (commit `66ffe89`):** migración v1.3 aplicada en producción (6 alumnos intactos, `AnswerOption.order` relleno, `RewardGrant` vacía); contikids/www/fresh = 200, `/api/v1/health` = 200, `/me/map` sin token = 401, `/student/home` = 404 (quitada), lista de perfiles de `DEMO-5A` responde. **Login real en producción verificado** con Andrés M. (login, `/me/map`, `/modules/m1` 200, `/modules/m2` 403, refresh 200); los PIN demo solo existen como hash. El flujo completo login → mapa → zoom sí se probó en un clon aislado con la misma build.
- **Pruebas:** 34 unitarias api + 7 integración (contra `contikids_test`) + 11 shared; lint, typecheck y prettier limpios. Capturas con Chrome headless a 360/390/1366 px: sin scroll horizontal y sin islas solapadas.
- **Pendiente de la Fase 2:** 2.2 Lección (+ Twemoji + arreglo de emojis de la bienvenida), 2.3 Quiz, 2.4 Prueba/medalla, 2.5 Recompensas/perfil, 2.6 M1 completo + progreso demo. Las pantallas de submódulo aún no existen: en el zoom, la Lección sale "Abierto" pero todavía no se puede entrar.
- **Decisiones de Pedro (2026-11-20, siguen vigentes):**
  1. Rate limit por alumno/sección, no por IP (login docente sigue por IP).
  2. Nota: 1.er intento = 1, 2.º = 0,5, fallo = 0; todos los valores en `game-rules.ts`.
  3. Premios solo la primera vez por submódulo + bono de 5 monedas al aprobar la prueba.
  4. Twemoji en SVG local (también arregla los emojis de la bienvenida).
  5. `contikids` = base real de la profesora; `contikids_test` solo para pruebas, con candado.
  6. Tiempo de juego → Fase 4.
  - **Escala:** UNA sección de ~30–40 alumnos. Las claves y los PIN los crea y restablece el docente.

## Estado al 2026-11-18 (Fase 1 terminada)

**Dónde quedamos:** la **Fase 1 — Acceso** está en vivo y probada en https://contikids.pedroservicios.xyz (commit `f3bbae9`).
- La Fase 2 **NO se empieza sin el OK de Pedro**.
- La limpieza del VPS y el cierre del puerto quedaron **para después** (decisión de Pedro); el plan sigue abajo y en `/root/reporte-limpieza.md`.
- Las credenciales demo se dan **solo por chat**, nunca en el repo.

### ✅ Fase 1 — Acceso (2026-11-18)
- **§8 → v1.2:** claves únicas `Lesson(moduleId, order)`, `ContentBlock(lessonId, order)`, `Quiz(moduleId, type)` y `Question(quizId, order)`.
  - Migración `20261118110000_unique_keys_v1_2`. `prisma migrate dev` no corre en modo no interactivo, así que se generó con `prisma migrate diff` y se aplicó con `migrate deploy`.
  - El seed usa `upsert` en esos modelos (sigue idempotente).
- **API (NestJS):**
  - `POST /auth/teacher/login`: argon2, con hash de relleno si el correo no existe.
  - `GET /auth/students?sectionCode=`: solo `id`, `name` (primer nombre) y `avatarColor`. Nunca el PIN.
  - `POST /auth/student/login`: argon2.
    - Al llegar a `maxPinAttempts` fallidos, el perfil queda bloqueado `pinLockMinutes` (423, `code: LOCKED`). Valores de `SystemSettings`.
    - Cada fallo devuelve `attemptsLeft`. El login correcto resetea el contador y actualiza `lastLoginAt`.
  - JWT:
    - access de 15 min, solo en memoria del navegador;
    - refresh de 7 días en el cookie `ck_refresh` (`HttpOnly; Secure; SameSite=Strict; Path=/api/v1/auth`);
    - `POST /auth/refresh` y `POST /auth/logout`. El refresh no se puede revocar en el servidor: no hay tabla de sesiones.
  - `AuthGuard` + `@Roles('TEACHER'|'STUDENT')`, y `GET /me`.
  - Rutas provisionales protegidas por rol: `GET /student/home` y `GET /teacher/home`.
  - Rate limit (`@nestjs/throttler`):
    - global de 120/min por IP;
    - logins con 10/min;
    - lista de perfiles con 30/min;
    - el health no tiene límite.
    - `trust proxy` toma la IP real del cliente detrás de Traefik + Nginx.
  - Tests Jest: 14 en total. 6 de login de estudiante (PIN correcto, incorrecto, bloqueo, bloqueo vigente, bloqueo vencido, perfil inexistente), 6 del guard por rol y 2 del health.
  - `@nestjs/jwt` se quedó en la **v11**: la v12 es solo ESM y no carga en una API CommonJS.
- **Web (React):**
  - `react-router` v7 con rutas protegidas por rol (`RequireRole`). La sesión se recupera al abrir la app vía `/auth/refresh`.
  - Rutas:
    - `/` bienvenida (¿Docente o Estudiante?) · `/docente/entrar` login docente;
    - `/estudiante` código de sección (se recuerda en el dispositivo) · `/estudiante/:code` elegir perfil · `/estudiante/:code/:id` PIN;
    - `/mapa` destino del estudiante · `/docente` destino del docente (ambos provisionales, con Salir);
    - `/estado` página técnica de la Fase 0.
  - PIN con teclado propio de 4 dígitos: teclas de 64 px, también acepta el teclado físico. Waddles avisa con mensaje amable, intentos restantes y aviso de bloqueo.
  - **Modo claro por defecto.** Se quitó el oscuro automático (`prefers-color-scheme`); el oscuro queda en `:root[data-theme='dark']` para activarlo desde Ajustes.
  - Waddles y el logo se extrajeron del prototipo como archivos (`apps/web/src/assets/`), sin base64.
  - Probado a 360 px (capturas con Chrome headless): sin scroll horizontal. Cero CDN.
- **Probado en el dominio:**
  - docente: login, `/me`, panel, 403 en la ruta del estudiante, refresh, logout y refresh rechazado tras el logout;
  - estudiantes: 2 alumnos entran con PIN y reciben 403 en la ruta del docente;
  - bloqueo tras 5 PIN incorrectos (423), que rechaza incluso el PIN correcto.

### Pendiente de la Fase 1 (pulido visual, después)
- El logo (`logo-contikids.webp`) tiene fondo blanco: hace falta una versión con fondo transparente.
- Revisar los emojis de los botones de bienvenida (en dispositivos sin fuente de emojis se ven como cuadros). → **Se arregla en la 2.2 con Twemoji** (decisión de Pedro).
- Comparar con la referencia `ContiKids · Pantallas de inicio de sesión.html` (panel teal con el logo a la izquierda en desktop).

## 🗓️ Plan pendiente (pospuesto por Pedro) — cada paso con su OK
> Pausa decidida por Pedro el 2026-11-18. Lo que tiene nombres de proyectos ajenos o detalles de seguridad del servidor está en `/root/reporte-limpieza.md` (privado, fuera del repo).

1. **Limpieza del VPS** (decisiones de Pedro, detalle en `/root/reporte-limpieza.md`):
   - Borrar las carpetas viejas ya decididas, respaldando antes en GitHub lo que falte.
   - Una carpeta se decide mañana (respaldar o borrar directo).
   - Confirmar las propuestas de disco: caché de npm (3.9 GB), `git gc` en `/root/.git` (895 MB), logs rotados y límite `SystemMaxUse=200M` en journald.
2. **Seguridad del servidor:** una tarea de endurecimiento de puertos (detalle en `/root/reporte-limpieza.md`).
3. **Fase 1 — Acceso:**
   - Primero:
     - §8 del contexto a **v1.2** con claves únicas en `Lesson(moduleId, order)`, `Quiz(moduleId, type)`, `Question(quizId, order)` y `ContentBlock(lessonId, order)`;
     - nueva migración;
     - seed con `upsert` en esos modelos.
   - Después: bienvenida (¿Docente o Estudiante?), login docente, código de sección + perfiles + PIN, y guards por rol.
   - **Modo claro por defecto.** El modo oscuro solo se activa si el niño lo elige en Ajustes, nunca automático. Hoy `apps/web/src/styles/index.css` usa `prefers-color-scheme: dark` y hay que cambiarlo a una clase/atributo que se active desde Ajustes.

### ✅ Mantenimiento antes de la Fase 1 (2026-11-18)
- **Disco: 83 % → 72 %.**
  - Hecho: `pnpm store prune` (−1.8 GB), `journalctl --vacuum-size=200M` (−3.8 GB), `apt-get clean` (−0.3 GB) y vaciar la caché de build de Contikids (−6.3 GB).
  - Sin tocar nada de otras apps. El volumen huérfano `fresh-service-digital_fresh_db` es de Fresh: **no se borró**.
  - Propuestas para Pedro: caché de npm (3.9 GB), objetos sueltos de `/root/.git` (895 MB), logs rotados y límite de journald (detalle en `/root/reporte-limpieza.md`).
- **Imagen de la api: 697 MB → 271 MB** (commit `aede2c2`).
  - Runtime con `pnpm deploy --prod` sobre `alpine:3.24` + el binario de Node 22 de `node:22-alpine`.
  - Sin CLI de Prisma, sin WASM/edge de Prisma, sin tipos, source maps ni docs. `node_modules`: 339 → 57 MB.
- **Nuevo servicio `migrate`** (imagen `contikids-migrate`: el runtime más el CLI de Prisma en `/opt/prisma-cli`).
  - Corre `prisma migrate deploy` y termina. La api arranca solo si termina bien (`service_completed_successfully`).
  - La api ya no migra al arrancar.
- **Deploy inteligente** (`deploy.sh`):
  - Compara contra el último commit desplegado con éxito (`/root/logs/contikids-last-deploy`). Si solo cambiaron `*.md`, `docs/**` o `progreso.md` → `📝 solo docs, sin rebuild`.
  - `FORCE_REBUILD=1 ./deploy.sh` fuerza el rebuild.
  - Probado con `74971dd`: tardó 2 s, no reinició contenedores, health OK y las 4 páginas igual.
- **Limpieza de caché:** `--max-used-space` no recorta nada con el almacén de containerd, así que `deploy.sh` ahora corre `docker builder prune -af` tras cada deploy exitoso.
  - ⚠️ Esto vacía toda la caché de build sin uso del host. Hoy solo Contikids construye imágenes aquí.
  - El precio: cada rebuild vuelve a bajar los paquetes (~1 min más).
- Se quitó el script raíz `"deploy"` del `package.json`: chocaba con el comando `pnpm deploy`.
- ✅ Webhook de GitHub **activo** (2026-11-18): Pedro lo configuró y el ping llegó (✔ 200 `pong`, 03:04:55 UTC).
- ✅ **Auto-deploy probado** con el commit `aede9a2`:
  - push → webhook (03:07:49 UTC) → `deploy.sh` → build api (1 min 31 s) → build web (34 s) → up → health OK → sin seed (la BD ya tenía datos) → limpieza → **✅ Deploy COMPLETO** (03:10:18 UTC, ~2.5 min).
  - Después del deploy, las 4 páginas de Pedro seguían igual (www 200, fresh 200, api 404, inmoya 200).
- **Desde ahora, cada push a `main` despliega solo** (también los commits de Claude al cerrar cada fase).
- Desde `aede2c2`: si un push solo cambia docs (`*.md`, `docs/**`, `progreso.md`), `deploy.sh` hace pull y **no reconstruye** (este commit es la prueba).
- La Fase 1 **NO se empieza hasta su OK**.

### ✅ Fase 0.5 — Despliegue (terminada y probada)
- **En vivo:** https://contikids.pedroservicios.xyz
  - HTTPS de Let's Encrypt (vence 2027-02-16, Traefik lo renueva solo); http → https (308).
  - Cabecera `X-Robots-Tag: noindex, nofollow`.
  - Health: `/api/v1/health` · Swagger: `/api/docs`.
- **Contenedores de producción** (`docker-compose.yml`, un solo archivo para VPS y laptop):
  - `contikids-postgres`: `postgres:16-alpine`, `127.0.0.1:5433`, 256 MB.
  - `contikids-migrate`: imagen `contikids-migrate` (runtime + CLI de Prisma). Corre `prisma migrate deploy` y termina (queda "Exited (0)").
  - `contikids-api`: imagen `contikids-api` (271 MB; runtime Alpine + Node 22, usuario `node`). Arranca después de `migrate`. **No se publica.** 384 MB de límite.
  - `contikids-web`: imagen `contikids-web` (build de Vite → `nginx:alpine`), publicada en `${WEB_BIND}:${WEB_PORT}`, que en el VPS es **172.18.0.1:4400**. 64 MB.
    - Nginx (`infra/nginx/contikids.conf`): proxy `/api` → `api:4410`, fallback SPA, gzip, cache larga en `/assets` y `noindex`.
  - El seed se compila a `dist-seed/` dentro de la imagen de la api: `docker compose run --rm api node dist-seed/seed.js`.
  - `pnpm db:up` ahora levanta **solo** postgres (para `pnpm dev`).
- **Traefik** (Opción C del reporte):
  - Archivo nuevo `/etc/easypanel/traefik/config/contikids.yaml`, copia del patrón de `inmoya.yaml`. Copia idéntica en el repo: `infra/traefik/contikids.yaml`.
  - Rutas: `contikids.pedroservicios.xyz` → `172.18.0.1:4400`, y `/deploy-hook` (priority 100) → `172.18.0.1:4420`.
  - Los YAML existentes quedaron **sin cambios** (verificado con md5).
- **`deploy.sh`** (raíz del repo):
  - flock (un deploy a la vez; el segundo espera) → `git pull --ff-only` → build api → build web (de a uno) → `docker compose up -d` → health por HTTPS → seed solo si la BD está vacía → limpieza.
  - Antes de construir guarda las imágenes como `:previous`. Si el health falla, no borra nada y escribe el comando de rollback en el log.
  - Limpieza: solo imágenes con la etiqueta `org.contikids.app=contikids` + caché de build acotada a 1 GB.
  - Log: `/root/logs/contikids-deploy.log`.
- **Webhook de auto-deploy** (`infra/webhook/webhook.mjs`, copia del patrón de Fresh, que no se tocó):
  - Proceso PM2 **`contikids-webhook`** en **172.18.0.1:4420**. Guardado con `pm2 save`; respaldo previo en `/root/.pm2/dump.pm2.bak.*`.
  - Verifica HMAC SHA-256 con `WEBHOOK_SECRET` del `.env`, solo acepta push a `main`, responde 202 y corre `deploy.sh` aparte.
  - Log: `/root/logs/contikids-webhook.log`.
  - Probado por Traefik: GET → activo; POST sin firma → 401; ping firmado → 200 `pong`; push a otra rama → ignorado.
- **UFW:** se **agregó una regla** (no se cambió ninguna existente): `4420/tcp ALLOW 172.16.0.0/12` ("contikids webhook (solo Traefik)"). Sin ella, Traefik no alcanza al webhook del host; es el mismo patrón que el 4200 de Fresh.
- **Las 4 páginas de Pedro, antes → después:** www 200→200 · fresh 200→200 · api 404→404 (su backend no tiene ruta `/`) · inmoya 200→200.
- **Recursos tras el deploy:**
  - RAM: postgres 37 MB, api 40 MB, web 5 MB; 4.3 GB disponibles.
  - Disco al **83 %** (antes 75 %): imágenes (+1.2 GB), caché de build (~1.8 GB) y store de pnpm. ⚠️ Vigilar el 85 %.
  - Durante un build, el swap llega a ~1.2 GB (normal: para eso se agregó). La caché queda en ~1.8 GB aunque el tope de `deploy.sh` es 1 GB, porque Docker cuenta aparte la parte en uso.

### ✅ Fase 0 — Base (APROBADA)
- **Commit `040fe62` — docs:** referencias de diseño (HTML del equipo + diagramas de casos de uso y ER).
- **Commit `910f228` — docs:** mockup del panel docente.
  - Nombres y PIN **inventados** (confirmado por Pedro).
  - ⚠️ Se toma **solo el diseño**: la columna PIN **NO se implementa** (§12). Solo existe el botón "Restablecer PIN", que muestra el PIN nuevo **una sola vez**.
- **Commit `55ef050` — feat: base del monorepo (Fase 0).**
  - Monorepo pnpm 11.5.2 (Node 22): `apps/web`, `apps/api`, `packages/shared`. TS estricto, ESLint 9 y Prettier.
  - Versiones: TS 5.9, NestJS 11, Prisma 6.19, Vite 7, Vitest 3, React 19, Tailwind 4.3. Se evitaron TS 7, NestJS 12, Prisma 8 RC y Vite 8 por ser muy recientes.
  - `packages/shared`: `formatBs()` → `Bs. 1.250,00` (7 tests).
  - `apps/api`: schema EXACTO de §8, migración `20261117190727_init`, Swagger, `GET /api/v1/health` (503 si la BD falla), helmet, CORS y ValidationPipe (2 tests).
  - Seed idempotente:
    - SystemSettings, 5 módulos con medalla, M1 completo desde el prototipo (en Bs.), M2–M5 con lección placeholder.
    - Plan de cuentas 1.1–5.1 y el escenario `M5_LEMONADE_WEEK` (6 ejercicios, montos provisionales).
    - Demo ficticia: `docente@contikids.test`, sección `DEMO-5A` y 6 alumnos.
  - `apps/web`: tokens §5 en `@theme`, `.card-game`/`.btn-game` y fuentes self-hosted (solo latín). Página de prueba con paleta, botones, `formatBs` y health.
  - CI: install → prisma validate → generate → lint → typecheck → test.

### Antes (2026-11-17)
- Repo propio en `/root/Contikids-Project` (rama `main`, remote SSH). `/root/.gitignore` ignora `Contikids-Project/`.
- Contexto v1.1 (`2ebdfe8`): `Section.code`, `Scenario`, `JournalAttempt`, Mayor/Balance solo con asientos correctos, `PlaySession → LearningModule`, códigos cortos, 6 operaciones, todo en Bs.
- Servidor: 2 GB de swap (`/swapfile`, swappiness 10).

### ⏳ Pendiente
**De Pedro:**
- [x] Configurar el webhook en GitHub (hecho 2026-11-18; ping ✔). El secreto está solo en el `.env` del VPS.
- [ ] Subir `libro_diario_propuesta.html` a `docs/design-refs/`.
- [ ] Probar la Fase 1 en el dominio con las credenciales demo (se dieron por chat).
- [ ] Más adelante: confirmar la limpieza del VPS y las propuestas de disco (`/root/reporte-limpieza.md`). Lo que no esté completo en GitHub se respalda antes.
- [x] Responder las dudas de `docs/FASE2_PLAN.md` §5 (hecho 2026-11-20). La 2.1 la empieza otra sesión.

**Fase 1 (hecho):**
- [x] §8 del contexto a **v1.2** con claves únicas + migración + seed con `upsert`.

**Mejoras anotadas (sin urgencia):**
- [ ] Desarrollo y producción comparten la misma BD (`contikids-postgres`). Si la demo necesita datos limpios, separar.

**Equipo de Contenido:**
- [ ] Lecciones de M2–M5 y revisión del contenido provisional de M1.
- [ ] Montos finales del escenario de la limonada.
- [ ] Arte de las medallas (`/badges/m1..m5.webp`).

## Reglas de trabajo acordadas (desde 2026-11-18)
- Claude codea directo en el VPS.
- Un commit por fase (Conventional Commits).
- Al terminar cada fase: resumen + cómo probarla.
- **No avanzar de fase sin el OK de Pedro.**
- **Para la 3.3, esperar el OK de Pedro antes del commit y push.** Para las demás fases se mantiene la autorización general de publicación, porque otro Claude revisa el código desde GitHub. Con el webhook activo, **cada push a `main` despliega solo**.
- Antes de cada push: `git ls-files` → que no aparezca `files-htmlsANDother/`, `.env`, llaves ni PDFs con cédulas.
- Repo público: nada de cédulas, `.env`, llaves, secretos ni datos reales de niños.
- No se modifican los YAML existentes de Traefik, EasyPanel, PM2 de otras apps ni el Postgres del host: solo se agregan cosas nuevas.

## Puertos de Contikids
| Servicio | Desarrollo | Producción |
|---|---|---|
| Postgres | `127.0.0.1:5433` | `127.0.0.1:5433` (mismo contenedor) |
| API NestJS | `127.0.0.1:4410` (`pnpm dev:api`) | no se publica (red interna del compose) |
| Web | `127.0.0.1:5173` (`pnpm dev:web`) | `172.18.0.1:4400` (Nginx, solo Traefik) |
| Webhook | — | `172.18.0.1:4420` (PM2 `contikids-webhook`) |

Nada de Contikids escucha en `0.0.0.0`. Ojo: `pnpm dev:api` y la api de producción no chocan (la de producción no publica el 4410).

## Fases (§14 del contexto)
- [x] **Fase 0 — Base** (2026-11-18, aprobada).
- [x] **Fase 0.5 — Despliegue** (2026-11-18): en vivo, con auto-deploy por webhook probado.
- [x] **Fase 1 — Acceso** (2026-11-18): en vivo y probada.
- [x] **Fase 2 — Estudiante** (2026-11-30). Sub-fases 2.1–2.6 cerradas y publicadas en `main` hasta `385c118`.
- [ ] Fase 3 — Simulador contable. Diario y Mayor en producción (`99a844d`). 3.3 — Balance de Comprobación implementada y verificada en local, pendiente de aprobación de Pedro.
- [ ] Fase 4 — Docente (KPIs, CRUD alumnos, progreso, tiempos, reportes).
- [ ] Fase 5 — Pulido (PWA offline, sonidos, modo oscuro, pruebas 360px).

## Operación rápida
- Deploy manual: `cd /root/Contikids-Project && ./deploy.sh`
- Logs: `tail -f /root/logs/contikids-deploy.log` · `tail -f /root/logs/contikids-webhook.log` · `docker logs -f contikids-api`
- Rollback: `for i in migrate api web; do docker tag contikids-$i:previous contikids-$i:latest; done && docker compose up -d`
- Forzar rebuild: `FORCE_REBUILD=1 ./deploy.sh` (por defecto, un push con solo docs no reconstruye).
- Credenciales demo: docente `docente@contikids.test` (contraseña = `SEED_TEACHER_PASSWORD` del `.env`), sección `DEMO-5A`. Los PIN se imprimieron en el primer seed y se pasaron por chat; para regenerarlos: `SEED_RESET_DEMO_PINS=1 pnpm db:seed`.
- Desbloquear un alumno a mano (si se pasa de intentos): esperar `pinLockMinutes` (5 min) o `docker compose exec postgres psql -U contikids -d contikids -c 'UPDATE "Student" SET "lockedUntil"=NULL, "failedPinCount"=0 WHERE username=...'`.
- Probar la API: Swagger en https://contikids.pedroservicios.xyz/api/docs · estado técnico en `/estado`.
- CI: pestaña **Actions** de GitHub (`gh` no está instalado en el VPS).

## Estado del entorno al pausar (2026-11-18, 07:30 Caracas)
- En vivo: `contikids-postgres`, `contikids-api` y `contikids-web` (healthy); `contikids-migrate` terminó con 0. Último deploy: `44c679f` (solo docs, sin rebuild); último build completo: `f3bbae9`.
- El webhook `contikids-webhook` (PM2) sigue activo: cada push a `main` despliega solo.
- No queda ningún servidor de desarrollo corriendo (la API y Vite de prueba se apagaron con `timeout`).
- El alumno demo "Gabriel" quedó bloqueado a propósito por la prueba de bloqueo; se desbloquea solo a los 5 minutos (07:31).
- Disco ~72 %, swap 2 GB.

## Notas para el mockup → app
- ✅ Waddles y el logo ya están como archivos en `apps/web/src/assets` (no base64).
- Fuentes self-hosted (el mockup usa Google Fonts).
- Validación del asiento en el backend (el mockup valida en el navegador).
- Los bloques `diagram` del seed se interpretan con `parseDiagram` de shared desde la sub-fase 2.2.

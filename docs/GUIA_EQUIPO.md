# ContiKids · Guía del equipo

Esta guía permite desarrollar y probar ContiKids en una computadora personal sin acceso al servidor. Usa datos ficticios. La instalación inicial necesita internet para descargar herramientas, paquetes e imágenes.

[Estado](#estado) · [Instalación](#instalación-local) · [Pruebas](#pruebas) · [Arquitectura](#arquitectura-y-diseño) · [Panel docente](#fase-4) · [Demo](#demo-académica-de-enero-de-2027) · [Pull request](#seguridad-y-flujo-git)

## Estado

| Entrega | Resultado |
| --- | --- |
| Fases 0 y 0.5 | Monorepo, base de datos, integración continua y despliegue automático operativos. |
| Fases 1 y 2 | Acceso docente y estudiantil, mapa, M1 completo (lección, quiz y prueba), premios, perfil y recompensas desplegados y validados. |
| Fase 3 | Diario y Mayor en `99a844d` y Balance en `6b174f5`. Ciclo completo validado en producción en escritorio y probado en Chrome headless en móvil. |
| Fase 4.1 | Panel docente y resumen por sección publicados en [a6d3c5e](https://github.com/pedrocabezaremoto/contikids-aventura-financiera/commit/a6d3c5e). Validación local con 101 unitarias, 33 integraciones y Chrome en ambos tamaños. El push activó el despliegue automático. Falta constancia de la comprobación en producción. |

**Siguiente entrega:** 4.2, gestión de alumnos. Siguen 4.3–4.5, el contenido definitivo de M2–M5 y los ajustes de mapa, simulador, acceso e ilustraciones de la [hoja de ruta](HOJA_DE_RUTA.md). El escenario contable de M5 ya funciona. La fase 5 cubre PWA sin conexión, sonidos opcionales, modo oscuro, Android real y paquete Docker para el aula.

## Instalación local

### 1. Preparar la computadora

1. Instala Git, Node.js 22 LTS actualizado con npm y un editor como VS Code. El [manifiesto raíz](../package.json) exige Node ≥22 y Vite requiere al menos 22.12.0 en esa rama. El proyecto fija pnpm 11.5.2. No fija versiones de Git, Docker Desktop ni del editor.
2. Instala e inicia Docker Desktop con contenedores Linux y Compose v2. En Windows usa el motor WSL 2 y abre PowerShell. En macOS o Linux usa Terminal. En Linux también sirve Docker Engine con el complemento Compose v2. PostgreSQL se instala dentro del contenedor.
3. Comprueba las herramientas. Si ya tienes la versión indicada de pnpm, omite su instalación.

```sh
git --version
node --version
npm install --global pnpm@11.5.2
pnpm --version
docker version
docker compose version
```

### 2. Clonar e instalar

Configura el acceso SSH a GitHub con tu propia cuenta antes de clonar. Ejecuta los comandos siguientes y conserva la raíz del repositorio como directorio de trabajo en cada terminal.

```sh
git clone --branch main git@github.com:pedrocabezaremoto/contikids-aventura-financiera.git
cd contikids-aventura-financiera
pnpm install --frozen-lockfile
```

El bloqueo de versiones usa [pnpm-lock.yaml](../pnpm-lock.yaml). La instalación genera el cliente Prisma mediante el script `postinstall` de la API.

### 3. Crear la configuración privada

Copia [.env.example](../.env.example) una vez. Si ya tienes `.env`, revisa el contenido local antes de sustituirlo.

- PowerShell en Windows — `Copy-Item .env.example .env`
- Terminal en macOS o Linux — `cp .env.example .env`

Abre `.env` en el editor. Genera cuatro valores aleatorios **distintos**, uno por ejecución del siguiente comando. Guárdalos únicamente en los campos privados indicados. El formato hexadecimal evita caracteres reservados en las URL.

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

| Variable | Configuración y función |
| --- | --- |
| `POSTGRES_USER` | Usuario local de PostgreSQL. Conserva `contikids` para usar los comandos de esta guía. |
| `POSTGRES_PASSWORD` | Primer valor generado. El contenedor lo aplica al inicializar el volumen. |
| `POSTGRES_DB` | Base local de desarrollo, `contikids`. |
| `POSTGRES_PORT` | Puerto de PostgreSQL en tu equipo. Conserva el de la plantilla y úsalo en ambas URL. |
| `DATABASE_URL` | Conexión de Prisma para desarrollo. En la plantilla sustituye la clave de ejemplo por el primer valor. Verifica el usuario, el destino local y el final `/contikids?schema=public`. |
| `TEST_DATABASE_URL` | Misma conexión local, con final `/contikids_test?schema=public`. Exclusiva de integración. |
| `API_HOST` y `API_PORT` | Interfaz local y puerto de Nest. Conserva los valores de desarrollo que espera el proxy de Vite. |
| `CORS_ORIGIN` | Origen de la web de desarrollo. Conserva el de la plantilla. Admite varios orígenes separados por coma. |
| `JWT_ACCESS_SECRET` y `JWT_REFRESH_SECRET` | Segundo y tercer valores generados. Firman, respectivamente, el acceso y la renovación de sesión. |
| `SEED_TEACHER_EMAIL` | Correo ficticio para iniciar sesión como docente en la demo. |
| `SEED_TEACHER_PASSWORD` | Cuarto valor generado para crear el docente local. |
| `SEED_RESET_DEMO_PINS` | Mantén `0`. El valor `1` regenera e imprime los PIN de los perfiles de demostración al sembrar. |
| `PUBLIC_URL` | Origen público que usa Compose para CORS y la comprobación del despliegue. Para un entorno solo local usa `http://localhost`. |
| `WEB_BIND` y `WEB_PORT` | Interfaz y puerto del contenedor Nginx. Solo se usan al levantar la web con Compose. Para una laptop sigue la variante local comentada en la plantilla. |
| `WEBHOOK_SECRET`, `WEBHOOK_HOST` y `WEBHOOK_PORT` | Firma, interfaz y puerto del receptor de despliegues. Deja los tres vacíos en tu PC. No ejecutes el webhook. |

Opciones adicionales del código que no trae la plantilla. `JOURNAL_DEMO_ENABLED` permite el acceso anticipado de la demo a M5 y vale `1` por defecto. Deja `SEED_RESET_DEMO_PROGRESS` sin definir para preservar el historial. Si cambias la dirección de la API, ajusta también `VITE_API_TARGET` en el entorno de la terminal de Vite.

### 4. Levantar solo PostgreSQL

```sh
pnpm db:up
docker compose ps postgres
```

El primer comando ejecuta `docker compose up -d postgres`. Espera a que aparezca `healthy`. Al inicializar el volumen se crea `contikids`. Crea la base de pruebas **una sola vez** y comprueba ambos nombres.

```sh
docker compose exec postgres createdb -U contikids contikids_test
docker compose exec postgres psql -U contikids -d contikids -c "SELECT current_database();"
docker compose exec postgres psql -U contikids -d contikids_test -c "SELECT current_database();"
```

Si la segunda base ya existe, omite `createdb`. Si falla la autenticación, revisa las dos URL y el usuario con el que inicializaste el volumen. Cambiar las variables después de crear el volumen no actualiza la cuenta existente.

### 5. Compilar, migrar y sembrar la demo

Comprueba que `DATABASE_URL` sea la de desarrollo local. Ejecuta en orden los siguientes comandos.

```sh
pnpm --filter @contikids/shared build
pnpm --filter @contikids/api prisma:generate
pnpm --filter @contikids/api db:deploy
pnpm db:seed
```

`db:deploy` aplica las migraciones existentes mediante Prisma a la base local. Reserva `pnpm db:migrate` para crear migraciones de desarrollo cuando cambies el esquema. El seed crea módulos, cuentas, escenario, docente y seis perfiles ficticios de `DEMO-5A`. Los PIN nuevos aparecen en la terminal al generarse. No compartas esa salida ni la incluyas en capturas. Repetir el seed ordinario conserva los PIN existentes.

### 6. Abrir la aplicación

1. En la primera terminal ejecuta `pnpm dev:api`. Abre la dirección local que imprime Nest y añade `/api/v1/health`. Comprueba la conexión con PostgreSQL. Swagger está en `/api/docs`.
2. En otra terminal, desde la raíz, ejecuta `pnpm dev:web`. Abre el enlace **Local** que imprime Vite. Las peticiones a `/api` pasan por su proxy.
3. Elige **Docente** e inicia sesión con los campos privados de la siembra. En `/docente`, selecciona el grupo y comprueba las cuatro tarjetas. Cierra sesión.
4. Elige **Estudiante**, escribe `DEMO-5A`, selecciona un avatar e introduce su PIN local. Comprueba el mapa, M1 y el perfil. Reserva los perfiles de presentación para el ensayo final.
5. Para terminar, pulsa Ctrl+C en ambas terminales. Puedes detener la base local con `docker compose stop postgres`. El volumen conserva los datos.

## Pruebas

**La integración vacía las tablas de `contikids_test`.** No guardes allí la demo. Antes de ejecutar la suite, confirma que ambas URL son locales, distintas y apuntan a las bases del paso 4. Revisa también que tu terminal no tenga variables heredadas que sustituyan las del archivo privado.

```sh
pnpm lint
pnpm typecheck
pnpm test
pnpm --filter @contikids/api test:int
pnpm build
```

Ejecuta cada comando al terminar el anterior. `pnpm test` corre las unitarias de los tres paquetes. La suite de integración valida `TEST_DATABASE_URL`, comprueba `current_database()`, aplica migraciones y dirige los procesos de prueba a `contikids_test`. Si falla el control, corrige el destino sin desactivar las protecciones de [testing](../apps/api/src/testing/). El build y la siembra simultáneos pueden agotar el tiempo de las pruebas.

## Arquitectura y diseño

Las versiones siguientes son las resueltas en el archivo de bloqueo. Los manifiestos admiten rangos para algunas dependencias.

| Área | Herramientas y responsabilidad |
| --- | --- |
| [Web](../apps/web/package.json) | React y React DOM 19.3.1, React Router 7.18.5, Vite 7.3.8, Tailwind CSS 4.3.5, TanStack Query 5.108.0, dnd-kit core 6.3.1 y canvas-confetti 1.9.3. Rutas, interacción y caché de consultas. |
| [API](../apps/api/package.json) | NestJS Core 11.2.10, Prisma y cliente 6.19.3, PostgreSQL 16 (`postgres:16-alpine`), JWT 11.0.2 de Nest y argon2 0.44.0. Autorización, validación, notas, premios y persistencia. |
| [Compartido](../packages/shared/package.json) | TypeScript 5.9.3 estricto, Zod 3.25.76 disponible para validaciones, contratos de API, reglas de juego y `formatBs`. |
| Calidad | ESLint 9.39.5, Prettier 3.10.1, Jest 30.5.2 en API y Vitest 3.2.7 en web y shared. |

Extiende [TeacherLayout.tsx](../apps/web/src/teacher/TeacherLayout.tsx) y [Homes.tsx](../apps/web/src/pages/Homes.tsx). Usa TanStack Query con claves por docente y sección, el cliente HTTP existente, el [módulo docente](../apps/api/src/teacher/) y los [contratos compartidos](../packages/shared/src/teacher.ts). Mantén las decisiones de acceso en el servidor.

### Reglas visuales obligatorias

Reutiliza `@theme` de [apps/web/src/styles/index.css](../apps/web/src/styles/index.css). Usa las clases generadas por los tokens `--color-*`. Los hexadecimales sirven para verificar la paleta.

| Token | Color | Sombra |
| --- | --- | --- |
| ink / muted | `#061859` / `#4b5877` | — |
| sky-a / sky-b / card | `#6fcfd4` / `#e3f6f7` / `#ffffff` | — |
| teal | `#2e9ca3` | `#1f6e73` |
| blue | `#3e6aa8` | `#2a4c7e` |
| red | `#ff5757` | `#c93a3a` |
| green | `#7ed957` | `#5dae3c` |
| yellow | `#ecc911` | `#b39a0b` |
| purple | `#812ea3` | `#5e2078` |
| gold | `#d58a24` | — |

- Montserrat 800 para títulos y Quicksand 600–700 para texto mediante Fontsource local. Usa los [SVG Twemoji](../apps/web/src/assets/emoji/) locales. Compila Tailwind. Cero CDN y cero peticiones externas durante el uso de la app.
- A 360×740, usa tarjetas apiladas y menú plegable. En escritorio, barra lateral teal y tablas desde 1024 px. Verifica también 1366×768. Ninguna página debe desbordar horizontalmente.
- Usa `.card-game` y `.btn-game`, controles de al menos 48×48 px, separación de 8 px, foco visible, contraste AA, áreas seguras y movimiento reducido. Incluye carga, vacío, error y reintento.

## Fase 4

Cada subfase se prueba y revisa por separado. Habilita su menú cuando estén integradas la API y la web. Espera la aprobación de Pedro para avanzar. Las rutas siguientes incluyen el prefijo completo.

**Permisos comunes.** Exige JWT válido y rol `TEACHER` en toda ruta docente. Usa el identificador de sesión para filtrar por `Section.teacherId`. Valida la pertenencia del alumno a la sección también en escrituras y descargas. Devuelve 401 sin sesión, 403 al rol equivocado y 404 indistinguible para recursos ajenos o inexistentes. Prueba siempre con dos docentes, varias aulas y un estudiante.

### 4.1 · Resumen y filtro por sección o grado · CU-08 y CU-08.1

Implementada. `GET /api/v1/teacher/sections` devuelve solo `id`, `grade`, `code` y `schoolTerm` de aulas propias. `GET /api/v1/teacher/dashboard?sectionId=…` exige un entero positivo y devuelve 400 si falta o es inválido. El saludo, selector, cierre de sesión y resumen están activos. Las otras cuatro opciones indican «Próximamente».

| Indicador | Cálculo |
| --- | --- |
| Total Alumnos | `totalStudents` cuenta inscritos en la sección. |
| Progreso Grupal | `groupProgressPercent` promedia los porcentajes de todos los alumnos y módulos M1–M5, incluidos los ceros. Usa `computeMap` y `SubmoduleProgress` como el mapa. Redondea al entero más cercano. |
| Tiempo Promedio, aprobado por Pedro | `averageWeeklySeconds` suma `PlaySession.activeSecs` de sesiones iniciadas en los últimos siete días y divide entre todos los inscritos, incluidos los inactivos. Redondea a segundos enteros. Sin registros devuelve cero. |
| Módulo con mayor dificultad, aprobado por Pedro | `hardestModule` compara la nota media de los intentos de quiz y prueba finalizados y puntuados. Exige al menos dos módulos comparables con dos o más intentos puntuados cada uno. Devuelve código y título del mínimo único. Con empate en el mínimo o muestra insuficiente devuelve `null` y se muestra «Por determinar». |

**Verificación.** Cambia de sección y comprueba los cuatro valores con datos conocidos. Prueba un docente sin aulas, aula vacía, sesiones antiguas, intentos incompletos, empate, error y reintento. Confirma los campos exactos de respuesta y la ausencia de información individual.

### 4.2 · Registrar Niños · CU-09 y CU-10

- `GET /api/v1/teacher/students` y `POST /api/v1/teacher/students` para listar por sección y dar de alta. Validar nombre mínimo necesario, edad y grado o sección. Generar un usuario único automáticamente, incluso con homónimos y altas simultáneas.
- `PATCH /api/v1/teacher/students/:id` y `DELETE /api/v1/teacher/students/:id` para editar y eliminar con confirmación. Validar también la sección de destino al trasladar. Acordar qué ocurre con el historial antes de habilitar el borrado.
- `POST /api/v1/teacher/students/:id/reset-pin` para **Restablecer PIN**. Generar un PIN nuevo de cuatro dígitos en el servidor, invalidar el anterior y guardar solo el hash Argon2. Mostrar el nuevo una sola vez en un modal con respuesta sin caché. Descartarlo al cerrar. Excluirlo de registros, almacenamiento del navegador y caché de consultas.

**Verificación.** Probar altas duplicadas, edición, traslado ajeno, cancelación y confirmación de borrado, reinicio de PIN y rechazo del anterior. Cerrar y recargar el modal sin recuperar el PIN. Inspeccionar listados y errores para descartar hashes o credenciales.

### 4.3 · Progreso de Módulos · CU-11

`GET /api/v1/teacher/students/:id/progress` presenta el avance de M1–M5 por alumno, estados de lección, quiz y prueba, notas, estrellas y medallas. Desglosa los intentos de `JournalAttempt` por operación, aciertos y tipo de error. Muestra los cierres de Mayor y Balance. Solo los asientos correctos de `JournalEntry` y `JournalLine` cuentan para los saldos.

**Verificación.** Comparar con el mapa y el perfil. Probar historial vacío, varios errores antes del acierto, un único asiento contabilizado, módulos bloqueados y consulta de un alumno ajeno.

### 4.4 · Actividad y Control de Tiempos · CU-07 y CU-12

- `POST /api/v1/sessions/heartbeat` exige rol `STUDENT`. Obtener al alumno de la sesión. Registrar en `PlaySession` el tiempo activo por módulo cada 30 segundos. Pausar ante inactividad y evitar doble conteo por reintentos o reconexión. Mantener la última conexión y el acumulado coherentes.
- `GET /api/v1/teacher/time-control?sectionId=…` muestra tiempos por alumno y módulo, última conexión y **¡Tiempo alto!** cuando los minutos superan estrictamente `SystemSettings.highTimeThresholdMins` (60 por defecto). Acordar la ventana de acumulación de la alerta antes de implementarla.

**Verificación.** Simular pausa, pestaña inactiva, duplicado, pérdida de red y reanudación. Probar justo por debajo, en el umbral y por encima. Comprobar el filtro de aula, el promedio de 4.1 y el rechazo de un docente intentando enviar actividad.

### 4.5 · Descargar Reportes · CU-13

`GET /api/v1/teacher/reports` recibe `scope=group` o `scope=student`, el identificador de sección o alumno correspondiente y `format=xlsx` o `format=pdf`. Validar formato, alcance y propiedad antes de generar la descarga. Se prevén `exceljs` para Excel y `pdfmake` para PDF, aún pendientes de instalación. Usar fuentes locales, seleccionar explícitamente los campos autorizados de progreso y tiempos y neutralizar entradas de texto que puedan interpretarse como fórmulas.

**Verificación.** Abrir las cuatro combinaciones de alcance y formato. Revisar acentos, encabezados, cifras, paginación, aulas sin datos y celdas con texto parecido a una fórmula. Rechazar identificadores ajenos y formatos inválidos. Confirmar que ningún archivo incluye secretos ni datos de otras aulas.

## Demo académica de enero de 2027

1. Reserva `paola_v` con M1 al 0 % y un perfil fresco para **Mi puesto de limonada**. Verifica el mapa antes del ensayo. El seed conserva el historial y puede reservar otro principiante si el anterior ya jugó.
2. Si `camila_s` ya cerró el Balance, prepara la demo en una instalación local nueva con datos ficticios. Actualmente el acceso anticipado a `M5_LEMONADE_WEEK` está limitado a `camila_s` de `DEMO-5A`. Crear otro usuario sin desbloquear M5 no basta. Conserva el historial de la instalación original.
3. Ensaya en una copia separada. Registra aporte de Bs. 100, compra de Bs. 30, venta de Bs. 80, préstamo de Bs. 50, devolución de Bs. 50 y gasto de Bs. 20. El Diario abre el Mayor con seis asientos. Traslada las doce líneas a seis cuentas T y cierra el Mayor para abrir el Balance.
4. Comprueba sumas iguales de Bs. 330,00, saldos de Bs. 180,00 por lado y ganancia de Bs. 60,00. Se otorgan una sola vez 10 XP por asiento, 30 XP por el Mayor y 40 XP por el Balance. El repaso es de solo lectura.

## Seguridad y flujo Git

El repositorio es público. **Prohibida la columna de PIN en texto plano**, incluso si aparece en un mockup. Nunca listar ni exportar PINs o hashes. La única acción del panel que muestra el nuevo PIN es «Restablecer PIN». Evita apellidos completos y datos innecesarios. No publiques `.env`, `files-htmlsANDother/`, llaves, dumps, cédulas, contraseñas, tokens, PINs, capturas sensibles ni datos reales de alumnos.

**Cada push a `main` despliega automáticamente a producción**, incluida la fusión de un Pull Request. Trabaja en una rama propia desde una copia limpia de la rama principal.

```sh
git switch main
git pull --ff-only origin main
git switch -c feat/progreso-docente
```

Sustituye el ejemplo por `feat/<tema>`. Prepara únicamente los archivos revisados con `git add` por ruta. Antes de publicar completa esta lista.

- [ ] Pasaron `pnpm lint`, `pnpm typecheck` y `pnpm test`.
- [ ] Pasó `pnpm --filter @contikids/api test:int` exclusivamente en `contikids_test` y después `pnpm build`.
- [ ] En Chrome a 360×740 y 1366×768 probaste carga, vacío, error y reintento. En la pestaña Red solo hay solicitudes del mismo origen. Verifica en consola que `document.documentElement.scrollWidth <= document.documentElement.clientWidth`.
- [ ] Revisaste roles, aislamiento por sección y regresiones del estudiante y los simuladores.
- [ ] Revisaste `git status -s`, `git diff --cached`, `git diff --cached --check` y `git ls-files`. Ningún archivo privado está preparado.

Usa Conventional Commits como `feat:`, `fix:` o `docs:`. Ejemplo para una entrega de progreso completada y revisada.

```sh
git commit -m "feat: muestra el progreso por módulo del alumno"
git ls-files
git push -u origin feat/progreso-docente
```

Abre un Pull Request desde tu rama hacia `main`. Resume el cambio, las pruebas realizadas y las decisiones pendientes. Adjunta únicamente capturas con datos ficticios y sin credenciales.

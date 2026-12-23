# Contikids · Hoja de ruta y próxima sesión

Cierre del 14 de diciembre de 2026 a las 11:38 p. m. en Venezuela, 15 de diciembre en Berlín. El [historial de pruebas y despliegues](../progreso.md) contiene el detalle del cierre.

## Punto de partida

[Producción](https://contikids.pedroservicios.xyz) · [Repositorio público](https://github.com/pedrocabezaremoto/contikids-aventura-financiera) · rama `main` · versión `99a844d`.

| Entrega | Estado al cierre |
| --- | --- |
| 0 y 0.5 | Base técnica, HTTPS y despliegue automático en producción. |
| 1 · Acceso | Acceso docente y estudiantil, bloqueo temporal y sesiones en producción. |
| 2.1–2.6 · Estudiante | Mapa, M1 completo, recompensas, perfil y demos en producción. El contenido de M2–M5 sigue pendiente. |
| 3.1 y 3.2 · CU-14 | Diario con ejemplo y pistas guiadas, Mayor con seis cuentas T y 30 XP por el primer cierre en producción. |
| 3.3 · CU-14 | Próximo trabajo. El botón del Balance está deshabilitado. |
| 4 y 5 | Panel docente y pulido final pendientes. |

En `DEMO-5A`, usar a Camila S. para el simulador de M5 y a Paola V. para demostrar M1 desde el inicio. En `/mapa`, abrir «Mi puesto de limonada». El Mayor aparece al registrar las seis operaciones. La excepción demo permite entrar al escenario aunque falte contenido curricular. Las credenciales quedan fuera de la documentación pública.

## 3.3 — Balance de Comprobación

**Objetivo.** Cerrar el recorrido Diario → Mayor → Balance con el desafío «¿Cuadra la balanza?». La referencia es el [escenario aprobado](FASE3_PLAN.md). Estos importes en Bs. sirven para verificar el cálculo del servidor.

| Cuenta | Suma Debe | Suma Haber | Saldo deudor | Saldo acreedor |
| --- | ---: | ---: | ---: | ---: |
| 1.1 Caja | 230 | 100 | 130 | 0 |
| 1.3 Mercancía | 30 | 0 | 30 | 0 |
| 2.1 Préstamos por pagar | 50 | 50 | 0 | 0 |
| 3.1 Capital | 0 | 100 | 0 | 100 |
| 4.1 Ventas | 0 | 80 | 0 | 80 |
| 5.1 Gastos | 20 | 0 | 20 | 0 |
| **Totales** | **330** | **330** | **180** | **180** |

El préstamo se conserva en la tabla aunque su saldo sea cero. La ganancia semanal es **Bs. 60**, resultado de restar Bs. 20 de gastos a Bs. 80 de ventas. Los 30 XP aprobados corresponden al Mayor. Quedan por definir el importe de XP y la medalla del Balance.

### Prompt para retomar

```text
Trabaja exclusivamente dentro de este repositorio. Implementa solo la subfase 3.3, Balance de Comprobación (CU-14), para M5_LEMONADE_WEEK. Deja los cambios en local para que Pedro revise el resumen. No hagas commit, push ni despliegue.

Antes de escribir código, lee progreso.md, docs/HOJA_DE_RUTA.md, docs/CONTIKIDS_CONTEXTO_LLM.md (§11), docs/FASE3_PLAN.md, apps/api/prisma/schema.prisma y las implementaciones del Diario y del Mayor en packages/shared, apps/api y apps/web.

1. En packages/shared, define esquemas Zod y tipos para filas, totales, ganancia, celdas que debe completar el alumno y resultado de la verificación. Usa sumDebit, sumCredit, debitBalance, creditBalance, formatBs y las reglas de gamificación centralizadas.

2. En apps/api, implementa GET /api/v1/me/scenarios/:id/trial-balance y el cierre idempotente. En ambos aplica el rol STUDENT, los permisos del escenario y el cierre previo del Mayor del mismo alumno y escenario (LEDGER:<id>), también en demo. Reutiliza el cálculo del Mayor a partir de JournalEntry y JournalLine aprobados. Excluye JournalAttempt. Verifica cada celda en el servidor, identifica fila y columna que corregir y evita premios duplicados mediante RewardGrant, incluso con envíos simultáneos.

3. En apps/web, conecta el botón del Mayor con «¿Cuadra la balanza?». Deja dos o tres celdas para completar con el teclado numérico propio. Muestra una tabla de cinco columnas en escritorio y tarjetas apiladas por cuenta con totales al pie en móvil. Comprueba Bs. 330 por lado en sumas y Bs. 180 por lado en saldos. Al cerrar, muestra la ganancia de Bs. 60 con Waddles, celebración, medalla y XP.

4. Ejecuta pnpm lint, pnpm typecheck, pnpm test, pnpm --filter @contikids/api test:int exclusivamente en contikids_test y pnpm build. Prueba el bloqueo antes de cerrar el Mayor, el acceso de otro alumno y del docente, respuestas incorrectas aunque cuadren los totales, corrección, repetición y concurrencia. Comprueba en Chrome headless a 360×740 y 1366×768 el flujo completo, carga, vacío, error y reintento, controles de al menos 48×48 px, sin desbordamiento horizontal ni solicitudes externas.

5. Elimina las capturas temporales de esta prueba. Documenta en progreso.md los resultados reales y cualquier pendiente. Cuando esté verificada, marca la 3.3 lista para revisión local y deja la Fase 4 como siguiente paso. Entrega el resumen a Pedro y espera su aprobación para publicar.
```

## Fase 4 — Panel docente

- **CU-08.** Mostrar por sección el total de alumnos, avance medio, alumnos activos y alertas de tiempo.
- **CU-09 y CU-10.** Crear, editar y eliminar alumnos de la sección. Mostrar el nuevo PIN una sola vez al restablecerlo. Nunca listar PIN en texto plano.
- **CU-11.** Consultar por alumno el progreso M1–M5, las medallas y los resultados del simulador.
- **CU-07 y CU-12.** Medir el tiempo activo con `POST /api/v1/sessions/heartbeat` y mostrar «¡Tiempo alto!» al superar el tiempo esperado.
- **CU-13.** Exportar informes por sección o alumno en Excel (`.xlsx`) y PDF.

## Fase 5 — Pulido y uso sin conexión

Preparar la PWA con `vite-plugin-pwa`, sonidos opcionales con control de silencio, modo oscuro y pruebas en Android real a 360×740. Preparar un paquete Docker autocontenido para la laptop del aula.

## Contenido educativo y ajustes visuales pendientes

- Sustituir el contenido provisional de M2, «La balanza mágica», por lección, quiz y prueba sobre activo, pasivo y patrimonio. Trabajar la relación entre lo que tengo, lo que debo y lo que es mío. Completar progresivamente M3 «Las cajas del tesoro», M4 «Mis libros contables» y M5 «Mi negocio» y verificar el desbloqueo académico.
- Antes de responder la Prueba de M1, ilustrar el rechazo de la gallina en el trueque (pregunta 3), mostrar `120 − 50 = ?` sin resolver (5) e ilustrar el ahorro de monedas en Waddles (6).
- Integrar el logo lateral sin rectángulo blanco, redondear las barras de Lección y Quiz, engrosar las flechas de los diagramas de M1, centrar la tarjeta blanca de lección completada y ajustar el panel turquesa del acceso en escritorio.

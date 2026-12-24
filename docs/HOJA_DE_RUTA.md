# Contikids · Hoja de ruta

## Estado al 24 de diciembre de 2026

[Producción](https://contikids.pedroservicios.xyz) · [Repositorio](https://github.com/pedrocabezaremoto/contikids-aventura-financiera) · [Historial de validación](../progreso.md)

| Fase | Estado |
| --- | --- |
| 0 y 0.5 · Base y despliegue | Completadas. Publicación automática desde `main`. |
| 1 · Acceso | Completada. Acceso docente y estudiantil, bloqueo temporal y sesiones. |
| 2 · Estudiante | Completada. Mapa, M1, recompensas, perfil y demos. El contenido educativo de M2–M5 queda pendiente. |
| 3 · Simulador (CU-14) | Completada, desplegada y validada en escritorio. Diario y Mayor en `99a844d`, Balance en `6b174f5`. |
| 4 · Panel Administrativo Docente | Siguiente fase. Aún sin iniciar. |
| 5 · Pulido y uso sin conexión | Pendiente. |

Pedro revisará el resultado de GitHub Actions de `6b174f5` y probará el ciclo en un teléfono Android real a 360×740. La verificación móvil realizada hasta ahora corresponde a Chrome headless.

## 3.3 — Balance de Comprobación

En «Mi puesto de limonada» el perfil demo avanzado puede entrar al escenario. El Diario requiere seis asientos para abrir el Mayor. Tanto la consulta como el cierre del Balance exigen el Mayor completado por el mismo alumno en ese escenario, también en demo. Estas cifras en Bs. permiten comprobar el [ejercicio publicado](FASE3_PLAN.md).

| Cuenta | Suma Debe | Suma Haber | Saldo deudor | Saldo acreedor |
| --- | ---: | ---: | ---: | ---: |
| 1.1 Caja | 230 | 100 | 130 | 0 |
| 1.3 Mercancía | 30 | 0 | 30 | 0 |
| 2.1 Préstamos por pagar | 50 | 50 | 0 | 0 |
| 3.1 Capital | 0 | 100 | 0 | 100 |
| 4.1 Ventas | 0 | 80 | 0 | 80 |
| 5.1 Gastos | 20 | 0 | 20 | 0 |
| **Totales** | **330** | **330** | **180** | **180** |

El préstamo queda «Sin saldo». La ganancia semanal de Bs. 60 resulta de restar Bs. 20 de gastos a Bs. 80 de ventas. Cada asiento concede +10 XP, el Mayor +30 XP y el Balance +40 XP aprobados. Cada recompensa se entrega una sola vez. La medalla final de M5 se reserva para el módulo completo.

## Hallazgos UX y mejoras visuales recomendadas (Revisión en vivo dic 2026)

Estas propuestas se registraron durante la revisión de escritorio. Quedan para iteraciones futuras.

### Mapa (`/mapa`), Perfil (`/perfil`) y Recompensas (`/recompensas`)

- Sobre la Isla 1, conectar los tres botones apilados para mostrar el orden **Diario → Mayor → Balance**. Marcar con ✓ cada etapa completada y distinguirla de las etapas disponibles.
- Mostrar en el perfil el avance de «Mi puesto de limonada». Mantener coherencia con los premios ya obtenidos en Recompensas.

### Libro Diario (`/diario/1`)

- Al tocar una ficha, resaltar o animar «Poner X.X en Debe» y «Poner X.X en Haber» para señalar el siguiente paso.
- Redistribuir la cuadrícula del Banco de cuentas para que `5.1 Gastos` no quede sola en la segunda fila.
- Conservar el código numérico de cada ficha, como `1.1` o `1.3`, dentro de Debe y Haber tras soltarla.
- Precisar las pistas de Waddles. Si también falla el importe, indicar que se compare con el enunciado.
- Reducir la altura de «Ver ejemplo» o abrirlo en un diálogo o panel lateral para mantener «Tu Libro Diario» a la vista.
- **Revisión pedagógica.** La etiqueta «1.3 Mercancía (limones, vasos, azúcar)» incluye vasos, pero el Día 6 («Compras vasos por Bs. 20.») exige `5.1 Gastos`. Acordar con el equipo de contenido una redacción que explique la diferencia sin inducir a error.
- Añadir la fila **Totales** al pie de «Tu Libro Diario», con Bs. 330,00 en Debe y Bs. 330,00 en Haber al terminar la semana.

### Libro Mayor (`/mayor/1`) · Las cajas T

- **Prioridad visual.** Incorporar una ilustración o personaje por cuenta. Usar una caja para 1.1, mercancía para 1.3, un préstamo para 2.1, un billete de capital para 3.1, ventas para 4.1 y gastos para 5.1. Animar brevemente al pasar el puntero o al entrar en pantalla durante el desplazamiento. Respetar la preferencia de movimiento reducido. Diferenciar Debe y Haber con colores más pronunciados y rótulos visibles.
- Presentar los movimientos por pasos para evitar mostrar 12 renglones y 6 cuentas T a la vez. Pedir al alumno que razone qué cuenta y qué lado corresponden antes de revelar ambas etiquetas.
- Recuperar «Entra / recibe», «Sale / de dónde viene», los nombres «mi alcancía» y «lo que vendí» y el color por tipo de cuenta.
- Dar espacio a «2.1 Préstamos por pagar · Bs. 50,00» para que quepa en una línea en escritorio y facilitar el desplazamiento de la lista izquierda.
- Ocultar «+ Aquí» en los lados vacíos al colocar 12 de 12 renglones y mantenerlo oculto tras el cierre.
- Al resolver los seis saldos, sustituir «¡Lo tienes! La diferencia es Bs. 20,00.» por «¡Listo! Pulsa Comprobar el Mayor».
- Evitar que la barra superior fija tape «Las cajas T» durante el desplazamiento en escritorio.

### Balance de Comprobación (`/balance/1`) · ¿Cuadra la balanza?

Reutilizar los nombres amigables como «mi alcancía», las ayudas breves y los iconos o personajes de cada cuenta tanto en la tabla de escritorio como en las tarjetas móviles.

## Guía de relevo para el equipo — Fase 4 (Panel Administrativo Docente, CU-07 a CU-13)

Con acceso SSH a GitHub, Node 22 y pnpm 11.5.2, clonar la rama publicada y compilar los contratos compartidos.

```bash
git clone --branch main git@github.com:pedrocabezaremoto/contikids-aventura-financiera.git
cd contikids-aventura-financiera
pnpm install --frozen-lockfile
pnpm --filter @contikids/shared build
```

Seguir el [README](../README.md) para configurar el entorno local con datos ficticios. Reservar `contikids_test` para integraciones. Leer el [contexto técnico](CONTIKIDS_CONTEXTO_LLM.md) (§5, §9 y §12). Reutilizar los tokens oficiales de [estilos de ContiKids](../apps/web/src/styles/index.css) definidos en `@theme`, como `--color-ink`, `--color-teal` y `--color-sky-b`, junto con `.card-game` y `.btn-game`. Mantener los controles de 48×48 px y la vista de tarjetas en móvil.

**Contratos pendientes de implementación** bajo `/api/v1`. Validar en el servidor que cada docente solo acceda a sus secciones y alumnos, también al exportar. El registro de actividad corresponde a la sesión del estudiante.

| Caso | Ruta prevista | Requisito |
| --- | --- | --- |
| CU-07 | `POST /sessions/heartbeat` | Registrar tiempo activo del alumno por módulo. |
| CU-08 | `GET /teacher/dashboard?sectionId=…` | Cuatro indicadores por sección. Total de alumnos, avance medio, alumnos activos y alertas de tiempo. |
| CU-09 y CU-10 | `GET` y `POST /teacher/students`, `PATCH` y `DELETE /teacher/students/:id`, `POST /teacher/students/:id/reset-pin` | Listar, crear, editar y eliminar alumnos. Mostrar el PIN nuevo una sola vez al restablecerlo. Nunca listar ni exportar PIN en texto plano. |
| CU-11 | `GET /teacher/students/:id/progress` | Consultar avance M1–M5, medallas y resultados del simulador por alumno. |
| CU-12 | `GET /teacher/time-control?sectionId=…` | Mostrar tiempos y la alerta «¡Tiempo alto!» al superar el umbral configurado. |
| CU-13 | `GET /teacher/reports` | Exportar por sección o alumno (`scope` con `group` o `student`) a Excel o PDF (`format` con `xlsx` o `pdf`). |

## Fase 5 — Pulido y uso sin conexión

Preparar la PWA con `vite-plugin-pwa`, sonidos opcionales con control de silencio, modo oscuro y pruebas en Android real a 360×740. Preparar un paquete Docker autocontenido para la laptop del aula.

## Contenido educativo y ajustes visuales pendientes

- Sustituir el contenido provisional de M2, «La balanza mágica», por lección, quiz y prueba sobre activo, pasivo y patrimonio. Trabajar la relación entre lo que tengo, lo que debo y lo que es mío. Completar progresivamente M3 «Las cajas del tesoro», M4 «Mis libros contables» y M5 «Mi negocio» y verificar el desbloqueo académico.
- Antes de responder la Prueba de M1, ilustrar el rechazo de la gallina en el trueque (pregunta 3), mostrar `120 − 50 = ?` sin resolver (5) e ilustrar el ahorro de monedas en Waddles (6).
- Integrar el logo lateral sin rectángulo blanco, redondear las barras de Lección y Quiz, engrosar las flechas de los diagramas de M1, centrar la tarjeta blanca de lección completada y ajustar el panel turquesa del acceso en escritorio.

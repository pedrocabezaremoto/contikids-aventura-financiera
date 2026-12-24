# Fase 3 — Simulador contable

**Fase 3 completada.** Las subfases 3.1, 3.2 y 3.3 están implementadas, publicadas en `main`, desplegadas y validadas por Pedro en escritorio el 24 de diciembre de 2026. El Diario se publicó inicialmente en `e252df3`. El commit `99a844d` reúne las mejoras del Diario y el Mayor. El Balance se publicó en `6b174f5`. El plan y los montos se aprobaron el 2 de diciembre.

Consulta el [contexto técnico, §11](CONTIKIDS_CONTEXTO_LLM.md), el [registro de validación](../progreso.md) y la [hoja de ruta](HOJA_DE_RUTA.md). Quedan pendientes la prueba en Android real a 360×740 y la confirmación de CI para `6b174f5`. El mockup aprobado `libro_diario_propuesta.html` sigue pendiente de incorporación en `docs/design-refs/`.

## 3.1 — Libro Diario

El alumno lee la operación y la pista opcional de Waddles, arrastra fichas de cuenta con dnd-kit o toca una ficha y después su destino (Debe o Haber). Introduce cada importe en Bs. con un teclado numérico propio. La balanza muestra ambas sumas en vivo.

Al pulsar **Revisar asiento**, el cliente envía las líneas a `POST /api/v1/exercises/:id/journal-attempts`. El backend identifica al alumno autenticado, comprueba el acceso al escenario y valida cuentas, lados e importes contra la solución. Cada revisión se guarda en `JournalAttempt`. Ante un error, Waddles explica el primero y permite corregir. Un acierto registra en una transacción el asiento y sus líneas. La unicidad de `JournalEntry` por alumno y ejercicio debe impedir que reintentos o envíos concurrentes dupliquen líneas o premios. La tabla del Diario muestra número, día, cuenta, Debe, Haber y glosa.

**Acceso demo.** El perfil avanzado de demostración tiene acceso revocable a `M5_LEMONADE_WEEK` mientras se completa el currículo. La API comprueba el rol y los permisos en cada lectura y envío, también mediante URL directa. La excepción solo permite entrar al escenario. Cada uno de los seis asientos correctos concede +10 XP la primera vez.

**Aceptación.** Enviar un asiento cuadrado con cuentas equivocadas: la balanza queda nivelada, el backend registra el intento fallido y devuelve una pista, y el Diario sigue intacto. Corregirlo y repetir el envío debe dejar un único asiento con sus líneas. Ejecutar lint, typecheck y pruebas de integración en `contikids_test`. Verificar visualmente el flujo a 360×740, incluido el acceso demo, ambos métodos de selección y el teclado.

## 3.2 — Libro Mayor en cuentas T

El alumno selecciona un renglón del Diario, lo lleva a la cuenta T y al lado correspondiente, y elige de qué lado queda el saldo. El Mayor se calcula desde las `JournalLine` de los asientos correctos del alumno en ese escenario. Cada movimiento conserva la referencia al asiento de origen. Tras colocar los 12 renglones y resolver las 6 cuentas se otorgan +30 XP una sola vez. La cuenta 2.1 queda «Sin saldo».

## 3.3 — Balance de Comprobación

La API exige el cierre del Libro Mayor del mismo alumno y escenario para consultar **y** validar el Balance, incluso en modo demo. Sin el cierre devuelve `403 LEDGER_REQUIRED`. Los cálculos usan exclusivamente los asientos aprobados. Los intentos fallidos no intervienen.

El alumno completa tres casillas con el teclado propio. Los saldos deudores son Bs. 130 para Caja y Bs. 30 para Mercancía. La suma Haber de Ventas es Bs. 80. El servidor comprueba cada casilla y los cuatro totales, e indica la fila y la columna que revisar aunque dos errores se compensen.

Al acertar se muestran las balanzas equilibradas, la ganancia semanal y la celebración. El primer cierre concede **+40 XP aprobados** (`GAME_RULES.trialBalanceCompletionXp`) mediante `RewardGrant`. El repaso es de solo lectura. La medalla final de M5 queda pendiente hasta completar el módulo.

## Diseño por pantalla

| Vista | Móvil · 360×740 | Escritorio · desde 1024 px |
|---|---|---|
| Diario | Una columna con operación, fichas en desplazamiento horizontal, Debe y Haber apilados. Balanza inferior visible y teclado propio con botones grandes. | Operación y pista a la izquierda, asiento y balanza a la derecha, tabla del Diario debajo. |
| Mayor | Renglón seleccionado arriba. Una T por pantalla con Debe y Haber lado a lado, saldo al pie y navegación por botones o gesto. | Diario a la izquierda y cuadrícula de cuentas T a la derecha. Día e importe visibles durante la selección. |
| Balance | Tarjeta por cuenta con sumas, saldos y celdas editables. Totales al pie y página sin desplazamiento horizontal. | Tabla con Cuenta, Suma Debe, Suma Haber, Saldo deudor y Saldo acreedor. Totales en la última fila y corrección en la celda. |

## M5_LEMONADE_WEEK — Mi puesto de limonada

| Día | Operación aprobada | Debe | Haber | Bs. |
|---|---|---|---|---:|
| 1 | Pones Bs. 100 de tus ahorros para empezar tu puesto de limonada. | 1.1 Caja | 3.1 Capital | 100 |
| 2 | Compras limones por Bs. 30 y pagas en efectivo. | 1.3 Mercancía | 1.1 Caja | 30 |
| 3 | Vendes 4 vasos de limonada y te pagan Bs. 80 en efectivo. | 1.1 Caja | 4.1 Ventas | 80 |
| 4 | Un familiar te presta Bs. 50 para el puesto. | 1.1 Caja | 2.1 Préstamos por pagar | 50 |
| 5 | Le devuelves a tu familiar los Bs. 50 que te prestó. | 2.1 Préstamos por pagar | 1.1 Caja | 50 |
| 6 | Compras vasos por Bs. 20. | 5.1 Gastos | 1.1 Caja | 20 |

Resultado esperado al completar las seis operaciones: movimientos por **Bs. 330** en cada lado, saldos por **Bs. 180** en cada lado y ganancia de **Bs. 60** (80 de Ventas menos 20 de Gastos). El préstamo queda saldado. [Datos del escenario](../apps/api/prisma/seed-data.ts)

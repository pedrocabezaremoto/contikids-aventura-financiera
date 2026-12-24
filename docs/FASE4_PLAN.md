# Fase 4 · Panel administrativo docente

## Auditoría y límites

El acceso JWT, AuthGuard, Roles y la ruta protegida /docente ya existen. Homes.tsx consume un saludo provisional en /teacher/home. Section.teacherId define la pertenencia. El mapa calcula el progreso con computeMap y SubmoduleProgress, sin depender de que ModuleProgress esté actualizado. PlaySession y Attempt permiten consultar tiempos y resultados sin migraciones.

Se sigue la referencia 21.57.42.jpeg en distribución, color y selección de grupo. Para CU-08 prevalecen los indicadores solicitados sobre la lista de la hoja de ruta. No se replica el directorio del mockup en 4.1.

**Privacidad (§12).** Toda operación docente exige JWT TEACHER y pertenencia verificada en servidor, también por alumno y en exportaciones. Sin columna PIN, hashes, apellidos innecesarios ni credenciales en listados, registros o informes. Solo «Restablecer PIN» en 4.2 podrá mostrar el nuevo valor una vez.

## Entregas independientes

### 4.1 · Resumen y filtro (CU-08 y CU-08.1)

- Publicar contratos shared y GET /api/v1/teacher/sections con id, grado, código y período de aulas propias. GET /api/v1/teacher/dashboard?sectionId= exige un entero positivo. Responder 401 sin sesión, 403 al estudiante, 400 con filtro inválido y 404 indistinguible para sección ajena o inexistente.
- Contar inscritos. Promediar los porcentajes del mapa de todos los alumnos y módulos M1–M5, incluyendo ceros. Redondear ambas medias al entero más cercano.
- **Tiempo promedio aprobado por Pedro.** Sumar los segundos activos de sesiones iniciadas en los últimos siete días y dividir por el total de alumnos inscritos, incluidos los que no registran actividad. Sin registros, devolver cero.
- **Módulo con mayor dificultad aprobado por Pedro.** Comparar la nota media de los intentos finalizados y puntuados de quiz y prueba. Exigir al menos dos módulos comparables con un mínimo de dos intentos puntuados por módulo. Devolver código y título del mínimo único o null ante empate o muestra insuficiente.
- Sustituir el saludo provisional por menú teal, selector, cuatro tarjetas y salida. Deshabilitar entradas futuras. Probar aislamiento entre aulas, respuestas exactas, carga, vacío, fallo y reintento. Verificar 360×740 y 1366×768 sin desbordamientos ni recursos externos.

### 4.2 · Alumnos (CU-09 y CU-10)

Habilitar Registrar Niños con listado, alta, edición y eliminación confirmada. Generar usuario único incluso con homónimos. Definir el tratamiento del historial antes de eliminar. Restablecer PIN mediante POST autorizado, guardar solo el hash y mostrar el nuevo PIN una vez en modal sin caché. Probar colisiones, acceso cruzado, invalidación del anterior y cierre del modal.

### 4.3 · Progreso (CU-11)

Habilitar detalle M1–M5 por alumno con submódulos, notas, medallas e intentos del Libro Diario por operación y error. Probar concordancia con el mapa, historial vacío, reintentos y denegación entre docentes.

### 4.4 · Actividad y tiempos (CU-07 y CU-12)

Incorporar POST /api/v1/sessions/heartbeat solo para el estudiante autenticado. Contar actividad por módulo cada 30 segundos, controlar duplicados e inactividad. Habilitar Control de Tiempos con «¡Tiempo alto!» al superar SystemSettings.highTimeThresholdMins. Probar pausa, reconexión, límite exacto y filtro de aula.

### 4.5 · Informes (CU-13)

Habilitar descarga por sección o alumno en Excel (.xlsx) y PDF. Usar una selección explícita de campos, neutralizar fórmulas en texto de celdas y verificar permisos antes de generar archivos. Probar ambos formatos, acentos, contenido vacío y ausencia de secretos.

Cada entrega se revisa por separado con lint, typecheck, unitarias, integración exclusiva en contikids_test y build. Activar solo su entrada de menú al integrar API y web. Requiere aprobación de Pedro para avanzar.

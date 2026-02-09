# Ejercicio Lapxo — Vista Gantt con datos incompletos

## Contexto
Lapxo trabaja con equipos de operaciones en campo donde las tareas se programan con anticipación, pero en la práctica los datos:
- llegan tarde,
- pueden estar incompletos,
- o pueden ser incorrectos.

Cada tarea puede tener:
- Hora de inicio planificada
- Duración planificada
- Hora de inicio real (opcional)
- Hora de fin real (opcional)

El objetivo es construir una vista tipo **Gantt** que ayude a entender:
- Qué **debería** haber pasado según el plan
- Qué **probablemente** pasó en la realidad

El foco del ejercicio no es el frontend perfecto, sino **el criterio, las decisiones y la forma de trabajar con la IA**.

---

## Herramientas utilizadas

### TypeScript
Se utilizó TypeScript para modelar explícitamente datos incompletos (`actualStart?`, `actualEnd?`) y forzar el manejo consciente de valores faltantes.  
Esto evita errores silenciosos y hace visibles las suposiciones en el código.

### React
React permite una vista declarativa donde el estado (tareas, inferencias, alertas) se traduce directamente en UI, facilitando iteraciones rápidas sin lógica imperativa compleja.

### Vite
Vite se eligió por su rapidez de arranque y simplicidad. Reduce fricción en un ejercicio con límite de tiempo.

### SVG
El Gantt se implementó directamente en SVG para:
- tener control total sobre la visualización,
- representar inferencias, tolerancias y alertas,
- evitar dependencias externas pesadas.

---

## Herramientas consideradas y descartadas

### Librerías Gantt (D3, vis-timeline, etc.)
Se descartaron porque abstraen demasiado la visualización y dificultan hacer explícitas las inferencias y la incertidumbre.

### Next.js
Aunque es un framework robusto, no aporta valor directo para este ejercicio (routing, SSR, etc.). Vite es suficiente y más ligero.

### Backend / Base de datos
No se implementó backend ni persistencia, ya que el ejercicio evalúa razonamiento y visualización, no arquitectura completa.

### Excel / Google Sheets
Descartado por su limitada capacidad para representar inferencias visuales y alertas contextuales.

---

## Suposiciones y reglas aplicadas

1. **Si falta Inicio Real**  
   Se utiliza el inicio planificado como inicio real **inferido**.

2. **Si falta Fin Real**  
   Se calcula como: inicio real (real o inferido) + duración planificada.

3. **Si no hay datos reales**  
   Se asume ejecución según el plan, pero con **baja confianza**.

4. **Tolerancia operativa**  
   Una variación de ±10% respecto a la duración planificada se considera normal y no se marca como retraso.

5. **Solapamientos**  
   Si un mismo recurso presenta tareas solapadas, no se corrige el dato.  
   Se muestra como posible inconsistencia de captura.

Todas las inferencias se marcan visualmente (rayado, opacidad, tooltips) y no se presentan como hechos confirmados.

---

## Decisiones de diseño relevantes

- La vista está pensada para **análisis post-mortem**, no monitoreo en tiempo real.
- No existe un “ahora” dinámico; una tarea sin fin real se interpreta como dato incompleto.
- El apilado vertical de tareas se usa solo para mejorar legibilidad, sin ocultar inconsistencias.
- La visualización prioriza **honestidad sobre estética**.

---

## En qué se equivocó o fue engañosa la IA

- Inicialmente la IA tendía a completar datos faltantes sin marcar claramente las inferencias.
- Propuso ocultar o corregir solapamientos en lugar de mostrarlos como señales de error.
- Sugirió visualizaciones que podían inducir una falsa sensación de certeza.

Estas propuestas fueron corregidas para mantener inferencias explícitas y visibles.

---

## Limitaciones y posibles fallas

- Las inferencias heredan errores del plan si este es incorrecto.
- El modelo asume que cada tarea ocurre en un solo bloque continuo.
- No se manejan dependencias entre tareas.
- No está optimizado para escalas muy grandes (días/semanas).

---

## Ambigüedades no resueltas

La principal ambigüedad es distinguir entre:
- una tarea aún en progreso,
- y una tarea finalizada sin registro de fin.

Resolver esto requiere reglas de negocio adicionales que no están disponibles en este ejercicio.

---

## Conclusión //

La solución prioriza:
- decisiones explícitas,
- visibilidad de la incertidumbre,
- y una implementación ligera.

Se eligió conscientemente **no sobreconstruir**, alineándose con el objetivo del ejercicio: demostrar criterio técnico y pensamiento crítico al trabajar con datos imperfectos.

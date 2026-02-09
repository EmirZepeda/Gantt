# Lapxo – Gantt (Plan vs Real)

Solución ligera para el ejercicio **“Enseña a la IA a construir un Gantt”**.

El objetivo no es un gráfico perfecto, sino mostrar criterio al manejar:
- datos incompletos,
- inferencias explícitas,
- tolerancias operativas,
- y señales de inconsistencias.

---

##  Enfoque

La vista tipo Gantt permite comparar:
- **Plan**: lo que debería haber ocurrido
- **Real**: lo que probablemente ocurrió (incluyendo inferencias)

Las suposiciones nunca se ocultan: se hacen visibles en la UI.

---

##  Qué muestra el Gantt

- Plan vs Real
- Real inferido (rayado)
- Tolerancia ±10% sobre duración planificada
- Alertas de solapamiento real por recurso (⚠️)
- Tooltips con explicación de inferencias
- Tabla de reglas y suposiciones aplicadas

---

##  Suposiciones clave

- Si falta Inicio Real → se infiere desde el plan
- Si falta Fin Real → inicio (real o inferido) + duración planificada
- Si no hay datos reales → se asume ejecución según plan (baja confianza)
- Solapamientos reales no se corrigen, se señalan como posibles errores de captura

---

##  Stack técnico

- **TypeScript**
- **React**
- **Vite**
- **SVG (sin librerías Gantt externas)**

Elegido para mantener la solución ligera y con control total sobre la visualización.

---

##  Cómo ejecutar localmente

```bash
npm install
npm run dev

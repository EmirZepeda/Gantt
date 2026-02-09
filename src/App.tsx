import "./App.css";
import { useMemo, useState } from "react";
import { Gantt, type Task } from "./components/Gantt";

const tasks: Task[] = [
  {
    id: "A",
    name: "Tarea A",
    resourceId: "camion-1",
    resourceLabel: "Camión 1",
    planStart: "2026-02-07T08:00:00",
    planDurationMin: 120,
    actualStart: "2026-02-07T08:15:00",
    // actualEnd missing => inferred
  },
  {
    id: "B",
    name: "Tarea B",
    resourceId: "camion-1",
    resourceLabel: "Camión 1",
    planStart: "2026-02-07T10:00:00",
    planDurationMin: 60,
    // no actual => inferred from plan
  },
  {
    id: "C",
    name: "Tarea C",
    resourceId: "camion-2",
    resourceLabel: "Camión 2",
    planStart: "2026-02-07T11:30:00",
    planDurationMin: 60,
    actualStart: "2026-02-07T12:00:00",
    actualEnd: "2026-02-07T13:10:00",
  },
  {
    id: "D",
    name: "Tarea D",
    resourceId: "camion-1",
    resourceLabel: "Camión 1",
    planStart: "2026-02-07T09:00:00",
    planDurationMin: 60,
    actualStart: "2026-02-07T09:30:00",
    actualEnd: "2026-02-07T10:10:00",
  },
];

export default function App() {
  const [resourceFilter, setResourceFilter] = useState<string>("ALL");

  const resources = useMemo(() => {
    const map = new Map<string, string>();
    for (const t of tasks) map.set(t.resourceId, t.resourceLabel);
    return Array.from(map.entries()).map(([id, label]) => ({ id, label }));
  }, []);

  const filteredTasks = useMemo(() => {
    if (resourceFilter === "ALL") return tasks;
    return tasks.filter((t) => t.resourceId === resourceFilter);
  }, [resourceFilter]);

  return (
    <div style={{ padding: 16, fontFamily: "system-ui, sans-serif", maxWidth: 1180, margin: "0 auto" }}>
      <h1 style={{ margin: 0 }}>Gantt (Plan vs Real)</h1>
      <p style={{ marginTop: 8, opacity: 0.75 }}>
        Solución ligera para mostrar plan vs realidad con datos incompletos: inferencias explícitas, tolerancia y alertas.
      </p>

      <div
        style={{
          display: "flex",
          gap: 12,
          alignItems: "center",
          flexWrap: "wrap",
          padding: 12,
          border: "1px solid #e5e7eb",
          borderRadius: 12,
          background: "#fff",
          marginBottom: 12,
        }}
      >
        <label style={{ fontSize: 13 }}>
          Recurso:&nbsp;
          <select
            value={resourceFilter}
            onChange={(e) => setResourceFilter(e.target.value)}
            style={{
              padding: "8px 10px",
              borderRadius: 10,
              border: "1px solid #e5e7eb",
              fontSize: 13,
              background: "white",
            }}
          >
            <option value="ALL">Todos</option>
            {resources.map((r) => (
              <option key={r.id} value={r.id}>
                {r.label}
              </option>
            ))}
          </select>
        </label>

        <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
          <LegendChip label="Plan" swatchStyle={{ background: "#3b82f6" }} />
          <LegendChip label="Real confirmado" swatchStyle={{ background: "#f59e0b" }} />
          <LegendChip
            label="Real inferido (rayado)"
            swatchStyle={{
              background:
                "repeating-linear-gradient(45deg, #f59e0b 0, #f59e0b 4px, rgba(245,158,11,0.15) 4px, rgba(245,158,11,0.15) 8px)",
            }}
          />
          <LegendChip label="Tolerancia (±10%)" swatchStyle={{ background: "#e5e7eb" }} />
          <span style={{ fontSize: 13, color: "#92400e" }}>⚠️ solapamiento real posible error de dato</span>
        </div>
      </div>

      <Gantt
        tasks={filteredTasks}
        tolerancePct={0.1}
        maxStacksPerLane={4}
        stackStepPx={10}
      />
    </div>
  );
}

function LegendChip({
  label,
  swatchStyle,
}: {
  label: string;
  swatchStyle: React.CSSProperties;
}) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13 }}>
      <span
        style={{
          width: 18,
          height: 10,
          borderRadius: 6,
          border: "1px solid rgba(0,0,0,0.08)",
          ...swatchStyle,
        }}
      />
      <span style={{ color: "#374151" }}>{label}</span>
    </div>
  );
}

import React, { useMemo, useState } from "react";

export type Task = {
  id: string;
  name: string;

  resourceId: string;
  resourceLabel: string;

  planStart: string; // ISO
  planDurationMin: number;

  actualStart?: string; // ISO
  actualEnd?: string; // ISO
};

type DerivedTask = {
  task: Task;

  planStartMs: number;
  planEndMs: number;

  actualStartMs: number;
  actualEndMs: number;

  inferredActualStart: boolean;
  inferredActualEnd: boolean;

  hasAnyActualSignal: boolean;
  confidence: "high" | "medium" | "low";

  overlapWarning: boolean;
};

type Props = {
  tasks: Task[];
  tolerancePct?: number;
  rowHeight?: number;
  width?: number;
  leftLabelWidth?: number;

  maxStacksPerLane?: number;
  stackStepPx?: number;
};

function ms(iso: string): number {
  return new Date(iso).getTime();
}

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

function formatTime(msValue: number) {
  const d = new Date(msValue);
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

function makeStripePatternId(id: string) {
  return `stripe-${id}`;
}

export function Gantt({
  tasks,
  tolerancePct = 0.1,
  rowHeight = 44,
  width = 1100,
  leftLabelWidth = 220,
  maxStacksPerLane = 3,
  stackStepPx = 8,
}: Props) {
  const [hover, setHover] = useState<{
    x: number;
    y: number;
    lines: string[];
  } | null>(null);

  const effectiveRowHeight = rowHeight + (Math.max(1, maxStacksPerLane) - 1) * stackStepPx;

  const derived = useMemo(() => {
    const base: DerivedTask[] = tasks.map((t) => {
      const planStartMs = ms(t.planStart);
      const planEndMs = planStartMs + t.planDurationMin * 60_000;

      const rawActualStart = t.actualStart ? ms(t.actualStart) : null;
      const rawActualEnd = t.actualEnd ? ms(t.actualEnd) : null;

      const inferredActualStart = rawActualStart === null;
      const actualStartMs = rawActualStart ?? planStartMs;

      const inferredActualEnd = rawActualEnd === null;
      const actualEndMs = rawActualEnd ?? actualStartMs + t.planDurationMin * 60_000;

      const hasAnyActualSignal = rawActualStart !== null || rawActualEnd !== null;

      let confidence: DerivedTask["confidence"] = "low";
      if (rawActualStart !== null && rawActualEnd !== null) confidence = "high";
      else if (rawActualStart !== null || rawActualEnd !== null) confidence = "medium";

      return {
        task: t,
        planStartMs,
        planEndMs,
        actualStartMs,
        actualEndMs,
        inferredActualStart,
        inferredActualEnd,
        hasAnyActualSignal,
        confidence,
        overlapWarning: false,
      };
    });

    // solapamientos por recurso usando ventana real derivada
    const byResource = new Map<string, DerivedTask[]>();
    for (const dt of base) {
      const arr = byResource.get(dt.task.resourceId) ?? [];
      arr.push(dt);
      byResource.set(dt.task.resourceId, arr);
    }

    for (const arr of byResource.values()) {
      arr.sort((a, b) => a.actualStartMs - b.actualStartMs);
      for (let i = 0; i < arr.length; i++) {
        for (let j = i + 1; j < arr.length; j++) {
          const a = arr[i];
          const b = arr[j];
          if (b.actualStartMs >= a.actualEndMs) break;
          if (b.actualStartMs < a.actualEndMs && b.actualEndMs > a.actualStartMs) {
            a.overlapWarning = true;
            b.overlapWarning = true;
          }
        }
      }
    }

    return base;
  }, [tasks]);

  const resources = useMemo(() => {
    const map = new Map<string, string>();
    for (const t of tasks) map.set(t.resourceId, t.resourceLabel);
    return Array.from(map.entries()).map(([id, label]) => ({ id, label }));
  }, [tasks]);

  const lanes = useMemo(() => {
    const laneMap = new Map<string, DerivedTask[]>();
    for (const dt of derived) {
      const arr = laneMap.get(dt.task.resourceId) ?? [];
      arr.push(dt);
      laneMap.set(dt.task.resourceId, arr);
    }
    for (const arr of laneMap.values()) arr.sort((a, b) => a.planStartMs - b.planStartMs);

    return resources.map((r) => ({
      resourceId: r.id,
      resourceLabel: r.label,
      items: laneMap.get(r.id) ?? [],
    }));
  }, [derived, resources]);

  const range = useMemo(() => {
    let min = Number.POSITIVE_INFINITY;
    let max = Number.NEGATIVE_INFINITY;

    for (const dt of derived) {
      min = Math.min(min, dt.planStartMs, dt.actualStartMs);
      max = Math.max(max, dt.planEndMs, dt.actualEndMs);
    }

    const pad = 10 * 60_000;
    if (!Number.isFinite(min) || !Number.isFinite(max)) {
      const now = Date.now();
      return { min: now - pad, max: now + pad };
    }
    return { min: min - pad, max: max + pad };
  }, [derived]);

  const innerWidth = width - leftLabelWidth - 24;
  const chartHeight = lanes.length * effectiveRowHeight + 60;

  const xScale = (tMs: number) => {
    const p = (tMs - range.min) / (range.max - range.min);
    return leftLabelWidth + 12 + clamp(p, 0, 1) * innerWidth;
  };

  const ticks = useMemo(() => {
    const tickMs = 60 * 60_000;
    const start = Math.floor(range.min / tickMs) * tickMs;
    const out: number[] = [];
    for (let t = start; t <= range.max; t += tickMs) out.push(t);
    return out;
  }, [range]);

  const onLeave = () => setHover(null);

  const showTip = (e: React.MouseEvent<SVGRectElement, MouseEvent>, lines: string[]) => {
    const svg = e.currentTarget.ownerSVGElement as SVGSVGElement;
    const rect = svg.getBoundingClientRect();
    setHover({
      x: e.clientX - rect.left + 12,
      y: e.clientY - rect.top + 12,
      lines,
    });
  };

  return (
    <div style={{ position: "relative", border: "1px solid #e5e7eb", borderRadius: 12 }}>
      <svg width={width} height={chartHeight} onMouseLeave={onLeave}>
        <defs>
          {derived.map((dt) => (
            <pattern
              key={dt.task.id}
              id={makeStripePatternId(dt.task.id)}
              patternUnits="userSpaceOnUse"
              width="8"
              height="8"
              patternTransform="rotate(45)"
            >
              <rect width="8" height="8" fill="white" opacity="0" />
              <line x1="0" y1="0" x2="0" y2="8" stroke="currentColor" strokeWidth="3" />
            </pattern>
          ))}
        </defs>

        <rect x={0} y={0} width={width} height={chartHeight} fill="white" />

        <text x={12} y={24} fontSize={12} fill="#374151">
          Recurso
        </text>

        {ticks.map((t) => {
          const x = xScale(t);
          return (
            <g key={t}>
              <line x1={x} y1={36} x2={x} y2={chartHeight - 12} stroke="#f3f4f6" />
              <text x={x + 2} y={24} fontSize={11} fill="#6b7280">
                {formatTime(t)}
              </text>
            </g>
          );
        })}

        {lanes.map((lane, laneIdx) => {
          const yTop = 44 + laneIdx * effectiveRowHeight;
          const yMid = yTop + effectiveRowHeight / 2;

          return (
            <g key={lane.resourceId}>
              <text x={12} y={yMid + 4} fontSize={12} fill="#111827">
                {lane.resourceLabel}
              </text>

              <line x1={0} y1={yTop + effectiveRowHeight} x2={width} y2={yTop + effectiveRowHeight} stroke="#f3f4f6" />

              {lane.items.map((dt, i) => {
                const t = dt.task;

                const stackLevel = maxStacksPerLane > 0 ? i % maxStacksPerLane : 0;
                const stackOffset = stackLevel * stackStepPx;

                const planX = xScale(dt.planStartMs);
                const planW = Math.max(2, xScale(dt.planEndMs) - planX);
                const planY = yTop + 10 + stackOffset;

                const tolMs = t.planDurationMin * 60_000 * tolerancePct;
                const tolStart = dt.planEndMs - tolMs;
                const tolEnd = dt.planEndMs + tolMs;
                const tolX = xScale(tolStart);
                const tolW = Math.max(1, xScale(tolEnd) - tolX);

                const realX = xScale(dt.actualStartMs);
                const realW = Math.max(2, xScale(dt.actualEndMs) - realX);
                const realY = yTop + 24 + stackOffset;

                const isAllInferred = dt.inferredActualStart && dt.inferredActualEnd && !dt.hasAnyActualSignal;

                const tipLines = [
                  `${t.name} (${t.id})`,
                  `Recurso: ${t.resourceLabel}`,
                  `Plan: ${formatTime(dt.planStartMs)} - ${formatTime(dt.planEndMs)} (${t.planDurationMin}m)`,
                  `Real: ${formatTime(dt.actualStartMs)} - ${formatTime(dt.actualEndMs)}${
                    dt.inferredActualStart || dt.inferredActualEnd ? " (con inferencias)" : ""
                  }`,
                  `Confianza: ${dt.confidence}`,
                  dt.overlapWarning ? "⚠️ Solapamiento real en este recurso" : "",
                ].filter(Boolean);

                // ✅ Label alineado al stack (ya no se encima) + badge del id
                const labelX = leftLabelWidth - 12;
                const labelY = planY + 9;

                return (
                  <g key={`${t.id}-${i}`}>
                    {/* label de tarea */}
                    <text x={labelX} y={labelY} fontSize={11} fill="#6b7280" textAnchor="end">
                      <tspan fill="#6b7280">{t.name}</tspan>
                      <tspan dx={6} fill="#9ca3af">
                        ({t.id})
                      </tspan>
                    </text>

                    {/* tolerancia */}
                    <rect x={tolX} y={planY - 6} width={tolW} height={10} fill="#e5e7eb" opacity={0.7} rx={4} />

                    {/* plan */}
                    <rect
                      x={planX}
                      y={planY}
                      width={planW}
                      height={10}
                      fill="#3b82f6"
                      opacity={0.9}
                      rx={4}
                      onMouseMove={(e) => showTip(e, tipLines)}
                    />

                    {/* real */}
                    <rect
                      x={realX}
                      y={realY}
                      width={realW}
                      height={10}
                      fill="#f59e0b"
                      opacity={dt.confidence === "low" ? 0.45 : 0.9}
                      rx={4}
                      onMouseMove={(e) => showTip(e, tipLines)}
                    />

                    {/* rayado inferido */}
                    {(dt.inferredActualStart || dt.inferredActualEnd) && (
                      <rect
                        x={realX}
                        y={realY}
                        width={realW}
                        height={10}
                        fill={`url(#${makeStripePatternId(t.id)})`}
                        color="#f59e0b"
                        opacity={isAllInferred ? 0.6 : 0.35}
                        rx={4}
                        pointerEvents="none"
                      />
                    )}

                    {dt.overlapWarning && (
                      <text x={realX + realW + 6} y={realY + 10} fontSize={12} fill="#b45309">
                        ⚠️
                      </text>
                    )}
                  </g>
                );
              })}
            </g>
          );
        })}
      </svg>

      {/* Tooltip oscuro/translúcido */}
      {hover && (
        <div
          style={{
            position: "absolute",
            left: hover.x,
            top: hover.y,
            background: "rgba(20,20,20,0.88)",
            color: "white",
            border: "1px solid rgba(255,255,255,0.12)",
            borderRadius: 12,
            padding: "10px 12px",
            boxShadow: "0 12px 30px rgba(0,0,0,0.35)",
            pointerEvents: "none",
            width: 300,
            fontSize: 12,
            zIndex: 50,
            backdropFilter: "blur(6px)",
          }}
        >
          {hover.lines.map((l, idx) => (
            <div
              key={idx}
              style={{
                marginBottom: 4,
                color: idx === 0 ? "white" : "rgba(255,255,255,0.75)",
                fontWeight: idx === 0 ? 600 : 400,
              }}
            >
              {l}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

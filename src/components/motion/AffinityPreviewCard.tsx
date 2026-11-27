"use client";

import { useEffect, useMemo, useRef, useState } from "react";

interface AreaConfig {
  slug: string;
  chartLabel: string;
  barLabel: string;
  barColor: string;
  initialScore: number;
  labelX: number;
  labelY: number;
  textAnchor: "start" | "middle" | "end";
}

const CX = 160;
const CY = 120;
const MAX_R = 76;
const RING_LEVELS = [0.25, 0.5, 0.75, 1] as const;

// 6 eixos posicionados no sentido horário começando no topo (-90°)
const AREAS: AreaConfig[] = [
  {
    slug: "comunicacao",
    chartLabel: "Comunicação",
    barLabel: "Comunicação & Conteúdo",
    barColor: "bg-[var(--brand-primary)]",
    initialScore: 74,
    labelX: CX,
    labelY: CY - MAX_R - 14,
    textAnchor: "middle",
  },
  {
    slug: "design",
    chartLabel: "Design",
    barLabel: "Design Digital",
    barColor: "bg-[var(--stage-discover-ink)]",
    initialScore: 68,
    labelX: CX + MAX_R * Math.cos(-Math.PI / 6) + 10,
    labelY: CY + MAX_R * Math.sin(-Math.PI / 6) + 3,
    textAnchor: "start",
  },
  {
    slug: "negocios",
    chartLabel: "Negócios",
    barLabel: "Negócios & Impacto",
    barColor: "bg-[var(--stage-learn-ink)]",
    initialScore: 62,
    labelX: CX + MAX_R * Math.cos(Math.PI / 6) + 10,
    labelY: CY + MAX_R * Math.sin(Math.PI / 6) + 4,
    textAnchor: "start",
  },
  {
    slug: "saude",
    chartLabel: "Saúde",
    barLabel: "Saúde & Ciência",
    barColor: "bg-[var(--stage-build-ink)]",
    initialScore: 71,
    labelX: CX,
    labelY: CY + MAX_R + 20,
    textAnchor: "middle",
  },
  {
    slug: "sustentabilidade",
    chartLabel: "Meio Ambiente",
    barLabel: "Sustentabilidade",
    barColor: "bg-[var(--stage-build-ink)]",
    initialScore: 58,
    labelX: CX + MAX_R * Math.cos((5 * Math.PI) / 6) - 10,
    labelY: CY + MAX_R * Math.sin((5 * Math.PI) / 6) + 4,
    textAnchor: "end",
  },
  {
    slug: "tecnologia",
    chartLabel: "Tecnologia",
    barLabel: "Tecnologia & Dados",
    barColor: "bg-[var(--stage-discover-ink)]",
    initialScore: 86,
    labelX: CX + MAX_R * Math.cos((-5 * Math.PI) / 6) - 10,
    labelY: CY + MAX_R * Math.sin((-5 * Math.PI) / 6) + 3,
    textAnchor: "end",
  },
];

const AXIS_ANGLES = AREAS.map(
  (_, index) => -Math.PI / 2 + (index * Math.PI) / 3,
);

function getPoint(axisIndex: number, ratio: number): [number, number] {
  const angle = AXIS_ANGLES[axisIndex];
  const r = MAX_R * ratio;
  return [CX + r * Math.cos(angle), CY + r * Math.sin(angle)];
}

function buildPolygonPoints(scores: Record<string, number>): string {
  return AREAS.map((area, index) => {
    const score = scores[area.slug] ?? area.initialScore;
    const [x, y] = getPoint(index, Math.max(0, Math.min(100, score)) / 100);
    return `${x.toFixed(2)},${y.toFixed(2)}`;
  }).join(" ");
}

const INITIAL_SCORES: Record<string, number> = Object.fromEntries(
  AREAS.map((area) => [area.slug, area.initialScore]),
);

const DYNAMIC_CYCLE_PROFILES: Array<Record<string, number>> = [
  INITIAL_SCORES,
  {
    comunicacao: 88,
    design: 84,
    negocios: 71,
    saude: 58,
    sustentabilidade: 67,
    tecnologia: 69,
  },
  {
    comunicacao: 72,
    design: 62,
    negocios: 79,
    saude: 87,
    sustentabilidade: 91,
    tecnologia: 63,
  },
  {
    comunicacao: 65,
    design: 79,
    negocios: 74,
    saude: 61,
    sustentabilidade: 64,
    tecnologia: 92,
  },
];

const PRESET_PROFILES: Array<{
  id: string;
  label: string;
  scores?: Record<string, number>;
}> = [
  { id: "auto", label: "Dinâmico" },
  {
    id: "tech",
    label: "Tech & Dados",
    scores: {
      comunicacao: 60,
      design: 76,
      negocios: 64,
      saude: 55,
      sustentabilidade: 58,
      tecnologia: 92,
    },
  },
  {
    id: "criativo",
    label: "Comunicação",
    scores: {
      comunicacao: 90,
      design: 88,
      negocios: 72,
      saude: 52,
      sustentabilidade: 66,
      tecnologia: 64,
    },
  },
  {
    id: "impacto",
    label: "Impacto & Saúde",
    scores: {
      comunicacao: 74,
      design: 56,
      negocios: 78,
      saude: 89,
      sustentabilidade: 91,
      tecnologia: 58,
    },
  },
];

const STATIC_RINGS = RING_LEVELS.map((level) =>
  AREAS.map((_, idx) => {
    const [x, y] = getPoint(idx, level);
    return `${x.toFixed(2)},${y.toFixed(2)}`;
  }).join(" "),
);

const STATIC_SPOKES = AREAS.map((_, idx) => {
  const [x, y] = getPoint(idx, 1);
  return { x2: x.toFixed(2), y2: y.toFixed(2) };
});

export function AffinityPreviewCard() {
  const rootRef = useRef<HTMLDivElement>(null);
  const polygonRef = useRef<SVGPolygonElement>(null);
  const vertexRefs = useRef<Array<SVGCircleElement | null>>([]);
  const barRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const numberRefs = useRef<Record<string, HTMLSpanElement | null>>({});
  const animatedValuesRef = useRef<Record<string, number>>({
    ...INITIAL_SCORES,
  });
  const rafIdRef = useRef<number | null>(null);
  const dynamicStepRef = useRef<number>(0);

  const [targetScores, setTargetScores] =
    useState<Record<string, number>>(INITIAL_SCORES);
  const [activePreset, setActivePreset] = useState<string>("auto");
  const [isVisible, setIsVisible] = useState(false);
  const [prefersReduced, setPrefersReduced] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  });

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPrefersReduced(mediaQuery.matches);

    const onMediaChange = (event: MediaQueryListEvent) => {
      setPrefersReduced(event.matches);
    };
    mediaQuery.addEventListener("change", onMediaChange);

    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      return () => {
        mediaQuery.removeEventListener("change", onMediaChange);
        if (rafIdRef.current !== null) {
          window.cancelAnimationFrame(rafIdRef.current);
        }
      };
    }

    const visibilityObserver = new IntersectionObserver(
      ([entry]) => {
        setIsVisible(entry?.isIntersecting ?? false);
      },
      { threshold: 0.2 },
    );

    visibilityObserver.observe(el);

    return () => {
      mediaQuery.removeEventListener("change", onMediaChange);
      visibilityObserver.disconnect();
      if (rafIdRef.current !== null) {
        window.cancelAnimationFrame(rafIdRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!isVisible || prefersReduced || activePreset !== "auto") {
      return;
    }

    const intervalId = window.setInterval(() => {
      dynamicStepRef.current =
        (dynamicStepRef.current + 1) % DYNAMIC_CYCLE_PROFILES.length;
      setTargetScores(DYNAMIC_CYCLE_PROFILES[dynamicStepRef.current]);
    }, 3200);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [isVisible, prefersReduced, activePreset]);

  // Atualiza diretamente o DOM (SVG polygon, círculos, barras e textos) via rAF
  // sem disparar NENHUM re-render do React nem puxar GSAP/Recharts para o bundle.
  useEffect(() => {
    if (rafIdRef.current !== null) {
      window.cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }

    const syncDom = (values: Record<string, number>) => {
      if (polygonRef.current) {
        polygonRef.current.setAttribute("points", buildPolygonPoints(values));
      }

      AREAS.forEach((area, idx) => {
        const val = values[area.slug] ?? area.initialScore;
        const clamped = Math.max(0, Math.min(100, val));
        const [vx, vy] = getPoint(idx, clamped / 100);

        const circleEl = vertexRefs.current[idx];
        if (circleEl) {
          circleEl.setAttribute("cx", vx.toFixed(2));
          circleEl.setAttribute("cy", vy.toFixed(2));
        }

        const barEl = barRefs.current[area.slug];
        if (barEl) {
          barEl.style.transform = `scaleX(${(clamped / 100).toFixed(4)})`;
        }

        const numEl = numberRefs.current[area.slug];
        if (numEl) {
          numEl.textContent = `${Math.round(clamped)}%`;
        }
      });
    };

    if (prefersReduced) {
      animatedValuesRef.current = { ...targetScores };
      syncDom(targetScores);
      return;
    }

    const startValues = { ...animatedValuesRef.current };
    const startTime = performance.now();
    const durationMs = 720;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - startTime) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3); // power3.out
      const current: Record<string, number> = {};

      for (const area of AREAS) {
        const from = startValues[area.slug] ?? area.initialScore;
        const to = targetScores[area.slug] ?? area.initialScore;
        current[area.slug] = from + (to - from) * eased;
      }

      animatedValuesRef.current = current;
      syncDom(current);

      if (progress < 1) {
        rafIdRef.current = window.requestAnimationFrame(tick);
      } else {
        rafIdRef.current = null;
      }
    };

    rafIdRef.current = window.requestAnimationFrame(tick);

    return () => {
      if (rafIdRef.current !== null) {
        window.cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
    };
  }, [targetScores, prefersReduced]);

  const topAreaSlugs = useMemo(() => {
    return [...AREAS]
      .sort(
        (a, b) =>
          (targetScores[b.slug] ?? b.initialScore) -
          (targetScores[a.slug] ?? a.initialScore),
      )
      .slice(0, 3)
      .map((a) => a.slug);
  }, [targetScores]);

  function handleSelectPreset(preset: (typeof PRESET_PROFILES)[number]) {
    setActivePreset(preset.id);
    if (preset.scores) {
      setTargetScores(preset.scores);
    } else {
      dynamicStepRef.current =
        (dynamicStepRef.current + 1) % DYNAMIC_CYCLE_PROFILES.length;
      setTargetScores(DYNAMIC_CYCLE_PROFILES[dynamicStepRef.current]);
    }
  }

  const initialPoints = buildPolygonPoints(INITIAL_SCORES);

  return (
    <div ref={rootRef} className="space-y-4">
      <div
        className="flex flex-wrap items-center gap-2"
        role="group"
        aria-label="Simular perfis de afinidade"
      >
        {PRESET_PROFILES.map((preset) => {
          const isActive = activePreset === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => handleSelectPreset(preset)}
              aria-pressed={isActive}
              className={`min-h-11 cursor-pointer rounded-full border-[1.5px] px-3.5 py-1.5 text-xs font-semibold transition-colors duration-200 sm:min-h-9 sm:px-3 ${
                isActive
                  ? "border-[color-mix(in_srgb,var(--stage-discover-ink)_28%,var(--stage-discover-border))] bg-[var(--stage-discover-bg)] text-[var(--stage-discover-ink)]"
                  : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-muted)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--ink-primary)]"
              }`}
            >
              {preset.label}
            </button>
          );
        })}
      </div>

      <div
        className="flex h-60 w-full items-center justify-center"
        role="img"
        aria-label="Prévia interativa do mapa de afinidades em 6 áreas"
      >
        <svg
          viewBox="0 0 320 240"
          className="h-full w-full max-w-[340px] overflow-visible select-none"
          aria-hidden="true"
        >
          {/* Grade hexagonal concêntrica */}
          {STATIC_RINGS.map((ringPoints, idx) => (
            <polygon
              key={idx}
              points={ringPoints}
              fill="none"
              stroke="var(--chart-grid)"
              strokeWidth="1"
            />
          ))}

          {/* Eixos radiais */}
          {STATIC_SPOKES.map((spoke, idx) => (
            <line
              key={idx}
              x1={CX}
              y1={CY}
              x2={spoke.x2}
              y2={spoke.y2}
              stroke="var(--chart-grid)"
              strokeWidth="1"
            />
          ))}

          {/* Rótulos de escala (25, 50, 75, 100) ao longo do eixo de Design (30°) */}
          {RING_LEVELS.map((level) => {
            const [lx, ly] = getPoint(1, level);
            return (
              <text
                key={level}
                x={lx - 4}
                y={ly + 8}
                fill="var(--chart-axis)"
                fontSize="8.5"
                textAnchor="middle"
              >
                {Math.round(level * 100)}
              </text>
            );
          })}

          {/* Polígono animado diretamente via GSAP (0 re-renders React) */}
          <polygon
            ref={polygonRef}
            points={initialPoints}
            fill="var(--chart-1)"
            fillOpacity="0.28"
            stroke="var(--chart-1)"
            strokeWidth="2"
            strokeLinejoin="round"
          />

          {/* Vértices do polígono */}
          {AREAS.map((area, idx) => {
            const [vx, vy] = getPoint(idx, area.initialScore / 100);
            return (
              <circle
                key={area.slug}
                ref={(el) => {
                  vertexRefs.current[idx] = el;
                }}
                cx={vx}
                cy={vy}
                r="3"
                fill="var(--chart-1)"
              />
            );
          })}

          {/* Rótulos das 6 áreas */}
          {AREAS.map((area) => (
            <text
              key={area.slug}
              x={area.labelX}
              y={area.labelY}
              textAnchor={area.textAnchor}
              fill="var(--chart-axis)"
              fontSize="11"
              fontWeight="500"
            >
              {area.chartLabel}
            </text>
          ))}
        </svg>
      </div>

      <div className="sr-only">
        <table>
          <caption>Pontuação simulada de afinidade por área</caption>
          <thead>
            <tr>
              <th>Área</th>
              <th>Afinidade</th>
            </tr>
          </thead>
          <tbody>
            {AREAS.map((area) => (
              <tr key={area.slug}>
                <td>{area.barLabel}</td>
                <td>
                  {Math.round(targetScores[area.slug] ?? area.initialScore)}%
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] p-4">
        <p className="text-xs font-semibold text-[var(--ink-muted)]">
          Áreas em destaque neste perfil
        </p>

        <div className="relative h-[132px] overflow-hidden">
          {AREAS.map((area) => {
            const rankIndex = topAreaSlugs.indexOf(area.slug);
            const isTop = rankIndex !== -1;
            const yOffset = isTop ? rankIndex * 46 : 144;

            return (
              <div
                key={area.slug}
                aria-hidden={!isTop}
                style={{
                  transform: `translate3d(0, ${yOffset}px, 0)`,
                }}
                className={`absolute inset-x-0 top-0 space-y-1.5 will-change-[transform,opacity] transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                  isTop
                    ? "pointer-events-auto opacity-100"
                    : "pointer-events-none opacity-0"
                }`}
              >
                <div className="flex items-center justify-between text-xs font-semibold text-[var(--ink-primary)]">
                  <span>{area.barLabel}</span>
                  <span
                    ref={(el) => {
                      numberRefs.current[area.slug] = el;
                    }}
                    className="font-mono tabular-nums text-[var(--ink-muted)]"
                  >
                    {area.initialScore}%
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-surface)]">
                  <div
                    ref={(el) => {
                      barRefs.current[area.slug] = el;
                    }}
                    style={{
                      transform: `scaleX(${area.initialScore / 100})`,
                      transformOrigin: "left center",
                    }}
                    className={`h-full w-full rounded-full will-change-transform ${area.barColor}`}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

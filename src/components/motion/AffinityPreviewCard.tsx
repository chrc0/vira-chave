"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
} from "recharts";
import { gsap } from "@/lib/gsap";

interface AreaConfig {
  slug: string;
  chartLabel: string;
  barLabel: string;
  barColor: string;
  initialScore: number;
}

const AREAS: AreaConfig[] = [
  {
    slug: "comunicacao",
    chartLabel: "Comunicação",
    barLabel: "Comunicação & Conteúdo",
    barColor: "bg-[var(--brand-primary)]",
    initialScore: 74,
  },
  {
    slug: "design",
    chartLabel: "Design",
    barLabel: "Design Digital",
    barColor: "bg-[var(--stage-discover-ink)]",
    initialScore: 68,
  },
  {
    slug: "negocios",
    chartLabel: "Negócios",
    barLabel: "Negócios & Impacto",
    barColor: "bg-[var(--stage-learn-ink)]",
    initialScore: 62,
  },
  {
    slug: "saude",
    chartLabel: "Saúde",
    barLabel: "Saúde & Ciência",
    barColor: "bg-[var(--stage-build-ink)]",
    initialScore: 71,
  },
  {
    slug: "sustentabilidade",
    chartLabel: "Meio Ambiente",
    barLabel: "Sustentabilidade",
    barColor: "bg-[var(--stage-build-ink)]",
    initialScore: 58,
  },
  {
    slug: "tecnologia",
    chartLabel: "Tecnologia",
    barLabel: "Tecnologia & Dados",
    barColor: "bg-[var(--stage-discover-ink)]",
    initialScore: 86,
  },
];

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

export function AffinityPreviewCard() {
  const rootRef = useRef<HTMLDivElement>(null);
  const animatedValuesRef = useRef<Record<string, number>>({
    ...INITIAL_SCORES,
  });
  const masterTweenRef = useRef<gsap.core.Tween | null>(null);
  const dynamicStepRef = useRef<number>(0);

  const [targetScores, setTargetScores] =
    useState<Record<string, number>>(INITIAL_SCORES);
  const [renderedScores, setRenderedScores] =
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
    const observer =
      el && typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            ([entry]) => {
              setIsVisible(entry?.isIntersecting ?? false);
            },
            { threshold: 0.2 },
          )
        : null;

    if (el && observer) {
      observer.observe(el);
    }

    return () => {
      mediaQuery.removeEventListener("change", onMediaChange);
      observer?.disconnect();
      masterTweenRef.current?.kill();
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
    }, 3400);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [isVisible, prefersReduced, activePreset]);

  // Interpola continuamente todas as 6 dimensões em GSAP (60fps) para que o polígono
  // do radar, as barras e os números deslizem de forma orgânica e sem saltos.
  useEffect(() => {
    masterTweenRef.current?.kill();

    if (prefersReduced) {
      animatedValuesRef.current = { ...targetScores };
      setRenderedScores({ ...targetScores });
      return;
    }

    const proxy = animatedValuesRef.current;
    masterTweenRef.current = gsap.to(proxy, {
      ...targetScores,
      duration: 1.15,
      ease: "sine.inOut",
      overwrite: true,
      onUpdate: () => {
        setRenderedScores({
          comunicacao: proxy.comunicacao,
          design: proxy.design,
          negocios: proxy.negocios,
          saude: proxy.saude,
          sustentabilidade: proxy.sustentabilidade,
          tecnologia: proxy.tecnologia,
        });
      },
    });

    return () => {
      masterTweenRef.current?.kill();
    };
  }, [targetScores, prefersReduced]);

  // Ordena pelo perfil-alvo para que as 3 áreas em destaque troquem de posição
  // com uma transição CSS fluida de layout, sem piscar durante a interpolação.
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

  const chartData = AREAS.map((area) => ({
    name: area.chartLabel,
    score: Math.round(renderedScores[area.slug] ?? area.initialScore),
  }));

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
              className={`min-h-11 cursor-pointer rounded-full border-[1.5px] px-3.5 py-1.5 text-xs font-semibold transition-all duration-300 ease-out sm:min-h-9 sm:px-3 ${
                isActive
                  ? "border-[color-mix(in_srgb,var(--stage-discover-ink)_28%,var(--stage-discover-border))] bg-[var(--stage-discover-bg)] text-[var(--stage-discover-ink)] shadow-2xs"
                  : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-muted)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--ink-primary)]"
              }`}
            >
              {preset.label}
            </button>
          );
        })}
      </div>

      <div
        className="h-60 w-full"
        role="img"
        aria-label="Prévia interativa do mapa de afinidades em 6 áreas"
      >
        <ResponsiveContainer width="100%" height="100%">
          <RadarChart cx="50%" cy="50%" outerRadius="66%" data={chartData}>
            <PolarGrid stroke="var(--chart-grid)" />
            <PolarAngleAxis
              dataKey="name"
              tick={{ fill: "var(--chart-axis)", fontSize: 11, fontWeight: 500 }}
            />
            <PolarRadiusAxis
              angle={30}
              domain={[0, 100]}
              tick={{ fill: "var(--chart-axis)", fontSize: 9 }}
            />
            <Radar
              name="Afinidade"
              dataKey="score"
              stroke="var(--chart-1)"
              strokeWidth={2}
              fill="var(--chart-1)"
              fillOpacity={0.28}
              isAnimationActive={false}
            />
          </RadarChart>
        </ResponsiveContainer>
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
                <td>{Math.round(targetScores[area.slug] ?? area.initialScore)}%</td>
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
            const currentVal = renderedScores[area.slug] ?? area.initialScore;
            const roundedVal = Math.round(currentVal);
            const yOffset = isTop ? rankIndex * 46 : 144;

            return (
              <div
                key={area.slug}
                aria-hidden={!isTop}
                style={{
                  transform: `translate3d(0, ${yOffset}px, 0)`,
                }}
                className={`absolute inset-x-0 top-0 space-y-1.5 transition-[transform,opacity] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                  isTop
                    ? "pointer-events-auto opacity-100"
                    : "pointer-events-none opacity-0"
                }`}
              >
                <div className="flex items-center justify-between text-xs font-semibold text-[var(--ink-primary)]">
                  <span>{area.barLabel}</span>
                  <span className="font-mono tabular-nums text-[var(--ink-muted)]">
                    {roundedVal}%
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-surface)]">
                  <div
                    style={{
                      transform: `scaleX(${Math.max(0, Math.min(1, currentVal / 100))})`,
                      transformOrigin: "left center",
                    }}
                    className={`h-full w-full rounded-full ${area.barColor}`}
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

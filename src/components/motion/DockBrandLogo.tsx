"use client";

import { useRef } from "react";
import Link from "next/link";
import { cn } from "@/lib/cn";
import { gsap, useGSAP } from "@/lib/gsap";
import {
  DOCK_LOGO_PATHS,
  type LogoLetterGroup,
  type LogoSubPath,
} from "./dock-logo-paths";

export { DOCK_LOGO_PATHS, type LogoLetterGroup, type LogoSubPath };

export interface DockBrandLogoProps {
  href: string;
  expanded: boolean;
  className?: string;
}

const COLLAPSED_VIEWBOX = "140 -175 445 550";
const EXPANDED_VIEWBOX = "45 0 655 325";
const KEY_PIVOT_ORIGIN = "518 173";

/**
 * Logo animada em GSAP para o topo da barra lateral retrátil (Dock).
 * Reproduz a sequência de 6 quadros:
 * - Frame 01 (recolhido): Chave + Capelo em pé (-90°) centralizados na pílula branca.
 * - Frames 02–04 (abrindo): Rotação de 90° da chave até a horizontal com reação física no capelo.
 * - Frames 05–06 (aberto): Entrada das letras de VIRA (acima da haste) e CHAVE (abaixo da haste).
 */
export function DockBrandLogo({
  href,
  expanded,
  className,
}: DockBrandLogoProps) {
  const scopeRef = useRef<HTMLAnchorElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const keyAssemblyRef = useRef<SVGGElement>(null);
  const capRef = useRef<SVGGElement>(null);
  const isFirstRenderRef = useRef(true);
  const activeTimelineRef = useRef<gsap.core.Timeline | null>(null);

  useGSAP(
    () => {
      const svgEl = svgRef.current;
      const keyAssemblyEl = keyAssemblyRef.current;
      const capEl = capRef.current;
      if (!svgEl || !keyAssemblyEl || !capEl) return;

      const topLetters =
        svgEl.querySelectorAll<SVGGElement>("[data-top-letter]");
      const bottomLetters =
        svgEl.querySelectorAll<SVGGElement>("[data-bottom-letter]");

      activeTimelineRef.current?.kill();

      const applyImmediateState = (isOpen: boolean) => {
        if (isOpen) {
          gsap.set(svgEl, { attr: { viewBox: EXPANDED_VIEWBOX } });
          gsap.set(keyAssemblyEl, {
            rotation: 0,
            x: 0,
            y: 0,
            scale: 1,
            svgOrigin: KEY_PIVOT_ORIGIN,
          });
          gsap.set(capEl, {
            rotation: 0,
            x: 0,
            y: 0,
            svgOrigin: KEY_PIVOT_ORIGIN,
          });
          gsap.set(topLetters, { opacity: 1, y: 0, scale: 1 });
          gsap.set(bottomLetters, { opacity: 1, y: 0, scale: 1 });
        } else {
          gsap.set(svgEl, { attr: { viewBox: COLLAPSED_VIEWBOX } });
          gsap.set(keyAssemblyEl, {
            rotation: -90,
            x: -148,
            y: -185,
            scale: 1,
            svgOrigin: KEY_PIVOT_ORIGIN,
          });
          gsap.set(capEl, {
            rotation: 0,
            x: 0,
            y: 0,
            svgOrigin: KEY_PIVOT_ORIGIN,
          });
          gsap.set(topLetters, { opacity: 0, y: 34, scale: 0.92 });
          gsap.set(bottomLetters, { opacity: 0, y: -34, scale: 0.92 });
        }
      };

      const prefersReducedMotion =
        typeof window !== "undefined" &&
        typeof window.matchMedia === "function" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      if (isFirstRenderRef.current || prefersReducedMotion) {
        isFirstRenderRef.current = false;
        applyImmediateState(expanded);
        return;
      }

      const tl = gsap.timeline({
        defaults: { overwrite: "auto" },
      });
      activeTimelineRef.current = tl;

      if (expanded) {
        // Frames 01 → 04: gira a chave de -90° (vertical) para 0° (horizontal)
        // enquanto o viewBox abre espaço e o capelo reage com leve inércia elástica
        tl.to(
          svgEl,
          {
            attr: { viewBox: EXPANDED_VIEWBOX },
            duration: 0.42,
            ease: "power3.inOut",
          },
          0,
        )
          .to(
            keyAssemblyEl,
            {
              rotation: 0,
              x: 0,
              y: 0,
              scale: 1,
              svgOrigin: KEY_PIVOT_ORIGIN,
              duration: 0.44,
              ease: "back.out(1.25)",
            },
            0,
          )
          .fromTo(
            capEl,
            {
              rotation: -12,
              y: -8,
              svgOrigin: KEY_PIVOT_ORIGIN,
            },
            {
              rotation: 0,
              y: 0,
              svgOrigin: KEY_PIVOT_ORIGIN,
              duration: 0.46,
              ease: "elastic.out(1, 0.55)",
            },
            0.08,
          )
          // Frames 05 → 06: entrada das letras de VIRA (emergindo para cima da haste)
          // e CHAVE (emergindo para baixo da haste e encaixando nos dentes)
          .to(
            topLetters,
            {
              opacity: 1,
              y: 0,
              scale: 1,
              duration: 0.32,
              stagger: 0.038,
              ease: "back.out(1.75)",
            },
            0.22,
          )
          .to(
            bottomLetters,
            {
              opacity: 1,
              y: 0,
              scale: 1,
              duration: 0.32,
              stagger: 0.035,
              ease: "back.out(1.75)",
            },
            0.25,
          );
      } else {
        // Reversão rápida (Frames 06 → 01): recolhe as letras na haste e gira a chave de volta para a vertical
        tl.to(
          [topLetters, bottomLetters],
          {
            opacity: 0,
            y: (index) => (index < topLetters.length ? 28 : -28),
            scale: 0.92,
            duration: 0.16,
            ease: "power2.in",
          },
          0,
        )
          .to(
            keyAssemblyEl,
            {
              rotation: -90,
              x: -148,
              y: -185,
              scale: 1,
              svgOrigin: KEY_PIVOT_ORIGIN,
              duration: 0.36,
              ease: "power3.inOut",
            },
            0.06,
          )
          .to(
            capEl,
            {
              rotation: 0,
              x: 0,
              y: 0,
              svgOrigin: KEY_PIVOT_ORIGIN,
              duration: 0.28,
              ease: "power2.out",
            },
            0.06,
          )
          .to(
            svgEl,
            {
              attr: { viewBox: COLLAPSED_VIEWBOX },
              duration: 0.36,
              ease: "power3.inOut",
            },
            0.06,
          );
      }
    },
    { scope: scopeRef, dependencies: [expanded] },
  );

  return (
    <Link
      ref={scopeRef}
      href={href}
      aria-label="VIRA CHAVE — Início"
      title={!expanded ? "VIRA CHAVE" : undefined}
      className={cn(
        "group relative flex shrink-0 items-center justify-center overflow-hidden bg-white shadow-sm ring-1 ring-white/25 transition-[width,height,border-radius,padding,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white",
        expanded
          ? "h-[68px] w-full rounded-[22px] px-2.5 py-1.5"
          : "mx-auto h-14 w-12 rounded-full p-1.5",
        className,
      )}
    >
      <svg
        ref={svgRef}
        viewBox={expanded ? EXPANDED_VIEWBOX : COLLAPSED_VIEWBOX}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="h-full w-full select-none"
      >
        {/* Letras superiores: V - I - R - A */}
        <g data-word="VIRA">
          {DOCK_LOGO_PATHS.topLetters.map((item) => (
            <g
              key={`top-${item.letter}`}
              data-top-letter={item.letter}
              style={{ opacity: expanded ? 1 : 0 }}
            >
              {item.paths.map((sub, idx) => (
                <path
                  key={idx}
                  fill={sub.fill}
                  fillOpacity={sub.fillOpacity}
                  d={sub.d}
                />
              ))}
            </g>
          ))}
        </g>

        {/* Letras inferiores: C - H - A - V - E */}
        <g data-word="CHAVE">
          {DOCK_LOGO_PATHS.bottomLetters.map((item) => (
            <g
              key={`bottom-${item.letter}`}
              data-bottom-letter={item.letter}
              style={{ opacity: expanded ? 1 : 0 }}
            >
              {item.paths.map((sub, idx) => (
                <path
                  key={idx}
                  fill={sub.fill}
                  fillOpacity={sub.fillOpacity}
                  d={sub.d}
                />
              ))}
            </g>
          ))}
        </g>

        {/* Conjunto Chave + Capelo que gira 90° entre Frame 01 e Frame 04 */}
        <g ref={keyAssemblyRef} data-key-assembly>
          <g data-key-body>
            {DOCK_LOGO_PATHS.key.map((sub, idx) => (
              <path
                key={idx}
                fill={sub.fill}
                fillOpacity={sub.fillOpacity}
                d={sub.d}
              />
            ))}
          </g>
          <g ref={capRef} data-key-cap>
            <path
              fill={DOCK_LOGO_PATHS.cap.fill}
              d={DOCK_LOGO_PATHS.cap.d}
            />
          </g>
        </g>
      </svg>
    </Link>
  );
}

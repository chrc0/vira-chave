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

const COLLAPSED_VIEWBOX = "345 5 350 645";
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
  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const isInitializedRef = useRef(false);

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

      // Estado base fechado (Frame 01):
      // Definimos svgOrigin UMA única vez sem combinar com x/y no mesmo elemento.
      // Com pivô em (518, 173) e rotation: -90, o capelo fica no topo (y ≈ 18..175)
      // e a haste/dentes da chave apontam para baixo (y ≈ 175..625), centralizados em x ≈ 520.
      gsap.set(svgEl, { attr: { viewBox: COLLAPSED_VIEWBOX } });
      gsap.set(keyAssemblyEl, {
        svgOrigin: KEY_PIVOT_ORIGIN,
        rotation: -90,
      });
      gsap.set(capEl, {
        svgOrigin: KEY_PIVOT_ORIGIN,
        rotation: 0,
      });
      gsap.set(topLetters, { autoAlpha: 0, y: 34 });
      gsap.set(bottomLetters, { autoAlpha: 0, y: -34 });

      // Timeline única reversível (Frame 01 <-> Frame 06)
      const tl = gsap.timeline({ paused: true });

      // Frames 01 → 04: gira a chave de -90° (vertical) para 0° (horizontal)
      // enquanto o viewBox abre da chave centralizada para o logo completo
      tl.fromTo(
        svgEl,
        { attr: { viewBox: COLLAPSED_VIEWBOX } },
        {
          attr: { viewBox: EXPANDED_VIEWBOX },
          duration: 0.42,
          ease: "power2.inOut",
        },
        0,
      )
        .fromTo(
          keyAssemblyEl,
          { rotation: -90 },
          {
            rotation: 0,
            duration: 0.42,
            ease: "power2.inOut",
          },
          0,
        )
        // Leve inércia secundária no capelo durante o giro
        .to(
          capEl,
          {
            keyframes: [
              { rotation: -9, duration: 0.16, ease: "power1.out" },
              { rotation: 4, duration: 0.16, ease: "power1.inOut" },
              { rotation: 0, duration: 0.14, ease: "power2.out" },
            ],
          },
          0.02,
        )
        // Frames 05 → 06: entrada das letras de VIRA (emergindo para cima da haste)
        // e CHAVE (emergindo para baixo da haste e encaixando nos dentes)
        .fromTo(
          topLetters,
          { autoAlpha: 0, y: 34 },
          {
            autoAlpha: 1,
            y: 0,
            duration: 0.28,
            stagger: 0.035,
            ease: "back.out(1.7)",
          },
          0.22,
        )
        .fromTo(
          bottomLetters,
          { autoAlpha: 0, y: -34 },
          {
            autoAlpha: 1,
            y: 0,
            duration: 0.28,
            stagger: 0.032,
            ease: "back.out(1.7)",
          },
          0.25,
        );

      timelineRef.current = tl;
    },
    { scope: scopeRef },
  );

  useGSAP(
    () => {
      const tl = timelineRef.current;
      if (!tl) return;

      const prefersReducedMotion =
        typeof window !== "undefined" &&
        typeof window.matchMedia === "function" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      if (!isInitializedRef.current || prefersReducedMotion) {
        isInitializedRef.current = true;
        tl.progress(expanded ? 1 : 0).pause();
        return;
      }

      if (expanded) {
        tl.timeScale(1).play();
      } else {
        tl.timeScale(1.35).reverse();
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
        viewBox={COLLAPSED_VIEWBOX}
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
              className="invisible opacity-0"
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
              className="invisible opacity-0"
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

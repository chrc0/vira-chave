import Link from "next/link";
import { DOCK_LOGO_PATHS } from "@/components/motion/dock-logo-paths";
import { cn } from "@/lib/cn";

export interface BrandLogoProps {
  href?: string;
  subtitle?: string;
  variant?: "default" | "dock";
  showText?: boolean;
  className?: string;
}

const FULL_LOGO_VIEWBOX = "55 8 640 314";
const SOLO_KEY_VIEWBOX = "345 5 350 645";
const SOLO_KEY_RING_BRIDGE_PATH =
  "M446.401 207.508 C462 246 508 263 544.445 248.066 L544.506 216.437 C516 230 482 218 471.062 184.243 L439.393 187.407 Z";

export function BrandLogo({
  href,
  subtitle,
  variant = "default",
  showText = true,
  className,
}: BrandLogoProps) {
  const isDock = variant === "dock";

  const content = (
    <span className="inline-flex min-w-0 flex-wrap items-center gap-2 sm:gap-2.5">
      <span
        aria-hidden="true"
        className={cn(
          "inline-flex shrink-0 items-center justify-center",
          isDock
            ? showText
              ? "rounded-2xl bg-white px-3.5 py-1.5 shadow-sm ring-1 ring-white/25"
              : "h-11 w-11 rounded-full bg-white p-1.5 shadow-sm ring-1 ring-white/25"
            : "",
        )}
      >
        {showText ? (
          <svg
            viewBox={FULL_LOGO_VIEWBOX}
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
            className={cn(
              "w-auto select-none",
              subtitle ? "h-7 sm:h-9" : "h-8 sm:h-10",
            )}
          >
            <g data-word="VIRA">
              {DOCK_LOGO_PATHS.topLetters.map((item) => (
                <g key={`top-${item.letter}`}>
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

            <g data-word="CHAVE">
              {DOCK_LOGO_PATHS.bottomLetters.map((item) => (
                <g key={`bottom-${item.letter}`}>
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

            <g data-key-assembly>
              {DOCK_LOGO_PATHS.key.map((sub, idx) => (
                <path
                  key={idx}
                  fill={sub.fill}
                  fillOpacity={sub.fillOpacity}
                  d={sub.d}
                />
              ))}
              <path
                fill={DOCK_LOGO_PATHS.cap.fill}
                d={DOCK_LOGO_PATHS.cap.d}
              />
            </g>
          </svg>
        ) : (
          <svg
            viewBox={SOLO_KEY_VIEWBOX}
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
            className="h-8 w-auto select-none"
          >
            <g transform="rotate(-90 518 173)">
              {DOCK_LOGO_PATHS.key.map((sub, idx) => (
                <path
                  key={idx}
                  fill={sub.fill}
                  fillOpacity={sub.fillOpacity}
                  d={sub.d}
                />
              ))}
              <path fill="#0C5F6E" d={SOLO_KEY_RING_BRIDGE_PATH} />
              <path
                fill={DOCK_LOGO_PATHS.cap.fill}
                d={DOCK_LOGO_PATHS.cap.d}
              />
            </g>
          </svg>
        )}
      </span>

      <span className="sr-only">VIRA CHAVE</span>

      {showText && subtitle ? (
        <span
          className={cn(
            "border-l pl-2 text-[11px] leading-tight font-semibold tracking-tight sm:pl-2.5 sm:text-xs",
            isDock
              ? "border-white/25 text-white/90"
              : "border-[var(--border-subtle)] text-[var(--ink-muted)]",
          )}
        >
          {subtitle}
        </span>
      ) : null}
    </span>
  );

  if (href) {
    return (
      <Link
        href={href}
        aria-label="VIRA CHAVE — Início"
        title={!showText ? "VIRA CHAVE" : undefined}
        className={cn(
          isDock
            ? "inline-flex min-h-11 shrink-0 items-center rounded-2xl transition-opacity duration-150 hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            : "inline-flex min-h-11 items-center rounded-lg px-1 py-0.5 transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-primary)] focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)]/35",
          className,
        )}
      >
        {content}
      </Link>
    );
  }

  return (
    <div className={cn("inline-flex items-center", className)}>{content}</div>
  );
}

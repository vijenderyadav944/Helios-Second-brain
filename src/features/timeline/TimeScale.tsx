"use client";

import { useEffect, useRef, useState } from "react";
import { camInfo } from "@/features/universe/camInfo";
import { BANDS, getField, KIND_LANE, LANE_GAP } from "@/lib/field";
import { useHelios } from "@/lib/store";

/**
 * The time scale — a cartographer's rule along the bottom of the sky.
 * Zoom out to years, in to days; the graticule follows the camera.
 */

const DAY = 86_400_000;

interface Tick {
  px: number;
  label: string;
  major: boolean;
}

function computeTicks(width: number): { ticks: Tick[]; nowPx: number | null; span: string } {
  const field = getField();
  const { timeCenter, timeHalfW } = camInfo;
  const { t0, t1, TIME_X0, TIME_X1 } = field;
  const xToT = (x: number) => t0 + ((x - TIME_X0) / (TIME_X1 - TIME_X0)) * (t1 - t0);
  const tLeft = xToT(timeCenter - timeHalfW);
  const tRight = xToT(timeCenter + timeHalfW);
  const tToPx = (t: number) =>
    ((t - tLeft) / (tRight - tLeft)) * width;

  const visDays = (tRight - tLeft) / DAY;
  const ticks: Tick[] = [];
  const push = (t: number, label: string, major: boolean) => {
    const px = tToPx(t);
    if (px >= -60 && px <= width + 60) ticks.push({ px, label, major });
  };

  const start = new Date(tLeft);
  if (visDays > 620) {
    // years, with quarter minors
    const y0 = start.getFullYear();
    for (let y = y0; ; y++) {
      const t = new Date(y, 0, 1).getTime();
      if (t > tRight + 90 * DAY) break;
      push(t, String(y), true);
      for (let q = 1; q < 4; q++) push(new Date(y, q * 3, 1).getTime(), "", false);
    }
  } else if (visDays > 100) {
    // months
    let y = start.getFullYear();
    let mo = start.getMonth();
    for (let i = 0; i < 40; i++) {
      const d = new Date(y, mo, 1);
      const t = d.getTime();
      if (t > tRight + 40 * DAY) break;
      const label = d.toLocaleDateString("en-GB", { month: "short" });
      push(t, mo === 0 ? `${label} ${y}` : label, mo === 0);
      mo++;
      if (mo > 11) {
        mo = 0;
        y++;
      }
    }
  } else if (visDays > 18) {
    // weeks (Mondays)
    const d = new Date(tLeft);
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    d.setHours(0, 0, 0, 0);
    for (let i = 0; i < 30; i++) {
      const t = d.getTime();
      if (t > tRight + 8 * DAY) break;
      push(t, d.toLocaleDateString("en-GB", { day: "numeric", month: "short" }), d.getDate() <= 7);
      d.setDate(d.getDate() + 7);
    }
  } else {
    // days
    const d = new Date(tLeft);
    d.setHours(0, 0, 0, 0);
    for (let i = 0; i < 40; i++) {
      const t = d.getTime();
      if (t > tRight + DAY) break;
      push(t, d.toLocaleDateString("en-GB", { day: "numeric", month: "short" }), d.getDay() === 1);
      d.setDate(d.getDate() + 1);
    }
  }

  const nowPxRaw = tToPx(field.now);
  const nowPx = nowPxRaw >= 0 && nowPxRaw <= width ? nowPxRaw : null;

  const spanLabel =
    visDays > 620
      ? `${(visDays / 365).toFixed(1)} years in view`
      : visDays > 60
        ? `${Math.round(visDays / 30)} months in view`
        : `${Math.round(visDays)} days in view`;

  return { ticks, nowPx, span: spanLabel };
}

/** The vertical axis: what each band of the sky was made of. */
function BandKeys() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const el = ref.current;
      if (el) {
        const h = window.innerHeight;
        BANDS.forEach((band, i) => {
          const row = el.children[i] as HTMLElement | undefined;
          if (!row) return;
          const worldY = (KIND_LANE[band.kinds[0]] ?? 0) * LANE_GAP;
          const y = h / 2 - ((worldY - camInfo.timeCenterY) / camInfo.timeHalfH) * (h / 2);
          const inFrame = y > 58 && y < h - 116;
          row.style.transform = `translate3d(0, ${Math.round(y)}px, 0) translateY(-50%)`;
          row.style.opacity = inFrame ? "1" : "0";
        });
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div
      ref={ref}
      aria-hidden
      className="pointer-events-none fixed inset-y-0 z-20 select-none"
      style={{ left: "calc(var(--rail-gap) - 12px)", width: 96 }}
    >
      {BANDS.map((band) => (
        <div
          key={band.id}
          className="absolute left-0 top-0 flex w-full items-center gap-2"
          style={{ transition: "opacity .35s", willChange: "transform" }}
        >
          <span
            className="mono"
            style={{
              fontSize: 9.5,
              letterSpacing: "0.2em",
              textTransform: "uppercase",
              color: "var(--faint)",
              whiteSpace: "nowrap",
              textShadow: "0 1px 12px rgba(5,8,14,0.95)",
            }}
          >
            {band.label}
          </span>
          <span style={{ flex: 1, height: 1, background: "var(--line)" }} />
        </div>
      ))}
    </div>
  );
}

export function TimeScale() {
  const view = useHelios((s) => s.view);
  const [state, setState] = useState<{ ticks: Tick[]; nowPx: number | null; span: string }>({
    ticks: [],
    nowPx: null,
    span: "",
  });

  useEffect(() => {
    if (view !== "timeline") return;
    let raf = 0;
    let lastKey = "";
    const tick = () => {
      const width = window.innerWidth;
      const key = `${camInfo.timeCenter.toFixed(2)}|${camInfo.timeHalfW.toFixed(2)}|${width}`;
      if (key !== lastKey) {
        lastKey = key;
        setState(computeTicks(width));
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [view]);

  if (view !== "timeline") return null;

  return (
    <>
      <BandKeys />
      <div
        aria-hidden
        className="pointer-events-none fixed inset-x-0 z-20 select-none"
        style={{ bottom: "calc(var(--chrome-bottom) - 6px)" }}
      >
        <div className="relative mx-0 h-14">
        {/* baseline */}
        <div
          className="absolute inset-x-10 top-6"
          style={{ height: 1, background: "var(--line-strong)" }}
        />
        {state.ticks.map((t, i) => (
          <div key={i} className="absolute top-0" style={{ left: t.px, transform: "translateX(-50%)" }}>
            <div
              className="mx-auto"
              style={{
                width: 1,
                height: t.major ? 14 : 7,
                marginTop: t.major ? 12 : 19,
                background: t.major ? "var(--dim)" : "var(--faint)",
                opacity: t.major ? 0.7 : 0.4,
              }}
            />
            {t.label && (
              <div
                className={t.major ? "display" : "mono"}
                style={{
                  marginTop: 6,
                  fontSize: t.major ? 15 : 9.5,
                  letterSpacing: t.major ? "0.08em" : "0.12em",
                  color: t.major ? "var(--starlight)" : "var(--faint)",
                  textAlign: "center",
                  whiteSpace: "nowrap",
                  opacity: t.major ? 0.9 : 0.8,
                }}
              >
                {t.label}
              </div>
            )}
          </div>
        ))}
        {/* now marker */}
        {state.nowPx !== null && (
          <div className="absolute top-1" style={{ left: state.nowPx, transform: "translateX(-50%)" }}>
            <div
              style={{
                width: 1,
                height: 20,
                marginTop: 4,
                background: "var(--solar)",
                boxShadow: "0 0 8px rgba(242,182,90,0.8)",
                marginLeft: "auto",
                marginRight: "auto",
              }}
            />
            <div className="eyebrow mt-1.5 text-center" style={{ color: "var(--solar)", fontSize: 9 }}>
              now
            </div>
          </div>
        )}
        {/* span badge */}
        <div
          className="mono absolute -top-3 right-10"
          style={{ fontSize: 10, letterSpacing: "0.12em", color: "var(--faint)" }}
        >
          {state.span}
        </div>
      </div>
      </div>
    </>
  );
}

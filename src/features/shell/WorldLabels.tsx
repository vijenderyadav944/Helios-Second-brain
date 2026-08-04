"use client";

import { useEffect, useRef } from "react";
import { screenMarks, seedScreenMarks } from "@/features/universe/camInfo";
import { useHelios } from "@/lib/store";
import { getField } from "@/lib/field";

/**
 * World names, placed in the DOM over the canvas.
 *
 * A label is only worth showing if it can be read: nearest worlds are placed
 * first, and any label that would collide with one already placed steps down
 * to a bare tick. Crowding resolves itself as the camera moves.
 */

const LABEL_W = 128;
const LABEL_H = 30;

export function WorldLabels() {
  const containerRef = useRef<HTMLDivElement>(null);
  const field = getField();
  const view = useHelios((s) => s.view);
  const focusSpace = useHelios((s) => s.focusSpace);
  const hoverSpace = useHelios((s) => s.hoverSpace);

  seedScreenMarks(field.corpus.spaces, (id) => field.memberIds.get(id)?.length ?? 0);

  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const container = containerRef.current;
      if (container) {
        const st = useHelios.getState();
        const dimmed = st.recallPhase === "recalling" || st.recallPhase === "answered";
        const order = [...screenMarks]
          .map((m, i) => ({ m, i }))
          .sort((a, b) => {
            const aPri = a.m.id === st.hoveredSpaceId || a.m.id === st.focusedSpaceId ? -1 : 0;
            const bPri = b.m.id === st.hoveredSpaceId || b.m.id === st.focusedSpaceId ? -1 : 0;
            if (aPri !== bPri) return aPri - bPri;
            return a.m.dist - b.m.dist;
          });

        const placed: { x: number; y: number }[] = [];
        for (const { m, i } of order) {
          const el = container.children[i] as HTMLElement | undefined;
          if (!el) continue;
          const active = m.id === st.hoveredSpaceId || m.id === st.focusedSpaceId;
          const focusAmt = field.focus[field.idx(m.id)] ?? 1;

          let show = m.visible && !dimmed;
          if (show && !active) {
            for (const p of placed) {
              if (Math.abs(p.x - m.x) < LABEL_W && Math.abs(p.y - m.y) < LABEL_H) {
                show = false;
                break;
              }
            }
          }
          if (show) placed.push({ x: m.x, y: m.y });

          // fade with distance so the far rim doesn't shout
          const distFade = 1 - Math.min(1, Math.max(0, (m.dist - 42) / 46));
          const opacity = show ? (active ? 1 : 0.34 + distFade * 0.34) * focusAmt : 0;

          // a few pixels of air so a distant world's label never sits on its limb
          el.style.transform =
            `translate3d(${Math.round(m.x)}px, ${Math.round(m.y) - 10}px, 0) translate(-50%, -100%)`;
          el.style.opacity = String(opacity);
          el.style.pointerEvents = opacity > 0.25 ? "auto" : "none";
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [field]);

  if (view === "timeline") return null;

  return (
    <div ref={containerRef} className="pointer-events-none fixed inset-0 z-20 select-none">
      {screenMarks.map((m) => (
        <button
          key={m.id}
          className="absolute left-0 top-0 text-center"
          style={{ opacity: 0, transition: "opacity 0.28s ease", willChange: "transform, opacity" }}
          onClick={() => focusSpace(m.id)}
          onMouseEnter={() => hoverSpace(m.id)}
          onMouseLeave={() => hoverSpace(null)}
          aria-label={`Enter ${m.name} — ${m.count} memories`}
        >
          <span
            className="mono block whitespace-nowrap"
            style={{
              fontSize: 10.5,
              letterSpacing: "0.24em",
              textTransform: "uppercase",
              color: "var(--starlight)",
              textShadow: "0 1px 14px rgba(5,8,14,0.95)",
            }}
          >
            {m.name}
          </span>
          <span
            className="mono mt-[3px] block"
            style={{ fontSize: 9, letterSpacing: "0.14em", color: "var(--faint)" }}
          >
            {m.count}
          </span>
        </button>
      ))}
    </div>
  );
}

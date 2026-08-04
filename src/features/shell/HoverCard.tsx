"use client";

import { useEffect, useRef } from "react";
import { getField } from "@/lib/field";
import { useHelios } from "@/lib/store";
import { pointerState } from "@/features/universe/camInfo";
import { KIND_LABEL, timeAgo, tempColor } from "@/lib/format";

/** A small light that follows the cursor when it rests on a star. */

export function HoverCard() {
  const hoveredId = useHelios((s) => s.hoveredId);
  const ref = useRef<HTMLDivElement>(null);
  const field = getField();

  useEffect(() => {
    if (!hoveredId) return;
    let raf = 0;
    const tick = () => {
      const el = ref.current;
      if (el) {
        const x = Math.min(pointerState.px + 18, window.innerWidth - 300);
        const y = Math.min(pointerState.py + 14, window.innerHeight - 90);
        el.style.transform = `translate(${x}px, ${y}px)`;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [hoveredId]);

  if (!hoveredId) return null;

  const idx = field.indexOf.get(hoveredId);
  const node = idx !== undefined ? field.nodes[idx] : undefined;
  if (!node) return null;

  if (node.category === "person") {
    const person = field.corpus.people.find((p) => p.id === hoveredId);
    if (!person) return null;
    return (
      <div ref={ref} className="pointer-events-none fixed left-0 top-0 z-40" style={{ willChange: "transform" }}>
        <div className="glass px-3.5 py-2.5" style={{ maxWidth: 280, borderRadius: 8 }}>
          <div className="eyebrow" style={{ color: "var(--solar)" }}>Person</div>
          <div className="mt-1" style={{ fontSize: 13, color: "var(--starlight)" }}>{person.name}</div>
          <div className="mt-0.5" style={{ fontSize: 11.5, color: "var(--dim)" }}>{person.relation}</div>
        </div>
      </div>
    );
  }

  const m = node.memory;
  if (!m) return null;
  const t = field.temp[idx!] ?? 0.5;

  return (
    <div ref={ref} className="pointer-events-none fixed left-0 top-0 z-40" style={{ willChange: "transform" }}>
      <div className="glass px-3.5 py-2.5" style={{ maxWidth: 290, borderRadius: 8 }}>
        <div className="flex items-center gap-2">
          <span
            style={{ width: 6, height: 6, borderRadius: 99, background: tempColor(t), boxShadow: `0 0 8px ${tempColor(t)}` }}
          />
          <span className="eyebrow">{KIND_LABEL[m.kind]}</span>
          <span className="eyebrow" style={{ opacity: 0.7 }}>· {timeAgo(m.lastTouchedAt)}</span>
        </div>
        <div className="mt-1.5" style={{ fontSize: 13, lineHeight: 1.35, color: "var(--starlight)" }}>
          {m.title}
        </div>
      </div>
    </div>
  );
}

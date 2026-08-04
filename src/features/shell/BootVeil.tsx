"use client";

import { useEffect, useState } from "react";
import { useHelios } from "@/lib/store";

/** First light: a held breath before the sky appears. */

export function BootVeil() {
  const booted = useHelios((s) => s.booted);
  const [minTimeUp, setMinTimeUp] = useState(false);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setMinTimeUp(true), 1500);
    return () => clearTimeout(t);
  }, []);

  const fading = booted && minTimeUp;

  useEffect(() => {
    if (!fading) return;
    const t = setTimeout(() => setGone(true), 1200);
    return () => clearTimeout(t);
  }, [fading]);

  if (gone) return null;

  return (
    <div
      aria-hidden
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{
        background: "var(--void-deep)",
        opacity: fading ? 0 : 1,
        transition: "opacity 1.1s ease",
        pointerEvents: fading ? "none" : "auto",
      }}
    >
      <div className="text-center" style={{ animation: "rise-in 1.4s ease both" }}>
        <div
          className="display"
          style={{ fontSize: 34, letterSpacing: "0.42em", paddingLeft: "0.42em", color: "var(--starlight)" }}
        >
          HELIOS
        </div>
        <div className="eyebrow mt-3" style={{ color: "var(--solar)" }}>
          Memory
        </div>
        <div
          className="mono mt-10"
          style={{ fontSize: 10.5, letterSpacing: "0.18em", color: "var(--faint)" }}
        >
          RECALLING THE SKY
        </div>
        <div
          className="mx-auto mt-4 overflow-hidden rounded-full"
          style={{ width: 120, height: 2, background: "rgba(214,228,248,0.08)" }}
        >
          <div
            style={{
              height: "100%",
              width: "40%",
              background: "var(--solar)",
              opacity: 0.8,
              animation: "boot-sweep 1.4s ease-in-out infinite",
            }}
          />
        </div>
        <style>{`@keyframes boot-sweep { 0% { transform: translateX(-120%); } 100% { transform: translateX(320%); } }`}</style>
      </div>
    </div>
  );
}

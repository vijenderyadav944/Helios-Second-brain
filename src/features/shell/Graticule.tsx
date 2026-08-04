"use client";

import { useEffect, useRef } from "react";
import { camInfo } from "@/features/universe/camInfo";
import { useHelios } from "@/lib/store";

/**
 * The instrument frame: viewfinder corner marks, a live attitude readout,
 * and the temperature legend. Honest numbers — real camera azimuth,
 * elevation and range, updated every frame without React.
 */

export function Graticule() {
  const readout = useRef<HTMLDivElement>(null);
  const view = useHelios((s) => s.view);

  useEffect(() => {
    let raf = 0;
    const tick = () => {
      if (readout.current) {
        const az = ((camInfo.azimuth % 360) + 360) % 360;
        const el = camInfo.elevation;
        readout.current.textContent = `AZ ${az.toFixed(1).padStart(5, "0")}°   EL ${
          el >= 0 ? "+" : ""
        }${el.toFixed(1)}°   R ${camInfo.radius.toFixed(0)}`;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const corner = (pos: React.CSSProperties, borders: React.CSSProperties) => (
    <span
      aria-hidden
      style={{
        position: "fixed",
        width: 14,
        height: 14,
        opacity: 0.22,
        ...pos,
        ...borders,
      }}
    />
  );

  const inset = "calc(var(--edge) - 6px)";
  const textInset = "calc(var(--edge) + 6px)";

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-20 select-none">
      {corner({ left: inset, top: inset }, { borderLeft: "1px solid var(--dim)", borderTop: "1px solid var(--dim)" })}
      {corner({ right: inset, top: inset }, { borderRight: "1px solid var(--dim)", borderTop: "1px solid var(--dim)" })}
      {corner({ left: inset, bottom: inset }, { borderLeft: "1px solid var(--dim)", borderBottom: "1px solid var(--dim)" })}
      {corner({ right: inset, bottom: inset }, { borderRight: "1px solid var(--dim)", borderBottom: "1px solid var(--dim)" })}

      {/* attitude readout */}
      <div
        className="mono fixed"
        style={{
          left: textInset,
          bottom: textInset,
          fontSize: 10,
          letterSpacing: "0.11em",
          color: "var(--faint)",
          whiteSpace: "pre",
        }}
      >
        <div ref={readout}>AZ 000.0°   EL +0.0°   R 52</div>
        <div style={{ marginTop: 4, opacity: 0.7 }}>
          {view === "timeline" ? "DRAG TO TRAVEL · SCROLL TO ZOOM" : "DRAG TO ORBIT · SCROLL TO APPROACH"}
        </div>
      </div>

      {/* temperature legend */}
      <div
        className="fixed flex items-center gap-2.5"
        style={{ right: textInset, bottom: textInset }}
      >
        <span className="eyebrow" style={{ fontSize: 9 }}>
          two years cold
        </span>
        <span
          style={{
            width: 78,
            height: 3,
            borderRadius: 2,
            background:
              "linear-gradient(90deg, #46586F 0%, #8FA5BE 42%, #DCE6F4 62%, #FFC98F 100%)",
            opacity: 0.85,
          }}
        />
        <span className="eyebrow" style={{ fontSize: 9, color: "var(--solar)" }}>
          touched today
        </span>
      </div>
    </div>
  );
}

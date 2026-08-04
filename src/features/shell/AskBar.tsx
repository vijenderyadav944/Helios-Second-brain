"use client";

import { useHelios } from "@/lib/store";
import { IconSpark } from "./Icons";

export function AskBar() {
  const openAsk = useHelios((s) => s.openAsk);
  const askOpen = useHelios((s) => s.askOpen);

  if (askOpen) return null;

  return (
    <div
      className="pointer-events-none fixed inset-x-0 z-30 flex justify-center"
      style={{ bottom: "calc(var(--edge) + 8px)" }}
    >
      <button
        onClick={openAsk}
        className="glass pointer-events-auto group flex items-center gap-3 py-3 pl-4 pr-3 transition-all duration-300"
        style={{ width: "min(460px, calc(100vw - 320px))", borderRadius: 12 }}
        aria-label="Ask your memory — Ctrl+K"
      >
        <span
          className="transition-colors duration-300"
          style={{ color: "var(--solar)", opacity: 0.85 }}
        >
          <IconSpark size={15} />
        </span>
        <span
          className="flex-1 text-left transition-colors duration-300"
          style={{ fontSize: 13.5, color: "var(--faint)" }}
        >
          Ask your memory
        </span>
        <span
          className="mono rounded px-1.5 py-0.5"
          style={{
            fontSize: 10,
            color: "var(--faint)",
            border: "1px solid var(--line)",
          }}
        >
          Ctrl K
        </span>
      </button>
    </div>
  );
}

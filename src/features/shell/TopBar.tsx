"use client";

import { useHelios } from "@/lib/store";
import { useVault } from "@/lib/vaultStore";
import { getField } from "@/lib/field";
import { IconShield } from "./Icons";

const VIEW_NAME: Record<string, string> = {
  cosmos: "Cosmos",
  graph: "Graph",
  timeline: "Timeline",
  spaces: "Spaces",
  inbox: "Inbox",
  vault: "Vault",
};

export function TopBar() {
  const view = useHelios((s) => s.view);
  const focusedSpaceId = useHelios((s) => s.focusedSpaceId);
  const demo = useVault((s) => s.demo);
  const field = getField();
  const space = focusedSpaceId
    ? field.corpus.spaces.find((s) => s.id === focusedSpaceId)
    : null;
  const memCount = field.corpus.memories.length;

  return (
    <header
      className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-start justify-between"
      style={{ paddingLeft: "calc(var(--edge) + 6px)", paddingRight: "calc(var(--edge) + 6px)", paddingTop: "calc(var(--edge) - 2px)" }}
    >
      {/* wordmark + sector */}
      <div className="pointer-events-auto select-none">
        <div className="flex items-baseline gap-3">
          <span
            className="display"
            style={{ fontSize: 21, letterSpacing: "0.34em", color: "var(--starlight)" }}
          >
            HELIOS
          </span>
          <span className="eyebrow" style={{ color: "var(--solar)", opacity: 0.9 }}>
            Memory
          </span>
        </div>
        <div className="mt-1.5 flex items-center gap-2.5">
          <span className="eyebrow" style={{ color: "var(--faint)" }}>
            {space ? `${VIEW_NAME[view]} · ${space.name}` : VIEW_NAME[view]}
          </span>
          {demo && (
            <span
              className="eyebrow rounded-full px-1.5 py-[1px]"
              style={{ fontSize: 8.5, color: "var(--faint)", border: "1px solid var(--line)" }}
              title="A sample corpus. Connect a vault to see your own notes."
            >
              Demo sky
            </span>
          )}
        </div>
      </div>

      {/* status cluster */}
      <div className="pointer-events-auto flex items-center gap-5 pt-1 select-none">
        <div className="text-right">
          <div className="mono" style={{ fontSize: 12, color: "var(--dim)" }}>
            {memCount.toLocaleString()} memories
          </div>
          <div className="eyebrow mt-0.5" style={{ color: "var(--faint)" }}>
            {field.corpus.spaces.length} spaces · {field.corpus.people.length} people
          </div>
        </div>
        <div
          className="flex items-center gap-2 rounded-full px-3 py-1.5"
          style={{
            border: "1px solid var(--line)",
            background: "rgba(9,14,23,0.4)",
          }}
          title="All memory is stored and embedded on this machine. Tier 0 — nothing leaves."
        >
          <span style={{ color: "var(--solar)" }}>
            <IconShield size={13} />
          </span>
          <span className="eyebrow" style={{ color: "var(--dim)", fontSize: 10 }}>
            Local · Tier 0
          </span>
          <span
            style={{
              width: 5,
              height: 5,
              borderRadius: 99,
              background: "var(--solar)",
              animation: "pulse-dot 3.2s ease-in-out infinite",
            }}
          />
        </div>
      </div>
    </header>
  );
}

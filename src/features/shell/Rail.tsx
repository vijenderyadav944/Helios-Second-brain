"use client";

import type { ReactNode } from "react";
import { useHelios } from "@/lib/store";
import type { ViewId } from "@/lib/types";
import { IconCosmos, IconGraph, IconInbox, IconSpaces, IconTimeline, IconVault } from "./Icons";

const ITEMS: { id: ViewId; label: string; key: string; icon: ReactNode }[] = [
  { id: "cosmos", label: "Cosmos", key: "1", icon: <IconCosmos /> },
  { id: "graph", label: "Graph", key: "2", icon: <IconGraph /> },
  { id: "timeline", label: "Timeline", key: "3", icon: <IconTimeline /> },
  { id: "spaces", label: "Spaces", key: "4", icon: <IconSpaces /> },
  { id: "inbox", label: "Inbox", key: "5", icon: <IconInbox /> },
  { id: "vault", label: "Vault", key: "6", icon: <IconVault /> },
];

export function Rail() {
  const view = useHelios((s) => s.view);
  const setView = useHelios((s) => s.setView);

  return (
    <nav
      aria-label="Views"
      className="fixed top-1/2 z-30 -translate-y-1/2"
      style={{ left: "calc(var(--edge) - 4px)" }}
    >
      <div className="flex flex-col gap-1">
        {ITEMS.map((item) => {
          const active = view === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setView(item.id)}
              aria-label={`${item.label} — press ${item.key}`}
              aria-current={active ? "page" : undefined}
              className="group relative flex h-10 w-10 items-center justify-center rounded-lg transition-colors duration-200"
              style={{
                color: active ? "var(--starlight)" : "var(--faint)",
                background: active ? "rgba(214,228,248,0.06)" : "transparent",
              }}
            >
              {/* active tick */}
              <span
                aria-hidden
                className="absolute left-[-8px] top-1/2 -translate-y-1/2 rounded-full transition-all duration-300"
                style={{
                  width: 2,
                  height: active ? 16 : 0,
                  background: "var(--solar)",
                  opacity: active ? 1 : 0,
                }}
              />
              <span className="transition-transform duration-200 group-hover:scale-110">
                {item.icon}
              </span>
              {/* label chip on hover */}
              <span
                aria-hidden
                className="pointer-events-none absolute left-12 top-1/2 -translate-y-1/2 whitespace-nowrap rounded-md px-2.5 py-1.5 opacity-0 transition-all duration-200 group-hover:opacity-100 group-focus-visible:opacity-100"
                style={{
                  background: "var(--glass-high)",
                  border: "1px solid var(--line)",
                  backdropFilter: "blur(18px)",
                  transform: "translateY(-50%)",
                }}
              >
                <span style={{ fontSize: 12, color: "var(--starlight)" }}>{item.label}</span>
                <span
                  className="mono ml-2"
                  style={{ fontSize: 10, color: "var(--faint)" }}
                >
                  {item.key}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

"use client";

import { getField } from "@/lib/field";
import { useHelios } from "@/lib/store";
import { useVault } from "@/lib/vaultStore";
import { KIND_LABEL, timeAgo } from "@/lib/format";
import { IconInbox } from "@/features/shell/Icons";

/** The inbox — what recently arrived, and the invitation to drop more. */

const WEEK = 7 * 86_400_000;

export function InboxPanel() {
  const view = useHelios((s) => s.view);
  const select = useHelios((s) => s.select);
  const setView = useHelios((s) => s.setView);
  const connected = useVault((s) => s.status?.connected ?? false);
  const field = getField();

  if (view !== "inbox") return null;

  const fresh = field.corpus.memories
    .filter((m) => m.fresh || m.createdAt > field.now - WEEK)
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, 12);

  return (
    <aside className="glass panel panel-left z-30" aria-label="Inbox">
      <header className="p-5 pb-4">
        <div className="eyebrow" style={{ color: "var(--solar)" }}>
          Inbox
        </div>
        <h2 className="display mt-1.5" style={{ fontSize: 24, color: "var(--starlight)" }}>
          New light
        </h2>
        <p className="mt-1.5" style={{ fontSize: 12.5, lineHeight: 1.55, color: "var(--dim)" }}>
          Anything you drop onto the sky is read, linked and placed — nothing to file,
          nothing to name.
        </p>
      </header>

      <div
        className="mx-5 flex items-center gap-3 rounded-xl px-4 py-4"
        style={{ border: "1px dashed rgba(242,182,90,0.35)", background: "rgba(242,182,90,0.03)" }}
      >
        <span style={{ color: "var(--solar)" }}>
          <IconInbox size={18} />
        </span>
        <div className="min-w-0">
          <div style={{ fontSize: 12.5, color: "var(--starlight)" }}>Drag anything here</div>
          <div className="mono mt-0.5" style={{ fontSize: 10, color: "var(--faint)" }}>
            PDF · image · audio · code · note
          </div>
        </div>
      </div>

      {!connected && (
        <button
          onClick={() => setView("vault")}
          className="mx-5 mt-2.5 rounded-lg px-3 py-2.5 text-left"
          style={{ border: "1px solid var(--line)" }}
        >
          <span style={{ fontSize: 11.5, lineHeight: 1.5, color: "var(--faint)" }}>
            Without a vault, what you drop lasts only this session.{" "}
            <span style={{ color: "var(--solar)" }}>Connect one →</span>
          </span>
        </button>
      )}

      <div className="panel-scroll px-5 py-4">
        <div className="eyebrow mb-2.5">Arrived this week</div>
        <div className="flex flex-col gap-0.5">
          {fresh.length === 0 && (
            <div style={{ fontSize: 12.5, color: "var(--faint)" }}>
              Quiet for now. The sky is listening.
            </div>
          )}
          {fresh.map((m) => (
            <button
              key={m.id}
              onClick={() => select(m.id)}
              className="flex items-center gap-2.5 rounded-md px-2 py-2 text-left transition-colors hover:bg-white/[0.04]"
            >
              <span className="eyebrow shrink-0" style={{ fontSize: 8.5, width: 66 }}>
                {KIND_LABEL[m.kind]}
              </span>
              <span className="min-w-0 flex-1 truncate" style={{ fontSize: 12.5, color: "var(--dim)" }}>
                {m.title}
              </span>
              <span className="eyebrow shrink-0" style={{ fontSize: 8.5, opacity: 0.6 }}>
                {timeAgo(m.createdAt)}
              </span>
            </button>
          ))}
        </div>
      </div>
    </aside>
  );
}

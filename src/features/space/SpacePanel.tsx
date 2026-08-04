"use client";

import { getField } from "@/lib/field";
import { useHelios } from "@/lib/store";
import { shortDate, timeAgo, tempColor } from "@/lib/format";
import { IconBack } from "@/features/shell/Icons";

/**
 * A world's ledger — shown while standing inside a project space.
 * The memories themselves orbit the planet; this panel is the index.
 */

export function SpacePanel() {
  const view = useHelios((s) => s.view);
  const focusedSpaceId = useHelios((s) => s.focusedSpaceId);
  const focusSpace = useHelios((s) => s.focusSpace);
  const setView = useHelios((s) => s.setView);
  const select = useHelios((s) => s.select);
  const field = getField();

  if (view !== "spaces" || !focusedSpaceId) return null;
  const space = field.corpus.spaces.find((s) => s.id === focusedSpaceId);
  if (!space) return null;

  const memberIds = field.memberIds.get(space.id) ?? [];
  const members = memberIds
    .map((id) => field.corpus.memories.find((m) => m.id === id))
    .filter((m): m is NonNullable<typeof m> => !!m);
  const recent = [...members].sort((a, b) => b.lastTouchedAt - a.lastTouchedAt).slice(0, 9);
  const people = field.corpus.people.filter((p) => p.spaceIds.includes(space.id));
  const oldest = members.length ? Math.min(...members.map((m) => m.createdAt)) : Date.now();
  const threads = field.corpus.links.filter((l) => {
    const ma = field.corpus.memories.find((m) => m.id === l.a);
    return ma?.spaceId === space.id;
  }).length;

  return (
    <aside
      key={space.id}
      className="glass panel panel-left z-30"
      aria-label={`World — ${space.name}`}
    >
      <header className="p-5 pb-4">
        <button
          onClick={() => setView("cosmos")}
          className="mb-4 flex items-center gap-1.5 rounded-md py-0.5 pr-2"
          style={{ fontSize: 11, color: "var(--faint)" }}
        >
          <IconBack size={12} />
          <span className="eyebrow" style={{ fontSize: 9.5 }}>Cosmos</span>
        </button>
        <div className="eyebrow" style={{ color: "var(--solar)" }}>
          World · {space.status}
        </div>
        <h2 className="display mt-1.5" style={{ fontSize: 26, color: "var(--starlight)" }}>
          {space.name}
        </h2>
        <p className="mt-1" style={{ fontSize: 12.5, color: "var(--dim)" }}>
          {space.line}
        </p>
        <div className="mono mt-3 flex gap-4" style={{ fontSize: 10.5, color: "var(--faint)" }}>
          <span>{members.length} memories</span>
          <span>{threads} threads</span>
          <span>since {shortDate(oldest)}</span>
        </div>
      </header>

      <div className="panel-scroll border-t px-5 py-4" style={{ borderColor: "var(--line)" }}>
        <div className="eyebrow mb-2.5">Recently touched</div>
        <div className="flex flex-col gap-0.5">
          {recent.map((m) => {
            const idx = field.indexOf.get(m.id);
            const t = idx !== undefined ? field.temp[idx] ?? 0.5 : 0.5;
            return (
              <button
                key={m.id}
                onClick={() => select(m.id)}
                className="flex items-center gap-2.5 rounded-md px-2 py-2 text-left transition-colors hover:bg-white/[0.04]"
              >
                <span style={{ width: 5, height: 5, borderRadius: 99, background: tempColor(t), flexShrink: 0 }} />
                <span className="min-w-0 flex-1 truncate" style={{ fontSize: 12.5, color: "var(--dim)" }}>
                  {m.title}
                </span>
                <span className="eyebrow shrink-0" style={{ fontSize: 8.5, opacity: 0.6 }}>
                  {timeAgo(m.lastTouchedAt)}
                </span>
              </button>
            );
          })}
        </div>

        {people.length > 0 && (
          <>
            <div className="eyebrow mb-2 mt-5">People here</div>
            <div className="flex flex-wrap gap-1.5">
              {people.map((p) => (
                <button
                  key={p.id}
                  onClick={() => select(p.id)}
                  className="rounded-full px-2.5 py-1"
                  style={{ fontSize: 11.5, color: "var(--dim)", border: "1px solid var(--line)" }}
                >
                  {p.name}
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      <footer className="border-t p-4" style={{ borderColor: "var(--line)" }}>
        <div className="eyebrow mb-2.5">Other worlds</div>
        <div className="flex flex-wrap gap-1.5">
          {field.corpus.spaces
            .filter((s) => s.id !== space.id)
            .map((s) => (
              <button
                key={s.id}
                onClick={() => focusSpace(s.id)}
                className="rounded-md px-2 py-1 transition-colors hover:bg-white/[0.05]"
                style={{ fontSize: 11, color: "var(--faint)", border: "1px solid var(--line)" }}
              >
                {s.name}
              </button>
            ))}
        </div>
      </footer>
    </aside>
  );
}

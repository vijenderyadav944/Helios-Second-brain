"use client";

import { getField } from "@/lib/field";
import { useHelios } from "@/lib/store";
import { KIND_LABEL, SOURCE_LABEL, shortDate, timeAgo, tempColor } from "@/lib/format";
import { IconClose, IconGraph, IconSpaces } from "@/features/shell/Icons";

/**
 * The dossier — a memory brought close.
 * Slides in from the right edge when a star is selected.
 */

export function Inspector() {
  const selectedId = useHelios((s) => s.selectedId);
  const select = useHelios((s) => s.select);
  const focusSpace = useHelios((s) => s.focusSpace);
  const setView = useHelios((s) => s.setView);
  const field = getField();

  if (!selectedId) return null;
  const idx = field.indexOf.get(selectedId);
  const node = idx !== undefined ? field.nodes[idx] : undefined;
  if (!node) return null;

  /* ————— person dossier ————— */
  if (node.category === "person") {
    const person = field.corpus.people.find((p) => p.id === selectedId);
    if (!person) return null;
    const related = field.corpus.memories
      .filter((m) => m.personIds.includes(person.id))
      .sort((a, b) => b.weight - a.weight)
      .slice(0, 6);
    return (
      <aside
        key={selectedId}
        className="glass panel panel-right z-40"
        aria-label={`Dossier — ${person.name}`}
      >
        <header className="flex items-start justify-between p-5 pb-0">
          <div>
            <div className="eyebrow" style={{ color: "var(--solar)" }}>Person</div>
            <h2 className="display mt-2" style={{ fontSize: 22, color: "var(--starlight)" }}>
              {person.name}
            </h2>
            <div className="mt-1" style={{ fontSize: 12.5, color: "var(--dim)" }}>
              {person.relation}
            </div>
          </div>
          <CloseButton onClick={() => select(null)} />
        </header>
        <div className="panel-scroll mt-4 border-t px-5 pt-4" style={{ borderColor: "var(--line)" }}>
          <div className="eyebrow mb-2.5">Shared memories</div>
          <MemoryList
            items={related.map((m) => m.id)}
            onPick={(id) => select(id)}
          />
        </div>
      </aside>
    );
  }

  /* ————— memory dossier ————— */
  const m = node.memory;
  if (!m) return null;
  const t = field.temp[idx!] ?? 0.5;
  const space = m.spaceId ? field.corpus.spaces.find((s) => s.id === m.spaceId) : null;
  const people = m.personIds
    .map((pid) => field.corpus.people.find((p) => p.id === pid))
    .filter((p): p is NonNullable<typeof p> => !!p);
  const linked = field.corpus.links
    .filter((l) => l.a === m.id || l.b === m.id)
    .map((l) => (l.a === m.id ? l.b : l.a))
    .filter((id, i, arr) => arr.indexOf(id) === i)
    .map((id) => field.corpus.memories.find((x) => x.id === id))
    .filter((x): x is NonNullable<typeof x> => !!x)
    .sort((a, b) => b.weight - a.weight)
    .slice(0, 5);

  return (
    <aside
      key={selectedId}
      className="glass panel panel-right z-40"
      aria-label={`Dossier — ${m.title}`}
    >
      <header className="flex items-start justify-between gap-3 p-5 pb-0">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="eyebrow" style={{ color: "var(--solar)" }}>
              {KIND_LABEL[m.kind]}
            </span>
            <span className="eyebrow" style={{ opacity: 0.65 }}>
              · {SOURCE_LABEL[m.source] ?? m.source}
            </span>
            {m.fresh && (
              <span
                className="eyebrow rounded-full px-1.5 py-0.5"
                style={{ color: "var(--solar)", border: "1px solid rgba(242,182,90,0.4)", fontSize: 9 }}
              >
                New
              </span>
            )}
          </div>
          <h2
            className="display mt-2"
            style={{ fontSize: 20, lineHeight: 1.28, color: "var(--starlight)", overflowWrap: "break-word" }}
          >
            {m.title}
          </h2>
          <div className="mt-2.5 flex items-center gap-2">
            <span
              style={{
                width: 7,
                height: 7,
                borderRadius: 99,
                background: tempColor(t),
                boxShadow: `0 0 10px ${tempColor(t)}`,
              }}
            />
            <span className="mono" style={{ fontSize: 11, color: "var(--dim)" }}>
              touched {timeAgo(m.lastTouchedAt)}
            </span>
            <span className="mono" style={{ fontSize: 11, color: "var(--faint)" }}>
              · {shortDate(m.createdAt)}
            </span>
          </div>
        </div>
        <CloseButton onClick={() => select(null)} />
      </header>

      <div className="panel-scroll mt-4 border-t px-5 py-4" style={{ borderColor: "var(--line)" }}>
        <p style={{ fontSize: 13.5, lineHeight: 1.6, color: "var(--dim)" }}>{m.excerpt}</p>

        {m.tags.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {m.tags.map((tag) => (
              <span
                key={tag}
                className="mono rounded px-2 py-1"
                style={{ fontSize: 10, color: "var(--faint)", border: "1px solid var(--line)" }}
              >
                {tag}
              </span>
            ))}
          </div>
        )}

        {space && (
          <section className="mt-5">
            <div className="eyebrow mb-2">World</div>
            <button
              onClick={() => focusSpace(space.id)}
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left transition-colors"
              style={{ border: "1px solid var(--line)", background: "rgba(214,228,248,0.03)" }}
            >
              <span style={{ color: "var(--solar)" }}>
                <IconSpaces size={14} />
              </span>
              <span style={{ fontSize: 12.5, color: "var(--starlight)" }}>{space.name}</span>
              <span className="eyebrow ml-auto" style={{ fontSize: 9 }}>
                enter →
              </span>
            </button>
          </section>
        )}

        {people.length > 0 && (
          <section className="mt-5">
            <div className="eyebrow mb-2">People</div>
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
          </section>
        )}

        {linked.length > 0 && (
          <section className="mt-5">
            <div className="eyebrow mb-2.5">Constellation</div>
            <MemoryList items={linked.map((l) => l.id)} onPick={(id) => select(id)} />
          </section>
        )}
      </div>

      <footer className="flex gap-2 border-t p-4" style={{ borderColor: "var(--line)" }}>
        <button
          onClick={() => setView("graph")}
          className="flex flex-1 items-center justify-center gap-2 rounded-lg py-2.5 transition-colors"
          style={{ border: "1px solid var(--line)", fontSize: 12, color: "var(--dim)" }}
        >
          <IconGraph size={13} />
          Reveal in graph
        </button>
        {space && (
          <button
            onClick={() => focusSpace(space.id)}
            className="flex flex-1 items-center justify-center gap-2 rounded-lg py-2.5 transition-colors"
            style={{
              border: "1px solid rgba(242,182,90,0.35)",
              fontSize: 12,
              color: "var(--solar)",
              background: "rgba(242,182,90,0.06)",
            }}
          >
            <IconSpaces size={13} />
            Enter world
          </button>
        )}
      </footer>
    </aside>
  );
}

function CloseButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      aria-label="Close dossier — Esc"
      className="rounded-md p-1.5 transition-colors"
      style={{ color: "var(--faint)" }}
      onMouseEnter={(e) => (e.currentTarget.style.color = "var(--starlight)")}
      onMouseLeave={(e) => (e.currentTarget.style.color = "var(--faint)")}
    >
      <IconClose size={15} />
    </button>
  );
}

function MemoryList({ items, onPick }: { items: string[]; onPick: (id: string) => void }) {
  const field = getField();
  return (
    <div className="flex flex-col gap-1">
      {items.map((id) => {
        const m = field.corpus.memories.find((x) => x.id === id);
        if (!m) return null;
        const idx = field.indexOf.get(id);
        const t = idx !== undefined ? field.temp[idx] ?? 0.5 : 0.5;
        return (
          <button
            key={id}
            onClick={() => onPick(id)}
            className="group flex items-center gap-2.5 rounded-md px-2 py-2 text-left transition-colors hover:bg-white/[0.04]"
          >
            <span
              className="shrink-0"
              style={{ width: 5, height: 5, borderRadius: 99, background: tempColor(t) }}
            />
            <span
              className="min-w-0 flex-1 truncate"
              style={{ fontSize: 12.5, color: "var(--dim)" }}
            >
              {m.title}
            </span>
            <span className="eyebrow shrink-0" style={{ fontSize: 9, opacity: 0.6 }}>
              {timeAgo(m.createdAt)}
            </span>
          </button>
        );
      })}
    </div>
  );
}

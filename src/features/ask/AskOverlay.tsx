"use client";

import { useEffect, useRef, useState } from "react";
import { useHelios } from "@/lib/store";
import { getField } from "@/lib/field";
import { camInfo } from "@/features/universe/camInfo";
import { tempColor } from "@/lib/format";
import { IconSpark } from "@/features/shell/Icons";

/**
 * Recall — the signature moment.
 * There is no results list. The sky itself answers: everything irrelevant
 * dims, and the memories that matter glide forward into a constellation.
 */

const SUGGESTIONS = [
  "What was that Salesforce validation rule?",
  "Show everything related to ANPR",
  "What was I researching last December?",
  "What architecture did I decide for Helios?",
];

export function AskOverlay() {
  const askOpen = useHelios((s) => s.askOpen);
  const phase = useHelios((s) => s.recallPhase);
  const query = useHelios((s) => s.query);
  const answer = useHelios((s) => s.answer);
  const matches = useHelios((s) => s.matches);
  const ask = useHelios((s) => s.ask);
  const closeAsk = useHelios((s) => s.closeAsk);
  const select = useHelios((s) => s.select);
  const [draft, setDraft] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const field = getField();

  useEffect(() => {
    if (askOpen) {
      setDraft("");
      const t = setTimeout(() => inputRef.current?.focus(), 60);
      return () => clearTimeout(t);
    }
  }, [askOpen]);

  if (!askOpen) return null;

  const submit = (q: string) => {
    const trimmed = q.trim();
    if (!trimmed) return;
    ask(trimmed, { pos: [...camInfo.pos], dir: [...camInfo.dir] });
  };

  const answered = phase === "answered";
  const recalling = phase === "recalling";

  return (
    <div className="fixed inset-0 z-[35]" role="dialog" aria-modal="true" aria-label="Ask your memory">
      {/* veil — the sky stays visible through it */}
      <div
        onClick={closeAsk}
        className="absolute inset-0"
        style={{
          background:
            answered || recalling
              ? "radial-gradient(ellipse at center, rgba(5,8,14,0.0) 30%, rgba(5,8,14,0.5) 100%)"
              : "rgba(5,8,14,0.5)",
          animation: "veil-in 0.35s ease both",
        }}
      />

      {/* ————— asking: the question takes the centre of the sky ————— */}
      {phase === "asking" && (
        <div className="pointer-events-none absolute inset-x-0 flex justify-center" style={{ top: "18vh" }}>
          <div className="pointer-events-auto w-[620px] max-w-[calc(100vw-2*var(--edge)-24px)]">
            <div
              className="eyebrow mb-3 text-center"
              style={{ color: "var(--solar)", animation: "rise-in 0.4s ease both" }}
            >
              Recall
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submit(draft);
              }}
            >
              <div
                className="glass flex items-center gap-3.5 px-5"
                style={{
                  borderRadius: 14,
                  borderColor: "rgba(242,182,90,0.22)",
                  animation: "rise-in 0.4s ease both",
                }}
              >
                <span style={{ color: "var(--solar)" }}>
                  <IconSpark size={17} />
                </span>
                <input
                  ref={inputRef}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Ask across everything you've ever kept…"
                  className="ask-input flex-1 bg-transparent py-4 outline-none"
                  style={{ fontSize: 15.5, color: "var(--starlight)", caretColor: "var(--solar)" }}
                  aria-label="Ask your memory"
                />
              </div>
            </form>
            <div
              className="mt-4 flex flex-wrap justify-center gap-2"
              style={{ animation: "rise-in 0.5s 0.08s ease both" }}
            >
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => submit(s)}
                  className="rounded-full px-3.5 py-2 transition-colors"
                  style={{
                    fontSize: 12,
                    color: "var(--dim)",
                    border: "1px solid var(--line)",
                    background: "rgba(9,14,23,0.6)",
                  }}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ————— asked: the question steps aside, above the constellation ————— */}
      {(recalling || answered) && (
        <div
          className="absolute inset-x-0 flex justify-center"
          style={{ top: "var(--chrome-top)", animation: "rise-in 0.5s ease both" }}
        >
          <div
            className="glass pointer-events-auto flex max-w-[min(560px,calc(100vw-2*var(--edge)-24px))] items-center gap-3 py-2.5 pl-4 pr-3"
            style={{ borderRadius: 999, borderColor: "rgba(242,182,90,0.22)" }}
          >
            <span style={{ color: "var(--solar)", flexShrink: 0 }}>
              <IconSpark size={14} />
            </span>
            <span className="truncate" style={{ fontSize: 13, color: "var(--starlight)" }}>
              {query}
            </span>
            {recalling ? (
              <span
                className="mono shrink-0"
                style={{ fontSize: 9.5, color: "var(--solar)", letterSpacing: "0.16em" }}
              >
                RECALLING
              </span>
            ) : (
              <button
                type="button"
                onClick={closeAsk}
                className="mono shrink-0 rounded px-2 py-0.5"
                style={{ fontSize: 9.5, color: "var(--faint)", border: "1px solid var(--line)" }}
              >
                ESC RELEASES
              </button>
            )}
          </div>
        </div>
      )}

      {/* ————— the answer — an observation note, out of the constellation's way ————— */}
      {answered && answer && (
        <div
          className="glass absolute overflow-y-auto p-5"
          style={{
            left: "var(--edge)",
            bottom: "var(--chrome-bottom)",
            width: "min(380px, calc(100vw - 2 * var(--edge)))",
            maxHeight: "calc(100vh - var(--chrome-top) - var(--chrome-bottom) - 46px)",
            borderRadius: 12,
            animation: "rise-in 0.6s 0.15s cubic-bezier(0.2,0.8,0.2,1) both",
          }}
        >
          <div className="eyebrow" style={{ color: "var(--solar)" }}>
            {matches.length > 0 ? `${matches.length} memories surfaced` : "Recall"}
          </div>
          <h3 className="display mt-2" style={{ fontSize: 20, lineHeight: 1.25, color: "var(--starlight)" }}>
            {answer.headline}
          </h3>
          <p className="mt-2" style={{ fontSize: 12.5, lineHeight: 1.6, color: "var(--dim)" }}>
            {answer.body}
          </p>
          {answer.citations.length > 0 && (
            <div className="mt-3.5 flex flex-col gap-0.5 border-t pt-2.5" style={{ borderColor: "var(--line)" }}>
              {answer.citations.map((c) => {
                const m = field.corpus.memories.find((x) => x.id === c.nodeId);
                if (!m) return null;
                const idx = field.indexOf.get(c.nodeId);
                const t = idx !== undefined ? field.temp[idx] ?? 0.5 : 0.5;
                return (
                  <button
                    key={c.nodeId}
                    onClick={() => select(c.nodeId)}
                    className="flex items-center gap-2.5 rounded-md px-2 py-1.5 text-left transition-colors hover:bg-white/[0.04]"
                  >
                    <span
                      className="shrink-0"
                      style={{ width: 5, height: 5, borderRadius: 99, background: tempColor(t), boxShadow: `0 0 6px ${tempColor(t)}` }}
                    />
                    <span className="min-w-0 flex-1 truncate" style={{ fontSize: 12, color: "var(--dim)" }}>
                      {m.title}
                    </span>
                    <span className="eyebrow shrink-0" style={{ fontSize: 8.5, opacity: 0.7 }}>
                      {c.reason}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

"use client";

import { useEffect } from "react";
import { useHelios } from "@/lib/store";
import { useVault } from "@/lib/vaultStore";

/**
 * Drop anything onto the sky and it becomes memory.
 * The veil invites; the card reports the stages that actually ran.
 */

export function ImportVeil() {
  const dragDepth = useHelios((s) => s.dragDepth);
  const dragEnter = useHelios((s) => s.dragEnter);
  const dragLeave = useHelios((s) => s.dragLeave);
  const dropFiles = useHelios((s) => s.dropFiles);
  const connected = useVault((s) => s.status?.connected ?? false);

  useEffect(() => {
    const onDragEnter = (e: DragEvent) => {
      if (e.dataTransfer?.types.includes("Files")) {
        e.preventDefault();
        dragEnter();
      }
    };
    const onDragOver = (e: DragEvent) => {
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = "copy";
    };
    const onDragLeave = (e: DragEvent) => {
      e.preventDefault();
      dragLeave();
    };
    const onDrop = (e: DragEvent) => {
      e.preventDefault();
      const files = Array.from(e.dataTransfer?.files ?? []);
      if (files.length) dropFiles(files);
      else dragLeave();
    };
    window.addEventListener("dragenter", onDragEnter);
    window.addEventListener("dragover", onDragOver);
    window.addEventListener("dragleave", onDragLeave);
    window.addEventListener("drop", onDrop);
    return () => {
      window.removeEventListener("dragenter", onDragEnter);
      window.removeEventListener("dragover", onDragOver);
      window.removeEventListener("dragleave", onDragLeave);
      window.removeEventListener("drop", onDrop);
    };
  }, [dragEnter, dragLeave, dropFiles]);

  return (
    <>
      {dragDepth > 0 && (
        <div
          className="pointer-events-none fixed inset-0 z-[45] flex items-center justify-center"
          style={{ background: "rgba(5,8,14,0.72)", animation: "veil-in 0.2s ease both" }}
        >
          <div
            className="absolute rounded-2xl"
            style={{ inset: "var(--edge)", border: "1px dashed rgba(242,182,90,0.4)" }}
          />
          <div className="px-8 text-center">
            <div
              className="display"
              style={{ fontSize: 30, letterSpacing: "0.1em", color: "var(--starlight)" }}
            >
              Release to remember
            </div>
            <div
              className="mono mt-3"
              style={{ fontSize: 10.5, letterSpacing: "0.16em", color: "var(--faint)" }}
            >
              {connected ? "WRITTEN TO YOUR VAULT AS MARKDOWN" : "KEPT FOR THIS SESSION ONLY"}
            </div>
          </div>
        </div>
      )}
      <PipelineCards />
    </>
  );
}

function PipelineCards() {
  const imports = useHelios((s) => s.imports);
  if (imports.length === 0) return null;

  return (
    <div
      className="fixed z-40 flex w-[290px] flex-col gap-2"
      style={{ right: "var(--edge)", bottom: "calc(var(--chrome-bottom) + 6px)" }}
    >
      {imports.map((item) => (
        <div
          key={item.id}
          className="glass p-4"
          style={{ borderRadius: 10, animation: "rise-in 0.35s ease both" }}
        >
          <div className="eyebrow" style={{ color: item.failed ? "#F0A57E" : "var(--solar)" }}>
            {item.failed ? "Could not read" : item.done ? "Remembered" : "Becoming memory"}
          </div>
          <div className="mt-1.5 truncate" style={{ fontSize: 13, color: "var(--starlight)" }}>
            {item.name}
          </div>
          {item.failed ? (
            <div className="mt-2" style={{ fontSize: 11.5, lineHeight: 1.5, color: "var(--dim)" }}>
              {item.failed}
            </div>
          ) : (
            <div className="mt-3 flex flex-col gap-1.5">
              {item.stages.map((stage, si) => {
                const done = item.stage > si;
                const now = item.stage === si;
                return (
                  <div key={stage} className="flex items-center gap-2.5">
                    <span
                      style={{
                        width: 5,
                        height: 5,
                        borderRadius: 99,
                        background: done
                          ? "var(--solar)"
                          : now
                            ? "var(--starlight)"
                            : "var(--line-strong)",
                        boxShadow: now ? "0 0 8px rgba(230,237,247,0.9)" : undefined,
                        animation: now ? "pulse-dot 1s ease-in-out infinite" : undefined,
                      }}
                    />
                    <span
                      className="mono"
                      style={{
                        fontSize: 10.5,
                        letterSpacing: "0.08em",
                        color: done ? "var(--dim)" : now ? "var(--starlight)" : "var(--faint)",
                      }}
                    >
                      {stage}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

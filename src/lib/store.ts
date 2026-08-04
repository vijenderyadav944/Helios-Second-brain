"use client";

import { create } from "zustand";
import type { RecallAnswer, ViewId } from "./types";
import { getField } from "./field";
import { runRecall } from "./recall";
import { useVault } from "./vaultStore";
import { ingest } from "@/features/import/ingest";
import { camInfo } from "@/features/universe/camInfo";

export type RecallPhase = "idle" | "asking" | "recalling" | "answered";

export interface ImportItem {
  id: string;
  name: string;
  /** index into `stages` */
  stage: number;
  stages: string[];
  done: boolean;
  failed?: string;
  startedAt: number;
}

interface HeliosState {
  booted: boolean;
  view: ViewId;
  focusedSpaceId: string | null;
  selectedId: string | null;
  hoveredId: string | null;
  hoveredSpaceId: string | null;

  askOpen: boolean;
  recallPhase: RecallPhase;
  query: string;
  matches: string[];
  answer: RecallAnswer | null;

  dragDepth: number;
  imports: ImportItem[];

  setBooted: () => void;
  setView: (v: ViewId) => void;
  focusSpace: (id: string | null) => void;
  select: (id: string | null) => void;
  hover: (id: string | null) => void;
  hoverSpace: (id: string | null) => void;

  openAsk: () => void;
  closeAsk: () => void;
  ask: (q: string, cam: { pos: [number, number, number]; dir: [number, number, number] }) => void;
  releaseRecall: () => void;

  dragEnter: () => void;
  dragLeave: () => void;
  dropFiles: (files: File[]) => void;
  clearImport: (id: string) => void;
}

export const useHelios = create<HeliosState>((set, get) => ({
  booted: false,
  view: "cosmos",
  focusedSpaceId: null,
  selectedId: null,
  hoveredId: null,
  hoveredSpaceId: null,

  askOpen: false,
  recallPhase: "idle",
  query: "",
  matches: [],
  answer: null,

  dragDepth: 0,
  imports: [],

  setBooted: () => set({ booted: true }),

  setView: (v) => {
    const field = getField();
    const { recallPhase } = get();
    if (recallPhase !== "idle") get().releaseRecall();
    field.clearOverride();
    field.setFocusAll(1);
    if (v !== "spaces") set({ focusedSpaceId: null });
    if (v === "spaces" && !get().focusedSpaceId && field.corpus.spaces.length > 0) {
      // entering Spaces with no selection: focus the heaviest world
      const first = field.corpus.spaces.reduce((a, b) => (a.gravity >= b.gravity ? a : b));
      field.focusSpace(first.id);
      set({ view: v, focusedSpaceId: first.id, selectedId: null });
      return;
    }
    set({ view: v, selectedId: null });
  },

  focusSpace: (id) => {
    const field = getField();
    if (!id) {
      field.clearOverride();
      field.setFocusAll(1);
      set({ focusedSpaceId: null });
      return;
    }
    field.focusSpace(id);
    set({ focusedSpaceId: id, view: "spaces", selectedId: null });
  },

  select: (id) => set({ selectedId: id }),
  hover: (id) => set({ hoveredId: id }),
  hoverSpace: (id) => set({ hoveredSpaceId: id }),

  openAsk: () => set({ askOpen: true, recallPhase: "asking" }),
  closeAsk: () => {
    const { recallPhase } = get();
    if (recallPhase === "answered" || recallPhase === "recalling") get().releaseRecall();
    set({ askOpen: false, recallPhase: "idle", query: "" });
  },

  ask: (q, cam) => {
    const field = getField();
    const { matches, answer } = runRecall(q, field);
    if (matches.length === 0) {
      set({
        query: q,
        recallPhase: "answered",
        matches: [],
        answer: {
          headline: "Nothing surfaced",
          body: "No memories matched that. Try naming a project, a person, or a time — or drop something new into the sky.",
          citations: [],
        },
      });
      return;
    }
    field.presentMatches(matches, cam.pos, cam.dir);
    field.setFocusAll(0.12);
    field.setFocusFor(matches, 1);
    set({ query: q, recallPhase: "recalling", matches, answer });
    // the world takes a moment to rearrange; then the answer lands
    window.setTimeout(() => {
      if (useHelios.getState().recallPhase === "recalling") set({ recallPhase: "answered" });
    }, 900);
  },

  releaseRecall: () => {
    const field = getField();
    field.clearOverride();
    field.setFocusAll(1);
    const { focusedSpaceId, view } = get();
    if (view === "spaces" && focusedSpaceId) field.focusSpace(focusedSpaceId);
    set({ recallPhase: "idle", matches: [], answer: null });
  },

  dragEnter: () => set((s) => ({ dragDepth: s.dragDepth + 1 })),
  dragLeave: () => set((s) => ({ dragDepth: Math.max(0, s.dragDepth - 1) })),

  /**
   * A dropped file becomes a memory: read it, write it to the vault when one
   * is connected, then fly the new star into the sky. Each stage is reported
   * only once it has actually happened.
   */
  dropFiles: (files) => {
    set({ dragDepth: 0 });
    for (const file of files.slice(0, 5)) void ingestOne(file, set, get);
  },

  clearImport: (id) => set((s) => ({ imports: s.imports.filter((i) => i.id !== id) })),
}));

async function ingestOne(
  file: File,
  set: (partial: Partial<HeliosState>) => void,
  get: () => HeliosState
) {
  const id = `imp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const patch = (changes: Partial<ImportItem>) =>
    set({
      imports: useHelios
        .getState()
        .imports.map((it) => (it.id === id ? { ...it, ...changes } : it)),
    });

  set({
    imports: [
      ...get().imports,
      { id, name: file.name, stage: 0, stages: ["Reading"], done: false, startedAt: Date.now() },
    ],
  });

  try {
    const result = await ingest(file);
    patch({ stages: result.stages, stage: 1 });
    await pause(260);

    const vault = useVault.getState();
    const wroteToVault = vault.status?.connected === true;
    if (wroteToVault) {
      patch({ stage: 2 });
      await vault.remember({
        title: result.title,
        body: result.body,
        kind: result.kind,
        tags: result.tags,
        source: result.source,
      });
      // In primary mode the sky was just rebuilt from disk — the star is
      // already there, and its own arrival animation would be a second copy.
      if (vault.status?.mode === "primary") {
        patch({ stage: result.stages.length, done: true });
        window.setTimeout(() => useHelios.getState().clearImport(id), 2600);
        return;
      }
    }

    patch({ stage: result.stages.length - 1 });
    await pause(260);

    const field = getField();
    const nodeId = field.addImported(result.title, [...camInfo.pos], [...camInfo.dir], {
      kind: result.kind,
      excerpt: result.body,
      tags: result.tags,
      source: wroteToVault ? "vault" : result.source,
    });
    patch({ stage: result.stages.length, done: true });
    if (nodeId) window.setTimeout(() => set({ selectedId: nodeId }), 700);
    window.setTimeout(() => useHelios.getState().clearImport(id), 2600);
  } catch (error) {
    patch({
      failed: error instanceof Error ? error.message : "Could not read that file.",
      done: true,
    });
    window.setTimeout(() => useHelios.getState().clearImport(id), 5000);
  }
}

function pause(ms: number) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

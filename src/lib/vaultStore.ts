"use client";

import { create } from "zustand";
import type { Corpus } from "./types";
import { getField, replaceField } from "./field";

export type VaultMode = "primary" | "mirror";

export interface VaultStats {
  root: string;
  folder: string;
  exists: boolean;
  notes: number;
  private: number;
  links: number;
  byType: Record<string, number>;
}

export interface VaultStatus {
  connected: boolean;
  mode: VaultMode;
  path: string | null;
  lastSync: string | null;
  stats: VaultStats | null;
  detected: string[];
  suggested: string;
}

type Busy = null | "loading" | "connecting" | "syncing" | "remembering";

interface VaultState {
  status: VaultStatus | null;
  busy: Busy;
  error: string | null;
  notice: string | null;
  /** bumped whenever the sky is rebuilt from a different corpus */
  fieldVersion: number;
  /** true while the demo sky is showing instead of a real vault */
  demo: boolean;

  refresh: () => Promise<void>;
  connect: (path: string, mode: VaultMode) => Promise<void>;
  disconnect: () => Promise<void>;
  setMode: (mode: VaultMode) => Promise<void>;
  backup: () => Promise<void>;
  remember: (input: {
    title: string;
    body: string;
    kind: string;
    tags?: string[];
    source?: string;
  }) => Promise<string | null>;
  clearNotice: () => void;
}

async function call<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
  });
  const data = (await response.json()) as T & { error?: string };
  if (!response.ok) throw new Error(data.error || "The vault did not respond.");
  return data;
}

/** Adopt a corpus into the sky and tell the UI to rebuild around it. */
function adopt(corpus: Corpus | null, set: (partial: Partial<VaultState>) => void) {
  replaceField(corpus);
  set({ demo: corpus === null });
  set({ fieldVersion: useVault.getState().fieldVersion + 1 });
}

export const useVault = create<VaultState>((set, get) => ({
  status: null,
  busy: null,
  error: null,
  notice: null,
  fieldVersion: 0,
  demo: true,

  refresh: async () => {
    set({ busy: "loading", error: null });
    try {
      const data = await call<{ corpus: Corpus | null; status: VaultStatus }>(
        "/api/vault/corpus"
      );
      const useVaultData =
        data.status.connected && data.status.mode === "primary" && !!data.corpus?.memories.length;
      if (useVaultData) adopt(data.corpus, set);
      set({ status: data.status, busy: null });
    } catch (error) {
      set({ busy: null, error: error instanceof Error ? error.message : "Could not reach the vault." });
    }
  },

  connect: async (path, mode) => {
    set({ busy: "connecting", error: null, notice: null });
    try {
      const status = await call<VaultStatus>("/api/vault", {
        method: "POST",
        body: JSON.stringify({ path, mode }),
      });
      set({ status, busy: null, notice: `Connected to ${status.path}` });
      await get().refresh();
    } catch (error) {
      set({ busy: null, error: error instanceof Error ? error.message : "Could not open that folder." });
    }
  },

  disconnect: async () => {
    set({ busy: "connecting", error: null });
    try {
      const status = await call<VaultStatus>("/api/vault", {
        method: "POST",
        body: JSON.stringify({ action: "disconnect" }),
      });
      adopt(null, set);
      set({ status, busy: null, notice: "Disconnected. Showing the demo sky." });
    } catch (error) {
      set({ busy: null, error: error instanceof Error ? error.message : "Could not disconnect." });
    }
  },

  setMode: async (mode) => {
    set({ busy: "connecting", error: null });
    try {
      const status = await call<VaultStatus>("/api/vault", {
        method: "POST",
        body: JSON.stringify({ action: "mode", mode }),
      });
      set({ status, busy: null });
      await get().refresh();
    } catch (error) {
      set({ busy: null, error: error instanceof Error ? error.message : "Could not change mode." });
    }
  },

  backup: async () => {
    set({ busy: "syncing", error: null, notice: null });
    try {
      const field = getField();
      const result = await call<{ written: number; status: VaultStatus }>("/api/vault/mirror", {
        method: "POST",
        body: JSON.stringify({ corpus: field.corpus }),
      });
      set({
        status: result.status,
        busy: null,
        notice: `Wrote ${result.written} notes to the vault.`,
      });
    } catch (error) {
      set({ busy: null, error: error instanceof Error ? error.message : "Could not write to the vault." });
    }
  },

  remember: async (input) => {
    const status = get().status;
    if (!status?.connected) return null;
    set({ busy: "remembering", error: null });
    try {
      const result = await call<{ corpus: Corpus; noteId: string; status: VaultStatus }>(
        "/api/vault/remember",
        { method: "POST", body: JSON.stringify(input) }
      );
      if (status.mode === "primary") adopt(result.corpus, set);
      set({ status: result.status, busy: null });
      return result.noteId;
    } catch (error) {
      set({ busy: null, error: error instanceof Error ? error.message : "Could not write the memory." });
      return null;
    }
  },

  clearNotice: () => set({ notice: null, error: null }),
}));

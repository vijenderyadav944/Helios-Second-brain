/**
 * The vault service — one place that knows how config, disk and corpus relate.
 * Route handlers stay thin; nothing here reaches for the network.
 */

import { existsSync } from "node:fs";
import type { Corpus } from "@/lib/types";
import { corpusFromNotes, memoryToDraft, personToDraft, spaceToDraft } from "./mapper";
import {
  defaultVaultPath,
  detectObsidianVaults,
  readConfig,
  writeConfig,
  type AppConfig,
  type VaultMode,
} from "./paths";
import { Vault, type VaultStats } from "./vault";
import { nowIso, type NoteType } from "./markdown";

export interface VaultStatus {
  connected: boolean;
  mode: VaultMode;
  path: string | null;
  lastSync: string | null;
  stats: VaultStats | null;
  /** vaults Obsidian knows about, most recently opened first */
  detected: string[];
  suggested: string;
}

function open(config: AppConfig): Vault | null {
  if (!config.vaultPath) return null;
  return new Vault(config.vaultPath);
}

export function status(): VaultStatus {
  const config = readConfig();
  const vault = open(config);
  const connected = !!vault && existsSync(vault.root);
  return {
    connected,
    mode: config.mode,
    path: config.vaultPath,
    lastSync: config.lastSync,
    stats: connected && vault ? vault.stats() : null,
    detected: detectObsidianVaults(),
    suggested: detectObsidianVaults()[0] ?? defaultVaultPath(),
  };
}

export function connect(path: string, mode: VaultMode): VaultStatus {
  const vault = new Vault(path);
  vault.ensure();
  writeConfig({ vaultPath: vault.root, mode, lastSync: nowIso() });
  return status();
}

export function disconnect(): VaultStatus {
  const config = readConfig();
  writeConfig({ ...config, vaultPath: null, lastSync: null });
  return status();
}

export function setMode(mode: VaultMode): VaultStatus {
  const config = readConfig();
  writeConfig({ ...config, mode });
  return status();
}

/** The sky, read from disk. Null when no vault is connected. */
export function corpus(): Corpus | null {
  const vault = open(readConfig());
  if (!vault || !existsSync(vault.helios)) return null;
  return corpusFromNotes(vault.allNotes());
}

/**
 * Write a whole corpus into the vault as markdown.
 *
 * Used by mirror mode and by "back up to vault". Existing notes are updated in
 * place rather than replaced wholesale, so anything the user typed by hand in a
 * note we also manage survives.
 */
export function mirror(source: Corpus): { written: number; stats: VaultStats } {
  const config = readConfig();
  const vault = open(config);
  if (!vault) throw new Error("No vault connected.");
  vault.ensure();

  const spaceNameById = new Map(source.spaces.map((s) => [s.id, s.name]));
  let written = 0;

  for (const space of source.spaces) {
    const d = spaceToDraft(space);
    vault.upsert(d);
    written++;
  }
  for (const person of source.people) {
    const names = person.spaceIds
      .map((id) => spaceNameById.get(id))
      .filter((n): n is string => !!n);
    vault.upsert(personToDraft(person, names));
    written++;
  }
  for (const memory of source.memories) {
    const d = memoryToDraft(memory, memory.spaceId ? spaceNameById.get(memory.spaceId) ?? null : null);
    vault.upsert(d);
    written++;
  }

  writeConfig({ ...config, lastSync: nowIso() });
  return { written, stats: vault.stats() };
}

export interface RememberInput {
  title: string;
  body: string;
  kind: string;
  tags?: string[];
  spaceName?: string | null;
  source?: string;
  privacy?: string;
}

/** Write one new memory into the vault and return the refreshed corpus. */
export function remember(input: RememberInput): { corpus: Corpus; noteId: string; path: string } {
  const config = readConfig();
  const vault = open(config);
  if (!vault) throw new Error("No vault connected.");
  vault.ensure();

  const extra: Record<string, unknown> = { "helios-kind": input.kind };
  if (input.spaceName) extra["helios-space"] = input.spaceName;
  if (input.source) extra["helios-source"] = input.source;

  const body = input.spaceName
    ? `${input.body.trim()}\n\n[[${input.spaceName}]]`
    : input.body.trim();

  const type: NoteType = input.kind === "conversation" ? "conversation" : "fact";
  const note = vault.upsert({
    title: input.title,
    body,
    type,
    privacy: input.privacy ?? "normal",
    tags: input.tags ?? [],
    extra,
  });

  writeConfig({ ...config, lastSync: nowIso() });
  return { corpus: corpusFromNotes(vault.allNotes()), noteId: note.id, path: note.path };
}

export function forget(noteId: string): { corpus: Corpus | null; removed: boolean } {
  const vault = open(readConfig());
  if (!vault) throw new Error("No vault connected.");
  const removed = vault.delete(noteId);
  return { corpus: corpusFromNotes(vault.allNotes()), removed };
}

/**
 * Where the vault lives, and where our own settings live.
 *
 * Vault detection reads Obsidian's own registry so Helios Memory lands in the
 * vault you actually use, rather than inventing a second one you would have to
 * remember to open.
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir, platform } from "node:os";
import { join } from "node:path";

export type VaultMode = "primary" | "mirror";

export interface AppConfig {
  /** Vault root (the folder Obsidian opens), not the Helios subfolder. */
  vaultPath: string | null;
  /**
   * primary — the vault is the memory; the sky is drawn from it.
   * mirror  — the demo corpus stays in view and the vault receives a copy.
   */
  mode: VaultMode;
  lastSync: string | null;
}

const DEFAULTS: AppConfig = { vaultPath: null, mode: "primary", lastSync: null };

function configDir(): string {
  const home = homedir();
  if (platform() === "win32") {
    return join(process.env.APPDATA || join(home, "AppData", "Roaming"), "helios-memory");
  }
  if (platform() === "darwin") {
    return join(home, "Library", "Application Support", "helios-memory");
  }
  return join(process.env.XDG_CONFIG_HOME || join(home, ".config"), "helios-memory");
}

function configFile(): string {
  return join(configDir(), "config.json");
}

export function readConfig(): AppConfig {
  try {
    const raw = readFileSync(configFile(), "utf8");
    const parsed = JSON.parse(raw) as Partial<AppConfig>;
    return {
      vaultPath: typeof parsed.vaultPath === "string" ? parsed.vaultPath : null,
      mode: parsed.mode === "mirror" ? "mirror" : "primary",
      lastSync: typeof parsed.lastSync === "string" ? parsed.lastSync : null,
    };
  } catch {
    return { ...DEFAULTS };
  }
}

export function writeConfig(config: AppConfig): void {
  mkdirSync(configDir(), { recursive: true });
  writeFileSync(configFile(), JSON.stringify(config, null, 2), "utf8");
}

/**
 * Where to put a new vault.
 *
 * Deliberately not the app data folder. This is a folder you are meant to open,
 * read and edit — burying your AI's memory somewhere you would never navigate
 * to would undercut the whole reason for storing it as markdown.
 */
export function defaultVaultPath(): string {
  const documents = join(homedir(), "Documents");
  const base = existsSync(documents) ? documents : homedir();
  return join(base, "Helios Vault");
}

/** Read Obsidian's own vault registry, most recently opened first. */
export function detectObsidianVaults(): string[] {
  const home = homedir();
  let config: string;
  if (platform() === "win32") {
    config = join(process.env.APPDATA || join(home, "AppData", "Roaming"), "obsidian", "obsidian.json");
  } else if (platform() === "darwin") {
    config = join(home, "Library", "Application Support", "obsidian", "obsidian.json");
  } else {
    config = join(home, ".config", "obsidian", "obsidian.json");
  }

  try {
    const parsed = JSON.parse(readFileSync(config, "utf8")) as {
      vaults?: Record<string, { path?: string; ts?: number }>;
    };
    const entries = Object.values(parsed.vaults ?? {})
      .filter((v): v is { path: string; ts?: number } => !!v.path && existsSync(v.path))
      .sort((a, b) => (b.ts ?? 0) - (a.ts ?? 0));
    return entries.map((v) => v.path);
  } catch {
    return [];
  }
}

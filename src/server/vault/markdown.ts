/**
 * Markdown notes with YAML frontmatter — the on-disk memory format.
 *
 * This is a deliberate port of `core/helios/memory/vault.py` in the Helios
 * daemon: same frontmatter keys, same wikilink graph, same filenames. The two
 * halves of Helios read and write the same notes, so a memory written by the
 * agent mesh shows up as a star here, and one imported here is available to
 * the agents on their next scan.
 *
 * Frontmatter this module adds on top of the daemon's keys (`helios-kind`,
 * `helios-space`) is additive: the Python side round-trips unknown keys
 * untouched, so a note stays readable by both.
 */

import { createHash } from "node:crypto";

export type NoteType =
  | "conversation"
  | "project"
  | "person"
  | "device"
  | "preference"
  | "fact"
  | "index";

export const ROOT_FOLDER = "Helios";

export const FOLDERS: Record<NoteType, string> = {
  conversation: "Conversations",
  project: "Projects",
  person: "People",
  device: "Devices",
  preference: "Preferences",
  fact: "Facts",
  index: "",
};

export interface Note {
  id: string;
  title: string;
  type: NoteType;
  body: string;
  /** absolute path on disk */
  path: string;
  created: string;
  updated: string;
  /** normal | private — private never leaves the machine */
  privacy: string;
  tags: string[];
  links: string[];
  extra: Record<string, unknown>;
}

const WIKILINK = /\[\[([^\]|#]+)(?:[|#][^\]]*)?\]\]/g;
const FRONTMATTER = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/;

/** Characters Windows and macOS refuse in a filename. */
const ILLEGAL_FILENAME = new RegExp("[<>:\"/\\\\|?*\\u0000-\\u001f]", "g");

export function extractLinks(body: string): string[] {
  const out = new Set<string>();
  for (const m of body.matchAll(WIKILINK)) {
    const target = m[1]?.trim();
    if (target) out.add(target);
  }
  return [...out].sort();
}

export function splitFrontmatter(raw: string): [Record<string, unknown>, string] {
  const match = FRONTMATTER.exec(raw);
  if (!match) return [{}, raw];
  return [parseFrontmatter(match[1] ?? ""), raw.slice(match[0].length)];
}

/**
 * Parse the YAML subset Obsidian frontmatter actually uses.
 *
 * A user's hand-edited frontmatter must never stop us reading the note body,
 * so unparseable lines are skipped rather than thrown.
 */
export function parseFrontmatter(block: string): Record<string, unknown> {
  const meta: Record<string, unknown> = {};
  let key: string | null = null;

  for (const line of block.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;

    // "- item" continues the previous key as a list
    if (trimmed.startsWith("- ") && key) {
      const existing = meta[key];
      const list = Array.isArray(existing) ? existing : [];
      list.push(scalar(trimmed.slice(2)));
      meta[key] = list;
      continue;
    }

    const colon = line.indexOf(":");
    if (colon < 0) continue;
    key = line.slice(0, colon).trim();
    const value = line.slice(colon + 1).trim();

    if (!value) meta[key] = [];
    else if (value.startsWith("[") && value.endsWith("]")) {
      meta[key] = value
        .slice(1, -1)
        .split(",")
        .map((v) => v.trim())
        .filter(Boolean)
        .map(scalar);
    } else meta[key] = scalar(value);
  }
  return meta;
}

function scalar(value: string): string | boolean {
  const v = value.trim().replace(/^["']|["']$/g, "");
  if (v.toLowerCase() === "true") return true;
  if (v.toLowerCase() === "false") return false;
  return v;
}

function yamlValue(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map((v) => String(v)).join(", ")}]`;
  if (typeof value === "boolean") return value ? "true" : "false";
  const text = String(value);
  return /[:#[\]{}]/.test(text) ? JSON.stringify(text) : text;
}

export function asList(value: unknown): string[] {
  if (Array.isArray(value)) return value.map((v) => String(v));
  if (typeof value === "string" && value)
    return value
      .split(",")
      .map((v) => v.trim())
      .filter(Boolean);
  return [];
}

/** Remove a leading `# Heading`, returning the rest of the body and the heading. */
export function stripLeadingHeading(body: string): [string, string | null] {
  const stripped = body.replace(/^\n+/, "");
  if (!stripped.startsWith("# ")) return [body.trim(), null];
  const nl = stripped.indexOf("\n");
  const first = nl < 0 ? stripped : stripped.slice(0, nl);
  const rest = nl < 0 ? "" : stripped.slice(nl + 1);
  return [rest.trim(), first.slice(2).trim() || null];
}

/** Note → markdown. Keys are ordered so diffs stay readable. */
export function render(note: Note): string {
  const meta: Record<string, unknown> = {
    "helios-id": note.id,
    "helios-type": note.type,
    created: note.created,
    updated: note.updated,
    privacy: note.privacy,
  };
  for (const [k, v] of Object.entries(note.extra)) meta[k] = v;
  if (note.tags.length) meta.tags = note.tags;

  const lines = ["---"];
  for (const [key, value] of Object.entries(meta)) lines.push(`${key}: ${yamlValue(value)}`);
  lines.push("---", "", `# ${note.title}`, "", note.body.trim(), "");
  return lines.join("\n");
}

/** Obsidian-safe filename. Keeps spaces and unicode; strips what the OS rejects. */
export function safeFilename(title: string): string {
  const cleaned = title
    .normalize("NFC")
    .replace(ILLEGAL_FILENAME, "")
    .replace(/^[. ]+|[. ]+$/g, "");
  return (cleaned || "Untitled").slice(0, 120);
}

export function stableId(path: string): string {
  return createHash("sha256").update(path, "utf8").digest("hex").slice(0, 12);
}

export function inferType(parentFolder: string): NoteType {
  for (const [type, folder] of Object.entries(FOLDERS) as [NoteType, string][]) {
    if (folder && folder === parentFolder) return type;
  }
  return "fact";
}

export function nowIso(): string {
  return localIso(new Date());
}

export function isoFrom(ms: number): string {
  return localIso(new Date(ms));
}

/** Local time, second precision — matches what the Python side writes. */
function localIso(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return (
    `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}` +
    `T${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`
  );
}

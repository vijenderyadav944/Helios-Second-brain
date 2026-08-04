/**
 * The vault: an Obsidian-compatible folder of markdown notes.
 *
 * Everything Helios Memory knows can live here, in files you own. Edit a note
 * in Obsidian and the sky agrees with you on the next scan. Delete one and it
 * forgets. Stop using Helios and your memory is still a folder of markdown.
 */

import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { basename, dirname, join } from "node:path";
import {
  asList,
  extractLinks,
  FOLDERS,
  inferType,
  isoFrom,
  nowIso,
  render,
  ROOT_FOLDER,
  safeFilename,
  splitFrontmatter,
  stableId,
  stripLeadingHeading,
  type Note,
  type NoteType,
} from "./markdown";

export interface VaultStats {
  root: string;
  folder: string;
  exists: boolean;
  notes: number;
  private: number;
  links: number;
  byType: Record<string, number>;
}

export class Vault {
  readonly root: string;
  readonly helios: string;

  constructor(root: string) {
    this.root = root;
    this.helios = join(root, ROOT_FOLDER);
  }

  /* ————— setup ————— */

  /** Create the vault skeleton. Safe to call on an existing vault. */
  ensure(): void {
    mkdirSync(this.helios, { recursive: true });
    for (const folder of Object.values(FOLDERS)) {
      if (folder) mkdirSync(join(this.helios, folder), { recursive: true });
    }

    // Mark it as an Obsidian vault so the app opens it directly, but never
    // overwrite settings in a vault the user already had.
    const obsidian = join(this.root, ".obsidian");
    if (!existsSync(obsidian)) {
      mkdirSync(obsidian, { recursive: true });
      writeFileSync(join(obsidian, "app.json"), "{}", "utf8");
    }

    const index = join(this.helios, "Helios.md");
    if (!existsSync(index)) {
      this.write({
        id: "index",
        title: "Helios",
        type: "index",
        body: [
          "Everything Helios remembers lives in this folder, as markdown you can read and edit.",
          "",
          "Edit a note here and Helios picks up the change. Delete one and it forgets. Set",
          "`privacy: private` in a note's frontmatter and its contents will never be sent to a",
          "cloud provider.",
          "",
          "## Sections",
          "",
          "- [[Conversations]] — what was said, by day",
          "- [[Projects]] — what you are working on",
          "- [[People]] — who you work with",
          "- [[Devices]] — machines Helios knows about",
          "- [[Preferences]] — how you like things done",
          "- [[Facts]] — everything else worth keeping",
        ].join("\n"),
        path: index,
        created: nowIso(),
        updated: nowIso(),
        privacy: "normal",
        tags: [],
        links: [],
        extra: {},
      });
    }
  }

  /* ————— paths ————— */

  folderFor(type: NoteType): string {
    const folder = FOLDERS[type] ?? "Facts";
    return folder ? join(this.helios, folder) : this.helios;
  }

  pathFor(type: NoteType, title: string): string {
    return join(this.folderFor(type), `${safeFilename(title)}.md`);
  }

  /* ————— read ————— */

  read(path: string): Note | null {
    let raw: string;
    try {
      raw = readFileSync(path, "utf8");
    } catch {
      return null;
    }

    const [meta, rest] = splitFrontmatter(raw);
    // `render` writes the title back as an H1, so it has to come off on the way
    // in or every round-trip stacks another heading on the note.
    const [body, heading] = stripLeadingHeading(rest);
    const stem = basename(path).replace(/\.md$/i, "");
    const title = String(meta.title || heading || stem);
    const type = String(meta["helios-type"] || inferType(basename(dirname(path)))) as NoteType;

    let created: string;
    let updated: string;
    try {
      const st = statSync(path);
      created = String(meta.created || isoFrom(st.birthtimeMs || st.ctimeMs));
      updated = String(meta.updated || isoFrom(st.mtimeMs));
    } catch {
      created = String(meta.created || nowIso());
      updated = String(meta.updated || nowIso());
    }

    const known = new Set([
      "helios-id",
      "helios-type",
      "title",
      "created",
      "updated",
      "privacy",
      "tags",
    ]);
    const extra: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(meta)) if (!known.has(k)) extra[k] = v;

    return {
      id: String(meta["helios-id"] || stableId(path)),
      title,
      type,
      body: body.trim(),
      path,
      created,
      updated,
      privacy: String(meta.privacy || "normal"),
      tags: asList(meta.tags),
      links: extractLinks(body),
      extra,
    };
  }

  allNotes(): Note[] {
    if (!existsSync(this.helios)) return [];
    const notes: Note[] = [];
    for (const path of walkMarkdown(this.helios)) {
      const note = this.read(path);
      if (note) notes.push(note);
    }
    return notes;
  }

  find(title: string, type: NoteType): Note | null {
    const path = this.pathFor(type, title);
    return existsSync(path) ? this.read(path) : null;
  }

  /* ————— write ————— */

  write(note: Note): Note {
    mkdirSync(dirname(note.path), { recursive: true });
    const out: Note = { ...note, updated: nowIso(), links: extractLinks(note.body) };
    writeFileSync(out.path, render(out), "utf8");
    return out;
  }

  upsert(input: {
    title: string;
    body: string;
    type?: NoteType;
    privacy?: string;
    tags?: string[];
    extra?: Record<string, unknown>;
    append?: boolean;
  }): Note {
    const type = input.type ?? "fact";
    const path = this.pathFor(type, input.title);
    const existing = existsSync(path) ? this.read(path) : null;

    if (existing) {
      // Never silently discard something the user may have written by hand.
      const body = input.append
        ? `${existing.body}\n\n${input.body}`.trim()
        : input.body.trim();
      return this.write({
        ...existing,
        body,
        privacy: input.privacy ?? existing.privacy,
        tags: [...new Set([...existing.tags, ...(input.tags ?? [])])].sort(),
        extra: { ...existing.extra, ...(input.extra ?? {}) },
      });
    }

    return this.write({
      id: stableId(path),
      title: input.title,
      type,
      body: input.body.trim(),
      path,
      created: nowIso(),
      updated: nowIso(),
      privacy: input.privacy ?? "normal",
      tags: [...new Set([...(input.tags ?? []), "helios"])].sort(),
      links: [],
      extra: input.extra ?? {},
    });
  }

  delete(noteId: string): boolean {
    for (const note of this.allNotes()) {
      if (note.id === noteId) {
        rmSync(note.path, { force: true });
        return true;
      }
    }
    return false;
  }

  /* ————— introspection ————— */

  stats(): VaultStats {
    const notes = this.allNotes();
    const byType: Record<string, number> = {};
    for (const note of notes) byType[note.type] = (byType[note.type] ?? 0) + 1;
    return {
      root: this.root,
      folder: this.helios,
      exists: existsSync(this.helios),
      notes: notes.length,
      private: notes.filter((n) => n.privacy === "private").length,
      links: notes.reduce((sum, n) => sum + n.links.length, 0),
      byType,
    };
  }
}

function* walkMarkdown(dir: string): Generator<string> {
  let entries;
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
    if (entry.name.startsWith(".")) continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) yield* walkMarkdown(full);
    else if (entry.isFile() && entry.name.toLowerCase().endsWith(".md")) yield full;
  }
}

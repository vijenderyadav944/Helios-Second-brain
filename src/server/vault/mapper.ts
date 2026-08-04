/**
 * Notes ⇄ sky.
 *
 * A vault of markdown becomes a corpus of memories, spaces and people:
 *
 *   Projects/    → spaces (worlds)
 *   People/      → people
 *   everything else → memories, placed in a world by their `helios-space`
 *                     key or by the project they wikilink to
 *
 * Wikilinks are the graph. There is no second copy of the link structure to
 * drift out of sync with what you can see in Obsidian.
 */

import type {
  Corpus,
  MemoryKind,
  MemoryLink,
  MemoryNode,
  Person,
  Space,
} from "@/lib/types";
import type { Note, NoteType } from "./markdown";
import { safeFilename } from "./markdown";

const KINDS = new Set<MemoryKind>([
  "note", "document", "image", "conversation", "code",
  "email", "voice", "web", "idea", "task",
]);

/** Note type → memory kind when the note doesn't declare one. */
const KIND_FOR_TYPE: Record<NoteType, MemoryKind> = {
  conversation: "conversation",
  project: "note",
  person: "note",
  device: "note",
  preference: "note",
  fact: "note",
  index: "note",
};

/** Tags that hint at a richer kind than the folder can express. */
const KIND_HINTS: [RegExp, MemoryKind][] = [
  [/^(idea|ideas)$/i, "idea"],
  [/^(todo|task|tasks)$/i, "task"],
  [/^(code|git|commit|apex|python|typescript)$/i, "code"],
  [/^(paper|pdf|doc|document|report)$/i, "document"],
  [/^(photo|image|screenshot|diagram)$/i, "image"],
  [/^(voice|memo|audio|recording)$/i, "voice"],
  [/^(email|mail|thread)$/i, "email"],
  [/^(web|clip|bookmark|link|reading)$/i, "web"],
];

const MS_DAY = 86_400_000;

function parseTime(value: string, fallback: number): number {
  const t = Date.parse(value);
  return Number.isNaN(t) ? fallback : t;
}

function firstLine(body: string, limit = 260): string {
  const text = body
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/\[\[([^\]|#]+)(?:[|#][^\]]*)?\]\]/g, "$1")
    .replace(/[#>*_`]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (!text) return "No body yet — this note is a placeholder in the graph.";
  return text.length > limit ? `${text.slice(0, limit - 1).trimEnd()}…` : text;
}

function kindFor(note: Note): MemoryKind {
  const declared = note.extra["helios-kind"];
  if (typeof declared === "string" && KINDS.has(declared as MemoryKind)) {
    return declared as MemoryKind;
  }
  for (const tag of note.tags) {
    for (const [pattern, kind] of KIND_HINTS) if (pattern.test(tag)) return kind;
  }
  return KIND_FOR_TYPE[note.type] ?? "note";
}

/**
 * Importance, 0..1 — what makes a star bigger.
 *
 * Derived from things the vault actually knows: how connected a note is, how
 * much was written, and whether it has been revisited since it was made.
 */
function weightFor(note: Note, now: number): number {
  const linkScore = Math.min(1, note.links.length / 8) * 0.42;
  const bodyScore = Math.min(1, note.body.length / 1400) * 0.3;
  const created = parseTime(note.created, now);
  const updated = parseTime(note.updated, created);
  const revisited = updated - created > MS_DAY ? 0.18 : 0;
  const tagScore = Math.min(1, note.tags.length / 5) * 0.1;
  return Math.max(0.12, Math.min(1, 0.12 + linkScore + bodyScore + revisited + tagScore));
}

/** Notes reference each other by title; this maps a title to its note id. */
function titleIndex(notes: Note[]): Map<string, Note> {
  const byTitle = new Map<string, Note>();
  for (const note of notes) {
    byTitle.set(note.title.toLowerCase(), note);
    byTitle.set(safeFilename(note.title).toLowerCase(), note);
  }
  return byTitle;
}

export function corpusFromNotes(notes: Note[]): Corpus {
  const now = Date.now();
  const usable = notes.filter((n) => n.type !== "index");
  const byTitle = titleIndex(usable);

  const spaces: Space[] = [];
  const people: Person[] = [];
  const memories: MemoryNode[] = [];
  const links: MemoryLink[] = [];

  const projectNotes = usable.filter((n) => n.type === "project");
  const personNotes = usable.filter((n) => n.type === "person");
  const memoryNotes = usable.filter((n) => n.type !== "project" && n.type !== "person");

  /* ————— worlds ————— */
  const spaceIdByTitle = new Map<string, string>();
  for (const note of projectNotes) {
    const id = `sp-${note.id}`;
    spaceIdByTitle.set(note.title.toLowerCase(), id);
    const updated = parseTime(note.updated, now);
    const ageDays = (now - updated) / MS_DAY;
    spaces.push({
      id,
      name: note.title,
      line: firstLine(note.body, 90),
      status: ageDays > 240 ? "archived" : ageDays > 75 ? "dormant" : "active",
      // gravity: how much of your recent attention lives here
      gravity: Math.max(0.15, Math.min(1, 1 - Math.log10(1 + ageDays) / Math.log10(400))),
    });
  }

  /* ————— people ————— */
  const personIdByTitle = new Map<string, string>();
  for (const note of personNotes) {
    const id = `pe-${note.id}`;
    personIdByTitle.set(note.title.toLowerCase(), id);
    const spaceIds = note.links
      .map((l) => spaceIdByTitle.get(l.toLowerCase()))
      .filter((s): s is string => !!s);
    people.push({
      id,
      name: note.title,
      relation: firstLine(note.body, 60),
      spaceIds: [...new Set(spaceIds)],
    });
  }

  /* ————— memories ————— */
  const memoryIdByTitle = new Map<string, string>();
  for (const note of memoryNotes) {
    const id = `m-${note.id}`;
    memoryIdByTitle.set(note.title.toLowerCase(), id);

    const declaredSpace = note.extra["helios-space"];
    let spaceId: string | null = null;
    if (typeof declaredSpace === "string") {
      spaceId = spaceIdByTitle.get(declaredSpace.toLowerCase()) ?? null;
    }
    if (!spaceId) {
      // a note that links to a project belongs to that project
      for (const link of note.links) {
        const found = spaceIdByTitle.get(link.toLowerCase());
        if (found) {
          spaceId = found;
          break;
        }
      }
    }

    const personIds = note.links
      .map((l) => personIdByTitle.get(l.toLowerCase()))
      .filter((p): p is string => !!p);

    const created = parseTime(note.created, now);
    memories.push({
      id,
      kind: kindFor(note),
      title: note.title,
      excerpt: firstLine(note.body),
      spaceId,
      personIds: [...new Set(personIds)],
      tags: note.tags.filter((t) => t !== "helios"),
      source: note.privacy === "private" ? "vault · private" : "vault",
      createdAt: created,
      lastTouchedAt: parseTime(note.updated, created),
      weight: weightFor(note, now),
    });
  }

  /* ————— the graph is the wikilinks ————— */
  for (const note of memoryNotes) {
    const from = memoryIdByTitle.get(note.title.toLowerCase());
    if (!from) continue;
    for (const link of note.links) {
      const target = byTitle.get(link.toLowerCase());
      if (!target) continue;
      const to = memoryIdByTitle.get(target.title.toLowerCase());
      if (to && to !== from) links.push({ a: from, b: to, kind: "reference" });
    }
  }

  // Notes in the same world, made close together, are part of the same thread.
  const bySpace = new Map<string, MemoryNode[]>();
  for (const m of memories) {
    if (!m.spaceId) continue;
    const arr = bySpace.get(m.spaceId) ?? [];
    arr.push(m);
    bySpace.set(m.spaceId, arr);
  }
  for (const arr of bySpace.values()) {
    const sorted = [...arr].sort((a, b) => a.createdAt - b.createdAt);
    for (let i = 1; i < sorted.length; i++) {
      const a = sorted[i - 1];
      const b = sorted[i];
      if (a && b && b.createdAt - a.createdAt < 5 * MS_DAY) {
        links.push({ a: a.id, b: b.id, kind: "temporal" });
      }
    }
  }

  return { spaces, people, memories, links };
}

/* ————— the other direction: sky → notes ————— */

export interface NoteDraft {
  title: string;
  body: string;
  type: NoteType;
  privacy: string;
  tags: string[];
  extra: Record<string, unknown>;
}

export function memoryToDraft(m: MemoryNode, spaceName: string | null): NoteDraft {
  const extra: Record<string, unknown> = { "helios-kind": m.kind };
  if (spaceName) extra["helios-space"] = spaceName;
  if (m.source && m.source !== "vault") extra["helios-source"] = m.source;

  const lines = [m.excerpt];
  const refs: string[] = [];
  if (spaceName) refs.push(`[[${spaceName}]]`);
  if (refs.length) lines.push("", refs.join(" · "));

  return {
    title: m.title,
    body: lines.join("\n"),
    type: m.kind === "conversation" ? "conversation" : "fact",
    privacy: "normal",
    tags: m.tags,
    extra,
  };
}

export function spaceToDraft(s: Space): NoteDraft {
  return {
    title: s.name,
    body: s.line,
    type: "project",
    privacy: "normal",
    tags: ["project"],
    extra: { "helios-status": s.status },
  };
}

export function personToDraft(p: Person, spaceNames: string[]): NoteDraft {
  const body = [p.relation];
  if (spaceNames.length) body.push("", spaceNames.map((n) => `[[${n}]]`).join(" · "));
  return {
    title: p.name,
    body: body.join("\n"),
    type: "person",
    privacy: "normal",
    tags: ["person"],
    extra: {},
  };
}

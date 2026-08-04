"use client";

import type { MemoryKind } from "@/lib/types";

/**
 * Turning a dropped file into something worth remembering.
 *
 * Text-shaped files are read in the browser and kept in full. Binary ones
 * (PDFs, images, audio) are recorded honestly as a reference with their real
 * metadata — the extraction pipeline that reads inside them belongs on the
 * Helios daemon side, and pretending otherwise here would be a lie on disk.
 */

const TEXT_EXT = new Set([
  "md", "markdown", "txt", "text", "log", "csv", "tsv", "json", "yaml", "yml",
  "ts", "tsx", "js", "jsx", "py", "rs", "go", "java", "rb", "sh", "sql",
  "html", "css", "toml", "ini", "env", "c", "cpp", "h", "swift", "kt",
]);

const CODE_EXT = new Set([
  "ts", "tsx", "js", "jsx", "py", "rs", "go", "java", "rb", "sh", "sql",
  "c", "cpp", "h", "swift", "kt",
]);

const KIND_BY_EXT: Record<string, MemoryKind> = {
  pdf: "document", docx: "document", doc: "document", pptx: "document", epub: "document",
  png: "image", jpg: "image", jpeg: "image", webp: "image", gif: "image", svg: "image", heic: "image",
  mp3: "voice", wav: "voice", m4a: "voice", ogg: "voice", flac: "voice",
  mp4: "voice", mov: "voice", mkv: "voice",
  eml: "email", msg: "email",
  html: "web", htm: "web",
};

export interface Ingested {
  title: string;
  body: string;
  kind: MemoryKind;
  tags: string[];
  source: string;
  /** stages actually performed, for honest progress reporting */
  stages: string[];
}

export function extensionOf(name: string): string {
  const dot = name.lastIndexOf(".");
  return dot > 0 ? name.slice(dot + 1).toLowerCase() : "";
}

function titleOf(name: string): string {
  const dot = name.lastIndexOf(".");
  const stem = dot > 0 ? name.slice(0, dot) : name;
  return stem.replace(/[_-]+/g, " ").trim() || name;
}

function bytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

/** Frontmatter and headings a dropped markdown note may already carry. */
function readMarkdown(text: string): { title: string | null; tags: string[]; body: string } {
  let body = text;
  const tags: string[] = [];
  let title: string | null = null;

  const fm = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(text);
  if (fm) {
    body = text.slice(fm[0].length);
    for (const line of (fm[1] ?? "").split(/\r?\n/)) {
      const colon = line.indexOf(":");
      if (colon < 0) continue;
      const key = line.slice(0, colon).trim().toLowerCase();
      const value = line.slice(colon + 1).trim();
      if (key === "title" && value) title = value.replace(/^["']|["']$/g, "");
      if (key === "tags" && value) {
        tags.push(
          ...value
            .replace(/^\[|\]$/g, "")
            .split(",")
            .map((t) => t.trim().replace(/^["']|["']$/g, ""))
            .filter(Boolean)
        );
      }
    }
  }

  const heading = /^#\s+(.+)$/m.exec(body);
  if (!title && heading?.[1]) title = heading[1].trim();
  return { title, tags, body: body.trim() };
}

export async function ingest(file: File): Promise<Ingested> {
  const ext = extensionOf(file.name);
  const stages = ["Reading"];

  if (TEXT_EXT.has(ext)) {
    const raw = await file.text();
    stages.push("Extracting text");
    const isMarkdown = ext === "md" || ext === "markdown";
    const parsed = isMarkdown
      ? readMarkdown(raw)
      : { title: null, tags: [], body: raw.trim() };
    stages.push("Linking entities", "Placing in the sky");

    return {
      title: parsed.title ?? titleOf(file.name),
      body: parsed.body || `Empty file — ${file.name}, ${bytes(file.size)}.`,
      kind: CODE_EXT.has(ext) ? "code" : isMarkdown ? "note" : "note",
      tags: [...new Set(["imported", ...parsed.tags])],
      source: `import · ${file.name}`,
      stages,
    };
  }

  // Binary: record what we genuinely know about it.
  stages.push("Reading metadata", "Linking entities", "Placing in the sky");
  const modified = file.lastModified ? new Date(file.lastModified) : null;
  const lines = [
    `Kept as a reference — the file itself stays where you put it.`,
    "",
    `- **File** — ${file.name}`,
    `- **Size** — ${bytes(file.size)}`,
    file.type ? `- **Type** — ${file.type}` : null,
    modified ? `- **Modified** — ${modified.toISOString().slice(0, 10)}` : null,
    "",
    "Text extraction for this format runs on the Helios daemon; once it has read the",
    "file, its contents replace this placeholder.",
  ].filter((l): l is string => l !== null);

  return {
    title: titleOf(file.name),
    body: lines.join("\n"),
    kind: KIND_BY_EXT[ext] ?? "document",
    tags: ["imported", ext || "file"],
    source: `import · ${file.name}`,
    stages,
  };
}

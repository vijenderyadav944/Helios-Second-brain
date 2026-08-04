/**
 * Mock recall — keyword retrieval with hand-tuned answers for the canonical
 * demo questions. The real engine (hybrid vector + graph search) replaces
 * this module without the UI knowing.
 */

import type { NodeField } from "./field";
import type { RecallAnswer } from "./types";

const STOP = new Set([
  "the", "a", "an", "is", "was", "were", "what", "which", "that", "did", "i",
  "my", "me", "for", "to", "of", "in", "on", "at", "show", "everything",
  "related", "about", "with", "and", "or", "do", "does", "how", "when",
  "who", "where", "it", "this", "last", "you", "have",
]);

function tokens(s: string): string[] {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length > 1 && !STOP.has(t));
}

interface Scored {
  id: string;
  score: number;
  title: string;
}

export function runRecall(
  query: string,
  field: NodeField
): { matches: string[]; answer: RecallAnswer } {
  const q = query.toLowerCase();
  const qt = tokens(query);

  // month/year awareness: "last december", "in march" …
  const months = ["january","february","march","april","may","june","july","august","september","october","november","december"];
  const monthHit = months.findIndex((m) => q.includes(m));

  const scored: Scored[] = [];
  for (const m of field.corpus.memories) {
    let score = 0;
    const hay = `${m.title} ${m.excerpt} ${m.tags.join(" ")} ${m.source}`.toLowerCase();
    const space = m.spaceId ? field.corpus.spaces.find((s) => s.id === m.spaceId) : null;
    const spaceName = space?.name.toLowerCase() ?? "";
    for (const t of qt) {
      if (m.title.toLowerCase().includes(t)) score += 3;
      else if (hay.includes(t)) score += 1.4;
      if (spaceName.includes(t)) score += 1.2;
    }
    for (const pid of m.personIds) {
      const p = field.corpus.people.find((x) => x.id === pid);
      if (p && qt.some((t) => p.name.toLowerCase().includes(t))) score += 2.5;
    }
    if (monthHit >= 0) {
      const d = new Date(m.createdAt);
      if (d.getMonth() === monthHit) score += 2.2;
      else score -= 0.6;
    }
    if (score > 1.2) scored.push({ id: m.id, score: score * (0.7 + m.weight * 0.6), title: m.title });
  }
  scored.sort((a, b) => b.score - a.score);
  const top = scored.slice(0, 9);
  const matches = top.map((s) => s.id);

  return { matches, answer: composeAnswer(q, top, field) };
}

function composeAnswer(q: string, top: Scored[], field: NodeField): RecallAnswer {
  const cite = (i: number, reason: string) => {
    const t = top[i];
    return t ? [{ nodeId: t.id, reason }] : [];
  };

  if (q.includes("validation rule") || (q.includes("salesforce") && q.includes("rule"))) {
    return {
      headline: "The Opportunity close-date rule",
      body: "You wrote it in March: AND(ISCHANGED(StageName), CloseDate < TODAY(), NOT(ISPICKVAL(StageName,'Closed Lost'))). It blocks stage moves on stale opportunities unless they're being closed lost — deployed to production on 14 March, staged around Priya's Thursday-noon freeze.",
      citations: [...cite(0, "the rule itself"), ...cite(1, "deploy window"), ...cite(2, "related org note")],
    };
  }
  if (q.includes("anpr") || q.includes("plate") || q.includes("alpr")) {
    return {
      headline: "The ANPR Edge constellation",
      body: "Six months of it: the YOLOv8n fine-tune at 0.978 mAP50, the CRNN that beat Tesseract on Indian plates, the Jetson-vs-3050 TensorRT bench, and the homography fix after Rahul traced the accuracy drop to camera angle.",
      citations: [...cite(0, "strongest match"), ...cite(1, "recognition"), ...cite(2, "deployment")],
    };
  }
  if (q.includes("december")) {
    return {
      headline: "December was the retrieval rabbit hole",
      body: "A three-week reading sprint on the local RAG stack — Qdrant internals, HNSW tuning, late-interaction rerankers — plus the GraphRAG survey and the paper arguing retrieval still beats long context. It ended as the Second Brain's architecture.",
      citations: [...cite(0, "the sprint note"), ...cite(1, "key paper"), ...cite(2, "follow-on")],
    };
  }
  if (q.includes("helios") && (q.includes("architecture") || q.includes("decide") || q.includes("decision"))) {
    return {
      headline: "One bus, many agents",
      body: "Decided in January: a single orchestrator daemon with an async event bus; agents publish intents and never call each other directly. Permissions run 0–4 with hash-chained audit, and privacy tiers are enforced in the model router itself.",
      citations: [...cite(0, "the decision"), ...cite(1, "safety model"), ...cite(2, "router")],
    };
  }

  const n = top.length;
  const first = top[0];
  return {
    headline: n > 1 ? `${n} memories surfaced` : "One memory surfaced",
    body: first
      ? `The strongest thread runs through “${first.title}”. The constellation ahead is ordered by how well each memory answers you — select any star to open it.`
      : "",
    citations: top.slice(0, 3).map((t, i) => ({ nodeId: t.id, reason: i === 0 ? "strongest match" : "related" })),
  };
}

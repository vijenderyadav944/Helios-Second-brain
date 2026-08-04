/**
 * Mock corpus — a believable two-year slice of one person's mind.
 *
 * Replaced later by the FastAPI memory service; the shape is the contract.
 * Curated memories carry the demo. Generated ones give the sky its density.
 */

import type {
  Corpus,
  MemoryKind,
  MemoryLink,
  MemoryNode,
  Person,
  Space,
} from "./types";
import { gauss, makeRng, pick, range } from "./rng";

const DAY = 86_400_000;
/** Fixed "now" so the universe is identical on every load. */
export const NOW = new Date("2026-08-04T09:00:00").getTime();

export const SPACES: Space[] = [
  { id: "sp-helios", name: "Helios Core", line: "The AI operating system itself.", status: "active", gravity: 0.95 },
  { id: "sp-memory", name: "Second Brain", line: "This memory engine — the night side.", status: "active", gravity: 0.9 },
  { id: "sp-anpr", name: "ANPR Edge", line: "Number-plate recognition at the edge.", status: "active", gravity: 0.62 },
  { id: "sp-sfdc", name: "Salesforce", line: "CRM work — flows, rules, Apex.", status: "active", gravity: 0.48 },
  { id: "sp-lab", name: "Home Lab", line: "Machines, networks, the RTX 3050.", status: "active", gravity: 0.4 },
  { id: "sp-research", name: "Research", line: "Papers, models, ideas worth keeping.", status: "active", gravity: 0.55 },
  { id: "sp-career", name: "Career", line: "The longer arc.", status: "dormant", gravity: 0.22 },
  { id: "sp-personal", name: "Personal", line: "Journal, people, life.", status: "active", gravity: 0.35 },
];

export const PEOPLE: Person[] = [
  { id: "pe-rahul", name: "Rahul Verma", relation: "ANPR collaborator", spaceIds: ["sp-anpr"] },
  { id: "pe-priya", name: "Priya Sharma", relation: "Salesforce admin lead", spaceIds: ["sp-sfdc"] },
  { id: "pe-arjun", name: "Arjun Mehta", relation: "College friend · systems", spaceIds: ["sp-helios", "sp-lab"] },
  { id: "pe-sneha", name: "Sneha Iyer", relation: "Research reading group", spaceIds: ["sp-research"] },
  { id: "pe-rao", name: "Dr. Rao", relation: "Mentor", spaceIds: ["sp-career", "sp-research"] },
];

interface Curated {
  kind: MemoryKind;
  title: string;
  excerpt: string;
  tags: string[];
  source: string;
  daysAgo: number;
  weight: number;
  people?: string[];
}

const CURATED: Record<string, Curated[]> = {
  "sp-helios": [
    { kind: "note", title: "Architecture — event bus + agent mesh", excerpt: "Decision: one orchestrator daemon, async event bus, every agent a subscriber. Agents never call each other directly — they publish intents. Keeps the mesh observable and every action auditable.", tags: ["architecture", "decision", "helios"], source: "obsidian", daysAgo: 212, weight: 1 },
    { kind: "code", title: "helios/core — planner tool-calling loop", excerpt: "Planner now decomposes goals with native tool calling, validates each step against the permission engine before execution. 40 skills registered.", tags: ["python", "planner", "helios"], source: "git", daysAgo: 96, weight: 0.85 },
    { kind: "note", title: "Permission levels 0–4, undo journal", excerpt: "Level 3+ always confirms. Audit log is hash-chained; delete moves to Helios trash and registers an undo. Nothing removes bytes permanently.", tags: ["safety", "design", "helios"], source: "obsidian", daysAgo: 231, weight: 0.9 },
    { kind: "conversation", title: "Claude session — Corona shader direction", excerpt: "Settled the HUD star: H-alpha fibrils following field lines, sunspots one-per-alert, prominences when agents work. The sun's surface is system state.", tags: ["hud", "webgl", "design"], source: "helios", daysAgo: 174, weight: 0.8 },
    { kind: "note", title: "Voice — hotkey orb runs out of process", excerpt: "Tkinter insists on the main thread. The orb is its own process, just another WebSocket client of the daemon. If it crashes, Helios doesn't notice.", tags: ["voice", "architecture"], source: "obsidian", daysAgo: 88, weight: 0.7 },
    { kind: "code", title: "Model router — 42 providers, privacy tiers", excerpt: "Tier 0 on-device, tier 1 self-hosted, tier 2 cloud. Memory marked private is structurally incapable of reaching tier 2 — enforced in the router, not by convention.", tags: ["providers", "privacy", "python"], source: "git", daysAgo: 130, weight: 0.95, people: ["pe-arjun"] },
    { kind: "task", title: "Wire wake-word confidence into HUD", excerpt: "Surface openWakeWord score on the listening orb so false triggers are visible instead of mysterious.", tags: ["voice", "todo"], source: "helios", daysAgo: 12, weight: 0.5 },
    { kind: "conversation", title: "Debug — cublas64_12.dll not found", excerpt: "CUDA initialises lazily: model loads fine, first matmul explodes. Fix: prove the GPU on 200 ms of silence at startup, fall back to CPU. Install nvidia-cublas-cu12 wheels for the real speedup.", tags: ["cuda", "whisper", "debugging"], source: "helios", daysAgo: 141, weight: 0.75 },
    { kind: "note", title: "Orrery — camera flies to the working agent", excerpt: "Thirteen worlds, one per agent. Navigation is the status display. When things go quiet the camera pulls back to the whole system.", tags: ["hud", "design"], source: "obsidian", daysAgo: 160, weight: 0.7 },
    { kind: "idea", title: "Agents should dream — nightly memory consolidation", excerpt: "A 3 a.m. job that re-links the day's memories, merges duplicates, decays stale context. Like sleep, but for the mesh.", tags: ["idea", "memory"], source: "voice", daysAgo: 34, weight: 0.85 },
  ],
  "sp-memory": [
    { kind: "note", title: "Memory before notes — the founding rule", excerpt: "Don't build a notes app. Build a memory engine. Relationships before folders, context before search. The UI should feel like asking your own brain.", tags: ["philosophy", "design"], source: "obsidian", daysAgo: 41, weight: 1 },
    { kind: "note", title: "Stack — FastAPI, Qdrant, Neo4j, SQLite first", excerpt: "Local-first: SQLite + FTS5 now, Postgres later. Qdrant for vectors, Neo4j for the graph once wikilinks outgrow it. Everything behind one ingest queue.", tags: ["architecture", "stack"], source: "obsidian", daysAgo: 38, weight: 0.9 },
    { kind: "idea", title: "Temperature — recency as light", excerpt: "A memory touched yesterday burns warm gold; one from two winters ago cools to slate. The sky shows where your mind has been without being asked.", tags: ["design", "idea"], source: "voice", daysAgo: 22, weight: 0.95 },
    { kind: "conversation", title: "Claude session — one universe, four projections", excerpt: "Cosmos, graph, timeline, space are the same nodes under different layouts. Views never remount; the world rearranges. Navigation becomes cinematography.", tags: ["design", "3d"], source: "helios", daysAgo: 20, weight: 0.9 },
    { kind: "document", title: "Ingest pipeline sketch v2", excerpt: "Drop anything → OCR → metadata → embeddings → entity recognition → graph placement. No manual filing, ever. Duplicates detected by simhash.", tags: ["pipeline", "pdf"], source: "pdf", daysAgo: 30, weight: 0.8 },
    { kind: "task", title: "Define memory schema contract for core", excerpt: "MemoryNode, Space, Person, Link — freeze the shape so the Helios mesh can start writing to it.", tags: ["schema", "todo"], source: "helios", daysAgo: 8, weight: 0.6 },
    { kind: "web", title: "Andy Matuschak — evergreen notes", excerpt: "Notes should be atomic, densely linked, and written for your future self. The link structure is the thinking.", tags: ["reading", "pkm"], source: "chrome", daysAgo: 55, weight: 0.6 },
  ],
  "sp-anpr": [
    { kind: "code", title: "plate-detect — YOLOv8n fine-tune", excerpt: "mAP50 0.978 on the merged IN-plates set after 60 epochs. Small model wins on the edge box; the big one wasn't worth the thermals.", tags: ["yolo", "training", "cv"], source: "git", daysAgo: 285, weight: 0.9, people: ["pe-rahul"] },
    { kind: "note", title: "Plate OCR — CRNN beats Tesseract on Indian plates", excerpt: "Tesseract collapses on two-line and italic state fonts. CRNN with CTC, trained on synth + 4k real crops: 96.1% sequence accuracy.", tags: ["ocr", "cv"], source: "obsidian", daysAgo: 262, weight: 0.85 },
    { kind: "document", title: "Deployment — Jetson vs RTX 3050 bench", excerpt: "TensorRT INT8: 41 fps on Orin Nano, 118 fps on the 3050 desktop. Edge box stays under 15 W. Batch-1 latency is what matters at the gate.", tags: ["tensorrt", "benchmark", "edge"], source: "pdf", daysAgo: 240, weight: 0.8, people: ["pe-rahul"] },
    { kind: "conversation", title: "Rahul — camera angle kills accuracy", excerpt: "Below 20° incidence the plate skew breaks OCR. Fix was a homography rectification stage before the recognizer, not more training data.", tags: ["cv", "debugging"], source: "whatsapp", daysAgo: 250, weight: 0.7, people: ["pe-rahul"] },
    { kind: "image", title: "Night capture — IR bloom on retroreflective plates", excerpt: "850 nm illuminator overexposes the plate at close range. Auto-exposure ROI locked to the detection box fixed it.", tags: ["camera", "ir"], source: "screenshot", daysAgo: 226, weight: 0.6 },
    { kind: "task", title: "Ship v1.2 — dedupe passes across lanes", excerpt: "Same vehicle triggering both lane cameras within 900 ms should merge into one event.", tags: ["todo", "pipeline"], source: "helios", daysAgo: 190, weight: 0.5 },
  ],
  "sp-sfdc": [
    { kind: "note", title: "Validation rule — Opportunity close date", excerpt: "AND(ISCHANGED(StageName), CloseDate < TODAY(), NOT(ISPICKVAL(StageName,'Closed Lost'))) — blocks stage moves on stale opportunities unless it's being closed lost. Deployed to prod 14 Mar.", tags: ["validation-rule", "opportunity", "formula"], source: "obsidian", daysAgo: 143, weight: 0.95, people: ["pe-priya"] },
    { kind: "code", title: "Apex — bulkified lead dedupe trigger", excerpt: "Map<String,Lead> keyed on normalized email+phone, one SOQL per batch. Passed 200-record test class at 91% coverage.", tags: ["apex", "trigger"], source: "git", daysAgo: 170, weight: 0.75 },
    { kind: "note", title: "Flow vs Apex — when the admin path wins", excerpt: "Record-triggered flows for single-object updates; Apex once you touch three objects or need bulk guarantees. Priya's rule of thumb holds.", tags: ["flow", "architecture"], source: "obsidian", daysAgo: 205, weight: 0.6, people: ["pe-priya"] },
    { kind: "email", title: "Priya — sandbox refresh window", excerpt: "Full sandbox refreshes Friday 9 pm IST. Metadata deploys freeze after Thursday noon; keep the validation rule change set staged.", tags: ["sandbox", "ops"], source: "gmail", daysAgo: 146, weight: 0.5, people: ["pe-priya"] },
    { kind: "conversation", title: "Claude session — SOQL selective filters", excerpt: "Non-selective query on Task blew the 50k limit. Fix: indexed WhoId filter + LIMIT, and the report moved to async.", tags: ["soql", "debugging"], source: "helios", daysAgo: 118, weight: 0.65 },
  ],
  "sp-lab": [
    { kind: "note", title: "RTX 3050 — the little furnace", excerpt: "8 GB VRAM fits a 7B at Q5 with room for whisper-base. Undervolted to 85 W; fans stay silent under sustained inference.", tags: ["gpu", "ollama"], source: "obsidian", daysAgo: 122, weight: 0.75 },
    { kind: "note", title: "Tailscale mesh — three devices, zero config", excerpt: "Desktop, laptop, phone on one tailnet. Helios daemon bound to the tailnet IP means the phone can wake the house model from anywhere.", tags: ["network", "tailscale"], source: "obsidian", daysAgo: 98, weight: 0.6, people: ["pe-arjun"] },
    { kind: "task", title: "Move vault backups to restic + B2", excerpt: "Nightly restic snapshot of the Obsidian vault, encrypted, pruned to 30 days. Test a restore before trusting it.", tags: ["backup", "todo"], source: "helios", daysAgo: 45, weight: 0.55 },
    { kind: "web", title: "Proxmox vs bare metal for the old ThinkPad", excerpt: "Verdict: bare Debian + docker compose. One box, three services, no hypervisor tax.", tags: ["homelab", "reading"], source: "chrome", daysAgo: 210, weight: 0.4 },
  ],
  "sp-research": [
    { kind: "document", title: "Paper — Retrieval beats long context (again)", excerpt: "For personal corpora under 10M tokens, hybrid BM25+vector with reranking outperforms 1M-context stuffing on both cost and faithfulness.", tags: ["rag", "paper"], source: "pdf", daysAgo: 246, weight: 0.85, people: ["pe-sneha"] },
    { kind: "note", title: "Embeddings — small models are enough", excerpt: "bge-small at 384 dims retrieves within 2% of the large model on my note corpus. On-device embedding is solved; the interesting problem is chunking.", tags: ["embeddings", "local"], source: "obsidian", daysAgo: 243, weight: 0.8 },
    { kind: "document", title: "Paper — GraphRAG survey notes", excerpt: "Community detection over entity graphs gives answers global search can't. Maps directly onto the wikilink structure I already have.", tags: ["graphrag", "paper"], source: "pdf", daysAgo: 238, weight: 0.75, people: ["pe-sneha"] },
    { kind: "note", title: "December reading sprint — local RAG stack", excerpt: "Three weeks down the rabbit hole: Qdrant internals, HNSW tuning, late-interaction rerankers. Conclusion drove the Second Brain stack choice.", tags: ["rag", "qdrant", "reading"], source: "obsidian", daysAgo: 232, weight: 0.9 },
    { kind: "conversation", title: "Reading group — do LLMs need episodic memory?", excerpt: "Sneha's take: semantic memory is solved by retrieval; episodic needs timestamps and place. Exactly what the timeline view encodes.", tags: ["memory", "discussion"], source: "meet", daysAgo: 156, weight: 0.7, people: ["pe-sneha", "pe-rao"] },
    { kind: "idea", title: "Forgetting curves as a feature", excerpt: "Ebbinghaus decay as relevance signal: memories you never revisit should dim, not vanish. Resurfacing is spaced repetition for your own life.", tags: ["idea", "memory"], source: "voice", daysAgo: 150, weight: 0.8 },
  ],
  "sp-career": [
    { kind: "document", title: "Resume — v7, systems-first rewrite", excerpt: "Led with Helios and the ANPR edge deployment. Dr. Rao: 'State what ran in production, not what you studied.'", tags: ["resume"], source: "pdf", daysAgo: 320, weight: 0.7, people: ["pe-rao"] },
    { kind: "note", title: "Dr. Rao — depth compounds, breadth decays", excerpt: "His advice: pick the two threads you'd do unpaid — agents and edge CV — and go embarrassingly deep. Everything else is interviews.", tags: ["advice", "mentor"], source: "obsidian", daysAgo: 310, weight: 0.85, people: ["pe-rao"] },
    { kind: "task", title: "Write the Helios devlog post", excerpt: "Long-form: what building a 14-agent OS taught me about permission systems. Publish before it feels finished.", tags: ["writing", "todo"], source: "helios", daysAgo: 60, weight: 0.6 },
  ],
  "sp-personal": [
    { kind: "note", title: "Journal — the quiet after shipping voice", excerpt: "First morning Helios answered out loud from across the room. Sat with coffee and didn't open the laptop for an hour. Worth remembering the feeling, not just the commit.", tags: ["journal"], source: "obsidian", daysAgo: 86, weight: 0.8 },
    { kind: "image", title: "Whiteboard — the second brain sketch", excerpt: "The original marker sketch: a sun, a sky of stars, an arrow labelled 'everything I forget'. This whole project in one photo.", tags: ["photo", "origin"], source: "photos", daysAgo: 44, weight: 0.85 },
    { kind: "voice", title: "Voice memo — walk, thinking about memory", excerpt: "\"…it shouldn't feel like search. It should feel like the answer was already on its way to you…\"", tags: ["voice", "idea"], source: "voice", daysAgo: 27, weight: 0.7 },
    { kind: "note", title: "Books — The Extended Mind, finished", excerpt: "Clark & Chalmers were right in '98: the notebook is part of the mind. I'm just building the notebook they meant.", tags: ["reading", "books"], source: "obsidian", daysAgo: 133, weight: 0.6 },
  ],
};

/* ————— generated filler — gives the sky density ————— */

const FILLER: Record<string, { kinds: MemoryKind[]; titles: [string, string][]; sources: string[] }> = {
  "sp-helios": {
    kinds: ["code", "note", "conversation", "task"],
    sources: ["git", "obsidian", "helios"],
    titles: [
      ["Commit — %s", "Refactor of the %s path; tests green, latency flat."],
      ["Skill — %s", "Registered under the permission engine at level 2."],
      ["Debug note — %s", "Root cause written down so future-me stops re-deriving it."],
      ["Session — %s", "Working conversation with the planner about %s."],
    ],
  },
  "sp-memory": {
    kinds: ["note", "idea", "web", "conversation"],
    sources: ["obsidian", "chrome", "helios", "voice"],
    titles: [
      ["Design note — %s", "One decision, one paragraph, linked to its reasons."],
      ["Reference — %s", "Kept for the ingest pipeline design."],
      ["Idea — %s", "Unfiltered; the nightly consolidation can judge it."],
    ],
  },
  "sp-anpr": {
    kinds: ["code", "image", "note", "task"],
    sources: ["git", "screenshot", "obsidian"],
    titles: [
      ["Run — %s", "Training run logged; metrics in the run folder."],
      ["Capture — %s", "Field footage for the evaluation set."],
      ["Note — %s", "Deployment observation from the gate camera."],
    ],
  },
  "sp-sfdc": {
    kinds: ["note", "email", "task", "code"],
    sources: ["obsidian", "gmail", "git"],
    titles: [
      ["Ticket — %s", "Scoped, estimated, waiting on the Thursday freeze."],
      ["Note — %s", "Org quirk documented before it bites again."],
      ["Thread — %s", "Decision preserved from the email chain."],
    ],
  },
  "sp-lab": {
    kinds: ["note", "web", "task", "image"],
    sources: ["obsidian", "chrome", "screenshot"],
    titles: [
      ["Setup — %s", "Config captured while it still made sense."],
      ["Bench — %s", "Numbers before and after, same workload."],
      ["Bookmark — %s", "Saved for the next lab weekend."],
    ],
  },
  "sp-research": {
    kinds: ["document", "web", "note", "conversation"],
    sources: ["pdf", "chrome", "obsidian", "meet"],
    titles: [
      ["Paper — %s", "Skimmed; two ideas worth stealing, marked inline."],
      ["Notes — %s", "Reading notes, linked into the graph."],
      ["Clip — %s", "Saved from the reading-group thread."],
    ],
  },
  "sp-career": {
    kinds: ["note", "document", "web"],
    sources: ["obsidian", "pdf", "chrome"],
    titles: [
      ["Note — %s", "For the longer arc."],
      ["Draft — %s", "Second pass still owed."],
    ],
  },
  "sp-personal": {
    kinds: ["note", "image", "voice", "idea"],
    sources: ["obsidian", "photos", "voice"],
    titles: [
      ["Journal — %s", "A day worth a paragraph."],
      ["Photo — %s", "Kept for the feeling, not the pixels."],
      ["Memo — %s", "Thirty seconds of thinking out loud."],
    ],
  },
};

const TOPIC_WORDS: Record<string, string[]> = {
  "sp-helios": ["event bus", "audit chain", "orrery camera", "wake word", "skill registry", "undo journal", "provider catalog", "corona fibrils", "hotkey orb", "agent mesh", "planner retries", "tts cache", "screen tree", "intent routing", "health probes"],
  "sp-memory": ["chunking", "entity linking", "simhash dedupe", "vault watcher", "ingest queue", "timeline zoom", "graph layout", "recall ranking", "constellation lines", "ocr pass", "embedding cache", "privacy tiers"],
  "sp-anpr": ["lane merge", "night set", "plate skew", "int8 calib", "gate latency", "orin thermal", "synth plates", "tracker ids", "exposure roi", "state fonts"],
  "sp-sfdc": ["stage gates", "lead routing", "dedupe rules", "report limits", "sandbox seed", "profile audit", "flow errors", "cpq quirks", "field history"],
  "sp-lab": ["tailnet dns", "restic prune", "fan curve", "docker compose", "vram budget", "power draw", "ssd health", "router firmware"],
  "sp-research": ["hnsw params", "rerankers", "graph communities", "chunk overlap", "eval harness", "context rot", "memory benchmarks", "late interaction", "hybrid search"],
  "sp-career": ["portfolio", "devlog", "referrals", "interview prep", "open source"],
  "sp-personal": ["morning walk", "sunday reset", "family call", "old photos", "reading list", "late night idea"],
};

function buildFiller(spaceId: string, count: number, rngSeed: number): MemoryNode[] {
  const rng = makeRng(rngSeed);
  const spec = FILLER[spaceId];
  const topics = TOPIC_WORDS[spaceId];
  if (!spec || !topics) return [];
  const out: MemoryNode[] = [];
  for (let i = 0; i < count; i++) {
    const t = pick(rng, spec.titles);
    const topic = pick(rng, topics);
    // activity waves: cluster around a few bursts + uniform tail
    const burst = rng() < 0.6;
    const daysAgo = burst
      ? Math.max(1, Math.abs(gauss(rng, pick(rng, [15, 60, 145, 240, 400, 560]), 26)))
      : range(rng, 1, 720);
    const created = NOW - daysAgo * DAY;
    const touchedAgo = rng() < 0.25 ? Math.max(0.5, daysAgo * rng() * 0.4) : daysAgo;
    out.push({
      id: `m-${spaceId.slice(3)}-${i}`,
      kind: pick(rng, spec.kinds),
      title: t[0].replace("%s", topic),
      excerpt: t[1].replace("%s", topic),
      spaceId,
      personIds: [],
      tags: [topic.split(" ")[0] ?? topic],
      source: pick(rng, spec.sources),
      createdAt: created,
      lastTouchedAt: NOW - touchedAgo * DAY,
      weight: range(rng, 0.15, 0.55),
    });
  }
  return out;
}

/** Free-floating memories that belong to no space — the deep field. */
function buildDeepField(count: number): MemoryNode[] {
  const rng = makeRng(777);
  const scraps: [MemoryKind, string, string, string][] = [
    ["web", "Clip — %s", "Saved in passing; unfiled by design.", "chrome"],
    ["idea", "Stray idea — %s", "Arrived unannounced. Kept before it left.", "voice"],
    ["image", "Screenshot — %s", "Context long gone; the pixels remember.", "screenshot"],
    ["note", "Loose note — %s", "Wrote it on the nearest surface.", "obsidian"],
  ];
  const topics = ["typography", "orbital mechanics", "coffee ratios", "old trains", "map projections", "shader tricks", "keyboard layouts", "birdsong", "city lights", "dust on lenses", "slow tools", "night trains", "libraries", "monsoon", "half-remembered songs", "graph paper", "airports at 2am", "stone inscriptions", "radio static", "notebooks"];
  const out: MemoryNode[] = [];
  for (let i = 0; i < count; i++) {
    const s = pick(rng, scraps);
    const topic = pick(rng, topics);
    const daysAgo = range(rng, 2, 730);
    out.push({
      id: `m-field-${i}`,
      kind: s[0],
      title: s[1].replace("%s", topic),
      excerpt: s[2],
      spaceId: null,
      personIds: [],
      tags: [topic.split(" ")[0] ?? topic],
      source: s[3],
      createdAt: NOW - daysAgo * DAY,
      lastTouchedAt: NOW - daysAgo * DAY,
      weight: range(rng, 0.1, 0.3),
    });
  }
  return out;
}

function buildLinks(memories: MemoryNode[]): MemoryLink[] {
  const links: MemoryLink[] = [];
  const bySpace = new Map<string, MemoryNode[]>();
  for (const m of memories) {
    if (!m.spaceId) continue;
    const arr = bySpace.get(m.spaceId) ?? [];
    arr.push(m);
    bySpace.set(m.spaceId, arr);
  }
  const rng = makeRng(4242);
  // within each space: chain by time + a few skips — constellation structure
  for (const arr of bySpace.values()) {
    const sorted = [...arr].sort((a, b) => a.createdAt - b.createdAt);
    for (let i = 1; i < sorted.length; i++) {
      const a = sorted[i - 1];
      const b = sorted[i];
      if (a && b && rng() < 0.55) links.push({ a: a.id, b: b.id, kind: "temporal" });
    }
    for (let i = 0; i < Math.floor(sorted.length * 0.25); i++) {
      const a = pick(rng, sorted);
      const b = pick(rng, sorted);
      if (a.id !== b.id) links.push({ a: a.id, b: b.id, kind: "semantic" });
    }
  }
  // A few genuine cross-space bridges — the ideas that turned out to be the
  // same idea. Kept rare on purpose: everything connected to everything is
  // the same as nothing connected at all.
  const curatedIds = memories.filter((m) => m.weight >= 0.75);
  for (let i = 0; i < 16; i++) {
    const a = pick(rng, curatedIds);
    const b = pick(rng, curatedIds);
    if (a.id !== b.id && a.spaceId !== b.spaceId) links.push({ a: a.id, b: b.id, kind: "reference" });
  }
  return links;
}

export function buildCorpus(): Corpus {
  const memories: MemoryNode[] = [];
  let ci = 0;
  for (const [spaceId, items] of Object.entries(CURATED)) {
    for (const c of items) {
      memories.push({
        id: `m-c-${ci++}`,
        kind: c.kind,
        title: c.title,
        excerpt: c.excerpt,
        spaceId,
        personIds: c.people ?? [],
        tags: c.tags,
        source: c.source,
        createdAt: NOW - c.daysAgo * DAY,
        lastTouchedAt: NOW - Math.max(0.5, c.daysAgo * 0.35) * DAY,
        weight: c.weight,
      });
    }
  }
  const fillerCounts: Record<string, number> = {
    "sp-helios": 96, "sp-memory": 64, "sp-anpr": 66, "sp-sfdc": 52,
    "sp-lab": 44, "sp-research": 72, "sp-career": 22, "sp-personal": 46,
  };
  let seed = 100;
  for (const [spaceId, count] of Object.entries(fillerCounts)) {
    memories.push(...buildFiller(spaceId, count, seed++));
  }
  memories.push(...buildDeepField(90));
  return { spaces: SPACES, people: PEOPLE, memories, links: buildLinks(memories) };
}

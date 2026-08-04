/**
 * Domain model for HELIOS Memory.
 *
 * These types mirror what the eventual FastAPI backend will serve.
 * The UI is built against this contract; only the data source changes later.
 */

export type MemoryKind =
  | "note"
  | "document"
  | "image"
  | "conversation"
  | "code"
  | "email"
  | "voice"
  | "web"
  | "idea"
  | "task";

export type NodeCategory = "memory" | "space" | "person";

export interface Space {
  id: string;
  name: string;
  /** One line of what this world is. */
  line: string;
  status: "active" | "dormant" | "archived";
  /** 0..1 — how much of the user's recent attention lives here. */
  gravity: number;
}

export interface Person {
  id: string;
  name: string;
  relation: string;
  spaceIds: string[];
}

export interface MemoryNode {
  id: string;
  kind: MemoryKind;
  title: string;
  excerpt: string;
  spaceId: string | null;
  personIds: string[];
  tags: string[];
  /** Where this memory came from. */
  source: string;
  createdAt: number;
  lastTouchedAt: number;
  /** 0..1 — importance; drives visual size. */
  weight: number;
  /** True for anything ingested this session (import demo). */
  fresh?: boolean;
}

export type LinkKind = "reference" | "semantic" | "person" | "temporal";

export interface MemoryLink {
  a: string;
  b: string;
  kind: LinkKind;
}

export interface Corpus {
  spaces: Space[];
  people: Person[];
  memories: MemoryNode[];
  links: MemoryLink[];
}

export type ViewId = "cosmos" | "graph" | "timeline" | "spaces" | "inbox" | "vault";

export interface RecallCitation {
  nodeId: string;
  reason: string;
}

export interface RecallAnswer {
  headline: string;
  body: string;
  citations: RecallCitation[];
}

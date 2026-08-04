/**
 * NodeField — one universe, four projections.
 *
 * Every memory, space and person is a node with a position in typed arrays.
 * Each view (cosmos / graph / timeline / space-focus) is only a different set
 * of layout targets for the same nodes; per-frame springs glide nodes between
 * them, so navigation is cinematography, never a remount.
 */

import type { Corpus, MemoryKind, MemoryNode, ViewId } from "./types";
import { buildCorpus, NOW } from "./corpus";
import { gauss, makeRng, range } from "./rng";

const DAY = 86_400_000;

/**
 * Timeline bands.
 *
 * Ten file types is a filing cabinet. Four kinds of activity is a life:
 * what you thought, who you talked to, what you built, what you took in.
 * The band a period fills tells you what that stretch of time actually was.
 */
export const BANDS = [
  { id: "thought", label: "Thought", kinds: ["idea", "note"] },
  { id: "talk", label: "Talk", kinds: ["conversation", "email", "voice"] },
  { id: "work", label: "Work", kinds: ["code", "task"] },
  { id: "intake", label: "Taken in", kinds: ["document", "web", "image"] },
] as const satisfies readonly { id: string; label: string; kinds: readonly MemoryKind[] }[];

export const KIND_LANE: Record<MemoryKind, number> = {
  idea: 1.5, note: 1.5,
  conversation: 0.5, email: 0.5, voice: 0.5,
  code: -0.5, task: -0.5,
  document: -1.5, web: -1.5, image: -1.5,
};

/** World units between timeline bands. */
export const LANE_GAP = 2.15;

export interface FieldNode {
  id: string;
  category: "memory" | "space" | "person";
  memory?: MemoryNode;
}

export class NodeField {
  corpus: Corpus;
  nodes: FieldNode[] = [];
  indexOf = new Map<string, number>();
  count = 0;
  /** allocated slots — leaves room for live imports */
  capacity = 0;
  /** set when static attributes (size/temp) change, e.g. after an import */
  staticDirty = false;

  /** current position, xyz */
  pos!: Float32Array;
  /** view-layout targets */
  layoutCosmos!: Float32Array;
  layoutGraph!: Float32Array;
  layoutTimeline!: Float32Array;
  /** dynamic override (space focus, recall) — NaN means "no override" */
  override!: Float32Array;

  /** 0..1 warm→ this drives color temperature */
  temp!: Float32Array;
  size!: Float32Array;
  phase!: Float32Array;
  /** presence 0..1 (dimmed during recall etc.) — current and target */
  focus!: Float32Array;
  focusTarget!: Float32Array;
  /** per-node spring rate variation — organic, not military */
  rate!: Float32Array;

  spaceCenter = new Map<string, [number, number, number]>();
  memberIds = new Map<string, string[]>();

  /** timeline mapping */
  t0: number;
  t1: number;
  /** "now" for this corpus — the demo sky is fixed, a real vault is live */
  now: number;
  /** true when showing the sample corpus rather than a real vault */
  demo: boolean;
  readonly TIME_X0 = -46;
  readonly TIME_X1 = 46;

  constructor(corpus?: Corpus) {
    // The demo sky is frozen at a fixed date so it always reads the same;
    // a real vault is live, so it runs on the real clock.
    this.demo = corpus === undefined;
    this.corpus = corpus ?? buildCorpus();
    const { memories, spaces, people } = this.corpus;
    const newest = memories.length ? Math.max(...memories.map((m) => m.createdAt)) : 0;
    this.now = Math.max(this.demo ? NOW : Date.now(), newest);
    this.t0 = memories.length
      ? Math.min(...memories.map((m) => m.createdAt)) - 12 * DAY
      : this.now - 365 * DAY;
    this.t1 = this.now + 20 * DAY;

    for (const m of memories) this.nodes.push({ id: m.id, category: "memory", memory: m });
    for (const s of spaces) this.nodes.push({ id: s.id, category: "space" });
    for (const p of people) this.nodes.push({ id: p.id, category: "person" });
    this.count = this.nodes.length;
    this.nodes.forEach((n, i) => this.indexOf.set(n.id, i));

    const n = this.count;
    const cap = (this.capacity = n + 16);
    this.pos = new Float32Array(cap * 3);
    this.layoutCosmos = new Float32Array(cap * 3);
    this.layoutGraph = new Float32Array(cap * 3);
    this.layoutTimeline = new Float32Array(cap * 3);
    this.override = new Float32Array(cap * 3).fill(NaN);
    this.temp = new Float32Array(cap);
    this.size = new Float32Array(cap);
    this.phase = new Float32Array(cap);
    this.focus = new Float32Array(cap);
    this.focus.fill(1, 0, n);
    this.focusTarget = new Float32Array(cap);
    this.focusTarget.fill(1, 0, n);
    this.rate = new Float32Array(cap).fill(1);

    for (const s of spaces) {
      this.memberIds.set(
        s.id,
        memories.filter((m) => m.spaceId === s.id).map((m) => m.id)
      );
    }

    this.computeStatic();
    this.computeCosmos();
    this.computeTimeline();
    this.computeGraph();
    // start at cosmos
    this.pos.set(this.layoutCosmos);
  }

  private computeStatic() {
    const rng = makeRng(9001);
    this.nodes.forEach((node, i) => {
      this.phase[i] = rng() * Math.PI * 2;
      this.rate[i] = range(rng, 0.85, 1.25);
      if (node.category === "memory" && node.memory) {
        const m = node.memory;
        const ageDays = (this.now - m.lastTouchedAt) / DAY;
        // temperature: 1 = touched now, 0 = two years cold (log-ish falloff)
        this.temp[i] = Math.max(0, Math.min(1, 1 - Math.log10(1 + ageDays) / Math.log10(730)));
        this.size[i] = 0.55 + m.weight * 1.75;
      } else if (node.category === "space") {
        this.temp[i] = 0.85;
        this.size[i] = 0;
      } else {
        this.temp[i] = 0.6;
        this.size[i] = 1.6;
      }
    });
  }

  private computeCosmos() {
    const { spaces, people, memories } = this.corpus;
    const rng = makeRng(31337);

    // Worlds sit on a slow two-armed spiral: the ones holding your attention
    // ride close to the centre, dormant ones drift out to the rim. Each is
    // lifted off the galactic plane so the disc reads as volume, not a line.
    const byGravity = [...spaces].sort((a, b) => b.gravity - a.gravity);
    const lift = [6.5, -5.0, 2.2, -7.5, 8.2, -2.6, 4.6, -8.6];
    byGravity.forEach((s, si) => {
      const t = si / Math.max(1, byGravity.length - 1);
      const arm = si % 2 === 0 ? 0 : Math.PI;
      const angle = arm + t * 2.35 + 0.5;
      const radius = 15 + t * 24;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      const y = (lift[si % lift.length] ?? 0) + gauss(rng, 0, 0.8);
      this.spaceCenter.set(s.id, [x, y, z]);
      this.setXYZ(this.layoutCosmos, this.idx(s.id), x, y, z);
    });

    for (const m of memories) {
      const i = this.idx(m.id);
      if (m.spaceId) {
        const c = this.spaceCenter.get(m.spaceId);
        if (!c) continue;
        const spread = 3.8 + (1 - m.weight) * 3.0;
        this.setXYZ(
          this.layoutCosmos, i,
          c[0] + gauss(rng, 0, spread),
          c[1] + gauss(rng, 0, spread * 0.62),
          c[2] + gauss(rng, 0, spread)
        );
      } else {
        // deep field — a wide thin shell around everything
        const a = rng() * Math.PI * 2;
        const r = range(rng, 46, 74);
        this.setXYZ(this.layoutCosmos, i, Math.cos(a) * r, gauss(rng, 0, 12), Math.sin(a) * r * 0.9);
      }
    }

    for (const p of people) {
      const i = this.idx(p.id);
      const centers = p.spaceIds
        .map((sid) => this.spaceCenter.get(sid))
        .filter((c): c is [number, number, number] => !!c);
      if (centers.length) {
        const cx = centers.reduce((s, c) => s + c[0], 0) / centers.length;
        const cy = centers.reduce((s, c) => s + c[1], 0) / centers.length;
        const cz = centers.reduce((s, c) => s + c[2], 0) / centers.length;
        this.setXYZ(this.layoutCosmos, i, cx + gauss(rng, 0, 2), cy + 2.5 + gauss(rng, 0, 1), cz + gauss(rng, 0, 2));
      } else {
        this.setXYZ(this.layoutCosmos, i, gauss(rng, 0, 6), gauss(rng, 0, 3), gauss(rng, 0, 6));
      }
    }
  }

  private computeTimeline() {
    const rng = makeRng(555);
    const span = this.t1 - this.t0;
    this.nodes.forEach((node, i) => {
      if (node.category === "memory" && node.memory) {
        const m = node.memory;
        const x = this.TIME_X0 + ((m.createdAt - this.t0) / span) * (this.TIME_X1 - this.TIME_X0);
        const lane = KIND_LANE[m.kind] * LANE_GAP;
        this.setXYZ(this.layoutTimeline, i, x, lane + gauss(rng, 0, 0.62), gauss(rng, 0, 1.8));
      } else if (node.category === "space") {
        // worlds keep their place in time but are not drawn here
        const members = (this.memberIds.get(node.id) ?? [])
          .map((id) => this.corpus.memories[this.memIndex.get(id) ?? -1])
          .filter((m): m is MemoryNode => !!m);
        const med = members.length
          ? members.map((m) => m.createdAt).sort((a, b) => a - b)[Math.floor(members.length / 2)] ??
            this.now
          : this.now;
        const x = this.TIME_X0 + ((med - this.t0) / span) * (this.TIME_X1 - this.TIME_X0);
        this.setXYZ(this.layoutTimeline, i, x, 0, -6);
      } else {
        // A person isn't something you made, but they belong where the talking
        // happened — so they ride in the Talk band rather than off on their own.
        const anchor = this.corpus.memories.filter((m) => m.personIds.includes(node.id));
        const when = anchor.length
          ? anchor.reduce((sum, m) => sum + m.createdAt, 0) / anchor.length
          : this.now;
        const x = this.TIME_X0 + ((when - this.t0) / span) * (this.TIME_X1 - this.TIME_X0);
        this.setXYZ(this.layoutTimeline, i, x, 0.5 * LANE_GAP + 0.9, -3);
      }
    });
  }

  private memIndex = new Map<string, number>(
    // filled in constructor order below
  );

  /**
   * Graph layout — a grouped force simulation.
   *
   * Communities are the thing worth seeing, so they are separated first:
   * each world gets a well-spaced anchor, its memories relax around it, and
   * only then do the link springs pull related things toward each other.
   * Repulsion is sampled and scaled to approximate the full n-body sum.
   */
  private computeGraph() {
    this.corpus.memories.forEach((m, i) => this.memIndex.set(m.id, i));

    const n = this.count;
    const spaces = this.corpus.spaces;
    const rng = makeRng(2024);
    const posn = new Float32Array(n * 3);
    const vel = new Float32Array(n * 3);

    // 1. anchors on a wide, gently domed ring — communities never overlap
    const anchorPos = new Map<string, [number, number, number]>();
    spaces.forEach((s, si) => {
      const a = (si / spaces.length) * Math.PI * 2 + 0.25;
      const r = 26 + (si % 2 === 0 ? 0 : 5.5);
      anchorPos.set(s.id, [Math.cos(a) * r, (si % 3) * 3.4 - 3.4, Math.sin(a) * r]);
    });

    // 2. seed: members scattered tightly around their anchor
    const clusterOf = new Int32Array(n).fill(-1);
    this.nodes.forEach((node, i) => {
      let c: [number, number, number] | undefined;
      let sIdx = -1;
      if (node.category === "space") {
        c = anchorPos.get(node.id);
        sIdx = spaces.findIndex((s) => s.id === node.id);
      } else if (node.category === "memory" && node.memory?.spaceId) {
        c = anchorPos.get(node.memory.spaceId);
        sIdx = spaces.findIndex((s) => s.id === node.memory!.spaceId);
      } else if (node.category === "person") {
        const first = this.corpus.people.find((p) => p.id === node.id)?.spaceIds[0];
        if (first) {
          c = anchorPos.get(first);
          sIdx = spaces.findIndex((s) => s.id === first);
        }
      }
      clusterOf[i] = sIdx;
      const base = c ?? [0, 0, 0];
      const spread = c ? 5 : 46;
      posn[i * 3] = base[0] + gauss(rng, 0, spread);
      posn[i * 3 + 1] = base[1] + gauss(rng, 0, c ? 2.6 : 8);
      posn[i * 3 + 2] = base[2] + gauss(rng, 0, spread);
    });

    const springs: [number, number, number][] = []; // a, b, rest
    for (const l of this.corpus.links) {
      const a = this.indexOf.get(l.a);
      const b = this.indexOf.get(l.b);
      if (a === undefined || b === undefined) continue;
      const cross = clusterOf[a] !== clusterOf[b];
      springs.push([a, b, cross ? 22 : 4.2]);
    }
    for (const p of this.corpus.people) {
      const pi = this.indexOf.get(p.id);
      if (pi === undefined) continue;
      for (const sid of p.spaceIds) {
        const si = this.indexOf.get(sid);
        if (si !== undefined) springs.push([pi, si, 6]);
      }
    }

    const ITER = 150;
    const SAMPLE = 26;
    const repScale = (n / SAMPLE) * 0.0016;

    for (let it = 0; it < ITER; it++) {
      const cool = 0.35 + 0.65 * (1 - it / ITER);
      for (let i = 0; i < n; i++) {
        const ix = i * 3;
        for (let s = 0; s < SAMPLE; s++) {
          const j = Math.floor(rng() * n);
          if (j === i) continue;
          const jx = j * 3;
          let dx = posn[ix]! - posn[jx]!;
          let dy = posn[ix + 1]! - posn[jx + 1]!;
          let dz = posn[ix + 2]! - posn[jx + 2]!;
          const d2 = dx * dx + dy * dy + dz * dz + 0.6;
          const d = Math.sqrt(d2);
          const f = Math.min(3.5, 90 / d2) * repScale * cool;
          dx /= d; dy /= d; dz /= d;
          vel[ix] = vel[ix]! + dx * f;
          vel[ix + 1] = vel[ix + 1]! + dy * f * 0.45;
          vel[ix + 2] = vel[ix + 2]! + dz * f;
        }
        // hold each node near its community's anchor
        const ci = clusterOf[i]!;
        if (ci >= 0) {
          const a = anchorPos.get(spaces[ci]!.id)!;
          const isAnchor = this.nodes[i]!.category === "space";
          const k = isAnchor ? 0.09 : 0.0075;
          vel[ix] = vel[ix]! + (a[0] - posn[ix]!) * k;
          vel[ix + 1] = vel[ix + 1]! + (a[1] - posn[ix + 1]!) * k * 1.6;
          vel[ix + 2] = vel[ix + 2]! + (a[2] - posn[ix + 2]!) * k;
        } else {
          // unfiled memories drift to the outer field
          const rad = Math.hypot(posn[ix]!, posn[ix + 2]!) || 1;
          const want = 46;
          const pull = (want - rad) * 0.004;
          vel[ix] = vel[ix]! + (posn[ix]! / rad) * pull;
          vel[ix + 2] = vel[ix + 2]! + (posn[ix + 2]! / rad) * pull;
          vel[ix + 1] = vel[ix + 1]! - posn[ix + 1]! * 0.004;
        }
      }
      for (const [a, b, rest] of springs) {
        const ax = a * 3, bx = b * 3;
        const dx = posn[bx]! - posn[ax]!;
        const dy = posn[bx + 1]! - posn[ax + 1]!;
        const dz = posn[bx + 2]! - posn[ax + 2]!;
        const d = Math.sqrt(dx * dx + dy * dy + dz * dz) + 1e-4;
        const f = (d - rest) * 0.010;
        const ux = (dx / d) * f, uy = (dy / d) * f * 0.5, uz = (dz / d) * f;
        vel[ax] = vel[ax]! + ux; vel[ax + 1] = vel[ax + 1]! + uy; vel[ax + 2] = vel[ax + 2]! + uz;
        vel[bx] = vel[bx]! - ux; vel[bx + 1] = vel[bx + 1]! - uy; vel[bx + 2] = vel[bx + 2]! - uz;
      }
      for (let i = 0; i < n * 3; i++) {
        const v = Math.max(-2.5, Math.min(2.5, vel[i]!));
        posn[i] = posn[i]! + v;
        vel[i] = v * 0.82;
      }
    }
    this.layoutGraph.set(posn);
  }

  /* ————— runtime ————— */

  idx(id: string): number {
    const i = this.indexOf.get(id);
    if (i === undefined) throw new Error(`unknown node ${id}`);
    return i;
  }

  setXYZ(arr: Float32Array, i: number, x: number, y: number, z: number) {
    arr[i * 3] = x;
    arr[i * 3 + 1] = y;
    arr[i * 3 + 2] = z;
  }

  layoutFor(view: ViewId): Float32Array {
    if (view === "graph") return this.layoutGraph;
    if (view === "timeline") return this.layoutTimeline;
    return this.layoutCosmos;
  }

  clearOverride() {
    this.override.fill(NaN);
  }

  /**
   * Step inside a world.
   *
   * Its memories lift into an orbital shell around the planet, and everything
   * outside recedes — that fall-away is what makes it a room rather than a
   * closer look at the same sky.
   */
  focusSpace(spaceId: string) {
    this.clearOverride();
    const c = this.spaceCenter.get(spaceId);
    const members = this.memberIds.get(spaceId);
    if (!c || !members) return;

    this.setFocusAll(0.16);
    this.setFocusFor([spaceId, ...members], 1);
    for (const person of this.corpus.people) {
      if (person.spaceIds.includes(spaceId)) this.setFocusFor([person.id], 1);
    }
    const golden = Math.PI * (3 - Math.sqrt(5));
    const sorted = [...members].sort((a, b) => {
      const ma = this.corpus.memories[this.memIndex.get(a) ?? 0];
      const mb = this.corpus.memories[this.memIndex.get(b) ?? 0];
      return (mb?.weight ?? 0) - (ma?.weight ?? 0);
    });
    sorted.forEach((id, k) => {
      const i = this.idx(id);
      const t = members.length <= 1 ? 0 : k / (members.length - 1);
      const inc = Math.acos(1 - 2 * t);
      const az = golden * k;
      const r = 5.2 + t * 4.6;
      this.setXYZ(
        this.override, i,
        c[0] + r * Math.sin(inc) * Math.cos(az),
        c[1] + r * Math.cos(inc) * 0.72,
        c[2] + r * Math.sin(inc) * Math.sin(az)
      );
    });
  }

  /**
   * Bring the answer forward.
   *
   * The strongest match takes the centre and the rest ring around it, so the
   * shape itself says which memory answered the question. The ring bows away
   * from the camera at its edges, keeping it a constellation in space rather
   * than a poster stuck to the lens.
   */
  presentMatches(
    matchIds: string[],
    camPos: [number, number, number],
    camDir: [number, number, number]
  ) {
    this.clearOverride();
    const [px, py, pz] = camPos;
    const [dx, dy, dz] = camDir;
    // screen-right in world space, for a camera that never rolls
    const rx = dz;
    const rz = -dx;
    const rl = Math.hypot(rx, rz) || 1;
    const R = 16;
    // biased right of centre so the answer note has the left of the frame
    const BIAS = 4.5;
    const cx = px + dx * R + (rx / rl) * BIAS;
    const cy = py + dy * R;
    const cz = pz + dz * R + (rz / rl) * BIAS;

    const place = (i: number, ox: number, oy: number) => {
      const bow = -(ox * ox + oy * oy) * 0.02;
      this.setXYZ(
        this.override, i,
        cx + (rx / rl) * ox + dx * bow,
        cy + oy + dy * bow,
        cz + (rz / rl) * ox + dz * bow
      );
    };

    const [best, ...rest] = matchIds;
    if (best === undefined) return;
    place(this.idx(best), 0, 0);

    // one ring up to six, two rings beyond that
    const inner = rest.slice(0, 6);
    const outer = rest.slice(6);
    inner.forEach((id, k) => {
      const a = (k / Math.max(1, inner.length)) * Math.PI * 2 - Math.PI / 2;
      place(this.idx(id), Math.cos(a) * 5.4, Math.sin(a) * 3.9);
    });
    outer.forEach((id, k) => {
      const a = (k / Math.max(1, outer.length)) * Math.PI * 2 - Math.PI / 2 + 0.4;
      place(this.idx(id), Math.cos(a) * 9.6, Math.sin(a) * 6.8);
    });
  }

  setFocusAll(v: number) {
    this.focusTarget.fill(v, 0, this.count);
  }

  setFocusFor(ids: string[], v: number) {
    for (const id of ids) {
      const i = this.indexOf.get(id);
      if (i !== undefined) this.focusTarget[i] = v;
    }
  }

  /** A newly ingested memory becomes a warm star near the centre of the sky. */
  addImported(
    title: string,
    camPos: [number, number, number],
    camDir: [number, number, number],
    content: {
      kind: MemoryNode["kind"];
      excerpt: string;
      tags: string[];
      source: string;
    }
  ): string | null {
    if (this.count >= this.capacity) return null;
    const i = this.count++;
    const id = `m-import-${i}`;
    const kind = content.kind;
    const excerpt = content.excerpt.replace(/\s+/g, " ").trim();
    const memory: MemoryNode = {
      id,
      kind,
      title,
      excerpt: excerpt.length > 320 ? `${excerpt.slice(0, 319).trimEnd()}…` : excerpt,
      spaceId: null,
      personIds: [],
      tags: content.tags,
      source: content.source,
      createdAt: this.now,
      lastTouchedAt: this.now,
      weight: 0.62,
      fresh: true,
    };
    this.corpus.memories.push(memory);
    this.nodes.push({ id, category: "memory", memory });
    this.indexOf.set(id, i);

    const rng = makeRng(1000 + i);
    // born at the camera's hands, settles into the near sky
    this.pos[i * 3] = camPos[0] + camDir[0] * 7;
    this.pos[i * 3 + 1] = camPos[1] + camDir[1] * 7;
    this.pos[i * 3 + 2] = camPos[2] + camDir[2] * 7;
    const a = rng() * Math.PI * 2;
    const r = range(rng, 7, 12);
    this.setXYZ(this.layoutCosmos, i, Math.cos(a) * r, range(rng, 1, 4), Math.sin(a) * r * 0.9);
    this.setXYZ(this.layoutGraph, i, Math.cos(a) * r * 0.8, range(rng, 0, 3), Math.sin(a) * r * 0.8);
    const span = this.t1 - this.t0;
    const tx = this.TIME_X0 + ((this.now - this.t0) / span) * (this.TIME_X1 - this.TIME_X0);
    this.setXYZ(this.layoutTimeline, i, tx, KIND_LANE[kind] * LANE_GAP, 0);
    this.setXYZ(this.override, i, NaN, NaN, NaN);

    this.temp[i] = 1;
    this.size[i] = 1.9;
    this.phase[i] = rng() * Math.PI * 2;
    this.rate[i] = 0.9;
    this.focus[i] = 0;
    this.focusTarget[i] = 1;
    this.staticDirty = true;
    return id;
  }
}

let field: NodeField | null = null;

export function getField(): NodeField {
  if (!field) field = new NodeField();
  return field;
}

/** Swap in a different corpus — connecting a vault rebuilds the whole sky. */
export function replaceField(corpus: Corpus | null): NodeField {
  field = new NodeField(corpus ?? undefined);
  return field;
}

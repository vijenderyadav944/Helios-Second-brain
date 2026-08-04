"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { getField } from "@/lib/field";
import { useHelios } from "@/lib/store";

/**
 * Constellation lines.
 * Base layer: faint intra-space threads that brighten when a world is hovered.
 * Recall layer: the answer constellation, drawn stroke by stroke in gold.
 */

export function Links() {
  const field = getField();

  const base = useMemo(() => {
    const pairs: { a: number; b: number; spaceId: string | null; cross: boolean }[] = [];
    for (const l of field.corpus.links) {
      const a = field.indexOf.get(l.a);
      const b = field.indexOf.get(l.b);
      if (a === undefined || b === undefined) continue;
      const ma = field.nodes[a]?.memory;
      const mb = field.nodes[b]?.memory;
      pairs.push({
        a,
        b,
        spaceId: ma?.spaceId ?? null,
        cross: !!ma?.spaceId && !!mb?.spaceId && ma.spaceId !== mb.spaceId,
      });
    }
    const positions = new Float32Array(pairs.length * 6);
    const colors = new Float32Array(pairs.length * 6);
    const geo = new THREE.BufferGeometry();
    const posAttr = new THREE.BufferAttribute(positions, 3);
    posAttr.setUsage(THREE.DynamicDrawUsage);
    const colAttr = new THREE.BufferAttribute(colors, 3);
    colAttr.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute("position", posAttr);
    geo.setAttribute("color", colAttr);
    const mat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    return { pairs, geo, mat, posAttr, colAttr };
  }, [field]);

  const recall = useMemo(() => {
    const MAX = 10;
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(MAX * 6);
    const posAttr = new THREE.BufferAttribute(positions, 3);
    posAttr.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute("position", posAttr);
    geo.setDrawRange(0, 0);
    const mat = new THREE.LineBasicMaterial({
      color: new THREE.Color("#F2B65A"),
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    return { geo, mat, posAttr, MAX };
  }, []);

  const hoverState = useRef<{ space: string | null; focusStamp: number }>({
    space: "__init__",
    focusStamp: -1,
  });
  const drawT = useRef(0);
  const lastPhase = useRef("idle");

  useFrame((_, dt) => {
    const st = useHelios.getState();
    const pos = field.pos;

    // endpoints follow their stars every frame
    const pp = base.posAttr.array as Float32Array;
    base.pairs.forEach((pair, i) => {
      const o = i * 6;
      const a3 = pair.a * 3;
      const b3 = pair.b * 3;
      pp[o] = pos[a3]!; pp[o + 1] = pos[a3 + 1]!; pp[o + 2] = pos[a3 + 2]!;
      pp[o + 3] = pos[b3]!; pp[o + 4] = pos[b3 + 1]!; pp[o + 5] = pos[b3 + 2]!;
    });
    base.posAttr.needsUpdate = true;

    // brightness only recomputed when hover/recall state changes
    const dimmed = st.recallPhase === "recalling" || st.recallPhase === "answered";
    const stamp =
      (dimmed ? 100 : 0) +
      (st.view === "spaces" ? 10 : 0) +
      (st.view === "graph" ? 20 : 0) +
      (st.view === "timeline" ? 30 : 0);
    const activeSpace = st.hoveredSpaceId ?? st.focusedSpaceId;
    if (hoverState.current.space !== activeSpace || hoverState.current.focusStamp !== stamp) {
      hoverState.current = { space: activeSpace, focusStamp: stamp };
      const graphView = st.view === "graph";
      // On the timeline, connections say nothing about *when* — they only
      // smear the reading. The threads step back and let time speak.
      const timelineView = st.view === "timeline";
      // Inside a world, the memories are spread on a shell around you, so every
      // thread becomes a chord straight through it. A hundred of those is a
      // cage, not a graph — they stay as a whisper of structure.
      const insideWorld = st.view === "spaces";
      const cc = base.colAttr.array as Float32Array;
      base.pairs.forEach((pair, i) => {
        const o = i * 6;
        const belongs = !!activeSpace && pair.spaceId === activeSpace;
        const warm = !dimmed && !insideWorld && belongs;
        let v: number;
        if (dimmed) v = 0.005;
        else if (timelineView) v = 0.0025;
        else if (insideWorld) v = belongs ? 0.022 : 0.006;
        else if (warm) v = 0.15;
        else if (pair.cross) v = graphView ? 0.05 : 0.012;
        else v = graphView ? 0.055 : 0.038;
        const r = warm ? v * 1.35 : v * 0.75;
        const g = warm ? v * 1.05 : v * 0.85;
        const b = warm ? v * 0.62 : v * 1.1;
        cc[o] = r; cc[o + 1] = g; cc[o + 2] = b;
        cc[o + 3] = r; cc[o + 4] = g; cc[o + 5] = b;
      });
      base.colAttr.needsUpdate = true;
    }

    // ————— recall constellation —————
    if (st.recallPhase !== lastPhase.current) {
      if (st.recallPhase === "recalling") drawT.current = 0;
      lastPhase.current = st.recallPhase;
    }
    if ((st.recallPhase === "recalling" || st.recallPhase === "answered") && st.matches.length > 1) {
      // Threads run from the strongest match out to the rest: these all answer
      // the same question. A chain through the ranking would draw a zigzag that
      // means nothing.
      drawT.current = Math.min(1, drawT.current + dt * 1.35);
      const anchor = field.indexOf.get(st.matches[0]!);
      const rp = recall.posAttr.array as Float32Array;
      let count = 0;
      if (anchor !== undefined) {
        const a3 = anchor * 3;
        const spokes = Math.min(st.matches.length - 1, recall.MAX);
        for (let i = 0; i < spokes; i++) {
          const ib = field.indexOf.get(st.matches[i + 1]!);
          if (ib === undefined) continue;
          // each thread starts a beat after the one before it
          const t = Math.max(0, Math.min(1, drawT.current * 1.6 - i * 0.075));
          if (t <= 0) break;
          const b3 = ib * 3;
          const o = count * 6;
          rp[o] = pos[a3]!; rp[o + 1] = pos[a3 + 1]!; rp[o + 2] = pos[a3 + 2]!;
          rp[o + 3] = pos[a3]! + (pos[b3]! - pos[a3]!) * t;
          rp[o + 4] = pos[a3 + 1]! + (pos[b3 + 1]! - pos[a3 + 1]!) * t;
          rp[o + 5] = pos[a3 + 2]! + (pos[b3 + 2]! - pos[a3 + 2]!) * t;
          count++;
        }
      }
      recall.geo.setDrawRange(0, count * 2);
      recall.posAttr.needsUpdate = true;
    } else {
      recall.geo.setDrawRange(0, 0);
    }
  });

  return (
    <>
      <lineSegments geometry={base.geo} material={base.mat} frustumCulled={false} />
      <lineSegments geometry={recall.geo} material={recall.mat} frustumCulled={false} />
    </>
  );
}

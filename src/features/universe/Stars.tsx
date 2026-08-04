"use client";

import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { getField } from "@/lib/field";
import { useHelios } from "@/lib/store";
import { camInfo, motionPref, pointerState } from "./camInfo";

/**
 * Every memory and person as one instanced point cloud.
 * Color is temperature (recency as light); focus dims the sky during recall.
 */

const VERT = /* glsl */ `
  attribute float aSize;
  attribute float aTemp;
  attribute float aPhase;
  attribute float aFocus;
  attribute float aFlag;
  attribute float aCat;
  uniform float uTime;
  uniform float uScale;
  uniform float uTwinkle;
  uniform float uMaxSize;
  varying float vTemp;
  varying float vAlpha;
  varying float vFlag;
  varying float vCat;

  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    float tw = 1.0 + uTwinkle * 0.20 * sin(uTime * (0.5 + fract(aPhase) * 0.8) + aPhase * 7.0);
    float boost = aFlag > 1.5 ? 1.55 : (aFlag > 0.5 ? 1.28 : 1.0);
    float px = aSize * boost * tw * uScale / max(1.0, -mv.z);
    gl_PointSize = clamp(px, 1.5, uMaxSize);
    vTemp = aTemp;
    vAlpha = aFocus * (0.72 + 0.28 * tw);
    vFlag = aFlag;
    vCat = aCat;
    gl_Position = projectionMatrix * mv;
  }
`;

const FRAG = /* glsl */ `
  precision highp float;
  uniform vec3 uCool;
  uniform vec3 uMid;
  uniform vec3 uWarm;
  uniform vec3 uGold;
  varying float vTemp;
  varying float vAlpha;
  varying float vFlag;
  varying float vCat;

  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float d = length(uv);
    if (d > 0.5) discard;
    float core = smoothstep(0.30, 0.0, d);
    float halo = exp(-d * 6.5) * 0.5;
    vec3 col = vTemp < 0.5
      ? mix(uCool, uMid, vTemp * 2.0)
      : mix(uMid, uWarm, (vTemp - 0.5) * 2.0);
    // people wear a thin ring — a different kind of light
    float ring = vCat > 0.5 ? smoothstep(0.035, 0.0, abs(d - 0.37)) * 0.85 : 0.0;
    vec3 c = col * (core + halo);
    if (vFlag > 0.5) c += uGold * halo * 0.5;
    if (vFlag > 1.5) c += uGold * core * 0.6;
    c += uGold * ring;
    float a = (core + halo + ring) * vAlpha;
    gl_FragColor = vec4(c * a, a);
  }
`;

export function Stars() {
  const field = getField();
  const { camera, gl } = useThree();
  const pointsRef = useRef<THREE.Points>(null);
  const hoveredRef = useRef<string | null>(null);
  const selectedRef = useRef<string | null>(null);

  const { geometry, material, focusAttr, flagAttr, posAttr, refreshStatic } = useMemo(() => {
    const cap = field.capacity;
    const geometry = new THREE.BufferGeometry();
    const posAttr = new THREE.BufferAttribute(field.pos, 3);
    posAttr.setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute("position", posAttr);

    const size = new Float32Array(cap);
    const temp = new Float32Array(cap);
    const phase = new Float32Array(cap);
    const cat = new Float32Array(cap);
    const flag = new Float32Array(cap);
    const focus = new Float32Array(cap);

    const sizeAttr = new THREE.BufferAttribute(size, 1);
    const tempAttr = new THREE.BufferAttribute(temp, 1);
    const refreshStatic = () => {
      field.nodes.forEach((node, i) => {
        size[i] = node.category === "space" ? 0 : field.size[i] ?? 1;
        temp[i] = field.temp[i] ?? 0.5;
        phase[i] = field.phase[i] ?? 0;
        cat[i] = node.category === "person" ? 1 : 0;
        focus[i] = field.focus[i] ?? 0;
      });
      sizeAttr.needsUpdate = true;
      tempAttr.needsUpdate = true;
    };
    refreshStatic();

    geometry.setAttribute("aSize", sizeAttr);
    geometry.setAttribute("aTemp", tempAttr);
    geometry.setAttribute("aPhase", new THREE.BufferAttribute(phase, 1));
    geometry.setAttribute("aCat", new THREE.BufferAttribute(cat, 1));
    const flagAttr = new THREE.BufferAttribute(flag, 1);
    flagAttr.setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute("aFlag", flagAttr);
    const focusAttr = new THREE.BufferAttribute(focus, 1);
    focusAttr.setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute("aFocus", focusAttr);

    const material = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uScale: { value: 600 },
        uTwinkle: { value: 1 },
        uMaxSize: { value: 40 },
        uCool: { value: new THREE.Color("#6C87AD") },
        uMid: { value: new THREE.Color("#DCE6F4") },
        uWarm: { value: new THREE.Color("#FFC98F") },
        uGold: { value: new THREE.Color("#F2B65A") },
      },
    });
    return { geometry, material, focusAttr, flagAttr, posAttr, refreshStatic };
  }, [field]);

  const proj = useMemo(() => new THREE.Vector3(), []);

  useFrame((state, dt) => {
    if (field.staticDirty) {
      refreshStatic();
      field.staticDirty = false;
    }
    const clampDt = Math.min(dt, 0.05);
    const view = useHelios.getState().view;
    const layout = field.layoutFor(view);
    const n = field.count;
    const pos = field.pos;
    const ov = field.override;
    const k = motionPref.reduced ? 12 : 3.1;

    for (let i = 0; i < n; i++) {
      const i3 = i * 3;
      const hasOv = !Number.isNaN(ov[i3]!);
      const tx = hasOv ? ov[i3]! : layout[i3]!;
      const ty = hasOv ? ov[i3 + 1]! : layout[i3 + 1]!;
      const tz = hasOv ? ov[i3 + 2]! : layout[i3 + 2]!;
      const a = 1 - Math.exp(-clampDt * k * field.rate[i]!);
      pos[i3] = pos[i3]! + (tx - pos[i3]!) * a;
      pos[i3 + 1] = pos[i3 + 1]! + (ty - pos[i3 + 1]!) * a;
      pos[i3 + 2] = pos[i3 + 2]! + (tz - pos[i3 + 2]!) * a;

      const fa = 1 - Math.exp(-clampDt * 4.5);
      field.focus[i] = field.focus[i]! + (field.focusTarget[i]! - field.focus[i]!) * fa;
      focusAttr.array[i] = field.focus[i]!;
    }
    posAttr.needsUpdate = true;
    focusAttr.needsUpdate = true;

    material.uniforms.uTime!.value = state.clock.elapsedTime;
    material.uniforms.uTwinkle!.value = motionPref.reduced ? 0 : 1;
    const fovRad = ((camera as THREE.PerspectiveCamera).fov * Math.PI) / 180;
    material.uniforms.uScale!.value =
      (gl.domElement.clientHeight / (2 * Math.tan(fovRad / 2))) * 0.021 * 60;
    // close-up views would otherwise turn every star into a blob
    material.uniforms.uMaxSize!.value = view === "timeline" ? 17 : 38;

    // ————— hover flags —————
    const st = useHelios.getState();
    if (st.hoveredId !== hoveredRef.current || st.selectedId !== selectedRef.current) {
      const flags = flagAttr.array as Float32Array;
      flags.fill(0);
      if (st.hoveredId) {
        const i = field.indexOf.get(st.hoveredId);
        if (i !== undefined) flags[i] = 1;
      }
      if (st.selectedId) {
        const i = field.indexOf.get(st.selectedId);
        if (i !== undefined) flags[i] = 2;
      }
      hoveredRef.current = st.hoveredId;
      selectedRef.current = st.selectedId;
      flagAttr.needsUpdate = true;
    }

    // ————— screen-space picking —————
    if (pointerState.dirty && pointerState.inside && !pointerState.dragging) {
      pointerState.dirty = false;
      const w = gl.domElement.clientWidth;
      const h = gl.domElement.clientHeight;
      let bestId: string | null = null;
      let bestSpace: string | null = null;
      let bestD = 1e9;
      let bestSpaceD = 1e9;
      for (let i = 0; i < n; i++) {
        if (field.focus[i]! < 0.3) continue;
        const node = field.nodes[i]!;
        const i3 = i * 3;
        proj.set(pos[i3]!, pos[i3 + 1]!, pos[i3 + 2]!).project(camera);
        if (proj.z > 1) continue;
        const sx = (proj.x * 0.5 + 0.5) * w;
        const sy = (-proj.y * 0.5 + 0.5) * h;
        const dx = sx - pointerState.px;
        const dy = sy - pointerState.py;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (node.category === "space") {
          if (d < 34 && d < bestSpaceD) {
            bestSpaceD = d;
            bestSpace = node.id;
          }
        } else if (d < 14 && d < bestD) {
          bestD = d;
          bestId = node.id;
        }
      }
      // stars win over planets when genuinely close
      if (bestId && bestD < 11) bestSpace = null;
      if (st.hoveredId !== (bestSpace ? null : bestId)) st.hover(bestSpace ? null : bestId);
      if (st.hoveredSpaceId !== bestSpace) st.hoverSpace(bestSpace);
    } else if (!pointerState.inside) {
      if (st.hoveredId) st.hover(null);
      if (st.hoveredSpaceId) st.hoverSpace(null);
    }
  });

  return <points ref={pointsRef} geometry={geometry} material={material} frustumCulled={false} />;
}

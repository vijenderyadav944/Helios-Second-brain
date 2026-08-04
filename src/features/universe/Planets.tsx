"use client";

import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { getField } from "@/lib/field";
import { useHelios } from "@/lib/store";
import { motionPref, screenMarks, seedScreenMarks } from "./camInfo";

/** Each space is a world — a quiet planet with a gold rim of sunlight. */

const PLANET_VERT = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vNormal = normalize(mat3(modelMatrix) * normal);
    vView = normalize(cameraPosition - wp.xyz);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const PLANET_FRAG = /* glsl */ `
  precision highp float;
  uniform float uFocus;
  uniform float uActive;
  uniform float uTime;
  varying vec3 vNormal;
  varying vec3 vView;

  void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(vView);
    // A world is a dark body. It is legible because of the light on its limb,
    // not because it glows — anything brighter competes with the stars, which
    // are the memories and the point of the whole sky.
    float fres = pow(1.0 - max(dot(N, V), 0.0), 3.6);
    vec3 body = mix(vec3(0.008, 0.014, 0.026), vec3(0.022, 0.034, 0.058), N.y * 0.5 + 0.5);
    body += vec3(0.005, 0.008, 0.013) * sin(N.y * 9.0 + uTime * 0.11);
    vec3 gold = vec3(0.95, 0.71, 0.35);
    vec3 col = body + gold * fres * (0.42 + uActive * 0.8);
    col += gold * 0.03 * uActive;
    col *= mix(0.06, 1.0, uFocus);
    gl_FragColor = vec4(col, 1.0);
  }
`;

const RING_FRAG = /* glsl */ `
  precision highp float;
  uniform float uOpacity;
  varying vec2 vUv;
  void main() {
    float d = abs(vUv.y - 0.5) * 2.0;
    float line = smoothstep(1.0, 0.15, d);
    vec3 gold = vec3(0.95, 0.71, 0.35);
    float a = line * uOpacity;
    gl_FragColor = vec4(gold * a, a);
  }
`;

const RING_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

interface PlanetProps {
  spaceId: string;
  gravity: number;
  tilt: number;
}

function Planet({ spaceId, gravity, tilt }: PlanetProps) {
  const field = getField();
  const group = useRef<THREE.Group>(null);
  const matRef = useRef<THREE.ShaderMaterial>(null);
  const ringRef = useRef<THREE.ShaderMaterial>(null);
  const idx = field.idx(spaceId);
  const radius = 0.85 + gravity * 1.15;

  const uniforms = useMemo(
    () => ({
      uFocus: { value: 1 },
      uActive: { value: 0 },
      uTime: { value: 0 },
    }),
    []
  );
  const ringUniforms = useMemo(() => ({ uOpacity: { value: 0.0 } }), []);

  const scale = useRef(1);

  useFrame((state, dt) => {
    const g = group.current;
    if (!g) return;
    const i3 = idx * 3;
    g.position.set(field.pos[i3]!, field.pos[i3 + 1]!, field.pos[i3 + 2]!);
    if (!motionPref.reduced) g.rotation.y += dt * 0.06;

    const st = useHelios.getState();
    // The timeline answers "when" — a planet has no place on it.
    const wanted = st.view === "timeline" ? 0 : 1;
    scale.current += (wanted - scale.current) * Math.min(1, dt * 4.5);
    g.scale.setScalar(Math.max(0.0001, scale.current));
    g.visible = scale.current > 0.02;

    const hovered = st.hoveredSpaceId === spaceId;
    const focused = st.focusedSpaceId === spaceId;
    const active = hovered || focused ? 1 : 0;
    const focus = field.focus[idx]!;

    uniforms.uFocus.value += (focus - uniforms.uFocus.value) * Math.min(1, dt * 5);
    uniforms.uActive.value += (active - uniforms.uActive.value) * Math.min(1, dt * 6);
    uniforms.uTime.value = state.clock.elapsedTime;
    const ringTarget = (focused ? 0.5 : hovered ? 0.3 : 0.10) * focus;
    ringUniforms.uOpacity.value += (ringTarget - ringUniforms.uOpacity.value) * Math.min(1, dt * 6);
  });

  return (
    <group ref={group}>
      <mesh>
        <sphereGeometry args={[radius, 48, 48]} />
        <shaderMaterial
          ref={matRef}
          vertexShader={PLANET_VERT}
          fragmentShader={PLANET_FRAG}
          uniforms={uniforms}
        />
      </mesh>
      <mesh rotation={[Math.PI / 2 + tilt, 0, 0]}>
        <ringGeometry args={[radius * 1.65, radius * 1.85, 96]} />
        <shaderMaterial
          ref={ringRef}
          vertexShader={RING_VERT}
          fragmentShader={RING_FRAG}
          uniforms={ringUniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
}

/** Publishes each world's screen position for the DOM label layer. */
function LabelProbe() {
  const field = getField();
  const { camera, gl } = useThree();
  const v = useMemo(() => new THREE.Vector3(), []);

  seedScreenMarks(field.corpus.spaces, (id) => field.memberIds.get(id)?.length ?? 0);

  useFrame(() => {
    const w = gl.domElement.clientWidth;
    const h = gl.domElement.clientHeight;
    for (const mark of screenMarks) {
      const i = field.idx(mark.id);
      const radius = 0.85 + (field.corpus.spaces.find((s) => s.id === mark.id)?.gravity ?? 0.5) * 1.15;
      v.set(field.pos[i * 3]!, field.pos[i * 3 + 1]! + radius + 1.9, field.pos[i * 3 + 2]!);
      mark.dist = v.distanceTo(camera.position);
      v.project(camera);
      mark.x = (v.x * 0.5 + 0.5) * w;
      mark.y = (-v.y * 0.5 + 0.5) * h;
      mark.visible =
        v.z < 1 && mark.x > -40 && mark.x < w + 40 && mark.y > 0 && mark.y < h - 40;
    }
  });
  return null;
}

export function Planets() {
  const field = getField();
  const tilts = [0.42, -0.3, 0.2, -0.5, 0.35, -0.18, 0.5, -0.4];
  return (
    <>
      {field.corpus.spaces.map((s, i) => (
        <Planet key={s.id} spaceId={s.id} gravity={s.gravity} tilt={tilts[i % tilts.length] ?? 0.3} />
      ))}
      <LabelProbe />
    </>
  );
}

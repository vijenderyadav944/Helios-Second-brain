"use client";

import { useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { makeRng } from "@/lib/rng";

/**
 * The firmament: a dome of deep twilight with faint slate wisps,
 * and — low on one horizon — the warm afterglow of a sun that has set.
 * That glow is Helios, below the horizon. Memory begins at dusk.
 */

const VERT = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FRAG = /* glsl */ `
  precision highp float;
  uniform float uTime;
  varying vec3 vDir;

  float hash(vec3 p) {
    return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453);
  }
  float noise(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x),
          mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
          mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
      f.z
    );
  }
  float fbm(vec3 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p *= 2.1;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 d = normalize(vDir);
    // vertical gradient: deep void up high, a shade lighter at the horizon
    float horizon = 1.0 - abs(d.y);
    vec3 col = mix(vec3(0.010, 0.016, 0.030), vec3(0.022, 0.036, 0.064), pow(horizon, 2.4));
    // slate wisps, drifting imperceptibly
    float w = fbm(d * 3.2 + vec3(uTime * 0.004, 0.0, uTime * 0.003));
    col += vec3(0.020, 0.032, 0.052) * smoothstep(0.58, 0.95, w) * pow(horizon, 1.6) * 0.7;
    // the set sun — a quiet afterglow low in one quarter of the sky
    vec3 sunDir = normalize(vec3(-0.62, -0.26, -0.76));
    float sun = pow(max(dot(d, sunDir), 0.0), 22.0);
    col += vec3(0.26, 0.14, 0.05) * sun * 0.20;
    col += vec3(0.10, 0.05, 0.02) * pow(max(dot(d, sunDir), 0.0), 6.0) * 0.10;
    gl_FragColor = vec4(col, 1.0);
  }
`;

export function Nebula() {
  const uniforms = useMemo(() => ({ uTime: { value: 0 } }), []);

  const farStars = useMemo(() => {
    const rng = makeRng(88);
    const N = 1500;
    const pos = new Float32Array(N * 3);
    const sz = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      // uniform on sphere
      const u = rng() * 2 - 1;
      const a = rng() * Math.PI * 2;
      const r = Math.sqrt(1 - u * u);
      pos[i * 3] = r * Math.cos(a) * 280;
      pos[i * 3 + 1] = u * 280;
      pos[i * 3 + 2] = r * Math.sin(a) * 280;
      sz[i] = 0.4 + rng() * rng() * 1.6;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("aSize", new THREE.BufferAttribute(sz, 1));
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
        attribute float aSize;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = aSize * 2.2;
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        precision highp float;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          float a = smoothstep(0.5, 0.05, d) * 0.32;
          gl_FragColor = vec4(vec3(0.78, 0.85, 0.97) * a, a);
        }
      `,
    });
    return { geo, mat };
  }, []);

  useFrame((state) => {
    uniforms.uTime.value = state.clock.elapsedTime;
  });

  return (
    <>
      <mesh frustumCulled={false}>
        <sphereGeometry args={[320, 48, 32]} />
        <shaderMaterial
          vertexShader={VERT}
          fragmentShader={FRAG}
          uniforms={uniforms}
          side={THREE.BackSide}
          depthWrite={false}
        />
      </mesh>
      <points geometry={farStars.geo} material={farStars.mat} frustumCulled={false} />
    </>
  );
}

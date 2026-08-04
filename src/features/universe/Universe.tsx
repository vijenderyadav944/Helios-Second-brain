"use client";

import { useEffect } from "react";
import { Canvas } from "@react-three/fiber";
import { useHelios } from "@/lib/store";
import { CameraRig } from "./CameraRig";
import { Effects } from "./Effects";
import { Links } from "./Links";
import { Nebula } from "./Nebula";
import { Planets } from "./Planets";
import { Stars } from "./Stars";
import { motionPref } from "./camInfo";

export default function Universe() {
  const setBooted = useHelios((s) => s.setBooted);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    motionPref.reduced = mq.matches;
    const onChange = () => (motionPref.reduced = mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  return (
    <Canvas
      dpr={[1, 1.75]}
      gl={{ antialias: true, alpha: false, powerPreference: "high-performance" }}
      camera={{ fov: 50, near: 0.5, far: 800, position: [0, 10, 96] }}
      onCreated={() => {
        requestAnimationFrame(() => requestAnimationFrame(() => setBooted()));
      }}
      style={{ position: "absolute", inset: 0 }}
    >
      <color attach="background" args={["#05080e"]} />
      <Nebula />
      <Stars />
      <Planets />
      <Links />
      <CameraRig />
      <Effects />
    </Canvas>
  );
}

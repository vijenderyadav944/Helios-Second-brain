"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { getField, LANE_GAP } from "@/lib/field";
import { useHelios } from "@/lib/store";
import type { ViewId } from "@/lib/types";
import { camInfo, motionPref, pointerState } from "./camInfo";

/**
 * The cinematographer. Owns the camera completely:
 * spherical orbit around a target, tweened poses per view, idle drift
 * that breathes, pointer parallax, and click/drag interpretation.
 */

interface Pose {
  tx: number; ty: number; tz: number;
  az: number; el: number; r: number;
}

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** World half-height of the timeline bands, including their jitter. */
const BAND_REACH = 1.5 * LANE_GAP + 0.9;

/**
 * Frame the timeline against the window rather than at a fixed distance.
 *
 * The bands must sit centred in the gap between the top bar and the time
 * scale — a gap measured in pixels — so both the dolly and the target height
 * are solved from the current viewport instead of guessed once.
 */
function timelinePose(camera: THREE.PerspectiveCamera): Pose {
  const h = window.innerHeight;
  const css = getComputedStyle(document.documentElement);
  const px = (name: string, fallback: number) => {
    const value = parseFloat(css.getPropertyValue(name));
    return Number.isFinite(value) ? value : fallback;
  };
  const top = px("--chrome-top", 94);
  const scaleBand = px("--chrome-bottom", 108) + 62;

  const contentTop = top + 18;
  const contentBottom = Math.max(contentTop + 80, h - scaleBand);
  const available = contentBottom - contentTop;

  // let the bands claim most of the free height, then solve for the dolly
  const halfH = Math.max(6.5, (BAND_REACH * (h / 2)) / (available * 0.44));
  const r = halfH / Math.tan((camera.fov * Math.PI) / 360);
  const centre = (contentTop + contentBottom) / 2;
  const ty = (halfH * (centre - h / 2)) / (h / 2);

  return { tx: 30, ty, tz: 0, az: 0, el: 0.04, r };
}

export function CameraRig() {
  const { camera, gl } = useThree();
  const field = getField();

  const state = useRef({
    cur: { tx: 0, ty: 1, tz: 0, az: 0.72, el: 0.42, r: 118 } as Pose,
    tween: null as null | { from: Pose; to: Pose; t0: number; dur: number },
    lastInteract: -10,
    driftAz: 0,
    parX: 0,
    parY: 0,
    down: false,
    downX: 0,
    downY: 0,
    moved: false,
    clock: 0,
  });

  const poseFor = useMemo(
    () =>
      (view: ViewId, focusedSpaceId: string | null): Pose => {
        if (view === "timeline") return timelinePose(camera as THREE.PerspectiveCamera);
        if (view === "graph") return { tx: 0, ty: 0, tz: 0, az: -0.35, el: 0.62, r: 72 };
        if (view === "spaces" && focusedSpaceId) {
          const c = field.spaceCenter.get(focusedSpaceId);
          if (c) {
            const az = Math.atan2(c[0], c[2]);
            return { tx: c[0], ty: c[1] + 0.4, tz: c[2], az, el: 0.24, r: 16 };
          }
        }
        return { tx: 0, ty: 1, tz: 0, az: 0.72, el: 0.42, r: 62 };
      },
    [field, camera]
  );

  // view / focus transitions
  useEffect(() => {
    const unsub = useHelios.subscribe((s, prev) => {
      if (s.view === prev.view && s.focusedSpaceId === prev.focusedSpaceId) return;
      const st = state.current;
      const to = poseFor(s.view, s.focusedSpaceId);
      // keep the user's azimuth when only dolly matters — feels less like a scripted ride
      const from = { ...st.cur, az: st.cur.az + st.driftAz };
      st.driftAz = 0;
      // shortest angular path
      let dAz = to.az - from.az;
      while (dAz > Math.PI) dAz -= Math.PI * 2;
      while (dAz < -Math.PI) dAz += Math.PI * 2;
      to.az = from.az + dAz;
      st.tween = {
        from,
        to,
        t0: st.clock,
        dur: motionPref.reduced ? 0.25 : s.view === "spaces" ? 2.0 : 1.7,
      };
    });
    return unsub;
  }, [poseFor]);

  // The timeline is framed against the window, so a resize re-frames it.
  useEffect(() => {
    const onResize = () => {
      if (useHelios.getState().view !== "timeline") return;
      const st = state.current;
      const to = timelinePose(camera as THREE.PerspectiveCamera);
      st.tween = { from: { ...st.cur }, to: { ...to, tx: st.cur.tx }, t0: st.clock, dur: 0.4 };
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [camera]);

  // boot cinematic: fall from deep space into the sky
  useEffect(() => {
    const st = state.current;
    st.tween = {
      from: { ...st.cur, r: 118, el: 0.66 },
      to: poseFor("cosmos", null),
      t0: 0,
      dur: motionPref.reduced ? 0.1 : 3.4,
    };
  }, [poseFor]);

  // input
  useEffect(() => {
    const el = gl.domElement;
    const st = state.current;

    const canFly = () => {
      const s = useHelios.getState();
      return s.recallPhase === "idle" || s.recallPhase === "asking";
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      pointerState.px = e.clientX - rect.left;
      pointerState.py = e.clientY - rect.top;
      pointerState.ndcX = (pointerState.px / rect.width) * 2 - 1;
      pointerState.ndcY = -((pointerState.py / rect.height) * 2 - 1);
      pointerState.inside = true;
      pointerState.dirty = true;
      if (st.down && canFly()) {
        const dx = e.movementX;
        const dy = e.movementY;
        if (Math.abs(e.clientX - st.downX) + Math.abs(e.clientY - st.downY) > 5) {
          st.moved = true;
          pointerState.dragging = true;
        }
        const view = useHelios.getState().view;
        if (view === "timeline") {
          const worldPerPx = (camInfo.timeHalfW * 2) / rect.width;
          st.cur.tx = THREE.MathUtils.clamp(
            st.cur.tx - dx * worldPerPx,
            field.TIME_X0 - 4,
            field.TIME_X1 + 6
          );
          st.tween = null;
        } else {
          st.cur.az -= dx * 0.0038;
          st.cur.el = THREE.MathUtils.clamp(st.cur.el + dy * 0.0028, -0.55, 1.15);
          st.tween = null;
        }
        st.lastInteract = st.clock;
      }
    };
    const onPointerDown = (e: PointerEvent) => {
      st.down = true;
      st.moved = false;
      st.downX = e.clientX;
      st.downY = e.clientY;
      st.lastInteract = st.clock;
      el.setPointerCapture(e.pointerId);
    };
    const onPointerUp = (e: PointerEvent) => {
      st.down = false;
      pointerState.dragging = false;
      el.releasePointerCapture(e.pointerId);
      if (st.moved) return;
      // a true click — interpret
      const s = useHelios.getState();
      st.lastInteract = st.clock;
      if (s.hoveredId) {
        s.select(s.hoveredId);
      } else if (s.hoveredSpaceId) {
        if (s.recallPhase === "idle") s.focusSpace(s.hoveredSpaceId);
      } else if (s.selectedId) {
        s.select(null);
      }
    };
    const onLeave = () => {
      pointerState.inside = false;
    };
    const onWheel = (e: WheelEvent) => {
      if (!canFly()) return;
      e.preventDefault();
      st.tween = null;
      st.lastInteract = st.clock;
      const view = useHelios.getState().view;
      const factor = Math.exp(e.deltaY * 0.0011);
      if (view === "timeline") {
        st.cur.r = THREE.MathUtils.clamp(st.cur.r * factor, 7, 62);
      } else {
        st.cur.r = THREE.MathUtils.clamp(st.cur.r * factor, 8, 120);
      }
    };

    el.addEventListener("pointermove", onPointerMove);
    el.addEventListener("pointerdown", onPointerDown);
    el.addEventListener("pointerup", onPointerUp);
    el.addEventListener("pointerleave", onLeave);
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      el.removeEventListener("pointermove", onPointerMove);
      el.removeEventListener("pointerdown", onPointerDown);
      el.removeEventListener("pointerup", onPointerUp);
      el.removeEventListener("pointerleave", onLeave);
      el.removeEventListener("wheel", onWheel);
    };
  }, [gl, field]);

  useFrame((three, dt) => {
    const st = state.current;
    st.clock = three.clock.elapsedTime;
    const s = useHelios.getState();

    // tween
    if (st.tween) {
      const { from, to, t0, dur } = st.tween;
      const t = Math.min(1, (st.clock - t0) / dur);
      const e = easeInOut(t);
      st.cur = {
        tx: from.tx + (to.tx - from.tx) * e,
        ty: from.ty + (to.ty - from.ty) * e,
        tz: from.tz + (to.tz - from.tz) * e,
        az: from.az + (to.az - from.az) * e,
        el: from.el + (to.el - from.el) * e,
        r: from.r + (to.r - from.r) * e,
      };
      if (t >= 1) st.tween = null;
    }

    // idle drift — the sky breathes
    const idle = st.clock - st.lastInteract > 3 && !st.down && !st.tween;
    const mayDrift =
      !motionPref.reduced && idle && s.view !== "timeline" && s.recallPhase === "idle";
    if (mayDrift) st.driftAz += dt * 0.0085;
    const breathe = motionPref.reduced ? 0 : Math.sin(st.clock * 0.1) * 0.014;

    // parallax
    const targetParX = pointerState.inside && !motionPref.reduced ? pointerState.ndcX : 0;
    const targetParY = pointerState.inside && !motionPref.reduced ? pointerState.ndcY : 0;
    st.parX += (targetParX - st.parX) * Math.min(1, dt * 2.2);
    st.parY += (targetParY - st.parY) * Math.min(1, dt * 2.2);

    const az = st.cur.az + st.driftAz;
    const el = st.cur.el + breathe;
    const { tx, ty, tz, r } = st.cur;

    const px = tx + r * Math.cos(el) * Math.sin(az);
    const py = ty + r * Math.sin(el);
    const pz = tz + r * Math.cos(el) * Math.cos(az);

    // camera-space parallax offset
    const fwd = new THREE.Vector3(tx - px, ty - py, tz - pz).normalize();
    const right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize();
    const up = new THREE.Vector3().crossVectors(right, fwd).normalize();
    const par = right.multiplyScalar(st.parX * 0.9).add(up.multiplyScalar(st.parY * 0.55));

    camera.position.set(px + par.x, py + par.y, pz + par.z);
    camera.lookAt(tx, ty, tz);

    // publish
    camInfo.pos = [camera.position.x, camera.position.y, camera.position.z];
    const d = new THREE.Vector3(tx, ty, tz).sub(camera.position).normalize();
    camInfo.dir = [d.x, d.y, d.z];
    camInfo.azimuth = ((az * 180) / Math.PI) % 360;
    camInfo.elevation = (el * 180) / Math.PI;
    camInfo.radius = r;
    camInfo.timeCenter = tx;
    camInfo.timeCenterY = ty;
    const persp = camera as THREE.PerspectiveCamera;
    const fovRad = (persp.fov * Math.PI) / 180;
    camInfo.timeHalfH = Math.tan(fovRad / 2) * r;
    camInfo.timeHalfW = camInfo.timeHalfH * persp.aspect;
  });

  return null;
}

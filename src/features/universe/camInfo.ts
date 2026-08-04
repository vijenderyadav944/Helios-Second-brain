/**
 * Mutable per-frame camera + pointer state, shared between the R3F scene and
 * DOM chrome (graticule readout, timeline scale, ask overlay) without React
 * re-renders. Written by CameraRig every frame.
 */

export const camInfo = {
  pos: [0, 10, 47] as [number, number, number],
  dir: [0, -0.2, -1] as [number, number, number],
  azimuth: 0,
  elevation: 0,
  radius: 47,
  /** timeline view: the world rectangle currently framed at the target plane */
  timeCenter: 0,
  timeCenterY: 0,
  timeHalfW: 20,
  timeHalfH: 9,
};

/**
 * Screen-space positions of each world, refreshed every frame by LabelProbe
 * so DOM labels can be placed (and de-collided) without React re-renders.
 */
export interface ScreenMark {
  id: string;
  name: string;
  count: number;
  x: number;
  y: number;
  /** camera distance */
  dist: number;
  /** true when in front of the camera and inside the viewport */
  visible: boolean;
}

export const screenMarks: ScreenMark[] = [];

/** Idempotent — both the DOM label layer and the scene probe seed this. */
export function seedScreenMarks(
  spaces: { id: string; name: string }[],
  countFor: (id: string) => number
) {
  if (screenMarks.length === spaces.length) return;
  screenMarks.length = 0;
  for (const s of spaces) {
    screenMarks.push({
      id: s.id,
      name: s.name,
      count: countFor(s.id),
      x: 0,
      y: 0,
      dist: 0,
      visible: false,
    });
  }
}


export const pointerState = {
  px: 0,
  py: 0,
  ndcX: 0,
  ndcY: 0,
  inside: false,
  dirty: false,
  dragging: false,
};

export const motionPref = { reduced: false };

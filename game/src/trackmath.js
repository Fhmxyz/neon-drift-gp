// Track geometry helpers: closed-loop Catmull-Rom sampling and
// nearest-point / progress queries against the sampled centreline.
// Everything here works in world units (1 unit ~ 1 pixel at zoom 1).

// Sample a closed Catmull-Rom spline through `pts` into a dense polyline.
// Returns { points: [{x, y}], cum: [cumulative length], length: total }.
export function sampleLoop(pts, perSeg = 24) {
  const n = pts.length;
  const points = [];
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    for (let j = 0; j < perSeg; j++) {
      const t = j / perSeg;
      const t2 = t * t;
      const t3 = t2 * t;
      points.push({
        x: 0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        y: 0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
      });
    }
  }
  const cum = [0];
  for (let i = 1; i <= points.length; i++) {
    const a = points[i - 1];
    const b = points[i % points.length];
    cum.push(cum[i - 1] + Math.hypot(b.x - a.x, b.y - a.y));
  }
  return { points, cum, length: cum[points.length] };
}

// Local curvature at sample i (radians of heading change per unit length).
// Used by AI braking and by the renderer to place corner markers.
export function curvatureAt(loop, i) {
  const pts = loop.points;
  const n = pts.length;
  const a = pts[(i - 6 + n) % n];
  const b = pts[i];
  const c = pts[(i + 6) % n];
  const h1 = Math.atan2(b.y - a.y, b.x - a.x);
  const h2 = Math.atan2(c.y - b.y, c.x - b.x);
  let d = h2 - h1;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  const dist = Math.hypot(c.x - a.x, c.y - a.y) || 1;
  return d / dist;
}

// Nearest sample to (x, y), searching outward from a hint index so the
// scan stays cheap and never jumps to the far side of the loop.
// Returns { index, dist, progress } where progress is metres along the loop.
export function nearestOnTrack(loop, x, y, hint = 0) {
  const pts = loop.points;
  const n = pts.length;
  const window = 60;
  let best = hint;
  let bestD = Infinity;
  for (let k = -window; k <= window; k++) {
    const i = (((hint + k) % n) + n) % n;
    const dx = pts[i].x - x;
    const dy = pts[i].y - y;
    const d = dx * dx + dy * dy;
    if (d < bestD) { bestD = d; best = i; }
  }
  // If the hint was stale (teleport / staging), fall back to a full scan.
  if (bestD > 400 * 400) {
    for (let i = 0; i < n; i++) {
      const dx = pts[i].x - x;
      const dy = pts[i].y - y;
      const d = dx * dx + dy * dy;
      if (d < bestD) { bestD = d; best = i; }
    }
  }
  return { index: best, dist: Math.sqrt(bestD), progress: loop.cum[best] };
}

// Point + heading at a distance along the loop (wraps).
export function pointAt(loop, dist) {
  const total = loop.length;
  let d = ((dist % total) + total) % total;
  const cum = loop.cum;
  let lo = 0;
  let hi = cum.length - 1;
  while (lo < hi - 1) {
    const mid = (lo + hi) >> 1;
    if (cum[mid] <= d) lo = mid; else hi = mid;
  }
  const pts = loop.points;
  const a = pts[lo % pts.length];
  const b = pts[(lo + 1) % pts.length];
  const seg = cum[lo + 1] - cum[lo] || 1;
  const t = (d - cum[lo]) / seg;
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
    heading: Math.atan2(b.y - a.y, b.x - a.x),
  };
}

// Signed lateral offset of (x, y) from the centreline at sample i:
// positive = left of travel direction.
export function lateralOffset(loop, i, x, y) {
  const pts = loop.points;
  const n = pts.length;
  const a = pts[i];
  const b = pts[(i + 1) % n];
  const hx = b.x - a.x;
  const hy = b.y - a.y;
  const len = Math.hypot(hx, hy) || 1;
  const nx = -hy / len;
  const ny = hx / len;
  return (x - a.x) * nx + (y - a.y) * ny;
}

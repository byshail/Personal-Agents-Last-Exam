'use strict';
// A pinhole camera for the seat views: world X to the right of the venue plan, Y down the plan (away from the stage or
// across the pitch), Z up, in metres. project() returns screen [x, y, depth]; clip() cuts a polygon at the near plane,
// so stands beside the seat are drawn only where they are in front of it.
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => {const l = Math.hypot(...a); return a.map(v => v / l);};

function camera(eye, target, {fov = 60, width, height, near = 0.5}) {
  const f = unit(sub(target, eye)), r = unit(cross(f, [0, 0, 1])), u = cross(r, f), focal = width / 2 / Math.tan(fov * Math.PI / 360);
  const view = p => {const v = sub(p, eye); return [dot(v, r), dot(v, u), dot(v, f)];};
  const screen = ([x, y, z]) => [width / 2 + focal * x / z, height / 2 - focal * y / z, z];
  return {
    eye, width, height, focal,
    project: p => {const v = view(p); return v[2] > near ? screen(v) : null;},
    depth: p => view(p)[2],
    // Sutherland-Hodgman against z = near in camera space; null when nothing is left.
    clip(points) {
      const vs = points.map(view), out = [];
      for (let i = 0; i < vs.length; i++) {
        const a = vs[i], b = vs[(i + 1) % vs.length], ain = a[2] > near, bin = b[2] > near;
        if (ain) out.push(a);
        if (ain !== bin) {const t = (near - a[2]) / (b[2] - a[2]); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, near]);}
      }
      return out.length >= 3 ? out.map(screen) : null;
    },
    // The screen height of the horizon (a level line far away in the viewing direction).
    horizon() {const h = unit([f[0], f[1], 0]); return screen(view([eye[0] + h[0] * 1e5, eye[1] + h[1] * 1e5, eye[2]]))[1];},
  };
}
module.exports = {camera};

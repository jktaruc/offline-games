import {Box3, Ray, Vector3} from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';

// These props stay still until their event ends. Capture their parts once,
// including the van's yaw and raised boom. A single world-aligned box would
// close the open space under the bucket and beside a diagonally parked van.
const bounds = new Box3(), ray = new Ray(), end = new Vector3(), hit = new Vector3();
export class PropBoxes {
  constructor(root, chassis = null) {
    this.root = root;
    this.parts = [];
    this.extent = new Box3();
    root.updateWorldMatrix(true, true);
    root.traverse(m => {
      if (!m.isMesh) return;
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      const box = m.geometry.boundingBox.clone();
      // Keep ground movement out of the narrow gap between the wheels,
      // including on sloping verges. Leave the platform above it separate.
      if (m === chassis) box.min.y = -m.position.y - .25;
      this.extent.union(bounds.copy(box).applyMatrix4(m.matrixWorld));
      this.parts.push({box, inverse: m.matrixWorld.clone().invert()});
    });
  }
  blocks(from, to, body) {
    if (!this.root.visible || !this.root.parent) return false;
    const {r,low,high} = body, mid = (low+high)/2, half = (high-low)/2;
    bounds.min.set(Math.min(from.x,to.x)-r, Math.min(from.y,to.y)+low, Math.min(from.z,to.z)-r);
    bounds.max.set(Math.max(from.x,to.x)+r, Math.max(from.y,to.y)+high, Math.max(from.z,to.z)+r);
    if (!this.extent.intersectsBox(bounds)) return false;

    // Sweep a body centre in each part's local frame. The vertical extent
    // follows the contact (feet for walking, claws for hanging).
    for (const {box,inverse} of this.parts) {
      const e = inverse.elements;
      bounds.copy(box).expandByVector(hit.set(
        Math.hypot(e[0],e[8])*r + Math.abs(e[4])*half,
        Math.hypot(e[1],e[9])*r + Math.abs(e[5])*half,
        Math.hypot(e[2],e[10])*r + Math.abs(e[6])*half));
      ray.origin.set(from.x,from.y+mid,from.z).applyMatrix4(inverse);
      if (from === to) {
        if (bounds.containsPoint(ray.origin)) return true;
        continue;
      }
      // A saved position or newly arrived prop may already overlap.
      // Let the player leave that part without passing through another.
      if (bounds.containsPoint(ray.origin)) continue;
      end.set(to.x,to.y+mid,to.z).applyMatrix4(inverse);
      ray.direction.subVectors(end,ray.origin).normalize();
      if (ray.intersectBox(bounds,hit) && hit.distanceToSquared(ray.origin) <= end.distanceToSquared(ray.origin)) return true;
    }
    return false;
  }
}

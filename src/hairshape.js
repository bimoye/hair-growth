import { Curve, TubeGeometry, Vector3 } from 'three';
import { point } from './types.js';

class Strand extends Curve {
  constructor(type) { super(); this.type = type; }
  getPoint(t, out = new Vector3()) { return out.set(...point(this.type, t)); }
  getPointAt(t, out) { return this.getPoint(t, out); }      // even steps by height, so bends stay crisp at the tip
  getTangentAt(t, out) { return this.getTangent(t, out); }
}

// A tube along the strand, rounded off to a point at the tip.
export function strandGeometry(type, small) {
  const per = type.kind === 'kink' ? 6 : type.turns > 5 ? 8 : 10;
  const segs = type.kind === 'straight' ? 12 : type.kind === 'wave' ? Math.ceil(10 + type.turns * per) : type.kind === 'zig' ? Math.round(type.turns * 2 * (small ? 3 : 4)) : Math.ceil(type.turns * per) + 4;
  const radial = type.kind === 'kink' || small ? 4 : type.turns > 5 ? 5 : 6; // tight coils are tiny on screen, so they need fewer sides
  const g = new TubeGeometry(new Strand(type), segs, type.thick, radial, false);
  const pos = g.attributes.position;
  const c = new Vector3();
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    c.set(...point(type, t));
    const k = t > 0.9 ? Math.sqrt(Math.max(0, 1 - ((t - 0.9) / 0.1) ** 2)) : 1;
    for (let j = 0; j <= radial; j++) {
      const n = i * (radial + 1) + j;
      pos.setXYZ(n, c.x + (pos.getX(n) - c.x) * k, c.y + (pos.getY(n) - c.y) * k, c.z + (pos.getZ(n) - c.z) * k);
    }
  }
  return g;
}

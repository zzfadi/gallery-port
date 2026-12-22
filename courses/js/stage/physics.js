// One rigid body, the phone. Springs hold it in place; a hand can grab it anywhere, swing it and throw it.
import { Vector3, Quaternion } from '../../vendor/three/three.js';

const STEP = 1 / 120;
const GRAVITY = new Vector3(0, -15, 0);
const a = new Vector3();
const b = new Vector3();
const c = new Vector3();
const f = new Vector3();
const qe = new Quaternion();
const qi = new Quaternion();

export class PhoneBody {
  constructor(w, h) {
    this.p = new Vector3();
    this.v = new Vector3();
    this.q = new Quaternion();
    this.w = new Vector3();       // spin, in the room's axes
    this.goal = { p: new Vector3(), q: new Quaternion() };
    this.stiff = 1;               // 1 = normal, lower = dreamy
    this.hold = null;             // { local, at } while a hand has it
    this.loose = 0;               // seconds of free spinning left after a throw
    this.rest = 0;
    this.size(w, h);
  }
  size(w, h) { this.inertia = new Vector3(h * h / 12, w * w / 12, (w * w + h * h) / 12); }

  jump(p, q) { this.p.copy(p); this.q.copy(q); this.v.set(0, 0, 0); this.w.set(0, 0, 0); }

  /** Returns true while something moves. */
  step(dt) {
    this.rest += Math.min(dt, .05);
    while (this.rest >= STEP) { this.once(STEP); this.rest -= STEP; }
    return !this.still();
  }

  once(dt) {
    const { p, v, q, w, goal } = this;
    if (this.hold) {
      // a spring between the fingertip and the spot it grabbed; gravity and inertia do the rest
      const r = a.copy(this.hold.local).applyQuaternion(q);
      const speed = b.copy(w).cross(r).add(v);
      f.copy(this.hold.at).sub(p).sub(r).multiplyScalar(190).addScaledVector(speed, -13);
      const torque = c.copy(r).cross(f);
      v.addScaledVector(f, dt).addScaledVector(GRAVITY, dt).multiplyScalar(Math.exp(-1.2 * dt));
      this.push(torque, dt);
      w.multiplyScalar(Math.exp(-2.6 * dt));
    } else {
      this.loose = Math.max(0, this.loose - dt);
      const free = this.loose > 0 ? .06 + .94 * Math.pow(1 - Math.min(1, this.loose), 2) : 1;
      const kp = 105 * this.stiff;
      const cp = 2 * Math.sqrt(kp) * .86;
      v.addScaledVector(a.copy(goal.p).sub(p), kp * dt).multiplyScalar(Math.exp(-cp * dt));
      this.error(b);
      const kr = 88 * this.stiff * free;
      const cr = 2 * Math.sqrt(kr) * .74 + .5;
      w.addScaledVector(b, kr * dt).multiplyScalar(Math.exp(-cr * dt));
    }
    p.addScaledVector(v, dt);
    const s = w.length();
    if (s > 1e-6) q.premultiply(qi.setFromAxisAngle(a.copy(w).divideScalar(s), s * dt)).normalize();
  }

  /** Turn a push in room axes into spin, heavier around the long way than around the short way. */
  push(torque, dt) {
    qi.copy(this.q).invert();
    torque.applyQuaternion(qi).divide(this.inertia).applyQuaternion(this.q);
    this.w.addScaledVector(torque, dt);
  }

  /** The shortest turn that is still missing, as axis × angle. */
  error(out) {
    qe.copy(this.q).invert().premultiply(this.goal.q);
    if (qe.w < 0) qe.set(-qe.x, -qe.y, -qe.z, -qe.w);
    const s = Math.hypot(qe.x, qe.y, qe.z);
    const angle = 2 * Math.atan2(s, qe.w);
    return s < 1e-7 ? out.set(0, 0, 0) : out.set(qe.x, qe.y, qe.z).multiplyScalar(angle / s);
  }
  angle() { return this.error(b).length(); }

  still() {
    return !this.hold && this.v.lengthSq() < 4e-5 && this.w.lengthSq() < 4e-5
      && a.copy(this.goal.p).sub(this.p).lengthSq() < 1.5e-5 && this.angle() < .0016;
  }
  settle() { this.jump(this.goal.p, this.goal.q); }
}

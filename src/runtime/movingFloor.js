// Solid floors that move up or down: lifts moved by events, Sine, tweens, etc.
//
// Physics moves an Immovable object straight to its new place, without speed.
// A floor going down would leave the character behind in the air, so a standing
// character is moved along with it, like the built-in Platform behavior.

import { getTypes } from "./jumpThru.js";

// The feet rest about 1px above the floor. They touch it when the character can
// go this far down into it, but is not in it yet.
const REACH_DOWN = 2;
const REACH_UP = 1;
// After a fast landing they stop up to 3px above it, plus what it moved since.
const REACH_LANDING = 4;
const MAX_REACH = 16; // further could reach right through a thin floor
const GAP = 1;
const MAX_GAP = 1.3;
// Smaller movements are only rounding.
const MIN_MOVE = 0.001;
// Floors this close are remembered, and looked up again after moving half as far.
const NEAR = 32;
// Floors can also come closer by themselves, so look again after this many seconds.
const LOOK_INTERVAL = 0.2;

export class MovingFloor {
  constructor(beh) {
    this._beh = beh;
    this._inst = beh.instance;
    this._types = getTypes(beh.runtime);
    this.reset();
  }

  reset() {
    this._floors = [];    // Immovable objects nearby, and where they were last time
    this._lookX = null;   // where the character was when it looked for them
    this._lookY = 0;
    this._lookTime = 0;
  }

  /** On "pretick", before Physics steps: follow floors that events moved. */
  beforeStep(isStanding, slope) {
    if (!isStanding) return;
    this._follow(slope);
    // Physics steps first and only then looks where objects are now. Tell it
    // before, or it would still find the floors at their old place.
    for (const floor of this._floors) {
      if (!floor.hasMoved) continue;
      floor.hasMoved = false;
      if (!floor.isGone) this._types.getPhysics(floor.inst).teleport(floor.inst.x, floor.inst.y);
    }
  }

  /** At the end of the tick: follow floors that behaviors moved. */
  afterStep(isStanding, slope) {
    if (!isStanding) {
      if (this._lookX !== null) this.reset();
      return;
    }
    this._follow(slope);
    this._look();
  }

  /** Remember the floors nearby. */
  _look() {
    const { x, y, dt } = this._inst;
    this._lookTime -= dt;
    if (
      this._lookX !== null && this._lookTime > 0 &&
      Math.abs(x - this._lookX) < NEAR / 2 && Math.abs(y - this._lookY) < NEAR / 2
    ) return;
    this._lookX = x;
    this._lookY = y;
    this._lookTime = LOOK_INTERVAL;
    const moved = new Set(this._floors.filter((f) => f.hasMoved).map((f) => f.uid));
    this._floors = this._find(NEAR).map((inst) => ({
      inst, uid: inst.uid, x: inst.x, y: inst.y, move: 0, isGone: false, hasMoved: moved.has(inst.uid),
    }));
  }

  /** Whether a Physics object is in the way this far ahead. */
  isBlocked(aheadX, aheadY) {
    const inst = this._inst;
    const { x, y } = inst;
    const collisions = this._beh.runtime.collisions;
    const isInWay = (other) => {
      if (other === inst || this._types.getPhysics(other)?.isEnabled === false) return false;
      // Compare with where it was when Physics stepped.
      const floor = this._floors.find((f) => f.inst === other);
      inst.x = x + aheadX + (floor ? other.x - floor.x : 0);
      inst.y = y + aheadY + (floor ? other.y - floor.y : 0);
      return collisions.testOverlap(inst, other);
    };
    const isFound = this._findPhysics(NEAR, NEAR).some(isInWay);
    inst.x = x;
    inst.y = y;
    return isFound;
  }

  /** Immovable objects beside the character or up to this far below. */
  _find(below) {
    return this._findPhysics(below).filter((inst) => this._types.isImmovable(inst));
  }

  /** The same for all Physics objects. */
  _findPhysics(below, above = 0) {
    const box = this._inst.getBoundingBox();
    const left = box.left - NEAR, right = box.right + NEAR;
    const top = box.top - above, bottom = box.bottom + below;
    // This returns everything on the same part of the screen.
    return this._beh.runtime.collisions
      .getCollisionCandidates(this._types.physicsTypes, new DOMRect(left, top, right - left, bottom - top))
      .filter((inst) => {
        const other = inst.getBoundingBox();
        return other.left <= right && other.right >= left && other.top <= bottom && other.bottom >= top;
      });
  }

  /** Move along with the floor under the feet. */
  _follow(slope) {
    // How far each floor moved the feet: down, or up when negative.
    let isMoving = false;
    for (const floor of this._floors) {
      const { inst } = floor;
      floor.isGone = this._beh.runtime.getInstanceByUid(floor.uid) !== inst;
      if (floor.isGone) continue;
      const moveX = inst.x - floor.x;
      const moveY = inst.y - floor.y;
      floor.move = 0;
      if (Math.abs(moveX) < MIN_MOVE && Math.abs(moveY) < MIN_MOVE) continue;
      floor.x = inst.x;
      floor.y = inst.y;
      // A platform that falls by Physics: gravity already moves the character.
      if (!this._types.isImmovable(inst)) continue;
      floor.hasMoved = true;
      floor.move = moveY - slope * moveX;
      if (floor.move !== 0) isMoving = true;
    }
    if (!isMoving || this._beh._phys.isEnabled === false) return;

    const inst = this._inst;
    const y = inst.y;
    const box = inst.getBoundingBox();
    const collisions = this._beh.runtime.collisions;
    const overlaps = (other, atY) => {
      inst.y = atY;
      return collisions.testOverlap(inst, other);
    };

    // On two floors at once, the higher one carries the character.
    let move = Infinity;
    let reach = 0;
    const touched = [];
    for (const floor of this._floors) {
      if (floor.isGone) continue;
      const other = floor.inst.getBoundingBox();
      const feet = box.bottom + floor.move;
      const down = floor.move === 0 ? REACH_DOWN
        : Math.min(REACH_LANDING + Math.max(0, floor.move), MAX_REACH, box.height / 2);
      if (
        box.right + 1 < other.left || box.left - 1 > other.right ||
        feet + down < other.top || feet - box.height > other.bottom
      ) continue;
      const newY = y + floor.move;
      if (overlaps(floor.inst, newY - REACH_UP) || !overlaps(floor.inst, newY + down)) continue;
      touched.push(floor.inst);
      if (floor.move < move) {
        move = floor.move;
        reach = down;
      }
    }

    let newY = y;
    // Pushed against a ceiling: leave it to Physics.
    const isStopped = move < 0 && this._beh._onCeiling;
    if (touched.length && move !== 0 && !isStopped) {
      newY += move;
      const isFree = (floors, atY) => !floors.some((other) => overlaps(other, atY + GAP));
      // Furthest place without touching any of these, between two places.
      const lower = (floors, from, to) => {
        for (let i = 0; i < 6; i++) {
          const mid = (from + to) / 2;
          if (isFree(floors, mid)) from = mid;
          else to = mid;
        }
        return from;
      };
      if (isFree(touched, newY + MAX_GAP - GAP)) newY = lower(touched, newY, newY + reach);
      if (newY > y) {
        // Other ground may be in the way.
        inst.y = y;
        const distance = newY - y;
        const others = distance < NEAR / 2
          ? this._floors.filter((f) => !f.isGone).map((f) => f.inst)
          : this._find(distance + GAP);
        const inWay = others.filter((other) => !touched.includes(other) && !overlaps(other, y) && overlaps(other, newY + GAP));
        if (inWay.length) newY = lower(inWay, y, newY);
      }
    }

    inst.y = y;
    if (newY !== y) this._beh._phys.teleport(inst.x, newY);
  }
}

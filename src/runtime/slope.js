// Solid slopes: keeps a character from sliding down, and at full speed when
// walking up or down, like the built-in Platform behavior.
//
// Physics does not tell how steep a floor is. A floor without friction can only
// push straight out of its surface, so the change it makes to the character's
// velocity during a Physics step points exactly along the floor's normal.

import { getStepGravity, LEAVE_SPEED } from "./jumpThru.js";

// Steeper than 60 degrees is no floor to stand on: sin(30°).
const MIN_NORMAL_UP = 0.5;
// Less than this counts as flat, where nothing slides.
const MIN_SLOPE = 0.01;
// Physics can drop a contact for a tick or two; keep the slope that long, in seconds.
const MAX_GAP = 0.05;

export class SlopeFloor {
  constructor(beh) {
    this._beh = beh;
    this.floorSlope = null;  // like slope, but also known while sliding; null until measured
    this.reset();
  }

  reset() {
    this.slope = 0;          // pixels down per pixel to the right; 0 is flat
    this.isLeaving = false;  // walked off the slope on this tick
    this._pushX = 0;         // part of the last horizontal speed that only presses onto the slope
    this._beforeX = null;    // velocity just before Physics steps
    this._beforeY = 0;
    this._oldX = 0;          // and position
    this._oldY = 0;
    this._dropSpeed = 0;     // speed that closes a gap above the slope in one tick
    this._isReturning = false;
    this._gapTime = 0;       // seconds since the slope was last touched
  }

  /** Speed and position just before Physics stepped. */
  get beforeX() { return this._beforeX; }
  get beforeY() { return this._beforeY; }
  get oldX() { return this._oldX; }
  get oldY() { return this._oldY; }

  /** Part of the current speed that is not movement. See vectorX. */
  get pushX() { return this._pushX; }

  /** On "pretick", after events and before Physics steps. */
  beforeStep() {
    const phys = this._beh._phys;
    this._beforeX = phys.getVelocityX();
    this._beforeY = phys.getVelocityY();
    this._oldX = this._beh.instance.x;
    this._oldY = this._beh.instance.y;
  }

  /**
   * Whether something held the character up during the last Physics step.
   * Walls only push sideways, so an upward push means a floor.
   */
  isCarrying(gravityStep) {
    const phys = this._beh._phys;
    if (this._beforeX === null || phys.friction > 0) return false;
    if (phys.getVelocityY() < -LEAVE_SPEED) return this.slope !== 0; // a wall stopped the climb
    const x = phys.getVelocityX() - this._beforeX;
    const y = phys.getVelocityY() - this._beforeY - getStepGravity(this._beh);
    if (y >= -gravityStep * 0.2) return false;
    // On a known slope, any extra sideways push comes from the wall.
    return this.slope !== 0 || -y >= Math.hypot(x, y) * MIN_NORMAL_UP;
  }

  /**
   * The slope of the floor, from how it pushed the character in the last
   * Physics step. Null if it did not push enough to tell.
   */
  measure(gravityStep) {
    const phys = this._beh._phys;
    if (this._beforeX === null || gravityStep <= 0 || phys.friction > 0) {
      this.floorSlope = null;
      return null;
    }
    const x = phys.getVelocityX() - this._beforeX;
    const y = phys.getVelocityY() - this._beforeY - getStepGravity(this._beh);
    const length = Math.hypot(x, y);
    if (length <= gravityStep * 0.2) return null;
    if (-y / length < MIN_NORMAL_UP) return 0;
    const slope = x / -y;
    this.floorSlope = Math.abs(slope) < MIN_SLOPE ? 0 : slope;
    return this.floorSlope;
  }

  /**
   * After Physics stepped: find the slope of the floor.
   * @param {boolean} onFloor - touching a Physics floor
   * @param {boolean} isBlocked - also touching a wall or ceiling, which push too
   * @returns {number|null} the speed to walk on with, or null to use the Physics one
   */
  update(onFloor, isBlocked, gravityStep) {
    const phys = this._beh._phys;
    const wasSlope = this.slope !== 0;
    const pushX = this._pushX;
    this._pushX = 0;
    this.isLeaving = false;

    // With friction the floor holds the character by itself.
    if (this._beforeX === null || gravityStep <= 0 || phys.friction > 0) {
      this.slope = 0;
      this.floorSlope = null;
      return null;
    }
    if (!onFloor) {
      if (!wasSlope) return null;
      const vx = phys.getVelocityX() + pushX;
      this._gapTime += this._beh.instance.dt;
      if (vx * this.slope < 0 || this._gapTime > MAX_GAP) {
        this.slope = 0;
        this.isLeaving = true;
      }
      return vx;
    }
    this._gapTime = 0;
    if (isBlocked) {
      // Climbing into a wall leaves only the upward speed, which lifts the
      // character off the slope. Drop it back by exactly that gap.
      if (wasSlope && phys.getVelocityY() < -LEAVE_SPEED) {
        const inst = this._beh.instance;
        const gap = this._oldY + this.slope * (inst.x - this._oldX) - inst.y;
        if (gap > 0 && inst.dt > 0) this._dropSpeed = gap / inst.dt;
      }
      return null;
    }

    this.slope = this.measure(gravityStep) ?? this.slope;
    return this.slope !== 0 || wasSlope ? this._beforeX + pushX : null;
  }

  /**
   * Walking up over the top of a slope would throw the character into the air.
   * Go back down by the same distance for one tick, then fall normally.
   */
  settle(vy) {
    if (this.isLeaving && vy < 0) {
      this._isReturning = true;
      return -vy;
    }
    if (this._isReturning) {
      this._isReturning = false;
      return 0;
    }
    return vy;
  }

  /** Velocity that moves along the slope at this horizontal speed. */
  walk(vx, gravityStep) {
    const length = Math.hypot(this.slope, 1);
    // Press straight onto the slope, as strong as gravity, to keep touching it.
    this._pushX = (this.slope / length) * gravityStep;
    const pressY = gravityStep / length + this._dropSpeed;
    this._dropSpeed = 0;
    return [vx - this._pushX, vx * this.slope + pressY - getStepGravity(this._beh)];
  }
}

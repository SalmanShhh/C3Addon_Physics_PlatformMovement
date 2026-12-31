// One-way platforms: objects with the built-in Jump-thru behavior.
//
// Physics has no one-way platforms, so the character never collides with these
// in Physics. As in the built-in Platform behavior, landing is found with
// overlap tests: a platform only counts when the character comes down onto it
// from above. While standing on one, the character is kept at its top edge and
// follows it when it moves.

const JUMP_THRU_ID = "jumpthru";

// Physics bodies rest about 1px above the floor. Use the same gap here, so
// walking from a Physics floor to a jump-thru of the same height is seamless.
const GAP = 1;
const TOLERANCE = 0.1;
// Upward speed (px/s) that counts as leaving the platform. Lower values are
// only differences between the expected and the real length of a Physics step.
export const LEAVE_SPEED = 20;
const PIXELS_PER_METRE = 50;
const MAX_PHYSICS_STEP = 1 / 30;
// With more platforms than this, let Construct pick the ones nearby.
const CHECK_ALL_LIMIT = 200;

/** Vertical speed the world gravity adds to the character in one Physics step. */
export function getStepGravity(beh) {
  const world = beh._phys.behavior;
  const dt = world.steppingMode === "fixed"
    ? beh.runtime.timeScale / 60
    : Math.min(beh.instance.dt, MAX_PHYSICS_STEP);
  return world.worldGravity * PIXELS_PER_METRE * dt;
}

function findBehavior(inst, test) {
  const behaviors = inst.behaviors;
  if (!behaviors) return null;
  const key = Object.getOwnPropertyNames(behaviors).find((name) => test(behaviors[name]));
  return key ?? null;
}

const isPhysics = (b) => typeof b?.getContactCount === "function";

// ── Jump-thru and Physics object types, shared by all characters ─────────
class JumpThruTypes {
  constructor(runtime) {
    this._runtime = runtime;
    this._unknown = null;         // object types that had no instance to look at yet
    this._behaviorKeys = new Map(); // jump-thru object type → name of its Jump-thru behavior
    this._withPhysics = new Set();
    this._physicsKeys = new Map(); // other object type with Physics → name of that behavior
    this.physicsTypes = [];
    this._characters = new Map(); // character object type → its Physics behavior
    this._ignored = new Set();    // "character|platform" type pairs already set up
    this.list = [];
    this._all = [];               // every platform, listed once per tick
    this._boxes = new Map();      // platform → bounding box, measured once per tick

    // Before each tick, so a new pair is set up before Physics makes contacts.
    runtime.addEventListener("pretick", () => {
      this.refresh();
      this.invalidate();
    });
    // Loading a savegame also restores which types collide in Physics.
    runtime.addEventListener("afterload", () => this._ignored.clear());
  }

  addCharacter(objectType, physicsBehavior) {
    this._characters.set(objectType, physicsBehavior);
    this.refresh();
  }

  refresh() {
    if (!this._unknown) this._unknown = new Set(Object.values(this._runtime.objects));
    for (const type of this._unknown) {
      const inst = type.getFirstInstance?.();
      if (!inst) continue;
      this._unknown.delete(type);
      const key = findBehavior(inst, (b) => b?.behavior?.id?.toLowerCase() === JUMP_THRU_ID);
      const physicsKey = findBehavior(inst, isPhysics);
      if (!key) {
        if (physicsKey) {
          this._physicsKeys.set(type, physicsKey);
          this.physicsTypes.push(type);
        }
        continue;
      }
      this._behaviorKeys.set(type, key);
      if (physicsKey) this._withPhysics.add(type);
      this.list.push(type);
    }

    // A platform may have Physics too, for crates to land on. The character
    // must not hit it from below or the side, so Physics ignores that pair.
    for (const platform of this._withPhysics) {
      for (const [character, physics] of this._characters) {
        const pair = `${character.name}|${platform.name}`;
        if (this._ignored.has(pair) || character === platform) continue;
        this._ignored.add(pair);
        physics.setCollisionsEnabled(character, platform, false);
      }
    }
  }

  isEnabled(inst) {
    return !!inst.behaviors[this._behaviorKeys.get(inst.objectType)]?.isEnabled;
  }

  /** Physics behavior of an object of physicsTypes. */
  getPhysics(inst) { return inst.behaviors[this._physicsKeys.get(inst.objectType)]; }

  /** For objects of physicsTypes: a wall or floor, not a crate. */
  isImmovable(inst) {
    const physics = this.getPhysics(inst);
    return !!physics && physics.isImmovable && physics.isEnabled !== false;
  }

  /** Platforms may have moved: list and measure them again. */
  invalidate() {
    this._all = null;
    this._boxes.clear();
  }

  /** Enabled platforms whose bounding box touches this area. */
  findNear(left, top, right, bottom) {
    if (!this._all) this._all = this.list.flatMap((type) => type.getAllInstances());
    const candidates = this._all.length <= CHECK_ALL_LIMIT ? this._all
      : this._runtime.collisions.getCollisionCandidates(this.list, new DOMRect(left, top, right - left, bottom - top));
    return candidates.filter((p) => {
      const box = this.boxOf(p);
      return box.left <= right && box.right >= left && box.top <= bottom && box.bottom >= top && this.isEnabled(p);
    });
  }

  boxOf(platform) {
    let box = this._boxes.get(platform);
    if (!box) this._boxes.set(platform, (box = platform.getBoundingBox()));
    return box;
  }
}

const typesByRuntime = new WeakMap();
export function getTypes(runtime) {
  let types = typesByRuntime.get(runtime);
  if (!types) typesByRuntime.set(runtime, (types = new JumpThruTypes(runtime)));
  return types;
}

// ── One character's contact with jump-thru platforms ─────────────────────
export class JumpThruFloor {
  constructor(beh) {
    this._beh = beh;
    this._inst = beh.instance;
    this._types = getTypes(beh.runtime);
    this.reset();
  }

  reset() {
    this.floor = null;            // the platform stood on
    this._floorUid = -1;
    this._floorX = 0;
    this._floorY = 0;
    // Platforms are kept by UID, since any of them can be destroyed.
    this._inside = new Set();     // overlapped last tick, so not landed on
    this._dropping = new Set();   // left with Fall through
    this._platformY = new Map();  // where nearby platforms were last tick
    this._lastX = null;
    this._lastY = null;
    this._lastFeet = null;
    this._heldVy = 0;
  }

  /** Physics must be known, so this is called on the behavior's first tick or earlier. */
  connect(physics) {
    this._types.addCharacter(this._inst.objectType, physics.behavior);
  }

  /** The velocity that cancels the next Physics step's gravity. */
  _stepGravity() { return getStepGravity(this._beh); }

  _isUsable(platform) {
    return this._types.isEnabled(platform);
  }

  _measure() {
    this._box = this._inst.getBoundingBox();
    this._boxY = this._inst.y;
  }

  _teleport(x, y) {
    this._beh._phys.teleport(x, y);
    this._measure();
  }

  _overlaps(platform, offsetY) {
    // Most platforms are ruled out by their bounding box alone.
    const mine = this._box;
    const other = this._types.boxOf(platform);
    if (
      mine.bottom + offsetY < other.top || mine.top + offsetY > other.bottom ||
      mine.right < other.left || mine.left > other.right
    ) return false;

    const inst = this._inst;
    const collisions = this._beh.runtime.collisions;
    if (offsetY === 0) return collisions.testOverlap(inst, platform);
    const y = this._boxY;
    inst.y = y + offsetY;
    const result = collisions.testOverlap(inst, platform);
    inst.y = y;
    return result;
  }

  _nearby(marginX, marginY) {
    const box = this._box;
    return this._types
      .findNear(box.left - marginX, box.top - marginY, box.right + marginX, box.bottom + marginY)
      .filter((p) => p !== this._inst);
  }

  /** Distance to move so the feet rest on this platform, or null if out of reach. */
  _findRest(platform, maxUp, maxDown) {
    const hits = (move) => this._overlaps(platform, move + GAP);
    // Usual case: already resting.
    if (!hits(-TOLERANCE) && hits(TOLERANCE)) return 0;

    const dir = hits(0) ? -1 : 1;
    const max = dir < 0 ? maxUp : maxDown;
    const reached = (distance) => hits(dir * distance) === (dir > 0);
    let from = 0;
    while (from < max) {
      const to = Math.min(from + 1, max);
      if (reached(to)) {
        // The edge lies between the two; narrow it down.
        let near = from, far = to;
        for (let i = 0; i < 5; i++) {
          const mid = (near + far) / 2;
          if (reached(mid)) far = mid;
          else near = mid;
        }
        return dir * (dir > 0 ? near : far);
      }
      from = to;
    }
    return null;
  }

  /**
   * Find out if the character stands on a jump-thru platform, and move it along.
   * @param {boolean} onSolidFloor - a Physics floor already carries the character
   * @param {number} wallSide - -1 or 1 when a wall is touched on that side
   * @returns {boolean} true when standing on one
   */
  update(onSolidFloor, wallSide) {
    if (!this._types.list.length) return false;

    const inst = this._inst;
    const phys = this._beh._phys;

    // ── Follow a moving platform ──
    this._checkFloor();
    const wasStanding = !!this.floor;
    this._measure();
    if (this.floor) {
      let moveX = this.floor.x - this._floorX;
      const moveY = this.floor.y - this._floorY;
      if (moveX !== 0 && Math.sign(moveX) === wallSide) moveX = 0; // stopped by a wall
      if (moveX !== 0 || moveY !== 0) {
        this._teleport(inst.x + moveX, inst.y + moveY);
        this._lastX += moveX;
        this._lastY += moveY;
      }
    }

    const dx = Math.abs(inst.x - (this._lastX ?? inst.x));
    const dy = inst.y - (this._lastY ?? inst.y);
    let vy = phys.getVelocityY();
    if (wasStanding) vy -= this._heldVy + this._stepGravity();
    const rising = wasStanding ? vy < -LEAVE_SPEED : vy < 0;

    const nearby = this._nearby(dx + 4, Math.abs(dy) + 4);

    // Fall through ends once the feet are no longer at that platform's top.
    for (const uid of this._dropping) {
      const p = nearby.find((q) => q.uid === uid);
      if (!p || !this._overlaps(p, GAP + 1)) this._dropping.delete(uid);
    }

    // How far the feet reach below the origin; changes when the size does.
    const feet = this._box.bottom - this._boxY;
    const grown = Math.max(0, feet - (this._lastFeet ?? feet));
    this._lastFeet = feet;

    let floor = null;
    if (!rising) {
      const slopeStep = dx + 2; // as steep as Platform walks up or down
      let best = Infinity;
      for (const p of nearby) {
        // Came at it from below or the side, or dropped through it.
        if (this._inside.has(p.uid) || this._dropping.has(p.uid)) continue;

        let maxUp = slopeStep;
        if (wasStanding) maxUp += grown;
        else if (onSolidFloor) maxUp = GAP; // only one level with the floor
        else {
          const platformDy = p.y - (this._platformY.get(p.uid) ?? p.y);
          maxUp = Math.max((dy - platformDy) * 1.1 + 1, 2.1) + GAP;
        }
        // The highest platform within reach carries the character.
        const rest = this._findRest(p, maxUp, wasStanding ? slopeStep : 0);
        if (rest === null) continue;
        if (rest < best - TOLERANCE || (p === this.floor && rest < best + TOLERANCE)) {
          best = Math.min(best, rest);
          floor = p;
        }
      }

      if (floor) {
        // On landing, touch the platform for one tick: Construct's
        // "On collision with another object" needs a real overlap.
        const touch = !wasStanding && !onSolidFloor ? GAP + 0.3 : 0;
        if (best !== 0 || touch) this._teleport(inst.x, inst.y + best + touch);
      }
    }

    this._setFloor(floor);
    this._inside = new Set(nearby.filter((p) => p !== floor && this._overlaps(p, 0)).map((p) => p.uid));
    this._platformY = new Map(nearby.map((p) => [p.uid, p.y]));
    this._lastX = inst.x;
    this._lastY = inst.y;
    return !!floor;
  }

  _setFloor(platform) {
    this.floor = platform;
    this._floorUid = platform ? platform.uid : -1;
    if (platform) {
      this._floorX = platform.x;
      this._floorY = platform.y;
    }
  }

  // The platform may have been destroyed or disabled since the last tick.
  _checkFloor() {
    const platform = this._floorUid < 0 ? null : this._beh.runtime.getInstanceByUid(this._floorUid);
    if (this._loaded) {
      this._loaded = false;
      this.floor = platform;
    }
    if (!platform || platform !== this.floor || !this._isUsable(platform)) this._setFloor(null);
  }

  /** Vertical velocity that keeps the character on the platform. */
  hold() {
    this._heldVy = -this._stepGravity();
    return this._heldVy;
  }

  /** The surface angle's outward normal. */
  get normal() {
    // Fold to the top side, so a platform rotated by 180 degrees counts as flat.
    const angle = Math.atan(Math.tan(this.floor.angle ?? 0));
    return [Math.sin(angle), -Math.cos(angle)];
  }

  /** Leave the platform downwards. Returns false when not standing on one. */
  drop() {
    this._checkFloor();
    if (!this.floor) return false;
    // Called from events, which may have moved or removed objects.
    this._types.invalidate();
    this._measure();
    this._dropping.add(this._floorUid);
    for (const p of this._nearby(1, GAP + 1)) {
      if (this._overlaps(p, GAP + 1)) this._dropping.add(p.uid);
    }
    this._setFloor(null);
    return true;
  }

  leave() {
    this._setFloor(null);
  }

  // ── Savegames ──
  toJson() {
    return {
      floor: [this._floorUid, this._floorX, this._floorY],
      inside: [...this._inside],
      dropping: [...this._dropping],
      heldVy: this._heldVy,
    };
  }

  fromJson(o) {
    this.reset();
    if (!o) return;
    [this._floorUid, this._floorX, this._floorY] = o.floor;
    this._inside = new Set(o.inside);
    this._dropping = new Set(o.dropping);
    this._heldVy = o.heldVy;
    this._loaded = true; // the platform may not be loaded yet; look it up on the next tick
  }
}

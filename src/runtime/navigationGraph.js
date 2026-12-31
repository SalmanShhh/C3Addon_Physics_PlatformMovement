// Automatic support for the Platformer Navigation Graph behavior.
//
// The graph drives a character through the scripting API of the built-in
// Platform behavior, which it finds as `behaviors.Platform`. On characters that
// have the graph, attachNavigationGraph() adds an object there with the same
// API that passes everything on to Physics Platformer. It uses only the
// documented Platform API, so the graph addon needs no changes.

const NAVIGATION_GRAPH_ID = "salmanshh_platformer_navigationgraph";

// Physics world gravity is in metres per second squared, at 50 pixels a metre.
const PIXELS_PER_METRE = 50;
const DEFAULT_WORLD_GRAVITY = 10;

class PlatformAdapter {
  constructor(beh) {
    this._beh = beh;
  }

  get _physics() { return this._beh._phys || this._beh._findPhysics(); }

  // ── Settings ──────────────────────────────────────────────────────────
  get maxSpeed() { return this._beh._maxSpeed; }
  set maxSpeed(v) { this._beh.setMaxSpeed(v); }
  get acceleration() { return this._beh._acceleration; }
  set acceleration(v) { this._beh.setAcceleration(v); }
  get deceleration() { return this._beh._deceleration; }
  set deceleration(v) { this._beh.setDeceleration(v); }
  get jumpStrength() { return this._beh._jumpStrength; }
  set jumpStrength(v) { this._beh.setJumpStrength(v); }
  get maxFallSpeed() { return this._beh._maxFallSpeed; }
  set maxFallSpeed(v) { this._beh.setMaxFallSpeed(v); }

  // The character falls with its own gravity plus the Physics world gravity.
  // Jump arcs are planned with this number, so it must be the total.
  get _worldGravity() {
    return (this._physics?.behavior?.worldGravity ?? DEFAULT_WORLD_GRAVITY) * PIXELS_PER_METRE;
  }
  get gravity() { return this._beh._gravity + this._worldGravity; }
  set gravity(v) { this._beh.setGravity(v - this._worldGravity); }

  get isDoubleJumpEnabled() { return this._beh._maxJumps >= 2; }
  set isDoubleJumpEnabled(v) { this._beh.setAbilityEnabled("double_jump", v); }
  get jumpSustain() { return 0; }
  get ceilingCollisionMode() { return "stop"; }

  // Turned off while the graph carries the character, e.g. up a ladder or in an
  // elevator. The Physics body must rest too, or it falls and collides on the way.
  get isEnabled() { return this._beh._enabled; }
  set isEnabled(v) {
    this._beh.setEnabled(v);
    const physics = this._physics;
    if (physics && !this._beh._isReleased) physics.isEnabled = !!v;
  }

  // ── State ─────────────────────────────────────────────────────────────
  get vectorX() { return this._beh.vectorX; }
  set vectorX(v) { this._beh.setVectorX(v); }
  get vectorY() { return this._beh.vectorY; }
  set vectorY(v) { this._beh.setVectorY(v); }
  get speed() { return this._beh.speed; }

  // Platform leaves the floor on the tick it jumps. A Physics body still
  // reports the floor contact for that tick, so look at the jump as well.
  get isOnFloor() { return this._beh._onFloor && !this._beh._justJumped; }
  get isJumping() { return !this.isOnFloor && this._beh.vectorY < 0; }
  get isFalling() { return !this.isOnFloor && this._beh.vectorY > 0; }
  get isMoving() { return this._beh.speed > 0.5; }
  isByWall(side) { return side === "left" ? this._beh._onWallLeft : this._beh._onWallRight; }

  // ── Controls ──────────────────────────────────────────────────────────
  simulateControl(control) {
    // The graph taps jump once and expects the full height it planned for.
    if (control === "jump") this._beh._fullJump = true;
    this._beh.simulateControl(control);
  }

  fallThrough() { this._beh.fallThrough(); }
}

/**
 * Let a Platformer Navigation Graph on the same object drive this behavior.
 * @returns {boolean} true if the graph moves the character by itself
 */
export function attachNavigationGraph(beh) {
  const behaviors = beh.instance.behaviors;
  const others = Object.getOwnPropertyNames(behaviors).map((key) => behaviors[key]);
  const graph = others.find((b) => b?.behavior?.id === NAVIGATION_GRAPH_ID);
  if (!graph) return false;

  // A real Platform behavior on the object keeps working as before.
  if (others.some((b) => b?.behavior?.id === "Platform")) return false;

  if ("Platform" in behaviors) {
    console.warn(`[Physics Platformer] Rename the behavior called 'Platform' on '${beh.instance.objectType?.name}', so Platformer Navigation Graph can move it.`);
    return false;
  }
  Object.defineProperty(behaviors, "Platform", { value: new PlatformAdapter(beh), configurable: true });

  // "Auto-Control Movement" off means the user moves the character themselves.
  return graph.autoControl !== false;
}

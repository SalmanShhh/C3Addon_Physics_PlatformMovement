import { id, addonType, properties } from "../../config.caw.js";
import AddonTypeMap from "../../template/addonTypeMap.js";
import { attachNavigationGraph } from "./navigationGraph.js";
import { JumpThruFloor, LEAVE_SPEED, getStepGravity } from "./jumpThru.js";
import { SlopeFloor } from "./slope.js";
import { MovingFloor } from "./movingFloor.js";
import { crossSeam } from "./seam.js";

// Property rows that only organise the Properties Bar and hold no value.
const NON_VALUE_TYPES = ["group", "link", "info"];
const VALUE_PROPS = properties.filter((p) => !NON_VALUE_TYPES.includes(p.type));

// Property id → position in _getInitProperties(). Construct leaves group rows
// out of that array; the length check covers builds that include them.
function getPropIndex(valueCount) {
  const list = valueCount >= properties.length ? properties : VALUE_PROPS;
  return Object.fromEntries(list.map((p, i) => [p.id, i]));
}

// Default controls: the same keys as the built-in Platform behavior.
const KEY_LEFT = "ArrowLeft";
const KEY_RIGHT = "ArrowRight";
const KEY_JUMP = "ArrowUp";

export default function (parentClass) {
  return class extends parentClass {
    constructor() {
      super();

      // Physics sibling reference
      this._phys = null;

      // Config — read from editor properties. _getInitProperties() is
      // positional, so look each value up by its config.caw.js id; reordering
      // properties there can't desync these reads.
      const values = this._getInitProperties();
      const propIndex = getPropIndex(values.length);
      const prop = (propId) => values[propIndex[propId]];
      this._debugMode        = prop("debugMode");
      this._maxSpeed         = prop("maxSpeed");
      this._acceleration     = prop("acceleration");
      this._deceleration     = prop("deceleration");
      this._jumpStrength     = prop("jumpStrength");
      this._gravity          = prop("gravity");
      this._maxFallSpeed     = prop("maxFallSpeed");
      this._slopeTolerance   = prop("slopeTolerance");
      this._coyoteTime       = prop("coyoteTime");
      this._wallCoyoteTime   = prop("wallCoyoteTime");
      this._jumpBuffer       = prop("jumpBuffer");
      this._maxJumps         = prop("maxJumps");
      this._wallSlide        = prop("wallSlide");
      this._wallSlideSpeed   = prop("wallSlideSpeed");
      this._wallJump         = prop("wallJump");
      this._wallJumpStrength = prop("wallJumpStrength");
      this._wallJumpLock     = prop("wallJumpLock");
      this._variableJump     = prop("variableJumpHeight");
      this._jumpReleaseDamping = prop("jumpReleaseDamping") / 100;
      this._defaultControls  = !!prop("defaultControls");
      this._setupPhysics     = !!prop("setupPhysics");
      this._slideOnSlopes    = !!prop("slideOnSlopes");
      const initiallyEnabled = prop("enabled");

      // Runtime state — contact classification
      this._onFloor = false;
      this._onCeiling = false;
      this._onWallLeft = false;
      this._onWallRight = false;
      this._floorContactCount = 0;
      this._wallContactSide = 0;
      this._wasOnCeiling = false;
      this._floorNormalX = 0;    // outward floor surface normal X; updated each tick when grounded
      this._floorNormalY = -1;   // default = straight up (Y negative = up in C3 coords)
      this._contactGrace = 0.05;   // seconds of contact absence before state clears (~3 frames at 60 fps)
      // Miss timers start expired so a character spawned mid-air does not get a
      // phantom grace-window landing on its first tick.
      this._floorMissTime = Infinity;  // seconds since last raw floor contact
      this._wallLMissTime = Infinity;  // seconds since last raw left-wall contact
      this._wallRMissTime = Infinity;  // seconds since last raw right-wall contact

      // Reused per-tick contact offset buffers (avoids per-frame allocation)
      this._contactDx = [];
      this._contactDy = [];

      // Runtime state — jumps and timers
      this._jumpsRemaining = this._maxJumps;
      this._coyoteTimer = 0;
      this._wallCoyoteTimer = 0;
      this._jumpBufferTimer = 0;
      this._airTime = 0;

      // Runtime state — input
      this._inputX = 0;
      this._jumpInputPressed = false;
      this._jumpInputReleased = false;
      this._stopInputThisTick = false;
      this._ignoreInput = false;

      // Runtime state — facing and previous-tick flags
      this._facing = 1;
      this._wasOnFloor = false;
      this._wasOnWall = false;
      this._lastWallSide = 0;
      this._wasFalling = false;
      this._isWallSliding = false;
      this._noCoyote = false;     // left the floor with Fall through or an upward push
      this._launched = false;     // jumped or pushed up, and the floor contact may still be there
      this._justJumped = false;   // true on the tick a jump fires; prevents coyote timer starting
      this._lastJumpType = "floor"; // "floor", "double" or "wall"; read by the On jump trigger
      // In the air without having jumped: once coyote time runs out, the jump
      // that belonged to the floor is lost and only extra jumps remain.
      this._floorJumpPending = true;
      this._wallJumpLockTimer = 0; // seconds left ignoring input toward the wall just jumped from
      this._wallJumpLockDir = 0;   // direction pushed away from the wall (1 = right, -1 = left)
      this._wallJumpOverspeed = false; // wall jump kick above Max Speed is still easing off

      // Lifecycle — starts from the Enabled property; all other state above is
      // already the clean initial state, so no setEnabled() reset is needed.
      this._enabled = !!initiallyEnabled;

      // Freeze axis
      this._freezeX = false;
      this._freezeY = false;

      // Driven velocity & simulated jump tracking
      this._drivenTimer = 0;
      this._drivenVx = 0;
      this._simulatedJumpHeld = false;
      this._prevSimulatedJumpHeld = false;
      this._fullJump = false; // letting go of jump early does not shorten this jump

      // Default controls — keys currently held
      this._keyLeft = false;
      this._keyRight = false;
      this._keyJump = false;
      this._keyJumpPressed = false; // latched so a tap shorter than a tick still jumps
      this._onKeyDown = (e) => this._handleKey(e, true);
      this._onKeyUp = (e) => this._handleKey(e, false);
      this._onFocusLost = () => this._releaseKeys();
      this._onPreTick = () => {
        if (!this._enabled || !this._phys) return;
        this._detectLaunch();
        this._movingFloor.beforeStep(this._onFloor && !this._launched && !this._jumpThru.floor, this._slopeFloor.slope);
        this._slopeFloor.beforeStep();
      };

      // Events
      this.events = {};

      // Vertical velocity last applied, and how much of it only counters
      // gravity while standing. See vectorY.
      this._appliedVy = 0;
      this._standingVy = 0;
      this._slopeFloor = new SlopeFloor(this);

      // Move after all behaviors have ticked, like the built-in Platform
      // behavior: Physics has stepped and moving platforms have moved.
      this._setPostTicking(true);
    }

    _postCreate() {
      // A character the navigation graph moves must not follow the arrow keys.
      if (attachNavigationGraph(this)) this._defaultControls = false;

      this._jumpThru = new JumpThruFloor(this);
      this._movingFloor = new MovingFloor(this);
      const physics = this._findPhysics();
      if (physics) this._jumpThru.connect(physics);

      const runtime = this.runtime;
      runtime.addEventListener("keydown", this._onKeyDown);
      runtime.addEventListener("keyup", this._onKeyUp);
      runtime.addEventListener("pretick", this._onPreTick);
      // A key released while the game is not focused sends no keyup.
      runtime.addEventListener("suspend", this._onFocusLost);
      if (typeof window !== "undefined") window.addEventListener("blur", this._onFocusLost);
    }

    // Runs before Physics steps. A standing character whose upward speed grew
    // since its last tick was pushed: Set vector Y, Push, Dash or a Physics
    // impulse. It must leave the floor, unlike one bouncing or walking uphill.
    _detectLaunch() {
      if (!this._wasOnFloor || this._justJumped) return;
      const vy = this._phys.getVelocityY();
      if (vy < 0 && vy < this._appliedVy - LEAVE_SPEED) this._launched = true;
    }

    _handleKey(e, isDown) {
      switch (e.code || e.key) {
        case KEY_LEFT:
          this._keyLeft = isDown;
          break;
        case KEY_RIGHT:
          this._keyRight = isDown;
          break;
        case KEY_JUMP:
          // Key repeat must not count as a new press.
          if (isDown && e.repeat) break;
          this._keyJump = isDown;
          if (isDown) this._keyJumpPressed = true;
          break;
      }
    }

    _releaseKeys() {
      this._keyLeft = false;
      this._keyRight = false;
      this._keyJump = false;
      this._keyJumpPressed = false;
    }

    // Feed held keys through simulateControl so default controls, events and
    // scripts all follow the same path.
    _applyDefaultControls() {
      if (this._defaultControls) {
        if (this._keyLeft) this.simulateControl("left");
        if (this._keyRight) this.simulateControl("right");
        // Released and pressed again within one tick still counts as a new press.
        if (this._keyJumpPressed) this._prevSimulatedJumpHeld = false;
        if (this._keyJump || this._keyJumpPressed) this.simulateControl("jump");
      }
      this._keyJumpPressed = false;
    }

    // Find the Physics behavior on the same object, whatever it was named.
    _findPhysics() {
      const behaviors = this.instance.behaviors;
      const isPhysics = (b) => !!b && typeof b.getContactCount === "function" && typeof b.setVelocity === "function";
      if (isPhysics(behaviors["Physics"])) return behaviors["Physics"];
      for (const name of Object.getOwnPropertyNames(behaviors)) {
        if (isPhysics(behaviors[name])) return behaviors[name];
      }
      return null;
    }

    _trigger(method) {
      this.dispatch(method);
      super._trigger(self.C3[AddonTypeMap[addonType]][id].Cnds[method]);
    }

    on(tag, callback, options) {
      if (!this.events[tag]) {
        this.events[tag] = [];
      }
      this.events[tag].push({ callback, options });
    }

    off(tag, callback) {
      if (this.events[tag]) {
        this.events[tag] = this.events[tag].filter(
          (event) => event.callback !== callback
        );
      }
    }

    dispatch(tag) {
      if (this.events[tag]) {
        this.events[tag].forEach((event) => {
          if (event.options && event.options.params) {
            const fn = self.C3[AddonTypeMap[addonType]][id].Cnds[tag];
            if (fn && !fn.call(this, ...event.options.params)) {
              return;
            }
          }
          event.callback();
          if (event.options && event.options.once) {
            this.off(tag, event.callback);
          }
        });
      }
    }

    _postTick() {
      const dt = this.instance.runtime.dt;

      // Locate Physics sibling on the first tick (this.instance not available in constructor).
      if (!this._phys) {
        this._phys = this._findPhysics();
        if (!this._phys) {
          if (this._enabled) {
            console.warn(`[Physics Platformer] '${this.instance.objectType?.name}' also needs the Physics behavior. Add it to the object, then try again.`);
          }
          this._enabled = false;
        } else if (this._setupPhysics) {
          // The Physics settings every platformer character needs: stay
          // upright, don't stick to walls and don't bounce.
          this._phys.isPreventRotation = true;
          this._phys.friction = 0;
          this._phys.elasticity = 0;
        }
      }

      if (!this._enabled || !this._phys) return;

      // ── DEFAULT CONTROLS ────────────────────────────────────────────────
      this._applyDefaultControls();

      // ── SIMULATED JUMP AUTO-RELEASE ─────────────────────────────────────
      if (this._prevSimulatedJumpHeld && !this._simulatedJumpHeld) {
        this._jumpInputReleased = true;
      }
      this._prevSimulatedJumpHeld = this._simulatedJumpHeld;
      this._simulatedJumpHeld = false;

      // Clamp analogue input
      this._inputX = Math.max(-1, Math.min(1, this._inputX));

      // ── CONTACT CLASSIFICATION ──────────────────────────────────────────
      this._onFloor = false;
      this._onCeiling = false;
      this._onWallLeft = false;
      this._onWallRight = false;
      this._floorContactCount = 0;

      // Measure from the bounding box rather than x/y/width/height: the origin
      // may not be centered (e.g. bottom-center platformer sprites), and a
      // mirrored/flipped sprite has a negative width/height, which previously
      // zeroed normDx/normDy and disabled wall detection while facing left.
      const bbox = this.instance.getBoundingBox();
      const instCX = (bbox.left + bbox.right) / 2;
      const instCY = (bbox.top + bbox.bottom) / 2;
      const halfW = (bbox.right - bbox.left) / 2;
      const halfH = (bbox.bottom - bbox.top) / 2;

      const contactCount = this._phys.getContactCount();
      const cdx = this._contactDx;
      const cdy = this._contactDy;
      cdx.length = contactCount;
      cdy.length = contactCount;
      for (let i = 0; i < contactCount; i++) {
        cdx[i] = this._phys.getContactX(i) - instCX;
        cdy[i] = this._phys.getContactY(i) - instCY;
      }
      const seam = crossSeam(this, cdx, cdy);

      // Face-pair tolerances: two contacts lie on the same vertical face when
      // their x matches within sameEpsX and their y differs by at least
      // spanMinY (and vice versa for horizontal faces).
      const sameEpsX = Math.max(1, halfW * 0.05);
      const sameEpsY = Math.max(1, halfH * 0.05);
      const spanMinX = halfW * 0.25;
      const spanMinY = halfH * 0.25;

      let floorSumX = 0;
      let floorSumY = 0;
      let floorUnderBody = false;
      let floorAtLeftCorner = false;
      let floorAtRightCorner = false;
      for (let i = 0; i < contactCount; i++) {
        const dx = cdx[i];
        const dy = cdy[i];

        // Normalize deltas by the half-extents so that the comparison is
        // aspect-ratio-aware and works for any collision shape (box, polygon,
        // circle, capsule). A contact point is classified as whichever axis it
        // is proportionally further from the center on.
        //
        // For circles/capsules, contact points sit exactly to the side or
        // above/below, so normDx vs normDy is unambiguous.
        //
        // For boxes/polygons, Box2D places contacts at the corners of the
        // touching face. The dual independent-if approach previously caused
        // corner contacts to set BOTH _onWallLeft/_onWallRight AND _onFloor,
        // which broke wall-slide detection (guarded by !this._onFloor).
        // The normalized comparison assigns each contact point to exactly one
        // category, fixing wall slide for all shapes.
        const normDx = halfW > 0 ? Math.abs(dx) / halfW : 0;
        const normDy = halfH > 0 ? Math.abs(dy) / halfH : 0;

        // _slopeTolerance biases the wall/floor boundary toward floor classification.
        // At 0 the comparison is identical to the previous normDx >= normDy.
        // At 0.35 (default) a contact must be substantially more horizontal than
        // vertical to register as a wall, preventing sloped-surface and corner
        // contacts from spuriously triggering wall-slide or wall-jump.
        let isWall = normDx * (1 - this._slopeTolerance) >= normDy;

        // ── Corner disambiguation (box / polygon shapes) ──────────────────
        // A box touching a flat surface gets its contacts at the corners of
        // the touching face, where normDx ≈ normDy ≈ 1. Position alone cannot
        // tell a floor corner from a wall corner, so the rule above sent wall
        // corners to floor (bottom) and ceiling (top) — breaking wall slide,
        // wall jump, and jumping while pressed against a wall (ceiling bonk).
        // Two contacts on the same face reveal its orientation: a shared x
        // means a vertical face (wall), a shared y a horizontal one (floor or
        // ceiling). Only near-corner contacts whose siblings point one way
        // are reclassified; everything else keeps the rule above unchanged.
        // The vertical limit is lower because the top of a wall shorter than
        // the character touches part-way up its side: from 0.65 to 0.75 that
        // contact used to read as a ceiling and blocked jumping.
        if (normDx >= 0.75 && normDy >= 0.5) {
          let verticalFace = false;
          let horizontalFace = false;
          for (let j = 0; j < contactCount; j++) {
            if (j === i) continue;
            const ox = Math.abs(cdx[j] - dx);
            const oy = Math.abs(cdy[j] - dy);
            if (ox <= sameEpsX && oy >= spanMinY) verticalFace = true;
            else if (oy <= sameEpsY && ox >= spanMinX) horizontalFace = true;
          }
          if (verticalFace && !horizontalFace) isWall = true;
          else if (horizontalFace && !verticalFace) isWall = false;
        }

        if (isWall) {
          // Horizontal dominates beyond slope tolerance → wall contact
          if (dx < 0) {
            this._onWallLeft = true;
          } else {
            this._onWallRight = true;
          }
        } else {
          // Vertical dominates (or within slope tolerance) → floor or ceiling
          if (dy > 0) {
            this._onFloor = true;
            this._floorContactCount++;
            floorSumX += dx;
            floorSumY += dy;
            if (normDx < 0.75) floorUnderBody = true;
            else if (dx < 0) floorAtLeftCorner = true;
            else floorAtRightCorner = true;
          } else {
            this._onCeiling = true;
          }
        }
      }

      // ── WALL SEAM ─────────────────────────────────────────────────────────────
      // The edge of the next block in a wall is no floor or ceiling.
      if (seam === "left" || seam === "right") {
        this._onFloor = false;
        this._onCeiling = false;
        this._floorContactCount = 0;
        if (seam === "left") this._onWallLeft = true;
        else this._onWallRight = true;
      }

      // ── LEDGE LIP ─────────────────────────────────────────────────────────────
      // Jumping while pressed against a ledge: as the feet pass its top edge,
      // the last contact sits at one bottom corner and looks like floor, which
      // would land the character and cut the jump short. Rising through the air
      // with a contact at a single corner is still a wall.
      if (
        this._onFloor && !this._wasOnFloor && !floorUnderBody &&
        floorAtLeftCorner !== floorAtRightCorner && this._phys.getVelocityY() < -50
      ) {
        this._onFloor = false;
        this._floorContactCount = 0;
        if (floorAtLeftCorner) this._onWallLeft = true;
        else this._onWallRight = true;
      }

      // ── FLOOR NORMAL ──────────────────────────────────────────────────────────
      // Derive an approximate outward floor surface normal from contact offsets.
      // The vector from the instance center to each floor contact point is the
      // inward direction (toward the surface). Negate the average and normalize
      // to get the outward normal. Only updated when raw contacts exist — during
      // grace-window frames the last valid normal is preserved so callers always
      // receive a meaningful direction even for 1-2 frames of contact jitter.
      // A character that just jumped keeps the normal of the floor it left.
      if (this._floorContactCount > 0 && !this._launched) {
        const nx = -floorSumX;
        const ny = -floorSumY;
        const len = Math.sqrt(nx * nx + ny * ny);
        if (len > 0) {
          this._floorNormalX = nx / len;
          this._floorNormalY = ny / len;
        }
      }

      // ── JUMP-THRU PLATFORMS ─────────────────────────────────────────────
      const wallSide = (this._onWallRight ? 1 : 0) - (this._onWallLeft ? 1 : 0);
      const onJumpThru = this._jumpThru.update(this._onFloor, wallSide);
      if (onJumpThru) {
        this._onFloor = true;
        [this._floorNormalX, this._floorNormalY] = this._jumpThru.normal;
      }
      const isStanding = this._onFloor; // without the grace below

      // ── JUMPED OR PUSHED UP OFF THE FLOOR ───────────────────────────────
      if (this._launched) {
        // Physics can report the floor contact for a few more ticks.
        if (this._onFloor && this._phys.getVelocityY() < -LEAVE_SPEED) this._onFloor = false;
        else this._launched = false;
        this._floorMissTime = Infinity; // no grace
        this._noCoyote = true;
      }

      // ── SOLID SLOPES ────────────────────────────────────────────────────
      // The gravity Physics and this behavior add in one tick.
      const gravityStep = getStepGravity(this) + this._gravity * dt;
      const isBlocked = this._onWallLeft || this._onWallRight || this._onCeiling;
      let slopeVx = null;
      if (this._slideOnSlopes || onJumpThru || this._launched) {
        if (this._slopeFloor.pushX) slopeVx = this.vectorX;
        if (this._onFloor && !onJumpThru && !isBlocked) this._slopeFloor.measure(gravityStep);
        this._slopeFloor.reset();
      } else {
        // Where a slope meets a wall, the foot on the slope looks like part of the wall.
        if (isBlocked && !this._onFloor && this._slopeFloor.isCarrying(gravityStep)) this._onFloor = true;
        slopeVx = this._slopeFloor.update(this._onFloor, isBlocked, gravityStep);
      }

      // The measured slope is exact. The normal from the contacts above only
      // points at the corner a box stands on, so it is just the fallback.
      const floorSlope = this._slopeFloor.floorSlope;
      if (this._onFloor && !onJumpThru && floorSlope !== null) {
        const length = Math.hypot(floorSlope, 1);
        this._floorNormalX = floorSlope / length;
        this._floorNormalY = -1 / length;
      }

      // ── CONTACT ANTI-JITTER ──────────────────────────────────────────────────
      // Box2D can silently drop valid contacts for 1–2 consecutive simulation
      // steps. Without mitigation this causes: OnLanded / OnFallenOff firing
      // repeatedly while continuously grounded; _jumpsRemaining resetting on
      // every glitch tick; OnLeftWallContact triggering during momentary wall
      // contact loss. A contact must be absent for _contactGrace seconds
      // before its state clears. Grace is forcibly expired on any jump.
      const graceDt = this.instance.dt;
      if (this._onFloor) {
        this._floorMissTime = 0;
      } else {
        this._floorMissTime += graceDt;
        if (this._floorMissTime <= this._contactGrace) this._onFloor = true;
        else this._slopeFloor.floorSlope = null;
      }

      if (this._onWallLeft) {
        this._wallLMissTime = 0;
      } else {
        this._wallLMissTime += graceDt;
        if (this._wallLMissTime <= this._contactGrace) this._onWallLeft = true;
      }

      if (this._onWallRight) {
        this._wallRMissTime = 0;
      } else {
        this._wallRMissTime += graceDt;
        if (this._wallRMissTime <= this._contactGrace) this._onWallRight = true;
      }

      // Update wall contact side
      if (this._onWallLeft && !this._onWallRight) {
        this._wallContactSide = -1;
      } else if (this._onWallRight && !this._onWallLeft) {
        this._wallContactSide = 1;
      } else if (!this._onWallLeft && !this._onWallRight) {
        this._wallContactSide = 0;
      }

      // ── WALL COYOTE TIME ─────────────────────────────────────────────────
      const onWallNow = this._onWallLeft || this._onWallRight;
      if (onWallNow && !this._onFloor) {
        // Actively on a wall — record side, reset coyote timer, mark state
        this._lastWallSide = this._wallContactSide;
        this._wallCoyoteTimer = 0;
        this._wasOnWall = true;
      } else {
        this._wallCoyoteTimer = Math.max(0, this._wallCoyoteTimer - this.instance.dt);
        if (this._wasOnWall && !this._onFloor) {
          // Just left wall without landing — start wall coyote window
          this._wallCoyoteTimer = this._wallCoyoteTime;
          this._trigger("OnLeftWallContact");
        }
        if (this._onFloor) {
          // Landed — clear wall coyote state
          this._wallCoyoteTimer = 0;
          this._lastWallSide = 0;
        }
        this._wasOnWall = false;
      }

      // ── FLOOR TRANSITION EVENTS ─────────────────────────────────────────
      if (this._onFloor) {
        if (!this._wasOnFloor) {
          // Just landed
          this._jumpsRemaining = this._maxJumps;
          this._coyoteTimer = 0;
          this._airTime = 0;
          this._floorJumpPending = false;
          this._trigger("OnLanded");
        }
        this._wasOnFloor = true;
      } else {
        this._coyoteTimer = Math.max(0, this._coyoteTimer - this.instance.dt);
        if (this._wasOnFloor && !this._justJumped) {
          // Fallen off a ledge (not a deliberate jump)
          this._coyoteTimer = this._noCoyote ? 0 : this._coyoteTime;
          this._floorJumpPending = true;
          this._trigger("OnFallenOff");
        }
        if (this._floorJumpPending && this._coyoteTimer <= 0) {
          // Too late for the jump from the floor; only extra jumps are left.
          this._jumpsRemaining = Math.min(this._jumpsRemaining, Math.max(0, this._maxJumps - 1));
          this._floorJumpPending = false;
        }
        this._noCoyote = false;
        this._justJumped = false;  // clear after the floor→air transition check
        this._wasOnFloor = false;
      }

      // ── AIRTIME ──────────────────────────────────────────────────────────
      if (!this._onFloor) {
        this._airTime += this.instance.dt;
      }

      // ── TIMERS ──────────────────────────────────────────────────────────
      if (this._jumpInputPressed) {
        this._jumpBufferTimer = this._jumpBuffer;
      } else {
        this._jumpBufferTimer = Math.max(0, this._jumpBufferTimer - this.instance.dt);
      }

      // ── FALLING STATE TRANSITION ────────────────────────────────────────
      const vy = this._phys.getVelocityY();
      const isFallingNow = !this._onFloor && vy > 0;
      this._wasFalling = isFallingNow;

      // ── STOP INPUT ──────────────────────────────────────────────────────
      if (this._stopInputThisTick) {
        this._phys.setVelocity(0, 0);
        this._inputX = 0;
        this._jumpInputPressed = false;
        this._jumpInputReleased = false;
        this._stopInputThisTick = false;
        // Clear remaining input and return early since we stopped
        return;
      }

      // ── DRIVEN VELOCITY TIMER ────────────────────────────────────────────
      const inDriven = this._drivenTimer > 0;
      if (inDriven) {
        this._drivenTimer = Math.max(0, this._drivenTimer - this.instance.dt);
        this._inputX = 0;
        this._jumpInputPressed = false;
        this._jumpInputReleased = false;
      }

      // ── WALL JUMP INPUT LOCK ────────────────────────────────────────────
      // For a short window after a wall jump, input pushing back toward the
      // wall is ignored so the jump carries the character away from it rather
      // than steering straight back on (which looked like climbing the wall).
      if (this._wallJumpLockTimer > 0) {
        if (this._onFloor) {
          this._wallJumpLockTimer = 0;
        } else {
          this._wallJumpLockTimer = Math.max(0, this._wallJumpLockTimer - this.instance.dt);
          if (this._inputX !== 0 && Math.sign(this._inputX) !== this._wallJumpLockDir) {
            this._inputX = 0;
          }
        }
      }

      // ── HORIZONTAL MOVEMENT ─────────────────────────────────────────────
      let vx = slopeVx ?? this._phys.getVelocityX();
      const prevSpeedX = Math.abs(vx);

      if (!inDriven) {
        if (this._inputX !== 0) {
          // Accelerate toward target speed
          const targetVx = this._inputX * this._maxSpeed;
          const diff = targetVx - vx;
          const step = this._acceleration * dt;

          if (Math.abs(diff) <= step) {
            vx = targetVx;
          } else {
            vx += Math.sign(diff) * step;
          }
        } else {
          // Decelerate toward zero
          const step = this._deceleration * dt;
          if (Math.abs(vx) <= step) {
            vx = 0;
          } else {
            vx -= Math.sign(vx) * step;
          }
        }

        // Clamp to max speed. Only a wall jump's horizontal kick may exceed the
        // cap: it eases back down (at Deceleration, or Acceleration when
        // Deceleration is 0) so the jump carries away from the wall. All other
        // excess speed snaps to Max Speed on the next tick, as in 1.6.x.
        let speedCap = this._maxSpeed;
        if (this._wallJumpOverspeed) {
          if (this._onFloor || prevSpeedX <= this._maxSpeed) {
            this._wallJumpOverspeed = false;
          } else {
            const easeRate = this._deceleration > 0 ? this._deceleration : this._acceleration;
            speedCap = Math.max(this._maxSpeed, prevSpeedX - easeRate * dt);
          }
        }
        vx = Math.max(-speedCap, Math.min(speedCap, vx));
      } else {
        vx = this._drivenVx;
        // A driven move replaces any wall jump kick; when it ends its speed
        // snaps to Max Speed as in 1.6.x rather than easing.
        this._wallJumpOverspeed = false;
      }

      // ── FACING ──────────────────────────────────────────────────────────
      if (this._inputX !== 0) {
        const newFacing = this._inputX > 0 ? 1 : -1;
        if (newFacing !== this._facing) {
          this._facing = newFacing;
          this._trigger("OnFacingChanged");
        }
      }

      // ── JUMP LOGIC ─────────────────────────────────────────────────────
      let currentVy = this._slopeFloor.settle(this._phys.getVelocityY());
      let jumped = false;
      let isWallJump = false;

      const wantJump = this._jumpInputPressed || this._jumpBufferTimer > 0;

      if (wantJump && !inDriven) {
        // Wall jump check (includes wall coyote window)
        const canWallJump = this._onWallLeft || this._onWallRight || this._wallCoyoteTimer > 0;
        if (this._wallJump && !this._onFloor && canWallJump) {
          // Determine which side to push away from:
          // Use the current contact if on a wall, otherwise fall back to the last known side
          const wallSide = (this._onWallLeft || this._onWallRight)
            ? this._wallContactSide
            : this._lastWallSide;
          const wallDir = wallSide < 0 ? 1 : -1; // push away from wall
          this._phys.setVelocity(0, 0);
          vx = wallDir * this._wallJumpStrength;
          currentVy = -this._jumpStrength;
          jumped = true;
          isWallJump = true;
          this._wallCoyoteTimer = 0;
          this._wallJumpLockTimer = this._wallJumpLock;
          this._wallJumpLockDir = wallDir;
          this._wallJumpOverspeed = true;
          this._wasOnWall = false; // prevent OnLeftWallContact from firing next tick
          this._jumpBufferTimer = 0;
          this._justJumped = true;
          this._lastJumpType = "wall";
          // Expire grace on all contacts so the character immediately enters
          // the airborne state — prevents the grace window from stalling the
          // floor/wall → air transition for 2 extra frames after the jump.
          this._floorMissTime = this._contactGrace + 1;
          this._wallLMissTime = this._contactGrace + 1;
          this._wallRMissTime = this._contactGrace + 1;
          this._trigger("OnWallJumped");
          this._trigger("OnJumped");
          this._trigger("OnJump");
        }
        // Floor / coyote / multi-jump
        else if (this._onFloor || this._coyoteTimer > 0 || this._jumpsRemaining > 0) {
          const jumpIndex = this._maxJumps - this._jumpsRemaining + 1;
          this._jumpsRemaining = Math.max(0, this._jumpsRemaining - 1);
          currentVy = -this._jumpStrength;
          jumped = true;
          this._justJumped = true;
          this._floorMissTime = this._contactGrace + 1; // expire grace immediately
          this._coyoteTimer = 0;
          this._jumpBufferTimer = 0;
          this._floorJumpPending = false;
          this._lastJumpType = jumpIndex >= 2 ? "double" : "floor";
          this._trigger("OnJumped");
          if (jumpIndex >= 2) {
            this._trigger("OnDoubleJumped");
          }
          this._trigger("OnJump");
        }
      }

      // ── VARIABLE JUMP HEIGHT ────────────────────────────────────────────
      if (this._jumpInputReleased) {
        if (this._variableJump && !this._fullJump && currentVy < 0) {
          currentVy *= this._jumpReleaseDamping;
        }
        this._fullJump = false;
      }

      // ── CEILING BONK ────────────────────────────────────────────────────
      if (this._onCeiling) {
        if (!this._wasOnCeiling) {
          this._trigger("OnHitCeiling");
        }
        if (currentVy < 0) {
          currentVy = 0;
        }
        this._wasOnCeiling = true;
      } else {
        this._wasOnCeiling = false;
      }

      // ── GRAVITY ─────────────────────────────────────────────────────────
      const vyBeforeGravity = currentVy;
      if (this._gravity !== 0) {
        currentVy += this._gravity * dt;
      }

      // ── WALL SLIDE ──────────────────────────────────────────────────────
      this._isWallSliding = false;
      if (this._wallSlide && !this._onFloor && !this._onCeiling && currentVy > 0) {
        const pressingIntoWall =
          (this._onWallLeft && this._inputX < 0) ||
          (this._onWallRight && this._inputX > 0);
        if (pressingIntoWall) {
          this._isWallSliding = true;
          if (currentVy > this._wallSlideSpeed) {
            currentVy = this._wallSlideSpeed;
          }
        }
      }

      // ── FLOOR VELOCITY CLAMP ──────────────────────────────────────────────
      // Prevent Physics restitution (bounciness) from bouncing the character off
      // the floor. When grounded and not actively jumping, any upward velocity
      // read back from Box2D after a contact impulse is discarded here.
      // Note: set the Physics behavior "Bounciness" to 0 to eliminate the source.
      //
      // _justJumped guard: at low timescale (or low frame rate) Physics barely
      // moves the body after a jump fires. Box2D can still report a floor
      // contact on the very next frame while the character is launching upward.
      // Without this guard the clamp would zero the jump velocity immediately,
      // making the character unable to leave the ground. _justJumped stays true
      // until the character enters the airborne state, suppressing the clamp
      // for as many frames as the post-jump contact persists.
      if (this._onFloor && !jumped && !this._justJumped) {
        if (currentVy < 0) currentVy = 0;
      }

      // ── MAX FALL SPEED CLAMP ────────────────────────────────────────────
      if (currentVy > this._maxFallSpeed) {
        currentVy = this._maxFallSpeed;
      }

      // ── APPLY VELOCITY ──────────────────────────────────────────────────
      if (this._freezeX) vx = 0;
      if (this._freezeY) {
        // In the air, also cancel the gravity Physics adds, or the character
        // would slowly sink.
        currentVy = this._onFloor && !jumped ? 0 : -getStepGravity(this);
      }
      if (jumped) {
        // Off the floor at once, like Platform.
        this._jumpThru.leave();
        this._slopeFloor.reset();
        this._launched = true;
        this._onFloor = false;
      }
      else if (onJumpThru) currentVy = this._jumpThru.hold();

      // Frozen on a slope is the same as standing still on it.
      const onSlope = this._slopeFloor.slope !== 0 && !jumped && (!this._freezeY || vx === 0);
      if (onSlope) [vx, currentVy] = this._slopeFloor.walk(vx, gravityStep);
      this._phys.setVelocity(vx, currentVy);
      this._appliedVy = currentVy;
      if (this._freezeY) this._standingVy = currentVy;
      else this._standingVy = !isStanding || jumped ? 0 : currentVy - (onJumpThru || onSlope ? 0 : vyBeforeGravity);

      // ── CONSUME FLOOR JUMP COUNT ON LEAVING FLOOR ───────────────────────
      if (!this._onFloor && this._wasOnFloor === false && jumped) {
        // Already decremented above
      }

      // ── MOVING SOLID FLOORS ─────────────────────────────────────────────
      this._movingFloor.afterStep(this._onFloor && !onJumpThru, this._slopeFloor.slope);

      // ── DEBUG ───────────────────────────────────────────────────────────
      if (this._debugMode) {
        const wallStr = this._onWallLeft ? "L" : this._onWallRight ? "R" : "none";
        const facingStr = this._facing === 1 ? "R" : "L";
        console.log(
          `[Physics Platform Movement] floor=${this._onFloor ? 1 : 0}(${this._floorContactCount}) wall=${wallStr} ceil=${this._onCeiling} | vx=${vx.toFixed(1)} vy=${currentVy.toFixed(1)} | jumps=${this._jumpsRemaining}/${this._maxJumps} coyote=${this._coyoteTimer.toFixed(3)} buf=${this._jumpBufferTimer.toFixed(3)} air=${this._airTime.toFixed(2)}s | slide=${this._isWallSliding} facing=${facingStr}`
        );
      }

      // ── CLEAR PER-TICK INPUT ────────────────────────────────────────────
      this._inputX = 0;
      this._jumpInputPressed = false;
      this._jumpInputReleased = false;
      this._stopInputThisTick = false;
    }

    _release() {
      this._isReleased = true;
      const runtime = this.runtime;
      runtime.removeEventListener("keydown", this._onKeyDown);
      runtime.removeEventListener("keyup", this._onKeyUp);
      runtime.removeEventListener("pretick", this._onPreTick);
      runtime.removeEventListener("suspend", this._onFocusLost);
      if (typeof window !== "undefined") window.removeEventListener("blur", this._onFocusLost);
      super._release();
    }

    // ── PUBLIC SCRIPTING API ──────────────────────────────────────────────

    // ── Configuration ─────────────────────────────────────────────────────

    /** Set the maximum horizontal running speed (px/s). @param {number} speed */
    setMaxSpeed(speed) { this._maxSpeed = speed; }

    /** Set how quickly the character reaches max speed (px/s²). @param {number} accel */
    setAcceleration(accel) { this._acceleration = accel; }

    /** Set how quickly the character slows to a stop when no input is given (px/s²). @param {number} decel */
    setDeceleration(decel) { this._deceleration = decel; }

    /** Set the initial upward velocity applied when jumping (px/s). @param {number} strength */
    setJumpStrength(strength) { this._jumpStrength = strength; }

    /** Set the additional downward gravity applied each tick (px/s²). 0 = rely on Physics gravity only. @param {number} gravity */
    setGravity(gravity) { this._gravity = gravity; }

    /** Set the terminal falling speed the character cannot exceed (px/s). @param {number} speed */
    setMaxFallSpeed(speed) { this._maxFallSpeed = speed; }

    /** Set how long (seconds) after leaving a floor edge a jump is still allowed. @param {number} time */
    setCoyoteTime(time) { this._coyoteTime = Math.max(0, time); }

    /** Set how long (seconds) a jump press is remembered before landing. @param {number} time */
    setJumpBuffer(time) { this._jumpBuffer = Math.max(0, time); }

    /** Enable or disable console debug output each tick. @param {boolean} enabled */
    setDebugMode(enabled) { this._debugMode = !!enabled; }

    /** Set how long (seconds) contact must be absent before that state clears. @param {number} seconds */
    setContactGrace(seconds) { this._contactGrace = Math.max(0, seconds); }

    // ── Jumping ───────────────────────────────────────────────────────────

    /** Restore all jumps as if the character just landed on the floor. */
    resetJumps() {
      this._jumpsRemaining = this._maxJumps;
      this._floorJumpPending = false;
    }

    /**
     * Set what fraction of upward velocity is kept when the jump button is released early.
     * @param {number} percent - 0–100. 0 = instant cut, 100 = no variable height. Default 50.
     */
    setJumpReleaseDamping(percent) {
      this._jumpReleaseDamping = Math.max(0, Math.min(100, percent)) / 100;
    }

    /**
     * Set how many times the character can jump before landing. 1 = normal, 2 = double jump, etc.
     * Jumps remaining change by the same amount, so a new jump can be used right away.
     * @param {number} count
     */
    setMaxJumps(count) {
      const maxJumps = Math.max(0, Math.floor(count));
      const gained = maxJumps - this._maxJumps;
      this._maxJumps = maxJumps;
      this._jumpsRemaining = Math.max(0, Math.min(maxJumps, this._jumpsRemaining + gained));
    }

    /**
     * Turn an ability on or off.
     * @param {string} ability - "double_jump", "wall_sliding", "wall_jump", "variable_jump" or "slope_sliding"
     * @param {boolean} enabled
     */
    setAbilityEnabled(ability, enabled) {
      switch (ability) {
        case "double_jump":
          // Keep a higher limit, e.g. a triple jump, when enabling.
          this.setMaxJumps(enabled ? Math.max(2, this._maxJumps) : Math.min(1, this._maxJumps));
          break;
        case "wall_sliding":  this.setWallSlide(enabled); break;
        case "wall_jump":     this.setWallJump(enabled); break;
        case "variable_jump": this.setVariableJumpHeight(enabled); break;
        case "slope_sliding": this.setSlideOnSlopes(enabled); break;
        default: console.warn(`[Physics Platformer] Unknown ability '${ability}'`);
      }
    }

    /**
     * Change one of the fine-tuning settings.
     * @param {string} setting - "coyote_time", "jump_buffer", "short_jump", "wall_slide_speed",
     *   "wall_jump_push", "wall_jump_lock", "wall_coyote_time" or "contact_grace"
     * @param {number} value
     */
    setAdvancedSetting(setting, value) {
      switch (setting) {
        case "coyote_time":      this.setCoyoteTime(value); break;
        case "jump_buffer":      this.setJumpBuffer(value); break;
        case "short_jump":       this.setJumpReleaseDamping(value); break;
        case "wall_slide_speed": this.setWallSlideSpeed(value); break;
        case "wall_jump_push":   this.setWallJumpStrength(value); break;
        case "wall_jump_lock":   this.setWallJumpLock(value); break;
        case "wall_coyote_time": this.setWallCoyoteTime(value); break;
        case "contact_grace":    this.setContactGrace(value); break;
        default: console.warn(`[Physics Platformer] Unknown setting '${setting}'`);
      }
    }

    /** Enable or disable the ability to jump off walls. @param {boolean} enabled */
    setWallJump(enabled) { this._wallJump = !!enabled; }

    /** Enable or disable sliding down walls by pressing into them while airborne. @param {boolean} enabled */
    setWallSlide(enabled) { this._wallSlide = !!enabled; }

    /** Turn sliding down solid slopes on or off. @param {boolean} enabled */
    setSlideOnSlopes(enabled) { this._slideOnSlopes = !!enabled; }

    /** Set how long (seconds) after leaving a wall a wall jump is still allowed. @param {number} time */
    setWallCoyoteTime(time) { this._wallCoyoteTime = Math.max(0, time); }

    /** Set the maximum fall speed (px/s) while wall sliding. @param {number} speed */
    setWallSlideSpeed(speed) { this._wallSlideSpeed = speed; }

    /** Set the horizontal impulse component of a wall jump (px/s). @param {number} strength */
    setWallJumpStrength(strength) { this._wallJumpStrength = strength; }

    /** Set how long (seconds) after a wall jump input toward that wall is ignored. 0 = no lock. @param {number} time */
    setWallJumpLock(time) { this._wallJumpLock = Math.max(0, time); }

    /** Enable or disable variable jump height. When enabled, releasing jump early cuts upward velocity. @param {boolean} enabled */
    setVariableJumpHeight(enabled) { this._variableJump = !!enabled; }

    // ── Movement ──────────────────────────────────────────────────────────

    /**
     * Enable or disable the entire behavior.
     * Disabling clears all contact flags, timers, and pending input.
     * @param {boolean} enabled
     */
    setEnabled(enabled) {
      this._enabled = !!enabled;
      if (!this._enabled) {
        this._onFloor = false;
        this._onCeiling = false;
        this._onWallLeft = false;
        this._onWallRight = false;
        this._wasOnFloor = false;
        this._isWallSliding = false;
        this._jumpsRemaining = this._maxJumps;
        this._floorJumpPending = true; // no floor jump when enabled in the air
        this._coyoteTimer = 0;
        this._jumpBufferTimer = 0;
        this._airTime = 0;
        this._inputX = 0;
        this._jumpInputPressed = false;
        this._jumpInputReleased = false;
        this._stopInputThisTick = false;
        this._keyJumpPressed = false;
        // Expired (not zero) so re-enabling mid-air doesn't grant a phantom
        // grace-window landing.
        this._floorMissTime = Infinity;
        this._wallLMissTime = Infinity;
        this._wallRMissTime = Infinity;
        this._wallJumpLockTimer = 0;
        this._wallJumpOverspeed = false;
        this._launched = false;
        this._slopeFloor.reset();
        this._slopeFloor.floorSlope = null;
        this._jumpThru?.reset();
        this._movingFloor?.reset();
      }
    }

    /** Drop down through the jump-thru platform the character is standing on. */
    fallThrough() {
      if (!this._jumpThru.drop()) return;
      this._onFloor = false;
      this._floorMissTime = Infinity; // no grace: leave the floor at once
      this._noCoyote = true;
    }

    /**
     * Freeze or unfreeze a movement axis so the character cannot accelerate along it.
     * @param {number} axis - 0 = Horizontal, 1 = Vertical, 2 = Both
     * @param {boolean} freeze - true to freeze, false to unfreeze
     */
    setFreezeAxis(axis, freeze) {
      const keys = ["horizontal", "vertical", "both"];
      const key = keys[axis] || keys[2];
      const val = !!freeze;
      if (key === "horizontal" || key === "both") this._freezeX = val;
      if (key === "vertical" || key === "both") this._freezeY = val;
    }

    /**
     * Override the ceiling contact state for this tick.
     * Setting true triggers the ceiling bonk (zeroes upward velocity) and fires OnHitCeiling on the first contact tick.
     * Note: _onCeiling is reclassified each tick from Physics contacts, so call every tick to sustain the override.
     * @param {boolean} onCeiling
     */
    setOnCeiling(onCeiling) {
      this._onCeiling = !!onCeiling;
      if (!onCeiling) {
        this._wasOnCeiling = false;
      }
    }

    /**
     * Override the floor contact state for this tick.
     * Setting true also resets jumps remaining and clears coyote/air timers as if the character just landed.
     * Note: _onFloor is reclassified each tick from Physics contacts, so call every tick to sustain the override.
     * @param {boolean} onFloor
     */
    setOnFloor(onFloor) {
      this._onFloor = !!onFloor;
      if (this._onFloor) {
        this._jumpsRemaining = this._maxJumps;
        this._coyoteTimer = 0;
        this._airTime = 0;
        this._floorJumpPending = false;
        this._wasOnFloor = true;
        this._floorMissTime = 0;
        this._launched = false; // this override counts, even right after a jump
      } else {
        // Force the anti-jitter grace to expire so the override takes effect
        // immediately rather than being restored on the next tick.
        this._floorMissTime = this._contactGrace + 1;
      }
    }

    /** Turn the built-in arrow key controls on or off. @param {boolean} enabled */
    setDefaultControls(enabled) {
      this._defaultControls = !!enabled;
      this._keyJumpPressed = false;
    }

    /** Returns true if the built-in arrow key controls are on. */
    get isDefaultControls() { return this._defaultControls; }

    /** When true, all input (default controls and SimulateControl) is ignored. @param {boolean} ignore */
    setIgnoreInput(ignore) { this._ignoreInput = !!ignore; }

    /** Directly set both Physics velocity components (px/s). @param {number} vx @param {number} vy */
    setVelocity(vx, vy) {
      if (this._phys) this._phys.setVelocity(vx, vy);
    }

    /** Directly set the horizontal Physics velocity, preserving vertical (px/s). @param {number} vx */
    setVectorX(vx) {
      if (this._phys) this._phys.setVelocity(vx - this._slopeFloor.pushX, this._phys.getVelocityY());
    }

    /** Directly set the vertical Physics velocity, preserving horizontal (px/s). Negative = up. @param {number} vy */
    setVectorY(vy) {
      if (this._phys) this._phys.setVelocity(this._phys.getVelocityX(), vy);
    }

    /**
     * Simulate a control input for this tick. Respects ignoreInput.
     * Accepts a numeric index (0–4) or a string (case-insensitive, spaces/underscores ignored).
     * If "jump" is passed every tick, the jump-release is automatically fired the tick after it stops.
     * @param {number|string} control - 0/"left", 1/"right", 2/"jump", 3/"jumprelease", 4/"stop"
     */
    simulateControl(control) {
      if (this._ignoreInput) return;
      let key;
      if (typeof control === "string") {
        const normalized = control.toLowerCase().replace(/[\s_-]/g, "");
        const stringMap = {
          left: "left",
          right: "right",
          jump: "jump",
          jumprelease: "jump_release",
          stop: "stop",
        };
        key = stringMap[normalized] ?? "left";
      } else {
        const keys = ["left", "right", "jump", "jump_release", "stop"];
        key = keys[control] ?? "left";
      }
      switch (key) {
        case "left":
          this._inputX -= 1;
          break;
        case "right":
          this._inputX += 1;
          break;
        case "jump":
          // Only register as a fresh press if the jump button was not already
          // held last tick. This makes SimulateControl("Jump") safe to call
          // every tick via a "key is down" event without firing multiple jumps.
          if (!this._prevSimulatedJumpHeld) {
            this._jumpInputPressed = true;
          }
          this._simulatedJumpHeld = true;
          break;
        case "jump_release":
          this._jumpInputReleased = true;
          break;
        case "stop":
          this._stopInputThisTick = true;
          break;
      }
    }

    /** Instantly zero both velocity components. */
    stop() {
      if (this._phys) this._phys.setVelocity(0, 0);
    }

    // ── Ability state getters ─────────────────────────────────────────────

    /** Returns true if Coyote Time is enabled (duration > 0). */
    get isCoyoteTimeEnabled() { return this._coyoteTime > 0; }

    /** Returns true if Wall Sliding is enabled. */
    get isWallSlidingEnabled() { return this._wallSlide; }

    /** Returns true if Wall Jump is enabled. */
    get isWallJumpEnabled() { return this._wallJump; }

    /** Returns true if Variable Jump Height is enabled. */
    get isVariableJumpEnabled() { return this._variableJump; }

    // ── Read-only state getters ───────────────────────────────────────────
    // These expose numeric/velocity state that expressions provide in the event sheet
    // but are not reachable as simple properties from script.

    /** Current horizontal Physics velocity (px/s). Positive = right. */
    get vectorX() { return this._phys ? this._phys.getVelocityX() + this._slopeFloor.pushX : 0; }

    /** Current vertical velocity (px/s). Positive = down. 0 while standing still. */
    get vectorY() {
      if (!this._phys) return 0;
      const vy = this._phys.getVelocityY();
      // While standing, part of the velocity only presses the character onto
      // the floor or holds it on a jump-thru. That part is not movement.
      return Math.abs(vy - this._appliedVy) < 0.05 ? vy - this._standingVy : vy;
    }

    /** Current velocity magnitude (px/s). */
    get speed() { const vx = this.vectorX; const vy = this.vectorY; return Math.sqrt(vx * vx + vy * vy); }

    /** Jumps remaining in the current airborne period. Resets on landing. */
    get jumpsRemaining() { return this._jumpsRemaining; }

    /** Seconds since last leaving floor contact. 0 while grounded. */
    get airTime() { return this._airTime; }

    /**
     * Approximate outward floor surface normal X component.
     * Derived from contact point offsets — accurate for flat and gently sloped
     * surfaces. Retains the last valid value while airborne (no raw contacts).
     * 0 while disabled or before first ground contact.
     */
    get floorNormalX() { return this._floorNormalX; }

    /**
     * Approximate outward floor surface normal Y component.
     * Negative = upward (C3 Y increases downward). -1 on flat ground.
     * Retains the last valid value while airborne.
     */
    get floorNormalY() { return this._floorNormalY; }

    /** -1 = left, 1 = right. */
    get facingDirection() { return this._facing; }

    /** -1 = left wall, 1 = right wall, 0 = no wall contact this tick. */
    get wallContactSide() { return this._wallContactSide; }

    /** Seconds remaining in the wall coyote window. 0 when not in a coyote window. */
    get wallCoyoteTimer() { return this._wallCoyoteTimer; }

    /** Current animation mode string: "Idle", "Moving", "Jumping", "Falling", "Wall sliding", or "Disabled". */
    get animMode() {
      if (!this._enabled) return "Disabled";
      if (this._isWallSliding) return "Wall sliding";
      const vx = this.vectorX;
      const vy = this._phys ? this._phys.getVelocityY() : 0;
      if (this._onFloor && Math.abs(vx) > 0.5) return "Moving";
      if (this._onFloor) return "Idle";
      if (vy < 0) return "Jumping";
      return "Falling";
    }

    // ── Driven Velocity ───────────────────────────────────────────────────

    /**
     * Add an instantaneous velocity impulse to the current Physics velocity (px/s).
     * The behavior's deceleration will naturally taper the extra velocity off.
     * @param {number} vx - Horizontal impulse (positive = right)
     * @param {number} vy - Vertical impulse (positive = down)
     */
    applyImpulse(vx, vy) {
      if (this._phys) {
        this._phys.setVelocity(
          this._phys.getVelocityX() + vx,
          this._phys.getVelocityY() + vy
        );
      }
    }

    /**
     * Temporarily drives the character at the given velocity, suppressing movement
     * input for a fixed duration. Use for dashes, knockback, launch pads, or any
     * externally driven movement. Gravity, wall slide, and max fall speed still apply.
     * @param {number} vx - Horizontal velocity in px/s (positive = right)
     * @param {number} vy - Vertical velocity in px/s (positive = down)
     * @param {number} duration - Seconds to suppress input
     */
    drivenVelocity(vx, vy, duration) {
      this._drivenVx = vx;
      this._drivenTimer = Math.max(0, duration);
      if (this._phys) {
        this._phys.setVelocity(vx, vy);
      }
    }

    _saveToJson() {
      return {
        maxSpeed: this._maxSpeed,
        acceleration: this._acceleration,
        deceleration: this._deceleration,
        jumpStrength: this._jumpStrength,
        gravity: this._gravity,
        maxFallSpeed: this._maxFallSpeed,
        slopeTolerance: this._slopeTolerance,
        coyoteTime: this._coyoteTime,
        wallCoyoteTime: this._wallCoyoteTime,
        wallCoyoteTimer: this._wallCoyoteTimer,
        wasOnWall: this._wasOnWall,
        lastWallSide: this._lastWallSide,
        jumpBuffer: this._jumpBuffer,
        maxJumps: this._maxJumps,
        wallSlide: this._wallSlide,
        wallSlideSpeed: this._wallSlideSpeed,
        wallJump: this._wallJump,
        wallJumpStrength: this._wallJumpStrength,
        variableJump: this._variableJump,
        jumpReleaseDamping: this._jumpReleaseDamping,
        debugMode: this._debugMode,
        onFloor: this._onFloor,
        jumpsRemaining: this._jumpsRemaining,
        coyoteTimer: this._coyoteTimer,
        jumpBufferTimer: this._jumpBufferTimer,
        airTime: this._airTime,
        facing: this._facing,
        ignoreInput: this._ignoreInput,
        enabled: this._enabled,
        isWallSliding: this._isWallSliding,
        wallContactSide: this._wallContactSide,
        freezeX: this._freezeX,
        freezeY: this._freezeY,
        drivenTimer: this._drivenTimer,
        drivenVx: this._drivenVx,
        contactGrace: this._contactGrace,
        wallJumpLock: this._wallJumpLock,
        wallJumpLockTimer: this._wallJumpLockTimer,
        wallJumpLockDir: this._wallJumpLockDir,
        wallJumpOverspeed: this._wallJumpOverspeed,
        defaultControls: this._defaultControls,
        slideOnSlopes: this._slideOnSlopes,
        floorJumpPending: this._floorJumpPending,
        jumpThru: this._jumpThru.toJson(),
      };
    }

    _loadFromJson(o) {
      this._maxSpeed = o.maxSpeed;
      this._acceleration = o.acceleration;
      this._deceleration = o.deceleration;
      this._jumpStrength = o.jumpStrength;
      this._gravity = o.gravity;
      this._maxFallSpeed = o.maxFallSpeed;
      this._slopeTolerance = o.slopeTolerance ?? 0.35;
      this._coyoteTime = o.coyoteTime ?? 0.1;
      this._wallCoyoteTime = o.wallCoyoteTime ?? 0;
      this._wallCoyoteTimer = o.wallCoyoteTimer ?? 0;
      this._wasOnWall = o.wasOnWall ?? false;
      this._lastWallSide = o.lastWallSide ?? 0;
      this._jumpBuffer = o.jumpBuffer ?? 0.1;
      this._maxJumps = o.maxJumps;
      this._wallSlide = o.wallSlide;
      this._wallSlideSpeed = o.wallSlideSpeed ?? 80;
      this._wallJump = o.wallJump;
      this._wallJumpStrength = o.wallJumpStrength ?? 450;
      this._variableJump = o.variableJump;
      this._jumpReleaseDamping = o.jumpReleaseDamping ?? 0.5;
      this._debugMode = o.debugMode ?? false;
      this._onFloor = o.onFloor;
      this._jumpsRemaining = o.jumpsRemaining;
      this._coyoteTimer = o.coyoteTimer;
      this._jumpBufferTimer = o.jumpBufferTimer;
      this._airTime = o.airTime;
      this._facing = o.facing;
      this._ignoreInput = o.ignoreInput;
      this._enabled = o.enabled;
      this._isWallSliding = o.isWallSliding;
      this._wallContactSide = o.wallContactSide;
      this._freezeX = o.freezeX ?? false;
      this._freezeY = o.freezeY ?? false;
      this._drivenTimer = o.drivenTimer ?? o.knockbackTimer ?? 0;
      this._drivenVx = o.drivenVx ?? 0;
      // Added after 1.6.1.0. Saves without these keep the values already set
      // from the project's properties instead of hard-coded defaults.
      this._contactGrace = o.contactGrace ?? this._contactGrace;
      this._wallJumpLock = o.wallJumpLock ?? this._wallJumpLock;
      this._wallJumpLockTimer = o.wallJumpLockTimer ?? 0;
      this._wallJumpLockDir = o.wallJumpLockDir ?? 0;
      this._wallJumpOverspeed = o.wallJumpOverspeed ?? false;
      // Added in 2.0.0.0
      this._defaultControls = o.defaultControls ?? this._defaultControls;
      this._slideOnSlopes = o.slideOnSlopes ?? this._slideOnSlopes;
      this._slopeFloor.reset();
      this._slopeFloor.floorSlope = null;
      this._floorJumpPending = o.floorJumpPending ?? false;
      this._jumpThru.fromJson(o.jumpThru);
      this._movingFloor.reset();
      // Grace windows are runtime-only: expire them so pre-load contact
      // history can't hold the loaded floor/wall state for extra ticks.
      this._floorMissTime = Infinity;
      this._wallLMissTime = Infinity;
      this._wallRMissTime = Infinity;
    }

    _getDebuggerProperties() {
      if (!this._phys) return [];

      const vx = this.vectorX;
      const vy = this.vectorY;
      const animMode = this.animMode;

      return [
        {
          title: `$${this.behaviorType?.name ?? "Physics Platformer"}`,
          properties: [
            { name: "$Enabled",         value: this._enabled,        onedit: v => { this.setEnabled(!!v); } },
            { name: "$Default controls", value: this._defaultControls, onedit: v => { this.setDefaultControls(!!v); } },
            { name: "$Vector X",        value: vx },
            { name: "$Vector Y",        value: vy },
            { name: "$Max speed",       value: this._maxSpeed,       onedit: v => { this._maxSpeed       = +v; } },
            { name: "$Acceleration",    value: this._acceleration,   onedit: v => { this._acceleration   = +v; } },
            { name: "$Deceleration",    value: this._deceleration,   onedit: v => { this._deceleration   = +v; } },
            { name: "$Jump strength",   value: this._jumpStrength,   onedit: v => { this._jumpStrength   = +v; } },
            { name: "$Gravity",         value: this._gravity,        onedit: v => { this._gravity        = +v; } },
            { name: "$Max fall speed",  value: this._maxFallSpeed,   onedit: v => { this._maxFallSpeed   = +v; } },
            { name: "$Max jumps",       value: this._maxJumps,       onedit: v => { this.setMaxJumps(+v); } },
            { name: "$Coyote time",     value: this._coyoteTime,     onedit: v => { this._coyoteTime     = Math.max(0, +v); } },
            { name: "$Wall coyote time", value: this._wallCoyoteTime, onedit: v => { this._wallCoyoteTime = Math.max(0, +v); } },
            { name: "$Jump buffer",     value: this._jumpBuffer,     onedit: v => { this._jumpBuffer     = Math.max(0, +v); } },
            { name: "$Variable jump",   value: this._variableJump,   onedit: v => { this._variableJump   = !!v; } },
            { name: "$Short jump (%)", value: this._jumpReleaseDamping * 100, onedit: v => { this.setJumpReleaseDamping(+v); } },
            { name: "$Slide on slopes", value: this._slideOnSlopes, onedit: v => { this.setSlideOnSlopes(!!v); } },
            { name: "$Jumps remaining", value: this._jumpsRemaining },
            { name: "$Animation mode",  value: animMode },
            { name: "$Contact grace (s)", value: this._contactGrace, onedit: v => { this.setContactGrace(+v); } },
            { name: "$Wall jump lock (s)", value: this._wallJumpLock, onedit: v => { this.setWallJumpLock(+v); } },
          ],
        },
      ];
    }
  };
}

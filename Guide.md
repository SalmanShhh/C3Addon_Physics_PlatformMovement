# Physics Platformer - Complete Guide

**Physics Platformer** is a Construct 3 behavior that replicates the full ACE surface of the built-in Platform behavior - familiar property names, actions, conditions and expressions - while driving all movement through the built-in **Physics** behavior. The character becomes a real rigid body: it pushes crates, rides moving platforms, reacts to explosions, and interacts with joints, all while feeling like a standard Platform-behavior character to event sheet developers.

---

## Table of Contents

1. [Core Concepts](#1-core-concepts)
2. [Project Setup](#2-project-setup)
3. [Behavior Properties](#3-behavior-properties)
4. [Movement](#4-movement)
5. [Jumping](#5-jumping)
6. [Wall Slide & Wall Jump](#6-wall-slide--wall-jump)
7. [Coyote Time & Jump Buffer](#7-coyote-time--jump-buffer)
8. [Contact Classification](#8-contact-classification)
9. [Gravity & Fall Speed](#9-gravity--fall-speed)
10. [Axis Freezing](#10-axis-freezing)
11. [Actions Reference](#11-actions-reference)
12. [Conditions Reference](#12-conditions-reference)
13. [Expressions Reference](#13-expressions-reference)
14. [Triggers Reference](#14-triggers-reference)
15. [Game Use Cases](#15-game-use-cases)
16. [C3 Debugger](#16-c3-debugger)
17. [Save & Load](#17-save--load)
18. [Tips and Common Mistakes](#18-tips-and-common-mistakes)
19. [Scripting Interface](#19-scripting-interface)
20. [Upgrading to 2.0](#20-upgrading-to-20)
21. [Upgrading from 1.6.x](#21-upgrading-from-16x)

---

## 1. Core Concepts

### The problem Physics Platformer solves

The built-in Platform behavior in Construct 3 uses its own internal kinematic solver. It does not interact with the Physics simulation at all. If you want your platformer character to push Physics objects, ride moving Physics platforms, get knocked back by Physics explosions, or participate in joint constraints, you must write extensive workaround events — and even then, the results are fragile and inconsistent.

Physics Platformer replaces the kinematic solver with the Physics engine while keeping a familiar event sheet interface. You configure **Max Speed**, **Acceleration**, **Jump Strength**, and all the same properties you already know. You call `SimulateControl`, `SetVectorX`, `IsOnFloor`, and all the same ACEs. But under the hood, every velocity change goes through `setVelocity()` on the Physics behavior, and every floor/wall/ceiling check reads Physics contact points. The character is a real rigid body in the Physics world.

---

### Key design decisions

**Physics behavior is required.** The object must have both the Physics Platformer behavior and the built-in Physics behavior attached. If Physics is missing, the behavior logs a warning and disables itself.

**Physics Platformer does not own Physics world gravity.** The `Gravity` property applies an *additional* per-instance downward acceleration on top of whatever the Physics world gravity is doing. This means you can use Physics world gravity alone, Physics Platformer gravity alone, or both combined - see §9.

**Physics Platformer does not render anything.** Sprite animation (run, jump, fall, wall-slide frames) and horizontal flipping are the developer's responsibility. Use the **On turned around** trigger and `IsFalling`/`IsJumping` conditions to drive animation state.

**Contact classification is geometric, not normal-based.** The built-in Platform behavior uses collision normals from C3's internal engine. Physics Platformer cannot access those - it classifies contacts by comparing contact point positions to the instance bounding box. See §8.

---

### Key concepts at a glance

| Concept | What it means |
|---|---|
| **Physics sibling** | The built-in Physics behavior on the same object. Physics Platformer accesses it directly via `this.instance.behaviors.Physics`, using C3's standard behavior key lookup. |
| **Contact classification** | Each Physics contact point is classified as floor, ceiling, or wall based on its position relative to the center of the instance's bounding box, so any image origin and mirrored/flipped sprites work. |
| **Acceleration model** | Horizontal speed ramps toward Max Speed by Acceleration per second, and decays toward zero by Deceleration per second - matching the built-in Platform behavior exactly. |
| **Coyote time** | A grace window after leaving a ledge during which the character can still jump. |
| **Jump buffer** | A grace window that remembers a jump press before landing, firing it automatically on the next landing tick. |
| **SimulateControl** | The same action as the built-in Platform behavior. Feed directional and jump inputs programmatically instead of (or alongside) keyboard controls. |

---

### Scenarios where Physics Platformer excels

**Classic 2D side-scroller** - Drop-in replacement for the built-in Platform behavior. The player character gains Physics interaction with tumbling barrels, swinging crates, and breakable terrain at zero extra event-sheet cost.

**Metroidvania with physics puzzles** - Wall jump and double jump are unlockable upgrades. Use **Set ability** when the player acquires abilities. The character simultaneously interacts with Physics puzzles as a real rigid body.

**Multiplayer brawler** - Each fighter has its own Physics Platformer instance with isolated velocity, jump count, and coyote state. Fighters can physically collide with and push each other through Physics, while each responds to its own player input via `SimulateControl`.

**Platformer with AI enemies** - AI controllers call `SimulateControl(Left)`, `SimulateControl(Right)`, and `SimulateControl(Jump)` every tick, identical to how the player's input feeds the behavior. No separate movement system needed.

**Procedural trap room** - Explosions call `SetVectorY(-800)` to launch the character. The arc is Physics-real. Physics Platformer resumes normal control on `OnLanded`.

**Mobile game with touch controls** - On-screen buttons call `SimulateControl` on press/release, identical to the built-in Platform behavior's touch workflow. Default controls are disabled.

**Rhythm platformer** - `SetIgnoreInput(true)` during scripted sequences locks movement while a cutscene plays. The character stands still on Physics ground as a proper rigid body — no flickering or drift.

---

## 2. Project Setup

### Step 1 — Create your object

Create a Sprite (or any world object) for your character. Give it a Physics-compatible collision shape — a convex capsule or box works best.

### Step 2 — Add behaviors

Add **two** behaviors to the object:

1. **Physics** (built-in)
2. **Physics Platformer** (this addon)

### Step 3 — Physics properties

Nothing to change: the **Set up Physics** property is ticked by default, so when the layout starts the behavior sets **Prevent rotation** on, **Friction** to `0` and **Elasticity** to `0` on the character's own Physics behavior. Untick it if you want to control these yourself.

Two Physics properties are still yours to choose:

| Physics Property | Recommended Value | Why |
|---|---|---|
| Immovable | Off | The character must be able to move |
| Density | `0.1 – 1` | How hard the character pushes other Physics objects. Lower the density of a crate to make it easier to push |

Add **Physics** with **Immovable** ticked to the ground and walls.

### Physics setup for Wall Slide & Wall Jump

Wall detection works by reading contact point positions from the Physics body. For reliable wall contacts your character needs a **tall, narrow collision shape**, ideally a rectangle or capsule that is clearly taller than it is wide. Plain boxes (the default sprite collision polygon) are fully supported: Box2D reports a box's wall contacts at its corners, and Physics Platformer tells wall corners from floor corners automatically (see §8, *Box corners*).

Key Physics properties for wall abilities:

| Physics Property | Required Value | Why |
|---|---|---|
| Friction | `0` | Non-zero friction causes sticky wall contacts and erratic wall-slide speeds |
| Prevent Rotation | `Yes` | A spinning body produces contacts on all sides simultaneously, confusing wall detection |
| Linear Damping | `0` | Damping slows the wall-slide speed in ways the Wall Slide Speed property cannot compensate for |

> **Collision shape tip:** A box or capsule that closely matches the visible sprite gives the cleanest wall contacts. A circle will almost never produce side contacts — wall slide and wall jump will not trigger.
>
> **Tiled floors and walls:** The character moves smoothly over the seams between tiles that line up. A tile that sticks out by 1px or more still stops it. Cutting a few pixels off the two bottom corners of the collision polygon helps with those, and on slopes and ledges.

### Physics setup for Coyote Time & Jump Buffer

These features are purely timer-based inside the behavior — no special Physics setup is required. However, for the coyote timer to fire correctly the Physics body must **not** be permanently contacting the floor. Check:

- **Linear Damping = 0** — non-zero damping pins the body to surfaces and prevents the **On fell off ledge** trigger from firing when the character walks off a ledge
- **Friction = 0** — friction between the character and a moving platform can cause unintended sticky contacts that keep `IsOnFloor` true after the character has left

### Physics setup for Gravity

Physics Platformer applies its own downward acceleration every tick **on top of** the Physics world gravity. With the default settings (`Gravity` 1000, world gravity 10, which is 500 px/s²) the character falls at about 1500 px/s², which feels like the built-in Platform behavior, while other objects fall at 500 px/s². Other combinations:

| Approach | PhysicsPlatformer `Gravity` | Physics world gravity | Result |
|---|---|---|---|
| Physics gravity only | `0` | `10` (default) | Character falls at same rate as all other Physics objects |
| PhysicsPlatformer gravity only | e.g. `1500` | `0` | Platformer-style gravity; other Physics objects are weightless unless they set their own |
| Combined | non-zero | non-zero | Character falls faster than other objects - use for a heavy-feel character |

To zero out Physics world gravity at runtime:
```
Event: On start of layout
  Action: Physics -> Set world gravity to 0
  Action: PhysicsPlatformer -> Set gravity to 1500
```

### Step 4 — Configure Physics Platformer properties

The defaults feel close to the built-in Platform behavior. See §3 for the full list.

### Step 5 — Controls

The arrow keys work straight away: left and right to move, up to jump. For other keys, touch or a gamepad, untick **Default controls** and use **Simulate control**:

```
Event: Keyboard -> A is down
  Action: PhysicsPlatformer -> Simulate left pressed

Event: Keyboard -> D is down
  Action: PhysicsPlatformer -> Simulate right pressed

Event: Keyboard -> Space is down
  Action: PhysicsPlatformer -> Simulate jump pressed
```

> **Example project:** `examples/Physics Platformer Examples.c3p` has one small layout per feature. `examples/Physics Platformer More Examples.c3p` has more: sprint, glide, fans, ladder, freeze, jump settings, fall damage, triggers, cutscene, respawn, switching characters, touch buttons and jumping on enemies. `examples/Physics Platformer Navigation Graph Example.c3p` shows enemies that find their own way (it also needs the Platformer Navigation Graph addon).

### Step 6 — Verify

Place your character sprite above a Physics-enabled static platform. Press Play. The character should run, jump, and land using Physics.

---

## 3. Behavior Properties

Configure these in the Properties Bar when the object is selected.

| Property | Default | Description |
|---|---|---|
| **Max speed** | `330` | The fastest running speed, in px/s. |
| **Acceleration** | `1500` | How quickly the character speeds up (px/s²). |
| **Deceleration** | `1500` | How quickly the character stops (px/s²). Use a low value for ice. |
| **Jump strength** | `650` | How fast the character leaves the floor when jumping (px/s). |
| **Gravity** | `1000` | The character's own gravity (px/s²), added to the Physics world gravity. See §9. |
| **Max fall speed** | `1000` | The fastest falling speed (px/s). |
| **Max jumps** | `1` | Jumps allowed before landing. 2 is a double jump. |
| **Default controls** | On | Left and right arrow keys to move, up arrow to jump. Untick it for enemies, touch or your own keys. |
| **Enabled** | On | Whether the behavior is on when the layout starts. |
| **Variable jump height** | On | Hold jump for a high jump, tap it for a short one. |
| **Short jump (%)** | `50` | Upward speed kept when jump is let go early. 0 stops at once, 100 turns the effect off. |
| **Coyote time** | `0.1` | Seconds after walking off a ledge in which a jump still works. 0 turns it off. |
| **Jump buffer** | `0.1` | Seconds a jump press is remembered before landing. 0 turns it off. |
| **Wall slide** | Off | Slide slowly down a wall while pressing towards it. |
| **Wall slide speed** | `80` | The fastest speed while wall sliding (px/s). |
| **Wall jump** | Off | Allow jumping off walls. |
| **Wall jump push** | `450` | How fast a wall jump pushes away from the wall (px/s). The height comes from Jump strength. |
| **Wall jump lock** | `0.15` | Seconds after a wall jump in which the control towards that wall is ignored. 0 turns it off. |
| **Wall coyote time** | `0` | Seconds after leaving a wall in which a wall jump still works. 0 turns it off. See §6. |
| **Set up Physics** | On | Sets Prevent rotation on, Friction 0 and Elasticity 0 when the layout starts. |
| **Slide on slopes** | Off | Slide down solid slopes, and walk up them more slowly. Off stands still and walks at full speed, like Platform. |
| **Slope tolerance** | `0.35` | How steep the ground can be and still count as floor, from 0 to 1. See §8. |
| **Debug mode** | Off | Write what the behavior is doing to the browser console every tick. |

> The defaults are for objects you add from 2.0 on. Objects in existing projects keep their own values.

---

## 4. Movement

### How horizontal movement works

Physics Platformer uses an **acceleration/deceleration model** identical to the built-in Platform behavior. When the player holds a direction:

1. The current horizontal velocity is read from the Physics behavior.
2. It accelerates toward `inputDirection × MaxSpeed` by `Acceleration × dt` per tick.
3. When input is released, it decelerates toward zero by `Deceleration × dt` per tick.
4. The result is clamped to `±MaxSpeed` and written back via `setVelocity()`.

This means `Acceleration = 1500` and `MaxSpeed = 330` takes `330 / 1500 = 0.22 seconds` to reach full speed - matching the built-in Platform behavior exactly.

### Simulate Control

The primary way to feed input. Works identically to the built-in Platform behavior's `Simulate control` action:

```
Event: Touch "Right button" is touching
  Action: PhysicsPlatformer -> Simulate right pressed

Event: Touch "Left button" is touching
  Action: PhysicsPlatformer -> Simulate left pressed

Event: Touch "Jump button" is touching
  Action: PhysicsPlatformer -> Simulate jump pressed
```

Multiple `SimulateControl` calls accumulate in the same tick. Calling both `Left` and `Right` cancels out to zero horizontal input — matching the built-in behavior's cancellation model.

### Direct velocity control

Use `SetVectorX` and `SetVectorY` to bypass the acceleration model entirely:

```
// Dash action — instantly set horizontal velocity
Event: Keyboard "Shift" on pressed
  Condition: PhysicsPlatformer -> Is facing right
    Action: PhysicsPlatformer -> Set vector X to 500
  Condition: PhysicsPlatformer -> Is facing right [INVERTED]
    Action: PhysicsPlatformer -> Set vector X to -500
```

To launch the character on both axes, use **Dash**. It holds the speed for a moment and ignores the controls:

```
// Launch diagonally
Event: Player -> On collision with LaunchPad
  Action: PhysicsPlatformer -> Dash at (400, -600) for 0.3 seconds
```

> **Warning:** `SetVectorY` can overwrite a jump impulse if called in the same tick. Avoid mixing `SetVectorY` with jump inputs on the same tick.

### Stopping

The `Stop` action immediately zeroes both velocity components:

```
Event: Player -> On hit by freeze ray
  Action: PhysicsPlatformer -> Stop
```

### Facing direction

The behavior tracks which direction the player last moved. Use this to flip sprites:

```
Trigger: PhysicsPlatformer -> On turned around
  Condition: PhysicsPlatformer -> Is facing right
    Action: Sprite -> Set mirrored to false
  Condition: PhysicsPlatformer -> Is facing right [INVERTED]
    Action: Sprite -> Set mirrored to true
```

The `FacingDirection` expression returns `-1` (left) or `1` (right).

Mirroring or flipping the object is safe: contact classification measures from the bounding box, so floor, wall, and ceiling detection work the same in every orientation. `FacingDirection` follows input, not the object's mirrored state.

---

## 5. Jumping

### Basic jump

With **Default controls** ticked, the up arrow jumps. For other inputs, use **Simulate control**:

```
Event: Gamepad -> Button A is down
  Action: PhysicsPlatformer -> Simulate jump pressed
```

Run it for as long as the button is held. When it stops, the behavior treats the button as released, so variable jump height works too.

### Variable jump height

When **Variable jump height** is ticked (default), releasing the jump button early dampens the upward velocity. The default damping is 50% — meaning the character keeps half its upward speed on release. This gives short hops for taps and full-height jumps for holds — essential for precision platformers.

You can tune this at runtime with **Set advanced setting**:

```
// Very responsive short hops (only keep 20% of upward speed)
Event: On start of layout
  Action: PhysicsPlatformer -> Set short jump (%) to 20

// Heavier feel (keep 70% of upward speed)
Event: On start of layout
  Action: PhysicsPlatformer -> Set short jump (%) to 70
```

The value is a percentage (0–100). Lower values give more height control; higher values make early release less effective.

### Multi-jump (double jump)

Set **Max Jumps** to `2` (or higher) in properties, or at runtime:

```
// Unlock double jump when player picks up upgrade
Event: Player -> On collision with DoubleJumpPickup
  Action: PhysicsPlatformer -> Set double jump enabled: true
  Action: Destroy DoubleJumpPickup
```

**On jump** with **double jump** chosen fires on the second and any later jump:

```
Trigger: PhysicsPlatformer -> On jump (double jump)
  Action: Spawn "DoubleJumpEffect" at Player.X, Player.Y
```

### Reset jumps (bounce pads, springs)

`ResetJumps` restores the full jump count as if the character just landed. Use it for bounce pads or mid-air pickups:

```
Event: Player -> On collision with BouncePad
  Action: PhysicsPlatformer -> Set vector Y to -800
  Action: PhysicsPlatformer -> Reset jumps
  // Player can double-jump again after being launched
```

### Slopes

The character stands still on solid slopes and walks up and down them at full speed, as with Platform. This works up to about 60 degrees.

For slippery hills, tick **Slide on slopes**: gravity then pulls the character down, and walking up is slower. To switch it during the game, use **Set ability**:

```
Event: Player -> On collision with IceHill
  Action: PhysicsPlatformer -> Set slide on slopes enabled: True
```

- **Friction must be 0** on the character. **Set up Physics** does this for you. With friction, the Physics behavior decides how the character moves on slopes.
- **Jump-thru slopes never slide**, whatever this is set to.

### Lifts and moving floors

The character stays on solid floors and slopes that move up or down, as with Platform. It does not matter if Sine, a tween or events move them. No events are needed.

- **Tick Immovable** on the floor's Physics behavior.
- **Sideways movement does not carry the character** on solid floors. Use a **Jump-thru** platform for that.
- **Turning or resizing** a floor does not move the character along either.

### Jump-thru platforms

Give a platform the built-in **Jump-thru** behavior, as with Platform. The character can jump up through it and land on top. No events are needed, and the platform does not need Physics.

To drop back down, use **Fall through**:

```
Event: Keyboard -> On Down arrow pressed
  Action: PhysicsPlatformer -> Fall through
```

- **Moving platforms carry the character**, whether they are moved by Sine, a tween or events. Slopes work too.
- **Fall through only works on a jump-thru platform.** On solid ground it does nothing.
- **Jump-thru Set enabled** turns a platform on or off, as with Platform.
- **Crates and other Physics objects fall through these platforms.** To hold crates, also give the platform Physics (Immovable). The character still passes through it from below, but crates are blocked from every side.
- **Don't use Solid and Jump-thru together** on the same object, as with Platform.

### Jump triggers

| Trigger | When it fires |
|---|---|
| `On jump` (any) | Every jump |
| `On jump` (from floor) | Jumps from the floor, including coyote time |
| `On jump` (double jump) | Every extra jump in the air |
| `On jump` (wall jump) | Jumps off a wall |
| `On landed` | First tick of confirmed floor contact after being airborne |
| `On fell off ledge` | Lost floor contact without jumping (walked off a ledge) |

```
Trigger: PhysicsPlatformer -> On landed
  Action: Spawn "LandDust" at Player.X, Player.Y + Player.Height/2
  // AirTime expression is available inside this trigger

Trigger: PhysicsPlatformer -> On fell off ledge
  // Coyote timer just started — player can still jump for CoyoteTime seconds
```

---

## 6. Wall Slide & Wall Jump

### Wall Slide

Enable **Wall Slide** in properties (or at runtime with **Set ability**). When the player presses into a wall while airborne and falling, their fall speed is clamped to **Wall Slide Speed** (default 80 px/s).

> **Ceiling veto:** Wall slide will not activate when `IsOnCeiling` is also true. This prevents the wall slide animation and speed clamp from firing incorrectly when the character grazes an angled ceiling whose contacts the classifier assigns as wall contacts.

```
// Enable wall slide when player acquires the ability
Event: Player -> On collision with WallSlidePickup
  Action: PhysicsPlatformer -> Set wall slide enabled: true
```

The `IsWallSliding` condition is true during a wall slide:

```
Event: Every tick
  Condition: PhysicsPlatformer -> Is wall sliding
    Action: Sprite -> Set animation to "WallSlide"
```

### Wall Jump

Enable **Wall Jump** in properties (or with **Set ability**). When the player presses jump while on a wall and airborne, the character pushes away from the wall:

- Horizontal impulse: Wall jump push (away from the wall)
- Vertical impulse: `JumpStrength` (upward)
- Velocity is zeroed before the impulse, guaranteeing a consistent arc regardless of current speed
- For **Wall jump lock** seconds (default `0.15`), input pushing back toward that wall is ignored, so holding toward the wall doesn't immediately steer the character back onto it. Input away from the wall still works. The lock ends early on landing.
- The horizontal push can exceed Max Speed; the excess eases off at the Deceleration rate (or Acceleration, if Deceleration is 0) rather than being cut to Max Speed. This applies only to wall jumps: other speed above Max Speed (Push, Set vector X, Physics pushes, ending a dash) is capped on the next tick

```
Trigger: PhysicsPlatformer -> On jump (wall jump)
  Action: Spawn "WallJumpSpark" at Player.X, Player.Y
```

### Wall Coyote Time

**Wall Coyote Time** (default `0` seconds, disabled) gives the player a brief window after leaving a wall during which a wall jump is still allowed. This mirrors floor coyote time and makes wall-jumping feel more forgiving - if the player is a few frames late pressing jump after sliding off a wall, it still works.

Enable it by setting **Wall Coyote Time** in the Properties Bar (or with **Set advanced setting** at runtime):

```
// Grant 0.1s window after leaving a wall
Event: On start of layout
  Action: PhysicsPlatformer -> Set wall coyote time (seconds) to 0.1
```

The **On moved off wall** trigger fires when the player leaves a wall without landing. Wall coyote time starts counting at that moment.

> **Note:** Wall coyote time requires **Wall Jump** to be enabled. After a wall jump executes, the coyote window is immediately cleared — a second wall jump from the same wall is not possible via the coyote window alone.

### Wall contact detection

Use **Is by wall** to check for wall contact:

```
Condition: PhysicsPlatformer -> Is by wall (Left)
Condition: PhysicsPlatformer -> Is by wall (Right)
Condition: PhysicsPlatformer -> Is by wall (Either)
```

---

## 7. Coyote Time & Jump Buffer

### Coyote Time

**Coyote Time** (default 0.1 seconds) allows the player to jump for a brief window after walking off a ledge. This makes platforming feel more forgiving - if the player is a few frames late pressing jump, it still works:

```
// Increase coyote time for a more forgiving game
Event: On start of layout
  Action: PhysicsPlatformer -> Set coyote time (seconds) to 0.15
```

The **On fell off ledge** trigger fires when the player leaves a ledge without jumping. At that moment, the coyote timer starts counting down.

> **Timescale note:** All timers use instance delta time and stretch with the instance's timescale. A 0.1 s coyote window or jump buffer lasts proportionally longer in slow-motion, which naturally feels more forgiving during cinematic effects.

### Jump Buffer

**Jump Buffer** (default 0.1 seconds) remembers a jump press for a short window before the character lands. If the player presses jump while still in the air but about to land, the jump fires automatically on the next landing tick:

```
// Both features work together:
// Player runs off a ledge → coyote timer starts
// Player presses jump 0.05s later → coyote timer still active → jump succeeds

// Player falls toward a platform → presses jump 0.08s before landing
// → jump buffer stores the input → fires jump on landing tick
```

Set either to `0` to disable. When coyote time runs out, the jump from the floor is used up: only extra jumps (Max jumps 2 or more) work in mid-air.

---

## 8. Contact Classification

### How it works

The Physics behavior exposes contact point positions but not contact normals. Physics Platformer classifies each contact using **normalized half-extent comparison** — a shape-aware geometric test that works correctly for boxes, polygons, capsules, and circle shapes:

```
normDx = |contact.x − center.x| / halfWidth
normDy = |contact.y − center.y| / halfHeight

if normDx × (1 − SlopeTolerance) ≥ normDy  →  wall contact  (left if contact.x < center.x, right otherwise)
else                                        →  floor if contact.y > center.y, ceiling otherwise
```

Each contact point is assigned to **exactly one** category. This mutual-exclusion guarantee is critical for box and polygon shapes: the previous approach used independent threshold checks that allowed corner contacts to simultaneously set a floor flag *and* a wall flag. That caused wall slide to fail because `IsWallSliding` is guarded by `!IsOnFloor`.

Center and half-extents come from the instance's **bounding box**, so the test works with any image origin (e.g. bottom-center) and with mirrored or flipped sprites.

### Box corners (face-pair disambiguation)

A box touching a flat surface gets its Box2D contacts at the **corners** of the touching face, where `normDx ≈ normDy ≈ 1`. A single corner point can't say whether it belongs to a floor or a wall, so the test above alone would classify the corners of a wall as floor (bottom) and ceiling (top).

To resolve this, each near-corner contact (`normDx ≥ 0.75` and `normDy ≥ 0.5`) looks at the other contacts this tick:

- Another contact with the **same x** and a different y → they lie on a vertical face → **wall**
- Another contact with the **same y** and a different x → horizontal face → **floor / ceiling**
- Both or neither → the normal rule above decides

A lone corner (e.g. a box resting on a slope) keeps the normal rule, so slope behavior is unchanged. The one exception is a ledge: while the character is moving up through the air, a contact at a single bottom corner counts as wall, so brushing the edge of a ledge does not cut the jump short.

### Why normalization matters

Without normalisation, a wide, flat character would have contacts near the bottom that are slightly to the side - these would incorrectly classify as wall contacts. By normalizing by `halfWidth` and `halfHeight` separately, the algorithm compares each contact's proportional distance to each edge. A contact that is 90 % of the way to the bottom edge and only 40 % of the way to the side edge is unambiguously a floor contact regardless of the sprite's aspect ratio.

### Slope Tolerance

**Slope Tolerance** (default `0.35`) biases the wall/floor decision toward floor. The raw comparison (`normDx >= normDy`) gives equal weight to both axes, so any contact within 45° of the vertical is treated as a wall. Multiplying `normDx` by `(1 − SlopeTolerance)` raises the wall threshold: a contact must be proportionally more horizontal than vertical before it registers as a wall.

At 0.35 a contact's horizontal component must exceed approximately 65% of its vertical component to register as a wall. This prevents sloped-surface contacts and lone corner contacts (e.g. a box resting on a slope) from spuriously triggering wall-slide or wall-jump. Corners that have a partner contact on the same face are settled by the face-pair rule above instead, so Slope Tolerance doesn't need raising to make boxes work.

Set it to `0` to restore strict 45° classification. Values above `0.5` risk treating genuine wall contacts as floor contacts.

### Contact anti-jitter

Box2D can silently drop valid contacts for 1–2 consecutive simulation steps even when the character is continuously touching a surface. Without mitigation this causes:

- **On landed** / **On fell off ledge** firing repeatedly while continuously grounded
- `JumpsRemaining` resetting on every spurious re-land tick
- **On moved off wall** and the wall coyote window re-arming mid-slide
- Coyote time starting a frame early after walking off a ledge

Physics Platformer guards against this with a **configurable grace window** (default `0.05` seconds, ~3 frames at 60 fps) per contact state. `IsOnFloor`, `IsOnWallLeft`, and `IsOnWallRight` only clear after the contact has been absent for that long. The grace is forcibly expired on any jump so the character enters the airborne state immediately without delay.

Change it at runtime with **Set advanced setting** (contact grace). Lower values make contact state more reactive; higher values smooth out jitter on surfaces that produce intermittent contacts.

The grace only extends contact that really happened: a character spawned, re-enabled, or loaded from a savegame in mid-air never gets a phantom landing from it.

> **Note:** contact grace had no effect in 1.6.0–1.6.1 because of a bug, and works again from 1.7.0. Projects tuned on 1.6.x will see `IsOnFloor` / `IsOnWall` stay true ~0.05s after contact ends, and **On fell off ledge** fire ~3 frames later. Set contact grace to `0` to restore the 1.6.x timing exactly.

### Floor normal (derived)

Physics Platformer derives an approximate outward floor surface normal by averaging the center→contact offset vectors for all floor contacts each tick and normalizing the result. This is accurate for flat and gently sloped surfaces. For complex polygon shapes, Box2D places contacts at polygon vertices rather than face midpoints, so the derived normal can lean slightly off the true surface direction.

The normal is retained across grace-window frames so callers always receive a meaningful value during brief contact jitter. The default before first ground contact is `(0, −1)` — straight up.

See §13 for the `FloorNormalAngle` expression.

### Limitations

- On very steep slopes (> ~60°), contacts may still classify as walls, a fundamental limitation of position-based classification without access to contact normals. Increasing Slope Tolerance helps on gentle slopes; the most reliable fix for steep terrain is adjusting the Physics collision shape.
- If the Physics collision shape is significantly smaller than the sprite bounding box, misclassification can occur
- Circle collision shapes produce contacts only at the single outermost contact point, which is always geometrically unambiguous. Circles give the cleanest floor/wall separation (but rarely produce wall contacts, see §2)
- With **Prevent Rotation** off, the bounding box grows as the body tilts, which skews classification. Keep Prevent Rotation on
- Floor tiles that do not line up can stop a box. Line them up, or cut a few pixels off the bottom corners of the collision polygon

### Best practices

- Ensure the Physics collision shape closely matches the sprite bounding box
- Use a box, capsule, or rounded-rectangle for the character body. The flat bottom surface produces reliable, clustered floor contacts. On tiled floors, prefer slightly chamfered bottom corners
- Avoid very thin collision polygons — edge contacts can flip between floor and wall classification unpredictably
- Test with **Debug Mode** enabled to see live contact and velocity state in the console

---

## 9. Gravity & Fall Speed

### Dual-source gravity model

Physics Platformer applies **additional** downward acceleration on top of Physics world gravity. This gives three approaches:

**Approach 1 - Physics gravity only** (`Gravity = 0`): Use the Physics world gravity panel setting. Simplest setup. All objects fall at the same rate.

```
// In Physics behavior properties or via action:
// Physics world gravity = 10 (default)
// Physics Platformer Gravity = 0
```

**Approach 2 - Physics Platformer gravity only** (`Gravity = 1500`, Physics world gravity = 0): Physics Platformer fully owns falling. Matches the built-in Platform behavior's gravity model exactly.

```
Event: On start of layout
  Action: Physics -> Set world gravity to 0
  Action: PhysicsPlatformer -> Set gravity to 1500
```

**Approach 3 - Combined** (both > 0): The character falls faster than other Physics objects. Use for heavy-feeling characters in a world with light Physics gravity.

### Max Fall Speed

The **Max Fall Speed** property (default `1000 px/s`) clamps the downward velocity every tick. This prevents the character from accelerating indefinitely during long falls:

```
// Override at runtime
Event: Player enters water zone
  Action: PhysicsPlatformer -> Set max fall speed to 200
  Action: PhysicsPlatformer -> Set gravity to 200
  // Slower, floatier movement in water
```

### Ceiling bonk

When the character hits a ceiling (`IsOnCeiling` is true) and has upward velocity, the upward velocity is set to zero. This prevents the character from "sticking" to ceilings during jumps.

---

## 10. Axis Freezing

The **Set frozen** action locks movement on the horizontal axis, vertical axis, or both. While an axis is frozen, its velocity is forced to zero every tick — the character cannot move on that axis regardless of input, gravity, or direct velocity calls.

### Freezing an axis

```
// Freeze horizontal movement (character can still jump/fall)
Event: Player enters magnetic field
  Action: PhysicsPlatformer -> Set horizontal movement frozen: true

// Freeze vertical movement (character floats in place but can run)
Event: Player activates levitation
  Action: PhysicsPlatformer -> Set vertical movement frozen: true

// Freeze all movement
Event: Player hit by stasis beam
  Action: PhysicsPlatformer -> Set both movement frozen: true
```

### Unfreezing

```
// Unfreeze horizontal
Event: Player leaves magnetic field
  Action: PhysicsPlatformer -> Set horizontal movement frozen: false

// Unfreeze everything
Event: Stasis wears off
  Action: PhysicsPlatformer -> Set both movement frozen: false
```

### Checking frozen state

Use the **Is frozen** condition:

```
Event: Every tick
  Condition: PhysicsPlatformer -> Horizontal movement is frozen
    Action: Player -> Set animation to "Locked"
```

> **Note:** Freezing the vertical axis also prevents gravity from pulling the character down. Unfreeze it to resume normal falling.

---

## 11. Actions Reference

### Movement

| Action | Parameters | Description |
|---|---|---|
| **Push** | X, Y | Add to the current speed while the player keeps control. For a push faster than Max speed, use Dash. |
| **Dash** | X, Y, Duration | Move at a set speed for a short time, ignoring controls. Use for dashes, knockback and launch pads. |
| **Set default controls** | Enabled | Turn the built-in arrow key controls on or off. |
| **Set enabled** | Enabled | Turn the whole behavior on or off. |
| **Set frozen** | Direction, Frozen | Hold the character still horizontally, vertically or both. Options: Horizontal, Vertical, All. |
| **Set ignoring input** | Ignoring | Ignore all controls, e.g. during a cutscene. The character still falls and can be pushed. |
| **Set vector X** | Vector X | Set the horizontal speed. Positive moves right, negative moves left. |
| **Set vector Y** | Vector Y | Set the vertical speed. Use a negative value to bounce or launch the character upwards. |
| **Simulate control** | Control | Control the character from events, e.g. for touch, gamepad, custom keys or enemies. Options: Left, Right, Jump, Jump release, Stop. |
| **Stop** | - | Stop all movement at once. |

### Jumping

| Action | Parameters | Description |
|---|---|---|
| **Fall through** | - | Drop down through the jump-thru platform the character is standing on. |
| **Reset jumps** | - | Give all jumps back without landing, e.g. after a bounce pad. |
| **Set max jumps** | Jumps | Set how many jumps are allowed before landing. 2 is a double jump, 3 a triple jump. |

### Floor and walls

| Action | Parameters | Description |
|---|---|---|
| **Set on floor** | On floor | Treat the character as on or off the floor for a moment. Run every tick to keep it, e.g. for ladders. |

### Settings

| Action | Parameters | Description |
|---|---|---|
| **Set ability** | Ability, Enabled | Turn double jump, wall slide, wall jump, variable jump height or slide on slopes on or off. |
| **Set acceleration** | Acceleration | Set how quickly the character speeds up. |
| **Set advanced setting** | Setting, Value | Fine-tune coyote time, jump buffer, short jumps, wall slide and wall jump. Options: coyote time (seconds), jump buffer (seconds), short jump (%), wall slide speed, wall jump push, wall jump lock (seconds), wall coyote time (seconds), contact grace (seconds). |
| **Set deceleration** | Deceleration | Set how quickly the character stops. Use a low value for slippery ice. |
| **Set gravity** | Gravity | Set the character's own gravity, added to the Physics world gravity. |
| **Set jump strength** | Strength | Set how fast the character leaves the floor when jumping. Higher jumps higher. |
| **Set max fall speed** | Speed | Set the fastest falling speed. Use a low value to glide. |
| **Set max speed** | Speed | Set the fastest running speed. |

> **Push or Dash?** Push adds to the current speed and the player keeps control; speed above **Max speed** is cut on the next tick. Dash sets the speed and ignores the controls for its duration. Use Push for light hits and Dash for dashes, knockback and launch pads.

---

## 12. Conditions Reference

### Movement

| Condition | Parameters | Description |
|---|---|---|
| **Compare speed** | Speed, Comparison, Value | Compare the overall, horizontal or vertical speed. Options: Speed, Vector X, Vector Y. |
| **Is frozen** | Direction | True when movement in this direction was frozen with Set frozen. Options: Horizontal, Vertical. |
| **Is dashing** | - | True while a Dash action is still moving the character. |
| **Is enabled** | - | True when the behavior is enabled. |
| **Is facing right** | - | True when facing right. Invert it to check for facing left. |
| **Is ignoring input** | - | True when controls are being ignored. |
| **Is moving** | - | True when the character is moving in any direction. |

### Jumping

| Condition | Parameters | Description |
|---|---|---|
| **Can jump** | - | True when pressing jump now would make the character jump. |
| **Is falling** | - | True while moving downwards in the air. |
| **Is jumping** | - | True while moving upwards in the air. |

### Floor and walls

| Condition | Parameters | Description |
|---|---|---|
| **Is on floor** | - | True when standing on something. |
| **Is by wall** | Side | True when touching a wall on the chosen side. Options: left, right, either side. |
| **Is wall sliding** | - | True while sliding down a wall. |

### Settings

| Condition | Parameters | Description |
|---|---|---|
| **Is ability enabled** | Ability | True when the chosen ability is turned on. Options: coyote time, wall coyote time, wall slide, wall jump, variable jump height, double jump, slide on slopes. |

All of these can be inverted.

---

## 13. Expressions Reference

### Movement

| Expression | Description |
|---|---|
| `AnimMode` | What the character is doing: "Idle", "Moving", "Jumping", "Falling", "Wall sliding" or "Disabled". Give your animations these names and use it in Set animation. |
| `FacingDirection` | 1 when facing right, -1 when facing left. |
| `MovingAngle` | The angle the character is moving at, in degrees. 0 is right, 90 is down. |
| `Speed` | The current overall speed, in pixels per second. |
| `VectorX` | The current horizontal speed, in pixels per second. Negative is left. |
| `VectorY` | The current vertical speed, in pixels per second. Negative is up. |

### Jumping

| Expression | Description |
|---|---|
| `AirTime` | Seconds since the character left the floor. 0 on the floor. |
| `JumpsRemaining` | How many jumps are left before landing. |

### Floor and walls

| Expression | Description |
|---|---|
| `FloorNormalAngle` | The angle pointing straight out of the floor, in degrees. 270 is flat ground. Add 90 to tilt a sprite to match a slope. |

### Settings

| Expression | Description |
|---|---|
| `Acceleration` | The current Acceleration setting. |
| `Deceleration` | The current Deceleration setting. |
| `Gravity` | The current Gravity setting. |
| `JumpStrength` | The current Jump strength setting. |
| `MaxFallSpeed` | The current Max fall speed setting. |
| `MaxSpeed` | The current Max speed setting. |

---

## 14. Triggers Reference

### Movement

| Trigger | Parameters | Description |
|---|---|---|
| **On turned around** | - | Triggered when the character turns to face the other way. Use it to mirror the sprite. |

### Jumping

| Trigger | Parameters | Description |
|---|---|---|
| **On jump** | Jump | Triggered when the character jumps. Choose any jump, or only one kind. Options: any, from floor, double jump, wall jump. |

### Floor and walls

| Trigger | Parameters | Description |
|---|---|---|
| **On fell off ledge** | - | Triggered when the character leaves the floor without jumping. |
| **On hit ceiling** | - | Triggered when the character bumps its head. |
| **On landed** | - | Triggered when the character lands on the floor. |
| **On moved off wall** | - | Triggered when the character stops touching a wall in the air, without wall jumping. |

`AirTime` still holds the time in the air inside **On landed**.

---

## 15. Game Use Cases

---

### Use Case 1 - Basic Platformer (Simplest Setup)

**Scenario:** A player-controlled character that runs and jumps on Physics platforms. Default controls.

#### Event sheet
```
// Nothing needed! Default controls handle everything.

// Optional: flip sprite based on facing
Trigger: PhysicsPlatformer -> On turned around
  Condition: PhysicsPlatformer -> Is facing right
    Action: Player -> Set mirrored to false
  Condition: PhysicsPlatformer -> Is facing right [INVERTED]
    Action: Player -> Set mirrored to true
```

---

### Use Case 2 - Touch Controls (Mobile)

**Scenario:** On-screen buttons control a mobile platformer character using `SimulateControl`.

#### Event sheet
```
Event: Touch -> Is touching "BtnLeft"
  Action: PhysicsPlatformer -> Simulate left pressed

Event: Touch -> Is touching "BtnRight"
  Action: PhysicsPlatformer -> Simulate right pressed

Event: Touch -> Is touching "BtnJump"
  Action: PhysicsPlatformer -> Simulate jump pressed
```

---

### Use Case 3 - AI-Controlled Enemy

**Scenario:** An enemy patrols left and right, turning at edges. Uses the same behavior as the player, with **Default controls** unticked.

#### Event sheet
```
// Patrol logic
Event: Every tick
  Condition: Enemy.PatrolDir = 1
    Action: Enemy.PhysicsPlatformer -> Simulate right pressed
  Condition: Enemy.PatrolDir = -1
    Action: Enemy.PhysicsPlatformer -> Simulate left pressed

// Turn at edges
Trigger: Enemy.PhysicsPlatformer -> On fell off ledge
  Action: Enemy -> Set PatrolDir to Enemy.PatrolDir * -1
  // Enemy walked off a ledge - turn around

// Jump over obstacles
Event: Enemy.PhysicsPlatformer -> Is by wall (Either)
  Action: Enemy.PhysicsPlatformer -> Simulate jump pressed
```

---

### Use Case 4 - Unlockable Double Jump

**Scenario:** Player starts with single jump. Picking up an upgrade grants double jump.

#### Event sheet
```
Event: Player -> On collision with DoubleJumpOrb
  Action: PhysicsPlatformer -> Set double jump enabled: true
  Action: Destroy DoubleJumpOrb
  Action: Show "Double Jump Unlocked!" text

// Visual feedback for double jump
Trigger: PhysicsPlatformer -> On jump (double jump)
  Action: Spawn "AirJumpRing" at Player.X, Player.Y
```

---

### Use Case 5 - Explosion Knockback

**Scenario:** An explosion launches the player upward with a physics impulse. Physics Platformer resumes control on landing.

#### Event sheet
```
Event: Explosion -> On created
  // Apply Physics impulse directly — Physics Platformer reads the new velocity
  Action: Player.Physics -> Apply impulse at angle
    -> angle: angle(Explosion.X, Explosion.Y, Player.X, Player.Y)
    -> force: 500

// Or use SetVectorY for a simple upward launch
Event: Player -> On collision with LaunchPad
  Action: PhysicsPlatformer -> Set vector Y to -800
  Action: PhysicsPlatformer -> Reset jumps
  // Player can still double-jump after being launched

Trigger: PhysicsPlatformer -> On landed
  Action: Spawn "LandingDust" at Player.X, Player.Y + 16
```

---

### Use Case 6 - Wall Jump Sequence

**Scenario:** A vertical shaft with walls on both sides. The player wall-jumps between them to ascend.

#### Event sheet
```
Event: On start of layout
  Action: PhysicsPlatformer -> Set wall jump enabled: true
  Action: PhysicsPlatformer -> Set wall slide enabled: true

// Animate wall slide
Event: Every tick
  Condition: PhysicsPlatformer -> Is wall sliding
    Action: Player -> Set animation to "WallSlide"

// Spark effect on wall jump
Trigger: PhysicsPlatformer -> On jump (wall jump)
  Action: Spawn "WallSpark" at Player.X, Player.Y
```

---

### Use Case 7 - Cutscene / Ignore Input

**Scenario:** During a dialogue cutscene, the player character stands still and cannot move. After the cutscene, control is returned.

#### Event sheet
```
Event: Trigger zone -> On player enters cutscene area
  Action: PhysicsPlatformer -> Set ignoring input: true
  Action: PhysicsPlatformer -> Stop
  Action: Start dialogue sequence

Event: Dialogue -> On complete
  Action: PhysicsPlatformer -> Set ignoring input: false
```

---

### Use Case 8 - Speed Boost Zone

**Scenario:** Running through a speed zone temporarily doubles the character's max speed and acceleration.

#### Event sheet
```
Event: Player -> Is overlapping SpeedZone
  Action: PhysicsPlatformer -> Set max speed to 400
  Action: PhysicsPlatformer -> Set acceleration to 3000

Event: Player -> Is NOT overlapping SpeedZone
  Action: PhysicsPlatformer -> Set max speed to 200
  Action: PhysicsPlatformer -> Set acceleration to 1500
```

---

### Use Case 9 - Water Zone (Slow Movement)

**Scenario:** Entering water reduces speed, gravity, and fall speed for a floaty underwater feel. The player can still run and jump, but everything is slower and more buoyant. Exiting the water instantly restores normal physics.

**Setup tips:**
- Set the Water object to be a trigger zone (no solid / no Physics body), so the player passes through it freely.
- Use a deep-water variant with even lower gravity and fall speed for full-submersion areas.
- Combine with an `IsOnFloor` check inside the water zone to play a "wade" animation when the player is touching the bottom.

#### Event sheet
```
// --- Enter water ---
Event: Player -> On collision with Water
  Action: PhysicsPlatformer -> Set max speed to 100
  Action: PhysicsPlatformer -> Set acceleration to 600
  Action: PhysicsPlatformer -> Set deceleration to 400
  Action: PhysicsPlatformer -> Set gravity to 200
  Action: PhysicsPlatformer -> Set max fall speed to 150
  Action: PhysicsPlatformer -> Set jump strength to 350
  Action: Player -> Set animation to "Swim"

// --- Leave water ---
Event: Player -> On leaving Water
  Action: PhysicsPlatformer -> Set max speed to 200
  Action: PhysicsPlatformer -> Set acceleration to 1500
  Action: PhysicsPlatformer -> Set deceleration to 1500
  Action: PhysicsPlatformer -> Set gravity to 1500
  Action: PhysicsPlatformer -> Set max fall speed to 1000
  Action: PhysicsPlatformer -> Set jump strength to 600

// --- Animation inside water ---
Event: Every tick
  Condition: Player -> Is overlapping Water
  Condition: PhysicsPlatformer -> Is on floor
    Action: Player -> Set animation to "WadeIdle"  // standing on the pool floor

Event: Every tick
  Condition: Player -> Is overlapping Water
  Condition: PhysicsPlatformer -> Is on floor [INVERTED]
  Condition: PhysicsPlatformer -> Is moving
    Action: Player -> Set animation to "Swim"

// --- Surface jump (burst of speed upward when leaving water) ---
Trigger: PhysicsPlatformer -> On landed
  Condition: Player -> Is overlapping Water [INVERTED]  // just exited water on landing
    Action: PhysicsPlatformer -> Set vector Y to -300   // optional launch boost on exit
```

---

### Use Case 10 - Freeze Ray Hit

**Scenario:** When hit by a freeze ray, the player stops instantly and cannot move for 2 seconds.

#### Event sheet
```
Event: Player -> On collision with FreezeRay
  Action: PhysicsPlatformer -> Stop
  Action: PhysicsPlatformer -> Set ignoring input: true
  Action: Player -> Set animation to "Frozen"
  Action: Wait 2 seconds

  // After 2 seconds
  Action: PhysicsPlatformer -> Set ignoring input: false
  Action: Player -> Set animation to "Idle"
```

---

### Use Case 11 - Landing Impact Animation

**Scenario:** Play a different landing animation based on how long the character was airborne.

#### Event sheet
```
Trigger: PhysicsPlatformer -> On landed
  Condition: PhysicsPlatformer.AirTime > 1.0
    Action: Player -> Set animation to "HardLand"
    Action: Camera -> Shake 0.2s
  Condition: PhysicsPlatformer.AirTime ≤ 1.0
    Action: Player -> Set animation to "SoftLand"
```

---

### Use Case 12 - Pushing Physics Crates

**Scenario:** The player character pushes Physics crates by running into them. No extra events needed — Physics handles it automatically.

#### Event sheet
```
// No movement events needed! The player's Physics body pushes crates naturally.

// Optional: play push animation when moving slowly against a wall
Event: Every tick
  Condition: PhysicsPlatformer -> Is by wall (Either)
  Condition: PhysicsPlatformer -> Is on floor
  Condition: PhysicsPlatformer -> Is moving
    Action: Player -> Set animation to "Push"
```

---

### Use Case 13 - Disable Behavior on Death

**Scenario:** When the player dies, disable the behavior so the ragdoll Physics takes over.

#### Event sheet
```
Event: Player -> On collision with Spikes
  Action: PhysicsPlatformer -> Set enabled: false
  // Physics behavior still active — character ragdolls naturally
  Action: Player.Physics -> Apply impulse upward at -300
  Action: Wait 2 seconds
  Action: Restart layout
```

---

### Use Case 14 - Debug HUD

**Scenario:** Display all behavior state in a debug text object during development.

#### Event sheet
```
Event: Every tick
  Action: Set DebugText to
    "Doing: " & PhysicsPlatformer.AnimMode
    & " | VX: " & round(PhysicsPlatformer.VectorX)
    & " | VY: " & round(PhysicsPlatformer.VectorY)
    & " | Speed: " & round(PhysicsPlatformer.Speed)
    & " | Jumps: " & PhysicsPlatformer.JumpsRemaining
    & " | Air: " & round(PhysicsPlatformer.AirTime * 100) / 100
    & " | Facing: " & PhysicsPlatformer.FacingDirection
```

---

### Use Case 15 - Axis Freeze for Moving Platforms

> Since 2.0 the character stays on lifts by itself, so this is no longer needed. See "Lifts and moving floors" in §5. Projects that use it keep working.

**Scenario:** The player lands on a vertically moving platform. Freeze the Y axis so the platform carries them without the behavior fighting the velocity.

#### Event sheet
```
Event: Player -> Is overlapping VerticalPlatform
  Condition: PhysicsPlatformer -> Is on floor
    Action: PhysicsPlatformer -> Set vertical movement frozen: true

Event: Player -> Is NOT overlapping VerticalPlatform
  Action: PhysicsPlatformer -> Set vertical movement frozen: false
```

---

### Use Case 16 - Rail Grinding

The addon provides two primitives that combine naturally for grinding: **`Set vector X/Y`** (manual velocity control) and **`Set frozen`** (prevents input and deceleration from fighting a manually-set velocity). The examples below show two common grind patterns.

> **Setup for both examples:** Add two **instance variables** to your player sprite: `IsGrinding` (boolean, default `false`) and `GrindSpeed` (number, default `0`).

---

#### 16a — Flat Rail (Speed-Locked, Direction-Preserved)

The player snaps to a fixed grind speed on collision. Facing direction determines which way they travel. The horizontal axis is frozen so input and deceleration cannot interfere. Jumping off works automatically — jump is vertical and is unaffected by a horizontal freeze.

```
// --- Grind entry ---
Event: Player -> On collision with Rail
  Action: Set IsGrinding to true
  Action: Set GrindSpeed to 300
  Action: PhysicsPlatformer -> Set vector X to GrindSpeed * PhysicsPlatformer.FacingDirection
  Action: PhysicsPlatformer -> Set horizontal movement frozen: true
  Action: Player -> Set animation to "Grind"

// --- Grind exit (walked off end, fell off, or jumped off) ---
Event: Player -> On leaving Rail
  Action: Set IsGrinding to false
  Action: PhysicsPlatformer -> Set horizontal movement frozen: false
  Action: Player -> Set animation to "Idle"

// --- Jump off with a horizontal boost ---
// No extra events needed. Jump input is vertical — frozen horizontal movement does not block it.
// The moment the player leaves the Rail overlap, "On leaving Rail" fires and unfreezes.
```

> **Tip:** To make the launch direction switchable mid-grind (e.g. the player presses the opposite direction to reverse), add an event that reads the directional input while `IsGrinding = true`, updates facing, and calls `Set vector X` again with the new `FacingDirection`.

---

#### 16b — Speed-Ramping Grind (Sonic-style)

The player's grind speed increases the longer they stay on the rail. The accumulated speed carries into the launch when they jump off or reach the end — rewarding longer grinds with more distance.

```
// Player instance variables used:
//   IsGrinding  — Boolean, default false
//   GrindSpeed  — Number,  default 0

// --- Grind entry: start from current speed or a minimum base ---
Event: Player -> On collision with Rail
  Action: Set IsGrinding to true
  // Inherit current speed if already moving fast, otherwise snap to a base speed of 150.
  // abs() is used because VectorX can be negative (leftward).
  Action: Set GrindSpeed to max(abs(PhysicsPlatformer.VectorX), 150)
  Action: PhysicsPlatformer -> Set horizontal movement frozen: true
  Action: Player -> Set animation to "Grind"

// --- Ramp speed every tick while grinding ---
Event: Every tick
  Condition: IsGrinding = true
    // Accelerate toward 600 px/s at 350 px/s². dt keeps this frame-rate independent.
    Action: Set GrindSpeed to min(GrindSpeed + 350 * dt, 600)
    Action: PhysicsPlatformer -> Set vector X to GrindSpeed * PhysicsPlatformer.FacingDirection

// --- Grind exit: unfreeze and carry speed into the launch ---
Event: Player -> On leaving Rail
  Action: Set IsGrinding to false
  Action: PhysicsPlatformer -> Set horizontal movement frozen: false
  // GrindSpeed is not reset here — the behavior's normal deceleration tapers it off.
  // The player launches at whatever speed was reached, rewarding longer grinds.
  Action: Player -> Set animation to "Idle"
```

> **Tip:** To prevent a very long rail from launching the player across the entire level, clamp the exit speed in the "On leaving Rail" event: add `Set GrindSpeed to min(GrindSpeed, 450)` before unfreezing.

---

### Use Case 17 - Stasis Trap (Full Freeze)

**Scenario:** A trap freezes the player completely for a duration. Unlike **Set ignoring input**, this also prevents gravity and external forces from moving them.

#### Event sheet
```
Event: Player -> On collision with StasisTrap
  Action: PhysicsPlatformer -> Stop
  Action: PhysicsPlatformer -> Set both movement frozen: true
  Action: Player -> Set animation to "Frozen"
  Action: Wait 3 seconds
  Action: PhysicsPlatformer -> Set both movement frozen: false
  Action: Player -> Set animation to "Idle"
```

---

### Use Case 18 - Tuning Variable Jump Height

**Scenario:** Different characters or power-ups change how responsive the jump feels on release.

#### Event sheet
```
// Nimble character: very responsive short hops
Event: On start of layout
  Condition: PlayerClass = "Scout"
    Action: PhysicsPlatformer -> Set short jump (%) to 20

// Heavy character: jump release barely matters
Event: On start of layout
  Condition: PlayerClass = "Tank"
    Action: PhysicsPlatformer -> Set short jump (%) to 80
```

---

### Use Case 19 - Diagonal Launch Pad

**Scenario:** A launch pad sends the player diagonally using **Dash** to set both axes at once.

#### Event sheet
```
Event: Player -> On collision with DiagonalPad
  Action: PhysicsPlatformer -> Dash at (350, -700) for 0.3 seconds
  Action: PhysicsPlatformer -> Reset jumps
  Action: Spawn "LaunchTrail" at Player.X, Player.Y
```

---

### Use Case 20 - Ice Physics (Low Deceleration)

**Scenario:** Walking on ice reduces deceleration so the player slides when releasing input.

#### Event sheet
```
Event: Player -> Is overlapping IceZone
  Action: PhysicsPlatformer -> Set deceleration to 200

Event: Player -> Is NOT overlapping IceZone
  Action: PhysicsPlatformer -> Set deceleration to 1500
```

---

### Use Case 21 - Floor Normal: Slope-Aligned Effects

**Scenario:** Use the floor surface normal to drive three slope-aware effects: a speed modifier (the character moves faster downhill and slower uphill), a slope-aligned sprite tilt, and a particle emitter that always ejects perpendicular to the surface the character is standing on.

The floor normal is a unit vector pointing away from the surface. On flat ground it is `(0, -1)` (straight up in C3 coordinates where Y increases downward). On a slope rising to the right the X component becomes negative; on a slope rising to the left it is positive. `FloorNormalAngle` gives the same direction as a clockwise-from-right degree value: `270°` on flat ground.

> **Accuracy note:** The normal is derived geometrically from contact point offsets — see §8. It is reliable for flat ground and gentle slopes. For very steep or polygon-heavy terrain the derived angle may deviate slightly from the true surface angle.

#### Setup

Add one **instance variable** to the player sprite: `BaseMaxSpeed` (number, set to your normal max speed, e.g. `200`).

#### Event sheet

```
// --- Slope speed modifier ---
// Downhill: dot product of velocity direction and floor normal is negative (they oppose).
// Project the gravity direction (0, 1) onto the floor normal to get the slope component.
// Positive result = downhill run, negative = uphill.
// The normal points upward, so a slope tilted downhill in the run direction
// gives a positive dot with (FacingDirection, 0) projected along the slope.
Event: Every tick
  Condition: PhysicsPlatformer -> Is on floor
    // Slope factor: how much the surface tilts in the direction of travel.
    // cos(FloorNormalAngle) is the horizontal component of the outward normal.
    // Facing right (+1) on a slope where the normal leans left (negative X) = downhill.
    // Clamp to ±1 to prevent extreme values on near-vertical surfaces.
    Local number SlopeFactor = clamp(-cos(PhysicsPlatformer.FloorNormalAngle) * PhysicsPlatformer.FacingDirection, -1, 1)

    // Scale max speed: +30% downhill, -20% uphill
    Action: PhysicsPlatformer -> Set max speed to BaseMaxSpeed * (1 + SlopeFactor * 0.3)

Event: Every tick
  Condition: PhysicsPlatformer -> Is on floor [INVERTED]
    // Restore base speed when airborne
    Action: PhysicsPlatformer -> Set max speed to BaseMaxSpeed

// --- Sprite tilt to match slope ---
// FloorNormalAngle is 270° on flat ground (normal points straight up).
// Convert to a tilt angle relative to flat: subtract 270° to get deviation.
// Negate because a normal leaning right means the surface tilts left (sprite leans right).
Event: Every tick
  Condition: PhysicsPlatformer -> Is on floor
    Local number TiltAngle = -(PhysicsPlatformer.FloorNormalAngle - 270)
    Action: Player -> Set angle to TiltAngle

Event: Every tick
  Condition: PhysicsPlatformer -> Is on floor [INVERTED]
    // Snap upright when airborne
    Action: Player -> Set angle to 0

// --- Particle emitter perpendicular to surface ---
// Point the emitter in the direction of the floor normal (away from the surface).
// FloorNormalAngle gives the outward direction — use it directly as the emit angle.
Event: Every tick
  Condition: PhysicsPlatformer -> Is on floor
    Action: DustParticles -> Set angle to PhysicsPlatformer.FloorNormalAngle

// Emit a burst of particles on landing, ejected perpendicular to the surface
Trigger: PhysicsPlatformer -> On landed
  Action: DustParticles -> Set angle to PhysicsPlatformer.FloorNormalAngle
  Action: DustParticles -> Spawn particles
```

#### How the slope factor works

| Surface | `cos(FloorNormalAngle)` | Facing | `SlopeFactor` | Effect |
|---|---|---|---|---|
| Flat ground | `0` | either | `0` | No speed change |
| Slope rising right, running right (downhill) | `−0.5` | `+1` | `+0.5` | +15% speed |
| Slope rising right, running left (uphill) | `−0.5` | `−1` | `−0.5` | −10% speed |
| Slope rising left, running left (downhill) | `+0.5` | `−1` | `+0.5` | +15% speed |

The `clamp(…, -1, 1)` guard ensures the factor stays within range even if contact jitter briefly produces a non-unit normal.

---

### Use Case 22 - Wall Jump Shaft with a Box-Shaped, Mirrored Character

**Scenario:** A vertical shaft climbed by wall-jumping between two walls. The character uses the default sprite collision box, a bottom-center image origin, and is mirrored to face left. Before 1.7.0 this combination never registered walls; it now works with no workarounds.

#### Setup

- Player sprite: default collision polygon (the full sprite box), image origin at bottom-center.
- Physics: **Prevent Rotation** `Yes`, **Friction** `0`.
- Physics Platformer: **Wall Slide** `On`, **Wall Jump** `On`, **Wall jump lock** `0.15` (default).

#### Event sheet
```
// Mirroring is safe: detection measures from the bounding box
Trigger: PhysicsPlatformer -> On turned around
  Condition: PhysicsPlatformer -> Is facing right
    Action: Player -> Set mirrored to false
  Condition: PhysicsPlatformer -> Is facing right [INVERTED]
    Action: Player -> Set mirrored to true

// Face the wall while sliding, so the slide animation hugs it
Event: PhysicsPlatformer -> Is wall sliding
  Action: Player -> Set animation to "WallSlide"
  Sub-event: PhysicsPlatformer -> Is by wall (Left)
    Action: Player -> Set mirrored to true
  Sub-event: PhysicsPlatformer -> Is by wall (Right)
    Action: Player -> Set mirrored to false

// Spark on the wall that was just left
Trigger: PhysicsPlatformer -> On jump (wall jump)
  Action: Spawn "WallSpark" at Player.X, Player.Y
```

> Hold toward the next wall as soon as you leave one. The input lock only ignores input toward the wall you just jumped off, so steering toward the opposite wall works immediately.

---

### Use Case 23 - Wall Jump Feel per Ability and Difficulty

**Scenario:** The default wall jump pushes away from the wall. A "Climbing Claws" pickup lets the player scale a single wall by steering straight back, and an Easy difficulty gives a wider, more forgiving arc.

The **Wall jump lock** decides how long holding toward the wall is ignored after a wall jump. `0` lets the player steer straight back (wall climbing); higher values carry the jump further out.

#### Event sheet
```
// Difficulty presets
Event: On start of layout
  Condition: Difficulty = "Easy"
    Action: PhysicsPlatformer -> Set wall jump lock (seconds) to 0.25
    Action: PhysicsPlatformer -> Set wall coyote time (seconds) to 0.12
  Condition: Difficulty = "Hard"
    Action: PhysicsPlatformer -> Set wall jump lock (seconds) to 0.1
    Action: PhysicsPlatformer -> Set wall coyote time (seconds) to 0

// Climbing Claws: no lock, so one wall can be climbed by steering back
Event: Player -> On collision with ClawsPickup
  Action: PhysicsPlatformer -> Set wall jump lock (seconds) to 0
  Action: PhysicsPlatformer -> Set wall jump push to 250
  Action: ClawsPickup -> Destroy
```

| Lock | Push | Feel |
|---|---|---|
| `0` | `250` | Climb one wall by steering straight back (Mega Man X style) |
| `0.15` | `450` | Default: clear push off the wall, then full control |
| `0.25` | `550` | Long, forgiving arcs between distant walls |

---

### Use Case 24 - Wall Jump Speed Trail

**Scenario:** Show a speed-lines effect while a wall jump's push is faster than normal running speed.

A wall jump's horizontal push may exceed **Max Speed** and then eases back down at the Deceleration rate. Comparing `VectorX` against `MaxSpeed` shows exactly that window. Other sources of extra speed (Push, Set vector X, Physics pushes) are capped on the next tick, so the effect only appears after wall jumps.

#### Event sheet
```
Event: Every tick
  Condition: abs(PhysicsPlatformer.VectorX) > PhysicsPlatformer.MaxSpeed
    Action: SpeedLines -> Set visible to true
    Action: SpeedLines -> Set opacity to
      clamp((abs(PhysicsPlatformer.VectorX) - PhysicsPlatformer.MaxSpeed) / 2, 0, 100)
  Else
    Action: SpeedLines -> Set visible to false
```

---

### Use Case 25 - Start Disabled for an Intro or Character Select

**Scenario:** The player drops into the level during an intro animation and must not move or be pushed around by input until it finishes. Enemies placed in the layout stay inactive until the player gets close.

Set the **Enabled** property to `Off` in the Properties Bar. The object still has its Physics body, so it falls and collides normally; Physics Platformer just doesn't drive it until enabled. (If you rely on the behavior's own **Gravity** property with Physics world gravity at 0, a disabled character won't fall, since that extra gravity is applied by the behavior.)

#### Event sheet
```
// Player: Enabled = Off in properties
Event: On start of layout
  Action: Player -> Set animation to "DropIn"

Trigger: Player -> On animation "DropIn" finished
  Action: Player.PhysicsPlatformer -> Set enabled: true
  Action: Player -> Set animation to "Idle"

// Enemies: Enabled = Off in properties; wake up when the player approaches
Event: Enemy.PhysicsPlatformer -> Is enabled [INVERTED]
  Condition: distance(Enemy.X, Enemy.Y, Player.X, Player.Y) < 400
    Action: Enemy.PhysicsPlatformer -> Set enabled: true
```

> Use **Enabled** for "not yet active" and **Set ignoring input** for "active but not listening" (e.g. a cutscene where the character should still land, slide and react to Physics through the behavior).

---

### Use Case 26 - Checking Collision Detection with Debug Mode

**Scenario:** A wall slide or wall jump isn't triggering on a particular wall, and you want to see how the behavior classifies the contacts.

Tick **Debug mode** (the last property) on the object you want to check, then preview and press F12 to open the console.

#### What to look for

Press against the wall in mid-air and read the console line:

| Console shows | Meaning | Fix |
|---|---|---|
| `floor=0 wall=R ceil=false` | Correct: right wall detected | Nothing needed |
| `floor=1 wall=none ceil=true` | Wall read as floor + ceiling | Make sure you're on 1.7.0+; check the collision shape matches the sprite box |
| `wall=` flickers between `R` and `none` | Contacts dropping out | Raise contact grace slightly with **Set advanced setting** (e.g. `0.08`) |
| `floor=1` while clearly airborne next to a tiled wall | A tile sticks out of the wall | Line the tiles up |

---

### Use Case 27 - Tuning Contact Grace per Surface

**Scenario:** A wobbly rope bridge built from Physics joints makes contacts flicker, so `On landed` plays its sound repeatedly. A speedrun mode wants ledges to be detected as fast as possible.

#### Event sheet
```
// Smooth out jittery contacts while on the bridge
Event: Player -> Is overlapping RopeBridgeZone
  Action: PhysicsPlatformer -> Set contact grace (seconds) to 0.1
  Else
    Action: PhysicsPlatformer -> Set contact grace (seconds) to 0.05

// Speedrun mode: contact state clears instantly (1.6.x timing)
Event: On start of layout
  Condition: GameMode = "Speedrun"
    Action: PhysicsPlatformer -> Set contact grace (seconds) to 0

// Landing sound plays once per real landing
Trigger: PhysicsPlatformer -> On landed
  Action: Audio -> Play "land" (volume 0 dB)
```

| Grace | Use for |
|---|---|
| `0` | Fastest ledge detection; matches 1.6.x timing |
| `0.05` | Default: absorbs Box2D's 1-2 frame contact dropouts |
| `0.08`-`0.1` | Jointed, wobbly, or fast-moving Physics surfaces |

---

### Use Case 28 - Enemies That Find Their Way (Platformer Navigation Graph)

**Scenario:** An enemy walks and jumps to the player by itself. The **Platformer Navigation Graph** addon finds the route, and Physics Platformer moves the character. They connect automatically.

#### Setup

1. Give the enemy **Physics**, **Physics Platformer** and **Platformer Navigation Graph**.
2. Give the ground **Physics** (Immovable) and also the built-in **Solid** behavior. The navigation graph finds the level by looking for Solid objects.

#### Event sheet
```
Event: System -> Every 1 seconds
       Enemy.PhysicsPlatformer -> Is on floor
  Action: Enemy.PlatformerNavigationGraph -> Find path to Player
```

*Is on floor* matters: a new path in mid-air would interrupt the jump. Don't search much more often than this, or the enemy keeps restarting its run-up.

#### Good to know

- **The arrow keys don't move these characters.** Default controls are turned off for you. If you untick **Auto-Control Movement** on the navigation graph, Default controls works as normal again.
- **Speed, jump strength, gravity and double jump are read from Physics Platformer** when the layout starts. The Physics world gravity is included.
- **Portals work**, both instant and gradual. During a gradual portal (a lift or ladder) Physics is paused on the character, so it does not push or get pushed.
- **Jump-thru platforms work.** The enemy jumps up through them and drops down through them by itself.
- **Enemies can block each other and the player.** To let them pass through, put the same tag in the Physics **Collision filter tags** of both, and give both objects that instance tag. The example project does this.
- **Don't name another behavior `Platform`** on these characters. The navigation graph looks for that name.

---

## 16. C3 Debugger

Physics Platformer integrates with the **C3 built-in debugger**  and separately with the **browser console** when Debug Mode is enabled. Both surfaces show live state.

### Debugger panel properties

The behavior appears as a collapsible section in the C3 debugger panel. Most properties are **editable live** - click a value to change it without restarting the layout:

| Property | Editable | Notes |
|---|---|---|
| `Enabled` | ✓ toggle | Calls `setEnabled()` - clears all state on disable |
| `Default controls` | ✓ toggle | Arrow key controls |
| `Vector X` | read-only | Current horizontal Physics velocity |
| `Vector Y` | read-only | Current vertical Physics velocity |
| `Max speed` | ✓ | px/s |
| `Acceleration` | ✓ | px/s² |
| `Deceleration` | ✓ | px/s² |
| `Jump strength` | ✓ | px/s |
| `Gravity` | ✓ | px/s², additive |
| `Max fall speed` | ✓ | px/s |
| `Max jumps` | ✓ | Integer ≥ 0 |
| `Coyote time` | ✓ | Seconds ≥ 0 |
| `Jump buffer` | ✓ | Seconds ≥ 0 |
| `Variable jump` | ✓ toggle | |
| `Short jump (%)` | ✓ | 0–100 (0 = instant cut, 100 = no variable height) |
| `Wall coyote time` | ✓ | Seconds ≥ 0 |
| `Contact grace (s)` | ✓ | Seconds ≥ 0 (default 0.05) |
| `Wall jump lock (s)` | ✓ | Seconds ≥ 0 (default 0.15) |
| `Jumps remaining` | read-only | Resets to Max jumps on landing |
| `Animation mode` | read-only | Idle / Moving / Jumping / Falling / Wall sliding / Disabled |

### Console output

When **Debug Mode** is enabled in the behavior properties, a structured line is logged to the browser console each tick:

```
[Physics Platform Movement] floor=1(2) wall=none ceil=false | vx=198.3 vy=-142.6 | jumps=0/2 coyote=0.000 buf=0.000 air=0.31s | slide=false facing=R
```

### Console output fields

| Field | Meaning |
|---|---|
| `floor=1(2)` | On floor (1 = true), 2 floor contact points |
| `wall=L/R/none` | Wall contact side |
| `ceil=true/false` | Ceiling contact |
| `vx` / `vy` | Current velocity components |
| `jumps=0/2` | Jumps remaining / max jumps |
| `coyote` | Coyote timer value |
| `buf` | Jump buffer timer value |
| `air` | Seconds airborne |
| `slide` | Wall sliding active |
| `facing=R/L` | Current facing direction |

### How to open the console

Press **F12** in the browser to open Developer Tools, then switch to the **Console** tab. Filter by `[Physics Platform Movement]` to see only behavior output.

---

## 17. Save & Load

Physics Platformer fully supports Construct 3's savegame system. All runtime state is serialized:

- Configuration overrides (max speed, acceleration, gravity, etc.)
- Contact state (on floor, wall contact side, etc.)
- Timer values (coyote timer, jump buffer, air time, dash timer)
- Jump state (jumps remaining)
- Input state (default controls, ignoring input, enabled)
- Facing direction
- Short jump (%)
- Frozen movement (horizontal, vertical)
- Contact grace duration
- Wall jump input lock (duration, remaining time, and any wall-jump push still easing off)

Saves made with older versions load cleanly: settings missing from the save keep the values from the object's properties. Contact grace windows are deliberately not saved, so a loaded character's floor/wall state comes only from what it is actually touching.

No extra events are needed - `_saveToJson` and `_loadFromJson` handle everything automatically.

---

## 18. Tips and Common Mistakes

- **Physics behavior is mandatory.** If the object doesn't have a Physics behavior, Physics Platformer disables itself and logs a warning. Check the console if nothing is working.

- **Leave Set up Physics ticked.** It sets Prevent rotation on, Friction 0 and Elasticity 0 for you. Friction slows the character down and makes it stick to walls, and without Prevent rotation it tips over.

- **Untick Default controls on enemies.** Otherwise they follow the arrow keys together with the player. Enemies with Platformer Navigation Graph don't need this.

- **Set Physics linear damping to 0.** Damping counteracts the acceleration and deceleration curves, making the character feel "floaty" in ways the properties can't compensate for.

- **Don't mix `SetVectorY` with jump inputs on the same tick.** `SetVectorY` runs after the jump impulse and will overwrite it.

- **All timers use instance delta time.** Every timer (floor coyote, wall coyote, jump buffer, air time, and dash) advances using `instance.dt`, the instance-level delta time. This means they all respect both the global timescale *and* any per-instance timescale set on that specific object. In slow-motion they all stretch proportionally, which usually feels correct. Contact grace and the wall jump input lock are measured in seconds of instance time too.

- **Adjust contact grace for unusual surfaces.** The default grace of 0.05 seconds (~3 frames at 60 fps) suits most character shapes. If you see On landed / On fell off ledge firing repeatedly on a specific surface, increase it to 0.07–0.1. If you need contact state to clear as fast as possible (e.g. a character that must detect leaving a surface within one frame), set it to 0. Use **Set advanced setting** (contact grace) at runtime.

- **Steep slopes may misclassify as walls.** The contact classifier uses normalized half-extent comparison biased by **Slope Tolerance** (default 0.35). Increasing Slope Tolerance reclassifies contacts closer to 45° as floor rather than wall, which helps on gentle slopes. For very steep terrain the most reliable fix remains adjusting the Physics collision shape: a body clearly taller than it is wide produces an unambiguous floor/wall separation.

- **The Physics collision shape matters.** A box, capsule, or rounded rectangle all work. A plain box can catch on tiles that do not line up; a circle can slide off slopes and rarely registers walls. The collision shape directly affects contact point positions, which drive floor/wall/ceiling detection.

- **`SimulateControl("Stop")` is different from the `Stop` action.** `SimulateControl("Stop")` sets a flag that zeroes velocity during the tick processing. The `Stop` action immediately zeroes velocity via `setVelocity(0, 0)`. Use `Stop` for instant halts; use `SimulateControl("Stop")` to integrate with the tick pipeline.

- **Wall jump feels like it climbs the wall?** Holding toward the wall right after a wall jump steers the character back onto it. The **Wall jump lock** property (default 0.15s) ignores that input briefly; raise it for a wider arc, or set it to 0 to allow immediate steering back.

- **Gravity property is additive.** It stacks on top of Physics world gravity. If you set both to non-zero values, the character falls faster than other Physics objects. Set one or the other to zero unless you deliberately want heavier-feeling characters.

---

## 19. Scripting Interface

Physics Platformer exposes a full public method API callable from **C3 Script events** or any `.js` project file. Every action ACE has a matching method you can call directly on the behavior instance, no event sheet required.

### Accessing the behavior from script

```js
// Get the behavior instance (name must match what the user assigned in the project)
const beh = playerInst.behaviors.PhysicsPlatformer;
```

> The key `PhysicsPlatformer` is whatever the behavior is named in the project's Properties Bar. If the user renamed it, use that name instead.

---

### Configuration methods

```js
beh.setMaxSpeed(300);          // top running speed in px/s
beh.setAcceleration(2000);     // acceleration in px/s²
beh.setDeceleration(2000);     // deceleration in px/s²
beh.setJumpStrength(700);      // jump impulse in px/s
beh.setGravity(1200);          // extra downward gravity in px/s²
beh.setMaxFallSpeed(1200);     // terminal falling speed in px/s
beh.setCoyoteTime(0.15);       // floor coyote time in seconds (0 = disabled)
beh.setJumpBuffer(0.12);       // jump buffer in seconds (0 = disabled)
beh.setDebugMode(true);        // enable/disable console debug output
beh.setAdvancedSetting("coyote_time", 0.15); // the same settings by name, as in Set advanced setting
beh.setContactGrace(0.05);     // seconds a contact must be absent before its state clears (default 0.05)
```

---

### Jumping methods

```js
beh.fallThrough();              // drop down through a jump-thru platform
beh.resetJumps();               // restore all jumps as if just landed
beh.setMaxJumps(2);             // 1 = single, 2 = double, etc.
beh.setAbilityEnabled("double_jump", true); // or "wall_sliding", "wall_jump", "variable_jump", "slope_sliding"
beh.setJumpReleaseDamping(30);  // 0–100: % of upward velocity kept on early release
beh.setWallJump(true);          // enable wall jumping
beh.setWallJumpStrength(500);   // horizontal impulse of a wall jump (px/s)
beh.setWallSlide(true);         // enable wall sliding
beh.setWallSlideSpeed(100);     // max fall speed while wall sliding (px/s)
beh.setWallCoyoteTime(0.1);     // wall coyote time in seconds (0 = disabled)
beh.setWallJumpLock(0.15);      // seconds input toward the wall is ignored after a wall jump (0 = no lock)
beh.setVariableJumpHeight(true); // enable/disable variable jump height
beh.setSlideOnSlopes(true);     // slide down solid slopes (false = stand still)
```

---

### Movement methods

```js
beh.setEnabled(false);          // disable the entire behavior
beh.setOnFloor(true);           // override floor state this tick (call every tick to sustain)
beh.setIgnoreInput(true);       // ignore all controls
beh.setDefaultControls(false);  // turn the arrow keys off
beh.setFreezeAxis(0, true);     // 0 = Horizontal, 1 = Vertical, 2 = Both
beh.setVelocity(150, 0);          // set both velocity components (px/s)
beh.setVectorX(150);            // set X only, Y unchanged
beh.setVectorY(-500);           // set Y only, X unchanged (negative = up)
beh.stop();                     // zero both velocity components instantly
```

#### Simulate controls from script

You can pass either a **string** or a **numeric index**. Strings are case-insensitive and ignore spaces, hyphens, and underscores:

| String (any case/format) | Index | Control |
|---|---|---|
| `"left"` | `0` | Left |
| `"right"` | `1` | Right |
| `"jump"` | `2` | Jump |
| `"jumprelease"` / `"jump_release"` / `"Jump Release"` | `3` | Jump release |
| `"stop"` | `4` | Stop |

```js
// String-based (recommended for scripts - readable)
beh.simulateControl("right");        // move right
beh.simulateControl("Jump");         // jump
beh.simulateControl("Jump Release"); // early release
beh.simulateControl("jump_release"); // same as above

// Index-based (same as ACE combo values)
beh.simulateControl(2);  // jump
```

> **Auto-release:** if you call `simulateControl("jump")` (or index `2`) every tick and then stop, the jump-release fires automatically on the next tick. This mirrors how keyboard edge-detection works and means variable jump height works correctly with scripted input.

---

### Driven move methods

#### `applyImpulse(vx, vy)` - additive impulse

Adds to the current Physics velocity. The behavior's deceleration naturally tapers it off. Use when you want the character to retain some control (e.g. hit while running):

```js
// Hit from the right - shove the character left
beh.applyImpulse(-300, -100);
```

The character can still move and jump; the extra velocity bleeds off over the next few frames.

#### `drivenVelocity(vx, vy, duration)` - driven move with input lock

Sets velocity directly and suppresses all movement input and jumping for `duration` seconds. Use for dashes, knockback, launch pads, or any externally driven movement. Gravity, wall slide, and max fall speed still apply — the character arcs naturally:

```js
// Hard knockback left-and-up, locks input for 0.5 seconds
beh.drivenVelocity(-400, -200, 0.5);

// Dash right, locks input for 0.2 seconds
beh.drivenVelocity(600, 0, 0.2);
```

After `duration` expires, normal control resumes automatically. No cleanup event needed.

**Choosing between the two:**

| | `applyImpulse` | `drivenVelocity` |
|---|---|---|
| Velocity effect | Additive | Replaces current velocity |
| Input during effect | Normal (player retains control) | Suppressed for `duration` |
| Use for | Light hits, recoil, small bumps | Dashes, enemy attacks, launch pads |

---

### Read-only state from script

Since every condition ACE has `expose: true`, C3 copies each condition function onto the behavior prototype as a **PascalCase method** callable directly from script:

```js
// Contact and movement checks - all return boolean
beh.IsOnFloor()            // true if on floor this tick
beh.IsOnCeiling()          // true if on ceiling this tick
beh.IsOnWall(0)            // 0 = Left, 1 = Right, 2 = Either
beh.IsJumping()            // true if airborne and moving up (VectorY < 0)
beh.IsFalling()            // true if airborne and moving down (VectorY > 0)
beh.IsWallSliding()        // true if sliding down a wall this tick
beh.IsFacingRight()        // true if facing right
beh.IsMoving()             // true if speed > 0.5 px/s
beh.CanJump()              // true if a jump is currently possible
beh.IsEnabled()            // true if the behavior is active
beh.IsIgnoringInput()      // true if input suppression is on
beh.IsAbilityEnabled(0)    // 0=CoyoteTime, 1=WallCoyoteTime, 2=WallSlide, 3=WallJump, 4=VariableJump, 5=DoubleJump, 6=SlideOnSlopes
beh.IsAxisFrozen(0)        // 0=Horizontal, 1=Vertical
beh.IsDrivenMoving()       // true while a dash (drivenVelocity) is active
beh.IsAnimMode(0)          // 0=Idle, 1=Moving, 2=Jumping, 3=Falling, 4=WallSliding, 5=Disabled
```

The following **property getters** (no parentheses) expose numeric state matching the event sheet expressions:

```js
// Velocity
beh.vectorX          // horizontal velocity (px/s) - positive = right
beh.vectorY          // vertical velocity (px/s) - positive = down
beh.speed            // velocity magnitude (px/s)

// Movement state
beh.jumpsRemaining   // jumps left in the current airborne period
beh.airTime          // seconds since last leaving floor contact
beh.facingDirection  // -1 = left, 1 = right
beh.wallContactSide  // -1 = left wall, 1 = right wall, 0 = none

// Floor surface normal (derived from contact offsets — see §8)
beh.floorNormalX     // outward normal X; 0 on flat ground; retains last valid value while airborne
beh.floorNormalY     // outward normal Y; -1 on flat ground (C3 Y-down); retains last value while airborne
                     // combine with Math.atan2(beh.floorNormalY, beh.floorNormalX) for radians
                     // or use the FloorNormalAngle expression for a 0–360° value

// Ability flags
beh.isCoyoteTimeEnabled    // true when coyoteTime > 0
beh.isWallSlidingEnabled   // true when wall sliding ability is on
beh.isWallJumpEnabled      // true when wall jumping ability is on
beh.isVariableJumpEnabled  // true when variable jump height is on

// Animation state
beh.animMode               // current animation mode string: "Idle", "Moving", "Jumping",
                           //   "Falling", "Wall sliding", or "Disabled"
```

---

### Full script example - enemy hit response

```js
// In a Script event triggered when the player takes a hit:
runtime.addEventListener("tick", () => {
  // (Better practice: use a dedicated event sheet trigger)
});

// Typical usage in a Script event:
function onPlayerHit(playerInst, hitDirection) {
  const beh = playerInst.behaviors.PhysicsPlatformer;

  // Light hit - player keeps some control
  if (hitStrength === "light") {
    beh.applyImpulse(hitDirection * -200, -80);
  }

  // Heavy hit - driven move override, brief input lock
  if (hitStrength === "heavy") {
    beh.drivenVelocity(hitDirection * -450, -250, 0.4);
  }
}
```

### Full script example - dynamic difficulty scaling

```js
function applyDifficultySettings(playerInst, difficulty) {
  const beh = playerInst.behaviors.PhysicsPlatformer;
  if (difficulty === "easy") {
    beh.setMaxSpeed(220);
    beh.setAcceleration(2000);
    beh.setJumpStrength(650);
    beh.setMaxJumps(2);
  } else if (difficulty === "hard") {
    beh.setMaxSpeed(180);
    beh.setAcceleration(1200);
    beh.setJumpStrength(560);
    beh.setMaxJumps(1);
  }
}
```

### Full script example - AI controller

```js
// Every tick: drive AI enemy using simulateControl
function tickEnemy(enemyInst, targetX) {
  const beh = enemyInst.behaviors.PhysicsPlatformer;
  const dx  = targetX - enemyInst.x;

  if (dx > 10)       beh.simulateControl("right");
  else if (dx < -10) beh.simulateControl("left");

  // Jump over walls - use exposed condition methods, not private fields
  if (beh.IsOnWall(2)) {  // 2 = Either side
    beh.simulateControl("jump");  // auto-releases next tick
  }
}
```

---

### Gotchas

- **`_phys` may be null on the very first tick.** All public methods guard against this internally. Calls before the first `_tick` completes are safe - they simply do nothing.
- **Direct velocity calls bypass `setIgnoreInput`.** Setting `IgnoreInput = true` blocks `simulateControl` input, but direct calls like `setVelocity`, `setVectorX`, `setVectorY`, `applyImpulse`, and `drivenVelocity` still apply. This is intentional: code-driven overrides should not be blocked by the input suppression flag.
- **`drivenVelocity` timer survives save/load.** The driven move timer is saved to JSON, so a driven move mid-flight resumes correctly after a load.
- **`simulateControl` accepts strings or indexes.** From script, pass a readable string like `"jump"` or `"Jump Release"` - spaces, underscores, and hyphens are ignored when matching. Numeric indexes (0–4) still work and are what the ACE combo dropdown passes internally.

---

## 20. Upgrading to 2.0

Existing projects keep working: no action, condition or expression was removed, and your property values carry over.

### Check these two things after updating

| New property | Default in existing projects | What to do |
|---|---|---|
| **Default controls** | On | Untick it on **enemies** and other characters the player should not steer, or they follow the arrow keys. Your own Simulate control events keep working next to it |
| **Set up Physics** | On | Untick it if you chose your own Friction, Elasticity or Prevent rotation for the character |

### What feels different

- The jump from the floor is lost once coyote time runs out. Before, a character with one jump could walk off a ledge and still jump in mid-air. Set **Max jumps** to 2 if you want that.
- **Set max jumps** changes the jumps left at once, not only after landing.
- Jumping up past the edge of a ledge, or next to a low wall, no longer cuts the jump short.
- **Set vector Y**, **Push** and **Dash** can now lift a character that stands on the floor. Before, most of the upward speed was lost, so lower the values if you had raised them to make up for it.
- **Vector Y** and **Speed** are 0 while standing still, like Platform. Before, they showed a small number.
- The character no longer slides down solid slopes, and walks up them at full speed. Tick **Slide on slopes** to get the old behavior back.
- The character stays on solid floors that move up or down. Before, it dropped off lowering floors and could not jump from them. Remove events that worked around this.
- The character no longer catches on the seams between tiles. If you cut the corners of its collision polygon for this, you can keep it that way.
- Platforms with both **Physics** and the built-in **Jump-thru** behavior are now one-way for the character. Before, they were solid from every side.

### Actions, conditions and expressions that were combined

The old ones are deprecated: they are hidden in the picker and still work in existing events.

| Deprecated | Use instead |
|---|---|
| Set contact grace duration | **Set advanced setting** |
| Set coyote time | **Set advanced setting** |
| Set debug mode | Debug mode property |
| Set jump buffer | **Set advanced setting** |
| Set jump release damping | **Set advanced setting** |
| Set on ceiling | **Set vector Y** with 0 to stop a jump |
| Set variable jump height | **Set ability** |
| Set vector | **Set vector X** and **Set vector Y** |
| Set wall coyote time | **Set advanced setting** |
| Set wall jump | **Set ability** |
| Set wall jump input lock | **Set advanced setting** |
| Set wall jump strength | **Set advanced setting** |
| Set wall slide | **Set ability** |
| Set wall slide speed | **Set advanced setting** |
| Compare speed | **Compare speed** |
| Compare vector X | **Compare speed** with Vector X |
| Compare vector Y | **Compare speed** with Vector Y |
| Compare animation mode | **Is moving**, **Is jumping**, **Is falling** or **Is wall sliding**, or the AnimMode expression |
| Is on ceiling | **On hit ceiling** |
| On double jumped | **On jump** with double jump |
| On jumped | **On jump** |
| On wall jumped | **On jump** with wall jump |
| `ContactGrace` | Set with **Set advanced setting** |
| `FloorNormalX` | `cos(FloorNormalAngle)` |
| `FloorNormalY` | `sin(FloorNormalAngle)` |
| `WallContactSide` | **Is by wall** |
| `WallCoyoteTimer` | **On moved off wall** |

### Renamed

The same action or condition with a more familiar name. Existing events show the new name.

| Before | Now |
|---|---|
| Apply impulse | Push |
| Set driven move | Dash |
| Is driven moving | Is dashing |
| Set freeze axis / Is axis frozen | Set frozen / Is frozen |
| Set ignore input | Set ignoring input |
| Is on wall | Is by wall |
| On facing changed | On turned around |
| On fallen off | On fell off ledge |
| On left wall contact | On moved off wall |

---

## 21. Upgrading from 1.6.x

Installing 1.7.0 over 1.6.x is safe for existing projects:

- **No ACEs were removed or renamed.** Existing events and scripts keep working.
- **Property values carry over.** Properties were reordered in the Properties Bar (Debug Mode first, Enabled last), but Construct stores values by property id, so every object keeps its settings. New properties take their defaults: **Wall Jump Input Lock** `0.15`, **Enabled** `On`.
- **Savegames from 1.6.x load.** Settings missing from an old save keep the object's property values.

### What may feel different

| Change | Why | Restore 1.6.x behavior |
|---|---|---|
| Wall slide and wall jump now work with box collision shapes | Box wall corners used to be read as floor + ceiling (§8, *Box corners*) | Not needed (bug fix) |
| Jumping while pressed against a wall now works | The false ceiling contact cancelled the jump | Not needed (bug fix) |
| Walls are detected while the sprite is mirrored or flipped, and with non-centered origins | Classification now measures from the bounding box | Not needed (bug fix) |
| `IsOnFloor` / `IsOnWall` stay true ~0.05s after contact ends; `OnFallenOff` fires ~3 frames later | Contact grace had no effect in 1.6.0–1.6.1 and works again | **Set contact grace** to `0` |
| Holding toward the wall right after a wall jump is ignored for 0.15s | New **Wall Jump Input Lock** | Set **Wall Jump Input Lock** to `0` |
| A wall jump's horizontal push briefly exceeds Max Speed, then eases off | It used to be cut to Max Speed on the next tick | Not needed (only wall jumps; all other speed is capped as before) |

### Workarounds you can remove

If your project compensated for the old detection problems, you can usually undo it:

- A **Slope Tolerance** raised or lowered to coax box walls into registering: return it to `0.35`.
- Collision polygons reshaped only to make walls detect (e.g. a narrow capsule instead of the sprite box): a plain box now works. Keep chamfered bottom corners if you have tiled floors (§2).
- Events that avoided mirroring the sprite, or moved the image origin to the center, so walls would register: both are now unnecessary.

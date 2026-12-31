# Physics Platformer: Complete Guide

**Physics Platformer** is a Construct 3 behavior for platform game characters that live in the Physics world. It gives you the run, jump and wall moves you know from the built-in Platform behavior, with the same property names and event sheet words, but the character is a real Physics object. It pushes crates, gets blocked by other characters, stands on swinging things and can be knocked around. You get a character that feels like Platform and works with Physics, without writing the events that would normally glue the two together.

---

## Table of Contents

1. [Scenarios Where This Addon Excels](#1-scenarios-where-this-addon-excels)
2. [Core Concepts](#2-core-concepts)
3. [Project Setup](#3-project-setup)
4. [Behavior Properties](#4-behavior-properties)
5. [Controls and Movement](#5-controls-and-movement)
6. [Jumping](#6-jumping)
7. [Wall Slide and Wall Jump](#7-wall-slide-and-wall-jump)
8. [Slopes, Lifts and Jump-thru Platforms](#8-slopes-lifts-and-jump-thru-platforms)
9. [Gravity and Falling](#9-gravity-and-falling)
10. [Push, Dash and Set Vector](#10-push-dash-and-set-vector)
11. [Pausing the Character](#11-pausing-the-character)
12. [Animations and Effects](#12-animations-and-effects)
13. [Actions Reference](#13-actions-reference)
14. [Conditions Reference](#14-conditions-reference)
15. [Expressions Reference](#15-expressions-reference)
16. [Triggers Reference](#16-triggers-reference)
17. [System Use Cases](#17-system-use-cases)
18. [Game Use Cases](#18-game-use-cases)
19. [C3 Debugger](#19-c3-debugger)
20. [Scripting](#20-scripting)
21. [Deep Dive: Contact Detection](#21-deep-dive-contact-detection)
22. [Deep Dive: Working with Other Behaviors](#22-deep-dive-working-with-other-behaviors)
23. [Deep Dive: Save and Load](#23-deep-dive-save-and-load)
24. [Tips and Common Mistakes](#24-tips-and-common-mistakes)
25. [Upgrading to 2.0](#25-upgrading-to-20)
26. [Upgrading from 1.6.x](#26-upgrading-from-16x)

---

## 1. Scenarios Where This Addon Excels

- **Physics puzzle platformers.** The player pushes crates onto switches, builds stairs from boxes and tips over seesaws. The character and the crates are in the same Physics world, so pushing needs no events.
- **Metroidvanias with unlockable moves.** Double jump, wall slide and wall jump are each one tick box. A pickup turns one on with a single **Set ability** action.
- **Brawlers and party games.** Every fighter is a solid Physics object that blocks and shoves the others. **Dash** handles knockback and takes the controls away for exactly as long as you say.
- **Mobile platformers.** Untick **Default controls**, then run **Simulate control** while a touch button is held. Short taps and long presses give short and high jumps on their own.
- **Enemies that move like the player.** Enemies use the same behavior and the same **Simulate control** action. With the Platformer Navigation Graph addon they even find their own way to the player.
- **Precision platformers.** Coyote time, jump buffer, variable jump height and wall coyote time are built in, and all of them can be tuned while the game runs.
- **Turning a Platform project into a Physics one.** Names, order and default feel match the built-in behavior, so most events read the same after the switch.

---

## 2. Core Concepts

### The problem this addon solves

The built-in Platform behavior and the built-in Physics behavior do not work together. Platform moves an object by its own rules and ignores Physics. If you want a Platform character to push a crate, you have to check for the overlap, work out the direction, apply an impulse to the crate, and then fix the cases where the two disagree about who is where. Moving floors, knockback and stacked boxes each need their own workaround.

Physics Platformer moves the character by setting its Physics speed. Physics then does the colliding, pushing and blocking. You keep the events you would write for Platform, and the workarounds disappear:

```
// Built-in Platform: events to push one crate
Event: Player: Is overlapping Crate at offset (4, 0)
  Condition: Keyboard: Right arrow is down
  Action: Crate: Apply impulse -> 5, 0
  // ...and the same again for left, for stacks, and for crates against a wall

// Physics Platformer: nothing to write
```

### Key design decisions

**The object needs two behaviors.** Physics Platformer decides how the character should move and the built-in **Physics** behavior moves it. Without Physics, Physics Platformer turns itself off and writes a warning to the browser console.

**It sets the speed on every tick.** While the behavior is on, it owns the character's speed. A force you apply with a Physics action still counts, but horizontal speed above **Max speed** is cut on the next tick. Use **Dash** when something should be faster than that.

**It adds its own gravity.** The **Gravity** property is added to the Physics world gravity. The character can fall fast and feel snappy while crates fall at a normal pace.

**It works out floors and walls from contact points.** Physics reports where objects touch, but not the direction of the surface. The behavior compares each contact point with the character's bounding box to tell floor, wall and ceiling apart. This is why the collision shape matters. [Section 21](#21-deep-dive-contact-detection) has the details.

**It does not draw anything.** Your events choose animations and mirror the sprite. The `AnimMode` expression and the **On turned around** trigger make that two short events.

### Key concepts at a glance

| Concept | What it means |
|---|---|
| **Control** | One input for one tick: left, right, jump, jump release or stop. Arrow keys, touch buttons and enemy events all end up as controls. |
| **Vector X, vector Y** | The horizontal and vertical speed in pixels per second. Negative X is left, negative Y is up. |
| **Coyote time** | A short time after walking off a ledge in which a jump still counts as a jump from the floor. |
| **Jump buffer** | A short time before landing in which a jump press is remembered and used on landing. |
| **Contact grace** | A very short time in which a lost contact is ignored, so tiny gaps in Physics contacts do not cause false landings. |
| **Dash** | A move at a speed you choose, for a time you choose, with the controls ignored. Used for dashes and for knockback. |

---

## 3. Project Setup

### How to read the examples

Event sheet examples in this guide look like this. The name before the colon is the object, and values follow the arrow:

```
Event: Player: On collision with Spring
  Condition: Player: Is falling
  Action: Player: Set vector Y -> -900
  // comments explain why
```

`NOT` before a condition means it is inverted. In the event sheet editor, the behavior's actions and conditions are listed under your object, below **Physics Platformer**.

### Step 1: Install the addon

1. In Construct 3, open **Menu > View > Addon manager**.
2. Choose **Install new addon** and pick the `.c3addon` file.
3. Restart Construct when it asks you to.

### Step 2: Add the behaviors

| Object | Behaviors | Settings |
|---|---|---|
| Player sprite | **Physics** and **Physics Platformer** | Leave the defaults |
| Ground and walls | **Physics** | Tick **Immovable** |
| Crates | **Physics** | Leave the defaults |

A box that fits the sprite is the best collision shape for the player. You can use the default collision polygon.

### Step 3: Preview

Place the player above some ground and press **Preview**. The left and right arrow keys move, and the up arrow jumps. No events are needed:

```
// Nothing here. Default controls and Set up Physics do the work.
```

**Set up Physics** is ticked by default. When the layout starts it sets three things on the player's Physics behavior: **Prevent rotation** on, **Friction** 0 and **Elasticity** 0. A character needs these to stay upright, slide past walls and land without bouncing. Untick it if you want to choose these values yourself.

### Step 4: Mirror the sprite and play animations

Name your animations `Idle`, `Moving`, `Jumping` and `Falling`, then add:

```
Event: System: Every tick
  Action: Player: Set animation -> Player.PhysicsPlatformer.AnimMode
  // AnimMode is a text that says what the character is doing

Event: Player: On turned around
  Condition: Player: Is facing right
    Action: Player: Set mirrored -> Not mirrored
  Condition: System: Else
    Action: Player: Set mirrored -> Mirrored
```

This is a complete first character.

### Step 5: Use your own keys (optional)

Untick **Default controls** and use **Simulate control** for as long as a key is held:

```
Event: Keyboard: A is down
  Action: Player: Simulate control -> "Left"

Event: Keyboard: D is down
  Action: Player: Simulate control -> "Right"

Event: Keyboard: Space is down
  Action: Player: Simulate control -> "Jump"
  // use "is down", not "on pressed": holding the key gives the higher jump
```

### Example projects

| File in `examples` | What it shows |
|---|---|
| `Physics Platformer Examples.c3p` | 13 small layouts for the basics: moving, double jump, walls, crates, dash, ice, own controls, enemies, animations, jump-thru, slopes and moving floors |
| `Physics Platformer More Examples.c3p` | 13 small layouts with game ideas: sprint, glide, fans, ladder, freeze, jump settings, fall damage, triggers, cutscene, respawn, character switch, touch buttons and stomping |
| `Physics Platformer Navigation Graph Example.c3p` | Enemies that find their own way. It also needs the Platformer Navigation Graph addon |

---

## 4. Behavior Properties

| Property | Type | Default | Description |
|---|---|---|---|
| **Max speed** | Number | `330` | The fastest running speed, in pixels per second. |
| **Acceleration** | Number | `1500` | How quickly the character speeds up, in pixels per second per second. |
| **Deceleration** | Number | `1500` | How quickly the character stops when no direction is held. Use a low value for slippery ice. |
| **Jump strength** | Number | `650` | How fast the character leaves the floor when jumping. Higher jumps higher. |
| **Gravity** | Number | `1000` | The character's own gravity. It is added to the Physics world gravity, which is 500 unless you change it. |
| **Max fall speed** | Number | `1000` | The fastest falling speed, in pixels per second. |
| **Max jumps** | Whole number | `1` | Jumps allowed before landing. 2 is a double jump, 3 a triple jump. |
| **Default controls** | Check box | On | Move with the left and right arrow keys and jump with the up arrow. Untick it for enemies, touch or your own keys. Always off for characters moved by Platformer Navigation Graph. |
| **Enabled** | Check box | On | Whether the behavior is on when the layout starts. |
| **Variable jump height** | Check box | On | Hold jump for a high jump, tap it for a short one. |
| **Short jump (%)** | Number | `50` | Upward speed that is kept when jump is let go early. Lower makes a tap jump shorter. |
| **Coyote time** | Number | `0.1` | Seconds after walking off a ledge in which the character can still jump. 0 turns it off. |
| **Jump buffer** | Number | `0.1` | Seconds before landing in which a jump press is remembered. 0 turns it off. |
| **Wall slide** | Check box | Off | Slide slowly down a wall while pressing towards it. |
| **Wall slide speed** | Number | `80` | The fastest speed while sliding down a wall. |
| **Wall jump** | Check box | Off | Allow jumping off walls. |
| **Wall jump push** | Number | `450` | How fast a wall jump pushes away from the wall. The height comes from Jump strength. |
| **Wall jump lock** | Number | `0.15` | Seconds after a wall jump in which the control towards that wall is ignored. |
| **Wall coyote time** | Number | `0` | Seconds after leaving a wall in which a wall jump still works. 0 turns it off. |
| **Set up Physics** | Check box | On | Sets Prevent rotation on, Friction 0 and Elasticity 0 when the layout starts. |
| **Slide on slopes** | Check box | Off | Slide down solid slopes and walk up them more slowly. Off stands still, like Platform. |
| **Slope tolerance** | Number | `0.35` | How steep the ground can be and still count as floor, from 0 to 1. |
| **Debug mode** | Check box | Off | Write what the behavior is doing to the browser console on every tick. |

The defaults apply to objects you add from version 2.0 on. Objects in existing projects keep the values they have.

---

## 5. Controls and Movement

### How running works

While a direction is held, the horizontal speed grows by **Acceleration** until it reaches **Max speed**. When nothing is held, it drops by **Deceleration** until the character stands still. With the defaults, reaching full speed takes `330 / 1500 = 0.22` seconds.

This gives you three dials for the feel of a character:

| You want | Change |
|---|---|
| A heavy character that needs time to get going | Lower **Acceleration** |
| A character that slides to a stop | Lower **Deceleration** |
| Instant, arcade-like movement | Raise both to `6000` or more |

```
Event: Player: On collision with SneakersPickup
  Action: Player: Set max speed -> 480
  Action: Player: Set acceleration -> 2400
  // raise both, or the extra speed takes longer to reach
  Action: SneakersPickup: Destroy
```

### Default controls

**Default controls** uses the arrow keys on every character that has it ticked. That is right for one player and wrong for enemies, who would all follow the arrow keys. Untick it for them. You can switch it during the game:

```
Event: Player: On collision with ControlPanel
  Action: Player: Set default controls -> disabled
  Action: Robot: Set default controls -> enabled
  // the arrow keys now steer the robot
```

### Simulate control

**Simulate control** presses a control for one tick. Run it on every tick for as long as the button is held. It works for touch, gamepads, custom keys and enemies:

```
Event: Gamepad: Gamepad 0 button D-pad right is down
  Action: Player: Simulate control -> "Right"

Event: Gamepad: Gamepad 0 button A is down
  Action: Player: Simulate control -> "Jump"
```

- **Jump is released for you.** When the action stops running, the behavior treats the jump button as let go. You only need **Jump release** if you want to cut a jump short yourself.
- **Holding jump does not repeat the jump.** The control has to be let go and pressed again.
- **Left and right cancel out** when both are pressed in the same tick.
- **Stop** ends all movement in that tick and ignores the other controls.

### Facing direction

The character faces the way it was last told to walk. A knockback or a Physics push does not turn it around, so an enemy that is hit from the front keeps looking at the player.

```
Event: Keyboard: On X pressed
  Action: Player: Spawn Bullet at image point 1
  Action: Bullet: Set angle -> (Player.PhysicsPlatformer.FacingDirection = 1 ? 0 : 180)
  // FacingDirection is 1 for right and -1 for left
```

Mirroring the sprite is safe. Walls are still found on the correct side.

---

## 6. Jumping

### Basic and variable jumps

A jump sets the upward speed to **Jump strength**. With **Variable jump height** ticked, letting go of jump while still rising keeps only part of that speed. **Short jump (%)** says how much: `50` halves it, `0` ends the rise at once and `100` makes no difference.

```
Event: Player: On collision with HeavyArmour
  Action: Player: Set jump strength -> 520
  Action: Player: Set advanced setting -> "short jump (%)", 75
  // a heavy character jumps lower and has less control over the height
```

### Double and triple jumps

**Max jumps** counts the jump from the floor, so `2` is a double jump. The easiest way to unlock one is **Set ability**:

```
Event: Player: On collision with WingsPickup
  Action: Player: Set ability -> "double jump", enabled
  Action: WingsPickup: Destroy

Event: Player: On jump -> "double jump"
  Action: Player: Spawn AirPuff at image point 0
```

- The new jump can be used right away, even in the air.
- Turning **double jump** on keeps a higher limit, such as a triple jump. Turning it off goes back to 1.
- **On jump** with **double jump** also triggers for the third and any later jump.

### Reset jumps

**Reset jumps** gives all jumps back without landing. Use it for bounce pads, enemies you can jump off and mid-air pickups:

```
Event: Player: On collision with AirCrystal
  Action: Player: Reset jumps
  Action: AirCrystal: Destroy
  // the player can jump again in mid-air, including the first jump
```

### Coyote time and jump buffer

Both make the game forgive small timing mistakes:

- **Coyote time**: the player walks off a ledge and presses jump slightly too late. The jump still works.
- **Jump buffer**: the player presses jump slightly before landing. The jump happens on landing.

```
Event: System: On start of layout
  Condition: System: Difficulty = "Easy"
  Action: Player: Set advanced setting -> "coyote time (seconds)", 0.2
  Action: Player: Set advanced setting -> "jump buffer (seconds)", 0.2
```

When coyote time runs out, the jump that belonged to the floor is gone. A character with **Max jumps** 1 can't jump any more, and one with 2 has one jump left.

**Can jump** is true on the floor, during coyote time and while jumps are left. It does not look at walls, so it can be false while a wall jump would work.

### Jump and landing triggers

```
Event: Player: On jump -> "any"
  Action: Audio: Play JumpSound

Event: Player: On landed
  Action: Player: Spawn Dust at image point "Feet"

Event: Player: On fell off ledge
  Action: Player: Set animation -> "Stumble"
  // triggers only when walking off, not when jumping off
```

> **AirTime inside On landed is already 0.** To know how long the character was in the air, store the value while it is in the air. See [System Use Cases](#17-system-use-cases), "Judge a landing".
>
> **Don't set the vertical speed inside On jump, On landed or On hit ceiling.** The behavior is still working out the speed for this tick and replaces your value. To bounce a landing character, use a collision event as in the spring example.

---

## 7. Wall Slide and Wall Jump

### Wall slide

With **Wall slide** on, the character slides down at **Wall slide speed** while it is falling next to a wall and the control towards that wall is held. Letting go of the control ends the slide.

```
Event: Player: On collision with ClimbingGloves
  Action: Player: Set ability -> "wall slide", enabled
  Action: Player: Set ability -> "wall jump", enabled
  Action: ClimbingGloves: Destroy

Event: Player: Is wall sliding
  Condition: System: Every 0.1 seconds
  Action: Player: Spawn WallDust at image point "Hand"
```

### Wall jump

With **Wall jump** on, pressing jump next to a wall in the air pushes the character away from it. **Wall jump push** is the sideways speed and **Jump strength** the upward speed. A wall jump doesn't use up any of the normal jumps, and it doesn't need **Wall slide**.

For a moment after the jump, the control back towards that wall is ignored. This is the **Wall jump lock**. It carries the character away from the wall even if the player still holds the key:

| Lock | Push | How it feels |
|---|---|---|
| `0` | `250` | The player can climb a single wall by steering straight back |
| `0.15` | `450` | The default: a clear push away, then full control |
| `0.25` | `550` | Wide, forgiving jumps between walls that are far apart |

```
Event: Player: On collision with ClawsPickup
  Action: Player: Set advanced setting -> "wall jump lock (seconds)", 0
  Action: Player: Set advanced setting -> "wall jump push", 250
  // the player can now climb one wall
```

### Wall coyote time

**Wall coyote time** does for walls what coyote time does for ledges: a wall jump still works for a moment after leaving the wall. It is off by default and needs **Wall jump** to be on. A value around `0.1` helps players who press away from the wall just before they jump.

```
Event: Player: On moved off wall
  // triggers when the character stops touching a wall in the air without a wall jump
  Action: Player: Set animation -> "Falling"
```

### Things to know

- Use a collision shape with straight sides. A circle almost never touches a wall in a way that counts as a wall.
- **Is by wall** is also true on the floor. Add **Is on floor** or its inverse to tell the two apart.
- Contacts end a few frames late because of contact grace. **Is by wall** stays true for about 0.05 seconds after the character leaves.

---

## 8. Slopes, Lifts and Jump-thru Platforms

### Slopes

The character stands still on slopes and walks up and down them at full speed, up to about 60 degrees. No events are needed. For slippery hills, turn sliding on:

```
Event: Player: Is overlapping SnowZone
  Action: Player: Set ability -> "slide on slopes", enabled
Event: System: Else
  Action: Player: Set ability -> "slide on slopes", disabled
```

Friction has to be 0 for this, which **Set up Physics** takes care of. Jump-thru slopes never slide.

### Lifts and moving floors

The character stays on floors that move up and down, whether they are moved by Sine, a Tween, MoveTo or events. Tick **Immovable** on the floor's Physics behavior.

```
Event: Lever: On collision with Player
  Action: Lift: Tween "position" -> Lift.X, 200 in 2 seconds, "In-Out Sine"
  // the player rides along, no events for the player
```

Solid floors that move **sideways** do not carry the character. Use a jump-thru platform for those. Turning or resizing a floor doesn't move the character along either.

### Jump-thru platforms

Give a platform the built-in **Jump-thru** behavior. The character jumps up through it and lands on top. It doesn't need Physics, and it carries the character in every direction, also sideways.

```
Event: Keyboard: On Down arrow pressed
  Action: Player: Fall through
  // drops down through a jump-thru platform, does nothing on solid ground
```

- Crates and other Physics objects fall through a platform that only has Jump-thru. Add **Physics** with **Immovable** ticked if it should hold crates. The character still passes through from below.
- Turn a platform on and off with the Jump-thru action **Set enabled**.
- Don't use Solid and Jump-thru on the same object.

### Tiled floors and walls

The character walks and slides over the seams between tiles that line up. A tile that sticks out by 1 pixel or more still stops it. If your level has such tiles, cut a few pixels off the two bottom corners of the character's collision polygon.

---

## 9. Gravity and Falling

### Two kinds of gravity

The character falls with the **Physics world gravity** plus its own **Gravity**. World gravity `10` in the Physics behavior equals 500 pixels per second per second, so with the defaults the character falls at 1500 while crates fall at 500.

| Setup | Gravity | World gravity | Result |
|---|---|---|---|
| Default | `1000` | `10` | Snappy character, normal crates |
| Everything falls the same | `0` | `10` | The character feels as floaty as the crates |
| Only the character falls | `1500` | `0` | Crates float, for space levels |

```
Event: System: On start of layout
  Condition: System: LayoutName = "Space station"
  Action: Player: Set world gravity -> 0
  Action: Player: Set gravity -> 1500
  // Set world gravity is a Physics action and changes the whole layout
```

**Gravity** may be negative. `-200` leaves 300 in total, which feels like the moon. If the total goes below 0 the character floats up, but it can't walk or jump on the ceiling: only surfaces below it count as floor.

### Max fall speed

**Max fall speed** limits how fast the character falls. Lower it for a glider or a parachute:

```
Event: Player: Is falling
  Condition: Keyboard: Up arrow is down
  Action: Player: Set max fall speed -> 70
Event: System: Else
  Action: Player: Set max fall speed -> 1000
```

It does not limit upward speed, so launch pads work as usual while it is low.

### Ceilings

When the character bumps its head, the rise ends and **On hit ceiling** triggers. This makes breakable blocks simple:

```
Event: Player: On hit ceiling
  Condition: Player: Is overlapping Brick at offset (0, -6)
  Action: Brick: Destroy
```

---

## 10. Push, Dash and Set Vector

There are three ways to move the character from events. Pick by what should happen to the controls and the speed limit:

| | **Push** | **Dash** | **Set vector X / Y** |
|---|---|---|---|
| Effect on speed | Adds to it | Replaces it | Replaces one direction |
| Controls | Keep working | Ignored while it lasts | Keep working |
| Faster than Max speed sideways | No | Yes | For one tick only |
| Use for | Fans, light hits, recoil | Dashes, knockback, launch pads | Springs, bounces, ladders, rails |

### Push

```
Event: Player: Is overlapping Wind
  Condition: Player: Compare speed -> "Vector Y", greater than, -300
  Action: Player: Push -> 0, -3500 * dt
  // lifts the player a little on every tick, but not faster than 300
```

Multiply by `dt` when you push on every tick. For a single hit, leave it out.

### Dash

```
Event: Keyboard: On X pressed
  Condition: NOT Player: Is dashing
  Action: Player: Dash -> 800 * Player.PhysicsPlatformer.FacingDirection, 0, 0.2
```

- The horizontal speed stays the same for the whole dash. When it ends, the speed drops to **Max speed**.
- Gravity still works, so a dash in the air sinks a little. Freeze vertical movement during the dash for a perfectly flat one. See [System Use Cases](#17-system-use-cases), "A flat air dash".
- Jump presses during a dash are ignored.

### Set vector X and Set vector Y

**Set vector Y** is the usual way to bounce a character:

```
Event: Player: On collision with Spring
  Action: Player: Set vector Y -> -900
  Action: Player: Reset jumps
```

**Set vector X** acts for one tick. After that, acceleration, deceleration and **Max speed** take over again, so a value above **Max speed** is lost at once. Run it on every tick to hold a speed, or use **Dash**.

Don't run **Set vector Y** on every tick while the player is allowed to jump. It replaces the jump speed.

---

## 11. Pausing the Character

Four actions hold a character back, and each one stops something different:

| Action | Controls | Gravity | Pushes from Physics | Use for |
|---|---|---|---|---|
| **Set ignoring input** | Off | On | On | Cutscenes, dialogue |
| **Set frozen** | On | Off when vertical is frozen | No lasting effect in the frozen direction | Freeze traps, hanging on a ladder |
| **Set enabled** | Off | Only the world gravity | On | Defeat, ragdolls, waiting enemies |
| **Stop** | On | On | On | Ending the current movement once |

### Set ignoring input

```
Event: Player: On collision with StoryZone
  Action: Player: Set ignoring input -> true
  Action: Player: Stop
  // without Stop the player takes a moment to slow down
```

It blocks the arrow keys and **Simulate control**. **Push**, **Dash** and **Set vector** still work, so a cutscene can move the character.

### Set frozen

```
Event: Player: On collision with IceTrap
  Action: Player: Set frozen -> "All", true
  Action: System: Wait -> 2 seconds
  Action: Player: Set frozen -> "All", false
```

The speed in a frozen direction is set back to 0 on every tick. A vertically frozen character hangs in the air without sinking. One exception is useful: **Set vector X** or **Set vector Y** on every tick still moves a frozen character, at exactly that speed. This is how the rail grinding example works.

### Set enabled

Turning the behavior off leaves a plain Physics object. It keeps the speed it had, and because friction is 0 it can slide on for a long time. Add **Stop** unless you want that:

```
Event: Player: On collision with Spikes
  Action: Player: Set enabled -> false
  Action: Player: Stop
```

While it is off, `AnimMode` returns `"Disabled"` and the floor and wall conditions are false.

---

## 12. Animations and Effects

### One event for all animations

`AnimMode` returns one of six texts. Name your animations the same and one action picks the right one:

| Text | When |
|---|---|
| `Idle` | Standing on the floor |
| `Moving` | Walking or running on the floor |
| `Jumping` | Moving up in the air |
| `Falling` | Moving down in the air |
| `Wall sliding` | Sliding down a wall |
| `Disabled` | The behavior is off |

```
Event: System: Every tick
  Condition: NOT Player: Is animation "Hurt" playing
  Action: Player: Set animation -> Player.PhysicsPlatformer.AnimMode
  // the extra condition lets your own animations finish
```

### Match the running animation to the speed

```
Event: Player: Is on floor
  Condition: Player: Is moving
  Action: Player: Set animation speed -> 15 * Player.PhysicsPlatformer.Speed / Player.PhysicsPlatformer.MaxSpeed
```

### Leaning on slopes

`FloorNormalAngle` is the angle that points straight out of the floor. It is 270 on flat ground, smaller when the ground rises to the right and larger when it rises to the left. Add 90 to get the angle of the ground itself.

Tilt a separate art sprite, not the character. Turning the character also turns its collision shape.

```
Event: System: Every tick
  Action: PlayerArt: Set position to Player

Event: Player: Is on floor
  Action: PlayerArt: Rotate 5 degrees toward angle Player.PhysicsPlatformer.FloorNormalAngle + 90
Event: System: Else
  Action: PlayerArt: Rotate 5 degrees toward angle 0
  // turning a little per tick looks smoother than setting the angle at once
```

In the air it keeps the value of the last floor. If you give the character's Physics **Friction**, the angle on solid slopes is only a rough guess.

To make the character faster downhill and slower uphill:

```
Event: Player: Is on floor
  Action: Player: Set max speed -> 330 * (1 + 0.5 * cos(Player.PhysicsPlatformer.FloorNormalAngle) * Player.PhysicsPlatformer.FacingDirection)
  // the cosine is 0 on flat ground, so nothing changes there
```

---

## 13. Actions Reference

### Movement

| Action | Description |
|---|---|
| **Simulate control** | Presses Left, Right, Jump, Jump release or Stop for one tick. Run it on every tick while a button is held, for touch, gamepad, custom keys or enemies. |
| **Set default controls** | Turns the built-in arrow key controls on or off. |
| **Push** | Adds to the current speed while the player keeps control. For a push faster than Max speed, use Dash. |
| **Dash** | Moves at a set speed for a short time and ignores the controls. Use it for dashes, knockback and launch pads. |
| **Set vector X** | Sets the horizontal speed. Positive moves right, negative moves left. |
| **Set vector Y** | Sets the vertical speed. Use a negative value to bounce or launch the character upwards. |
| **Stop** | Ends all movement at once. The player can move again on the next tick. |
| **Set frozen** | Holds the character still horizontally, vertically or both. A vertically frozen character doesn't fall. |
| **Set ignoring input** | Ignores all controls, for example during a cutscene. The character still falls and can be pushed. |
| **Set enabled** | Turns the whole behavior on or off. While off, the character is a plain Physics object. |

### Jumping

| Action | Description |
|---|---|
| **Set max jumps** | Sets how many jumps are allowed before landing. 2 is a double jump, 3 a triple jump. A new jump can be used right away. |
| **Reset jumps** | Gives all jumps back without landing, for example after a bounce pad. |
| **Fall through** | Drops down through the jump-thru platform the character is standing on. Does nothing on solid ground. |

### Floor and walls

| Action | Description |
|---|---|
| **Set on floor** | Treats the character as on or off the floor for a moment. It gives the jumps back too. Run it on every tick to keep it, for example so the player can jump off a ladder or a rope. |

### Settings

| Action | Description |
|---|---|
| **Set ability** | Turns double jump, wall slide, wall jump, variable jump height or slide on slopes on or off. |
| **Set max speed** | Sets the fastest running speed. |
| **Set acceleration** | Sets how quickly the character speeds up. |
| **Set deceleration** | Sets how quickly the character stops. Use a low value for slippery ice. |
| **Set jump strength** | Sets how fast the character leaves the floor when jumping. Higher jumps higher. |
| **Set gravity** | Sets the character's own gravity, which is added to the Physics world gravity. |
| **Set max fall speed** | Sets the fastest falling speed. Use a low value to glide. |
| **Set advanced setting** | Changes one fine-tuning value: coyote time, jump buffer, short jump (%), wall slide speed, wall jump push, wall jump lock, wall coyote time or contact grace. |

```
Event: Player: On collision with Spring
  Action: Player: Set vector Y -> -900
  Action: Player: Reset jumps
```

---

## 14. Conditions Reference

All of these can be inverted.

| Condition | Description |
|---|---|
| **Is moving** | True when the character is moving in any direction, also while falling. |
| **Is facing right** | True when facing right. Invert it to check for facing left. |
| **Is dashing** | True while a Dash action is still moving the character. |
| **Is enabled** | True when the behavior is on. |
| **Is ignoring input** | True while Set ignoring input is on. |
| **Is frozen** | True when horizontal or vertical movement was frozen with Set frozen. |
| **Compare speed** | Compares the overall speed, Vector X or Vector Y with a value. |
| **Can jump** | True on the floor, during coyote time and while jumps are left. Wall jumps are not included. |
| **Is jumping** | True while moving upwards in the air. |
| **Is falling** | True while moving downwards in the air. |
| **Is on floor** | True when standing on something. |
| **Is by wall** | True when touching a wall on the left, on the right or on either side. |
| **Is wall sliding** | True while sliding down a wall. |
| **Is ability enabled** | True when the chosen ability is on: coyote time, wall coyote time, wall slide, wall jump, variable jump height, double jump or slide on slopes. |

```
Event: Player: Compare speed -> "Speed", greater than, 400
  Action: SpeedLines: Set visible -> Visible
Event: System: Else
  Action: SpeedLines: Set visible -> Invisible
```

---

## 15. Expressions Reference

Write expressions with the object and behavior name in front, for example `Player.PhysicsPlatformer.Speed`.

| Expression | Returns | Description |
|---|---|---|
| `AnimMode` | Text | What the character is doing: "Idle", "Moving", "Jumping", "Falling", "Wall sliding" or "Disabled". |
| `FacingDirection` | Number | 1 when facing right, -1 when facing left. |
| `MovingAngle` | Number | The angle the character is moving at, in degrees. 0 is right, 90 is down. |
| `Speed` | Number | The current overall speed, in pixels per second. |
| `VectorX` | Number | The current horizontal speed. Negative is left. |
| `VectorY` | Number | The current vertical speed. Negative is up, 0 while standing. |
| `AirTime` | Number | Seconds since the character left the floor. 0 on the floor. |
| `JumpsRemaining` | Number | How many jumps are left before landing. |
| `FloorNormalAngle` | Number | The angle pointing straight out of the floor, in degrees. 270 is flat ground. Add 90 to tilt a sprite to match a slope. |
| `MaxSpeed` | Number | The current Max speed setting. |
| `Acceleration` | Number | The current Acceleration setting. |
| `Deceleration` | Number | The current Deceleration setting. |
| `JumpStrength` | Number | The current Jump strength setting. |
| `Gravity` | Number | The current Gravity setting, without the Physics world gravity. |
| `MaxFallSpeed` | Number | The current Max fall speed setting. |

```
Event: System: Every tick
  Action: Info: Set text -> "Speed: " & round(Player.PhysicsPlatformer.Speed) & "  Jumps: " & Player.PhysicsPlatformer.JumpsRemaining
```

---

## 16. Triggers Reference

| Trigger | Description |
|---|---|
| **On jump** | The character jumps. Choose any jump, from floor, double jump or wall jump. A coyote time jump counts as from floor. |
| **On landed** | The character lands on the floor. The falling speed is already 0 here. |
| **On fell off ledge** | The character leaves the floor without jumping. Being launched by an event counts too. |
| **On hit ceiling** | The character bumps its head. |
| **On moved off wall** | The character stops touching a wall in the air without a wall jump. |
| **On turned around** | The controls make the character face the other way. |

```
Event: Player: On jump -> "wall jump"
  Action: Player: Spawn Sparks at image point "Hand"
```

---

## 17. System Use Cases

Small recipes that each show one part of the addon. Whole game setups are in [section 18](#18-game-use-cases).

### Controls

How input reaches the character.

**Gamepad stick**

**Scenario:** The player walks with the left stick and has to push it past a dead zone first.

```
Event: Gamepad: Gamepad 0 axis "Left analog X" > 25
  Action: Player: Simulate control -> "Right"

Event: Gamepad: Gamepad 0 axis "Left analog X" < -25
  Action: Player: Simulate control -> "Left"
```

Simulate control has no half speeds. For slow walking with a slightly tilted stick, also set **Set max speed** to `330 * abs(Gamepad.Axis(0, 0)) / 100`.

**Sprint button**

**Scenario:** Holding Shift makes the player run.

```
Event: Keyboard: Shift is down
  Action: Player: Set max speed -> 500
Event: System: Else
  Action: Player: Set max speed -> 330
```

**Reversed controls**

**Scenario:** A curse swaps left and right for five seconds. Default controls can't be swapped, so the event uses its own keys for a moment.

```
Event: Player: On collision with CurseCloud
  Action: Player: Set default controls -> disabled
  Action: Player: Start timer "curse" for 5 seconds (Once)

Event: Player: Is timer "curse" running
  Condition: Keyboard: Left arrow is down
    Action: Player: Simulate control -> "Right"
  Condition: Keyboard: Right arrow is down
    Action: Player: Simulate control -> "Left"
  Condition: Keyboard: Up arrow is down
    Action: Player: Simulate control -> "Jump"

Event: Player: On timer "curse"
  Action: Player: Set default controls -> enabled
```

### Jumps

How jumps are counted, tuned and given back.

**Bounce on a trampoline**

**Scenario:** A trampoline throws the player up, higher when they fell faster.

```
Variable: FallSpeed = 0

Event: Player: Is falling
  Action: System: Set FallSpeed -> Player.PhysicsPlatformer.VectorY

Event: Player: On collision with Trampoline
  Action: Player: Set vector Y -> -clamp(FallSpeed * 1.1, 500, 1200)
  Action: Player: Reset jumps
```

The falling speed is stored first because it is gone once the player has touched something.

**Triple jump for ten seconds**

**Scenario:** A potion gives two extra jumps for a short time.

```
Event: Player: On collision with Potion
  Action: Player: Set max jumps -> 3
  Action: Player: Start timer "potion" for 10 seconds (Once)
  Action: Potion: Destroy

Event: Player: On timer "potion"
  Action: Player: Set max jumps -> 1
```

**Show the jumps that are left**

**Scenario:** Two wing icons light up while extra jumps are available.

```
Event: System: For each WingIcon
  Condition: WingIcon: Number <= Player.PhysicsPlatformer.JumpsRemaining
    Action: WingIcon: Set opacity -> 100
  Condition: System: Else
    Action: WingIcon: Set opacity -> 25
```

### Walls

Sliding, jumping off and reacting to walls.

**A stamina bar for wall slides**

**Scenario:** The player can hold on to walls for two seconds in total before landing.

```
Variable: Stamina = 2

Event: Player: Is wall sliding
  Action: System: Subtract dt from Stamina

Event: System: Stamina <= 0
  Condition: Player: Is ability enabled -> "wall slide"
  Action: Player: Set ability -> "wall slide", disabled

Event: Player: On landed
  Action: System: Set Stamina -> 2
  Action: Player: Set ability -> "wall slide", enabled
```

**Icy walls**

**Scenario:** The player slides faster on ice walls. The level has an invisible zone in front of each one.

```
Event: Player: Is overlapping IceWallZone
  Action: Player: Set advanced setting -> "wall slide speed", 350
Event: System: Else
  Action: Player: Set advanced setting -> "wall slide speed", 80
```

### Floors

Landing, leaving the floor and standing on things.

**Judge a landing**

**Scenario:** A short hop gives a little dust, a long fall shakes the screen.

```
Variable: SecondsInAir = 0

Event: NOT Player: Is on floor
  Action: System: Set SecondsInAir -> Player.PhysicsPlatformer.AirTime

Event: Player: On landed
  Condition: System: SecondsInAir > 0.8
    Action: Camera: Shake 8 pixels for 0.3 seconds
  Condition: System: Else
    Action: Player: Spawn Dust at image point "Feet"
```

`AirTime` is 0 again when **On landed** triggers. That is why the value is stored while the player is in the air.

**Crumbling floor**

**Scenario:** A block breaks half a second after the player steps on it.

```
Event: Player: Is on floor
  Condition: Player: Is overlapping CrumbleBlock at offset (0, 6)
  Condition: NOT CrumbleBlock: Is timer "break" running
  Action: CrumbleBlock: Start timer "break" for 0.5 seconds (Once)

Event: CrumbleBlock: On timer "break"
  Action: CrumbleBlock: Destroy
```

Physics keeps a gap of about a pixel between objects. Always check for floors with an offset, not with **Is overlapping** alone.

**Jump off a swinging rope**

**Scenario:** The player hangs on a rope and can jump off it as if standing on the floor.

```
Event: Player: On collision with Rope
  Action: Player: Set Holding -> true
  Action: Player: Set frozen -> "Vertical", true

Event: Player: Holding = true
  Action: Player: Set on floor -> true
  // every tick, so the jump is always ready

Event: Player: On jump -> "any"
  Condition: Player: Holding = true
  Action: Player: Set Holding -> false
  Action: Player: Set frozen -> "Vertical", false
```

Unfreezing inside **On jump** is early enough: the jump keeps its full height.

### Forces

Push, Dash and Set vector.

**A flat air dash**

**Scenario:** The dash should not sink while it lasts, and works once per jump.

```
Event: Keyboard: On X pressed
  Condition: Player: DashReady = true
  Action: Player: Set DashReady -> false
  Action: Player: Set frozen -> "Vertical", true
  Action: Player: Dash -> 800 * Player.PhysicsPlatformer.FacingDirection, 0, 0.2
  Action: System: Wait -> 0.2 seconds
  Action: Player: Set frozen -> "Vertical", false

Event: Player: On landed
  Action: Player: Set DashReady -> true
```

**Conveyor belt**

**Scenario:** A belt moves the player to the right, also when no key is held.

```
Event: Player: Is on floor
  Condition: Player: Is overlapping Belt at offset (0, 6)
  Condition: NOT Keyboard: Left arrow is down
  Condition: NOT Keyboard: Right arrow is down
  Action: Player: Set vector X -> 120
  // on every tick, so deceleration can't stop it
```

**Shotgun recoil**

**Scenario:** Shooting downwards in the air lifts the player.

```
Event: Mouse: On left button clicked
  Condition: NOT Player: Is on floor
  Action: Player: Set vector Y -> -420
```

Set vector Y gives the same lift every time. **Push** would add to the falling speed, so a shot late in a fall would hardly be felt.

### Feel and settings

Changing how the character handles while the game runs.

**Difficulty presets**

**Scenario:** Easy mode forgives late and early jumps, hard mode doesn't.

```
Function: ApplyDifficulty(Level)
  Condition: Level = "Easy"
    Action: Player: Set advanced setting -> "coyote time (seconds)", 0.2
    Action: Player: Set advanced setting -> "jump buffer (seconds)", 0.2
    Action: Player: Set advanced setting -> "wall coyote time (seconds)", 0.12
  Condition: Level = "Hard"
    Action: Player: Set advanced setting -> "coyote time (seconds)", 0.03
    Action: Player: Set advanced setting -> "jump buffer (seconds)", 0.05
    Action: Player: Set advanced setting -> "wall coyote time (seconds)", 0
```

**A wobbly bridge**

**Scenario:** A rope bridge made with Physics joints moves so much that **On landed** triggers again and again.

```
Event: Player: Is overlapping BridgeZone
  Action: Player: Set advanced setting -> "contact grace (seconds)", 0.12
Event: System: Else
  Action: Player: Set advanced setting -> "contact grace (seconds)", 0.05
```

### Pausing

Holding the character back without breaking it.

**Hit stop**

**Scenario:** The game holds its breath for a moment when a strong attack lands.

```
Event: Sword: On collision with Enemy
  Action: Player: Set frozen -> "All", true
  Action: Enemy: Set frozen -> "All", true
  Action: System: Wait -> 0.08 seconds
  Action: Player: Set frozen -> "All", false
  Action: Enemy: Set frozen -> "All", false
```

The speed is 0 after unfreezing. Follow it with a **Dash** on the enemy to send it flying.

**Enemies that wake up**

**Scenario:** Enemies far from the player don't need to move.

```
// Enabled is unticked in the enemy's properties
Event: NOT Enemy: Is enabled
  Condition: System: distance(Enemy.X, Enemy.Y, Player.X, Player.Y) < 500
  Action: Enemy: Set enabled -> true
```

A sleeping enemy still falls with the Physics world gravity, so it stands on the floor when it wakes up.

### Save and load

What the savegame system keeps for you.

**Quick save**

**Scenario:** F5 saves, F9 loads. The player continues with the same speed, jumps and abilities.

```
Event: Keyboard: On F5 pressed
  Action: System: Save game to slot -> "quick"

Event: Keyboard: On F9 pressed
  Action: System: Load game from slot -> "quick"
```

**Keep abilities between layouts**

**Scenario:** The player object is created again in each layout, so abilities have to be set again.

```
Global variable: HasDoubleJump = false

Event: Player: On collision with WingsPickup
  Action: System: Set HasDoubleJump -> true
  Action: Player: Set ability -> "double jump", enabled

Event: System: On start of layout
  Condition: HasDoubleJump = true
  Action: Player: Set ability -> "double jump", enabled
```

---

## 18. Game Use Cases

Twenty setups that combine several features. Values fit a character of about 32 by 48 pixels and the default properties. Use cases marked with a file name can be played in the example projects.

### Use Case 1: The Simplest Platformer

**Scenario:** You want a character that runs, jumps, animates and turns around, with as few events as possible.

**Layer structure:**
```
Layer "HUD"         (Parallax 0, 0)
Layer "Game"        Player, Ground (Physics, Immovable), Crates (Physics)
Layer "Background"  (Parallax 50, 50)
```

**Event sheet:**
```
Event: System: Every tick
  Action: Player: Set animation -> Player.PhysicsPlatformer.AnimMode

Event: Player: On turned around
  Condition: Player: Is facing right
    Action: Player: Set mirrored -> Not mirrored
  Condition: System: Else
    Action: Player: Set mirrored -> Mirrored
```

Movement needs no events at all, because **Default controls** is ticked.

### Use Case 2: Mobile Game with Touch Buttons

**Scenario:** On-screen buttons steer the player on phones, and the keyboard keeps working on computers. (`More Examples`, layout 12)

**Layer structure:**
```
Layer "Touch"   (Parallax 0, 0)  ButtonLeft, ButtonRight, ButtonJump
Layer "Game"    Player, Ground
```

**Event sheet:**
```
Event: Touch: Is touching ButtonLeft
  Action: Player: Simulate control -> "Left"

Event: Touch: Is touching ButtonRight
  Action: Player: Simulate control -> "Right"

Event: Touch: Is touching ButtonJump
  Action: Player: Simulate control -> "Jump"

Event: System: On start of layout
  Condition: NOT Platform info: Is on mobile device
  Action: System: Set layer "Touch" invisible
```

Use **Is touching**, not **On touched**. A long press then gives a high jump, and sliding a finger from one button to the other works.

### Use Case 3: Enemies on Patrol

**Scenario:** Enemies walk back and forth. They turn around at walls and at the edge of their platform.

Untick **Default controls** on the enemy and give it an instance variable `Direction` with the value 1.

**Event sheet:**
```
Event: System: For each Enemy
  Condition: Enemy: Direction = 1
    Action: Enemy: Simulate control -> "Right"
  Condition: Enemy: Direction = -1
    Action: Enemy: Simulate control -> "Left"

// walls: check one side at a time, so the enemy turns only once
Event: Enemy: Is by wall -> "right"
  Action: Enemy: Set Direction -> -1
Event: Enemy: Is by wall -> "left"
  Action: Enemy: Set Direction -> 1

// edges: no ground a little ahead of the feet
Event: Enemy: Is on floor
  Condition: NOT Enemy: Is overlapping Ground at offset (24 * Enemy.Direction, 8)
  Action: Enemy: Set Direction -> -Enemy.Direction
  Action: Enemy: Stop
```

Lower the enemy's **Max speed** to around 120. **Stop** keeps it from sliding over the edge while it slows down.

### Use Case 4: Metroidvania Abilities

**Scenario:** Three pickups unlock double jump, wall moves and a dash. The player keeps them for the whole game, in every layout.

**Event sheet:**
```
Global variable: HasDoubleJump = false
Global variable: HasWallMoves = false
Global variable: HasDash = false

Function: ApplyAbilities
  Condition: HasDoubleJump = true
    Action: Player: Set ability -> "double jump", enabled
  Condition: HasWallMoves = true
    Action: Player: Set ability -> "wall slide", enabled
    Action: Player: Set ability -> "wall jump", enabled

Event: System: On start of layout
  Action: Functions: ApplyAbilities

Event: Player: On collision with Pickup
  Condition: Pickup: Type = "double jump"
    Action: System: Set HasDoubleJump -> true
  Condition: Pickup: Type = "gloves"
    Action: System: Set HasWallMoves -> true
  Condition: Pickup: Type = "boots"
    Action: System: Set HasDash -> true
  // then, for every type:
  Action: Functions: ApplyAbilities
  Action: Pickup: Destroy

Event: Keyboard: On X pressed
  Condition: HasDash = true
  Condition: NOT Player: Is dashing
  Action: Player: Dash -> 800 * Player.PhysicsPlatformer.FacingDirection, 0, 0.2
```

One function that applies everything is easier to keep right than separate events in each layout.

### Use Case 5: Knockback with a Safe Moment

**Scenario:** A hit throws the player back, costs one heart and makes them blink. They can't be hit again until the blinking ends.

**Event sheet:**
```
Event: Player: On collision with Enemy
  Condition: NOT Player: Is timer "safe" running
  Action: System: Subtract 1 from Hearts
  Action: Player: Dash -> (Player.X < Enemy.X ? -350 : 350), -300, 0.3
  Action: Player: Start timer "safe" for 1.5 seconds (Once)
  Action: Player: Flash 0.1 on, 0.1 off for 1.5 seconds

Event: System: Hearts <= 0
  Condition: System: Trigger once
  Action: Player: Set enabled -> false
  Action: Player: Stop
  Action: System: Wait -> 1.5 seconds
  Action: System: Restart layout
```

**Dash** ignores the controls, so the player can't run straight back into the enemy. Control comes back on its own when the time is over.

### Use Case 6: Jump on Enemies

**Scenario:** Landing on an enemy beats it and bounces the player. Touching it from the side hurts. (`More Examples`, layout 13)

**Event sheet:**
```
Event: Player: Is overlapping Enemy at offset (0, 6)
  Condition: System: Player.Y < Enemy.Y - 30
  Action: Enemy: Destroy
  Action: Player: Set vector Y -> -500
  Action: Player: Reset jumps

Event: Player: Is overlapping Enemy at offset (4, 0)
  Action: Player: Dash -> -350, -250, 0.3
Event: Player: Is overlapping Enemy at offset (-4, 0)
  Action: Player: Dash -> 350, -250, 0.3
```

Both characters are solid Physics objects, so they never overlap directly. The offsets look a few pixels ahead. The value 30 should be a little more than half the enemy's height.

### Use Case 7: Climbing a Shaft with Wall Jumps

**Scenario:** The player climbs between two walls. The sprite looks at the wall while sliding and leaves sparks when jumping off.

Tick **Wall slide** and **Wall jump** on the player.

**Event sheet:**
```
Event: Player: Is wall sliding
  Condition: Player: Is by wall -> "left"
    Action: Player: Set mirrored -> Mirrored
  Condition: Player: Is by wall -> "right"
    Action: Player: Set mirrored -> Not mirrored

Event: Player: On jump -> "wall jump"
  Action: Player: Spawn Sparks at image point "Hand"
  Action: Audio: Play KickSound

Event: Player: On landed
  Condition: Player: Is overlapping ShaftTop at offset (0, 6)
  Action: Functions: ShowMessage("You made it!")
```

If players tend to miss the second wall, raise **Wall jump lock** to 0.25. If they press away from the wall too early, set **Wall coyote time** to 0.1.

### Use Case 8: Ice, Mud and Sand

**Scenario:** Different grounds change how the player walks. Leaving them brings the normal values back.

Place invisible `GroundZone` sprites with an instance variable `Type` over the surfaces.

**Event sheet:**
```
Event: Player: Is overlapping GroundZone
  Condition: GroundZone: Type = "ice"
    Action: Player: Set max speed -> 400
    Action: Player: Set acceleration -> 400
    Action: Player: Set deceleration -> 150
  Condition: GroundZone: Type = "mud"
    Action: Player: Set max speed -> 140
    Action: Player: Set acceleration -> 900
    Action: Player: Set jump strength -> 450

Event: NOT Player: Is overlapping GroundZone
  Action: Player: Set max speed -> 330
  Action: Player: Set acceleration -> 1500
  Action: Player: Set deceleration -> 1500
  Action: Player: Set jump strength -> 650
```

Every value that one zone changes has to be set back in the last event. When two zones touch each other, also set the values they don't share.

### Use Case 9: Swimming

**Scenario:** In water the player sinks slowly and swims upwards with each press of jump. Jumping out of the water works like a normal jump.

**Event sheet:**
```
Event: Player: Is overlapping Water
  Action: Player: Set gravity -> -200
  Action: Player: Set max fall speed -> 150
  Action: Player: Set max speed -> 180
  Action: Player: Set acceleration -> 600
  Action: Player: Set jump strength -> 260
  Action: Player: Reset jumps
  // on every tick, so each press of jump is a swim stroke

Event: System: Else
  Action: Player: Set gravity -> 1000
  Action: Player: Set max fall speed -> 1000
  Action: Player: Set max speed -> 330
  Action: Player: Set acceleration -> 1500
  Action: Player: Set jump strength -> 650
```

The Water sprite must not have Physics or Solid. A gravity of -200 together with the world gravity of 500 leaves a gentle pull of 300.

### Use Case 10: Ladders

**Scenario:** The player climbs up and down, hangs still when no key is held, and can walk or jump off at any height. (`More Examples`, layout 4)

**Event sheet:**
```
Event: Player: Is overlapping Ladder
  Condition: Keyboard: Up arrow is down
    Action: Player: Set frozen -> "Vertical", false
    Action: Player: Set vector Y -> -180
  Condition: System: Else
  Condition: Keyboard: Down arrow is down
    Action: Player: Set frozen -> "Vertical", false
    Action: Player: Set vector Y -> 180
  Condition: System: Else
    Action: Player: Set frozen -> "Vertical", true

Event: NOT Player: Is overlapping Ladder
  Action: Player: Set frozen -> "Vertical", false
```

A frozen character doesn't sink, so it hangs still. If a separate key is used for jumping, untick **Default controls** so the up arrow only climbs.

### Use Case 11: Glider and Wind

**Scenario:** The player glides over long gaps, and rising air lifts them higher.

**Event sheet:**
```
Event: Player: Is falling
  Condition: Keyboard: Up arrow is down
  Action: Player: Set max fall speed -> 70
Event: System: Else
  Action: Player: Set max fall speed -> 1000

Event: Player: Is overlapping Updraft
  Condition: Player: Compare speed -> "Vector Y", greater than, -300
  Action: Player: Push -> 0, -3500 * dt
```

The condition on Vector Y sets the top speed of the updraft. Without it, the player would get faster on every tick.

### Use Case 12: Fall Damage

**Scenario:** Hard landings hurt, and very hard ones are deadly. Landing in hay is always safe. (`More Examples`, layout 7)

**Event sheet:**
```
Variable: FallSpeed = 0

Event: Player: Is falling
  Action: System: Set FallSpeed -> Player.PhysicsPlatformer.VectorY

Event: Player: On landed
  Condition: NOT Player: Is overlapping Hay at offset (0, 6)
    Condition: System: FallSpeed > 950
      Action: Functions: HurtPlayer(100)
    Condition: System: Else
    Condition: System: FallSpeed > 700
      Action: Functions: HurtPlayer(20)
```

The speed is 0 again when **On landed** triggers, so it is stored while the player falls. **Max fall speed** is the highest value it can reach: with the default of 1000, a check for more than 1000 is never true.

### Use Case 13: A Cutscene that Moves the Player

**Scenario:** When the player enters the throne room, they walk to a marker by themselves, a message appears, and control comes back.

**Event sheet:**
```
Variable: Scene = 0

Event: Player: On collision with SceneZone
  Condition: Scene = 0
  Action: System: Set Scene -> 1
  Action: Player: Set default controls -> disabled

Event: System: Scene = 1
  Condition: System: Player.X < Marker.X
    Action: Player: Simulate control -> "Right"
  Condition: System: Else
    Action: System: Set Scene -> 2
    Action: Functions: ShowMessage("Welcome, traveller.")
    Action: System: Wait -> 3 seconds
    Action: Functions: HideMessage
    Action: Player: Set default controls -> enabled
```

**Set ignoring input** would block **Simulate control** too. To walk by events, turn off **Default controls** instead. For a scene in which the player only stands still, use **Set ignoring input** together with **Stop**.

### Use Case 14: Checkpoints and Respawn

**Scenario:** Spikes send the player back to the last flag, with a short pause. Timers, frozen movement and changed speeds must not survive the trip. (`More Examples`, layout 10)

**Event sheet:**
```
Global variable: CheckX = 100
Global variable: CheckY = 380

Event: Player: On collision with Flag
  Action: System: Set CheckX -> Flag.X
  Action: System: Set CheckY -> Flag.Y - 30

Event: Player: On collision with Spikes
  Condition: Player: Is enabled
  // without this, touching two spikes would respawn twice
  Action: Player: Set enabled -> false
  Action: Player: Stop
  Action: System: Wait -> 1 second
  Action: Player: Teleport -> CheckX, CheckY
  Action: Player: Set frozen -> "All", false
  Action: Player: Set ignoring input -> false
  Action: Player: Set max speed -> 330
  Action: Player: Set enabled -> true
```

**Teleport** is an action of the Physics behavior. Use it instead of **Set position**: Physics treats a changed position as a movement and gives the player a push. Turning the behavior off also clears its jump buffer and its floor and wall state.

### Use Case 15: Crates, Switches and Doors

**Scenario:** A door opens while something heavy enough stands on a switch. The player or two crates are enough.

**Layer structure:**
```
Layer "Game"   Player, Crate (Physics), Ground (Physics, Immovable)
               Plate (no Physics), Door (Physics, Immovable)
```

**Event sheet:**
```
Variable: Weight = 0

Event: System: Every tick
  Action: System: Set Weight -> 0

Event: System: For each Crate
  Condition: Crate: Is overlapping Plate
  Action: System: Add 1 to Weight

Event: Player: Is overlapping Plate
  Action: System: Add 2 to Weight

Event: System: Weight >= 2
  Condition: System: Trigger once
  Action: Door: Tween "position" -> Door.X, Door.StartY - 96 in 0.6 seconds

Event: System: Weight < 2
  Condition: System: Trigger once
  Action: Door: Tween "position" -> Door.X, Door.StartY in 0.6 seconds

Event: Keyboard: On R pressed
  Action: System: Restart layout
  // always give players a way out when a crate is stuck in a corner
```

Pushing works without events. Lower a crate's **Density** to make it easier to push.

### Use Case 16: Two Players on One Keyboard

**Scenario:** Player 1 uses the arrow keys and player 2 uses WASD. They can block and stand on each other.

Untick **Default controls** on `Player2`.

**Event sheet:**
```
Event: Keyboard: A is down
  Action: Player2: Simulate control -> "Left"
Event: Keyboard: D is down
  Action: Player2: Simulate control -> "Right"
Event: Keyboard: W is down
  Action: Player2: Simulate control -> "Jump"

Event: Keyboard: On S pressed
  Action: Player2: Fall through
Event: Keyboard: On Down arrow pressed
  Action: Player1: Fall through

Event: System: Every tick
  Action: Camera: Scroll to -> (Player1.X + Player2.X) / 2, (Player1.Y + Player2.Y) / 2
```

To let the players pass through each other, give both the same instance tag and put it in the Physics property **Collision filter tags** of both.

### Use Case 17: Switching Between Characters

**Scenario:** The player controls one of two characters and switches with C. The other one waits where it stands. (`More Examples`, layout 11)

**Event sheet:**
```
Variable: Active = 1

Event: Keyboard: On C pressed
  Action: System: Set Active -> 3 - Active

Event: System: Active = 1
  Action: Knight: Set default controls -> enabled
  Action: Mage: Set default controls -> disabled
  Action: Camera: Scroll to Knight
Event: System: Active = 2
  Action: Knight: Set default controls -> disabled
  Action: Mage: Set default controls -> enabled
  Action: Camera: Scroll to Mage
```

Give each character its own properties, for example a strong knight with a low jump and a mage with **Max jumps** 2. A waiting character still falls, rides lifts and can be pushed.

### Use Case 18: Rail Grinding

**Scenario:** On a rail the player gets faster and faster, can jump off at any time, and keeps the speed until landing.

Put an invisible `RailZone` sprite over each rail, a few pixels higher than the rail itself. The rail has Physics with Immovable ticked. Add the instance variables `Grinding` (boolean) and `GrindSpeed` (number) to the player.

**Event sheet:**
```
Event: Player: Is overlapping RailZone
  Condition: Player: Is on floor
  Condition: NOT Player: Grinding
  Action: Player: Set Grinding -> true
  Action: Player: Set GrindSpeed -> max(abs(Player.PhysicsPlatformer.VectorX), 250)
  Action: Player: Set frozen -> "Horizontal", true
  // frozen, so the controls can't change the speed

Event: Player: Grinding
  Condition: Player: Is overlapping RailZone
    Action: Player: Set GrindSpeed -> min(Player.GrindSpeed + 350 * dt, 600)
    Action: Player: Set vector X -> Player.GrindSpeed * Player.PhysicsPlatformer.FacingDirection
  Condition: System: Else
    Action: Player: Set Grinding -> false
    Action: Player: Set frozen -> "Horizontal", false
    Action: Player: Set max speed -> Player.GrindSpeed
    Action: Player: Set deceleration -> 300

Event: Player: On landed
  Condition: NOT Player: Grinding
  Action: Player: Set max speed -> 330
  Action: Player: Set deceleration -> 1500
```

**Set vector X** has to run on every tick here. A single one would be stopped by the freeze right after. Raising **Max speed** at the end of the rail is what carries the speed into the jump.

### Use Case 19: Bullet Time

**Scenario:** Holding Shift slows the world down for up to three seconds, so the player can aim jumps between moving hazards.

**Event sheet:**
```
Variable: Focus = 3

Event: Keyboard: Shift is down
  Condition: System: Focus > 0
    Action: System: Set time scale -> 0.3
    Action: System: Subtract dt / timescale from Focus
    // dt is slowed down too, dividing by timescale counts real seconds
  Condition: System: Else
    Action: System: Set time scale -> 1

Event: NOT Keyboard: Shift is down
  Action: System: Set time scale -> 1
  Action: System: Set Focus -> min(Focus + dt * 0.5, 3)
```

Jumps are as high and as far as at normal speed, they only take longer. Coyote time and jump buffer take longer too. Use the time scale of the whole game: **Set object time scale** on the player changes these timers but not the movement, because Physics follows the game's time scale.

### Use Case 20: Continue Where You Left Off

**Scenario:** The game saves at each checkpoint and offers "Continue" in the menu. It also handles a missing save.

**Event sheet:**
```
// in the level
Event: Player: On collision with Flag
  Condition: Flag: Used = false
  Condition: Player: Is on floor
  // saving in mid-air could load the player into a deadly fall
  Action: Flag: Set Used -> true
  Action: System: Save game to slot -> "auto"

// in the menu
Event: ContinueButton: On clicked
  Action: System: Load game from slot -> "auto"

Event: System: On load failed
  Action: System: Go to layout -> "Level 1"

// after loading
Event: System: On load complete
  Action: System: Set time scale -> 1
  Action: Functions: HidePauseMenu
```

The behavior saves its settings, abilities, jumps, dash time and frozen state by itself. Don't set them again in **On load complete**, or you undo what was loaded.

### Other game use cases

**Auto-runner.** Untick **Default controls** and run **Simulate control** with **Right** on every tick. Tap anywhere to jump. Raise **Max speed** slowly with the distance, and give **Jump buffer** 0.15 so early taps still count at high speed.

**Precision platformer.** Raise **Acceleration** and **Deceleration** to 6000 for instant turns, keep **Coyote time** and **Jump buffer** at 0.1, and set **Short jump** to 30 for fine control over the height. Add **Wall jump** and a one-use air dash for a modern climbing game.

**Boss rush.** Bosses use the same behavior with a high **Jump strength** and **Default controls** off. Use **Dash** for charges and leaps towards the player, and **On landed** for shock waves. **Set frozen** gives a clear wind-up before an attack.

**Party brawler.** Each fighter gets its own gamepad through **Simulate control**. Let knockback grow with the damage taken by multiplying the **Dash** speed. The fighters already block and carry each other, because they are Physics objects.

**Physics puzzler.** Crates, planks, balls and ropes made with Physics joints share the world with the player. Give each a different **Density** so some can be pushed and others need a lever. The character needs no extra events to take part.

**Stealth game.** Compare **Speed** with a limit to decide if guards hear the player. A crouch lowers **Max speed**. Guards patrol with **Simulate control** and look the way **FacingDirection** says.

**Tower climber.** The player jumps up through **Jump-thru** platforms that never end. Set **Max jumps** to 2, reset the jumps with pickups, and move the camera only upwards. A fall below the screen ends the run.

**Puzzle game with two heroes.** One character is small with a double jump, the other is heavy and pushes crates. Switch with **Set default controls**, or let both follow the arrow keys at once for mirrored puzzles.

**Horror adventure.** A low **Max speed** and a slow **Acceleration** make the player feel weak. **Set ignoring input** together with **Stop** holds them still while something walks past. A chase raises the speed for a few seconds.

**Mining and digging.** Remove ground tiles under the player and they fall right away, with **On fell off ledge** as the signal to start checking the height. Use the falling speed for damage. Loose boulders are plain Physics objects.

**Space station.** Set the Physics world gravity to 0 and give the player their own **Gravity**, so tools and crates float around while the player walks. In damaged rooms, set the player's **Gravity** to 0 as well and let a jetpack use **Push**.

**Underwater explorer.** Use the swimming setup from use case 9 for the whole game. Currents are zones with **Push** multiplied by `dt`. Air bubbles call **Reset jumps** in tunnels where strokes are limited by **Set max jumps**.

**Winter sports.** Tick **Slide on slopes** and set **Deceleration** close to 0, so hills give speed and flat ground hardly takes it away. Jump ramps come for free. Raise **Max speed**, because it limits the speed downhill too.

**Skateboarding.** Rails from use case 18, a push with **Dash**, and tricks counted from the time in the air. Ground contact ends a combo with **On landed**. Low **Deceleration** keeps the board rolling.

**Pinball platformer.** Bumpers use **Dash** away from their centre and flippers use **Set vector Y**. The player steers a little between hits. Give the bumpers a short **Dash** time so control comes back quickly.

**Tower defence with a hero.** Enemies walk with **Simulate control** or find their way with the Platformer Navigation Graph. The hero blocks them with their body, places crates as barriers and throws them back with **Dash**.

**Escape room.** Slow movement, crates to stand on, switches and doors from use case 15. **On hit ceiling** opens hidden hatches, and **Compare speed** makes sure a fragile floor only breaks after a hard landing.

**Rhythm runner.** The level scrolls to the music and **Simulate control** keeps the player moving. **Jump buffer** at 0.15 accepts presses just before the beat. Turn **Variable jump height** off so every jump has the same length.

**Educational game.** Children stack number crates to reach the right answer. Use a long **Coyote time** and **Jump buffer** so the challenge stays in the numbers. Big touch buttons run **Simulate control**.

**Roguelike with random upgrades.** Each upgrade is one action: more **Max speed**, one more in **Set max jumps**, longer **Coyote time**, a stronger **Wall jump push**. Read the current value with an expression, such as `Player.PhysicsPlatformer.MaxSpeed * 1.1`, so upgrades add up.

**Speedrun game.** Set **contact grace** to 0 for the fastest possible reaction when leaving a floor. Show **Speed** and the best time on screen. Keep all values the same on every device, so times can be compared.

**Pirate adventure.** Ropes and swinging platforms are made with Physics joints, and decks move with Sine. Raise **contact grace** a little on wobbly surfaces. Cannons launch the player with **Dash**.

**Ghost and robot stories.** A ghost has **Gravity** -500 so it hovers, and passes through walls with collision filter tags. A robot has a low jump and pushes heavy crates. The player changes between them with one key.

**Cooperative adventure.** Two players carry, block and boost each other, because one can stand on the other's head. Doors need a weight on two switches at the same time. A shared camera follows the middle point.

**Ninja game.** Long wall slides with a stamina limit, **Wall jump lock** 0 for climbing with claws, and **Set time scale** for slow motion strikes. **Is wall sliding** also decides when the player may throw from the wall.

---

## 19. C3 Debugger

Preview with **Debug layout**, then click the character in the list on the left. The behavior has its own section with live values. Most of them can be changed while the game runs, which is the fastest way to find a good jump:

| Field | Can be changed | What it means |
|---|---|---|
| Enabled | Yes | Whether the behavior is on |
| Default controls | Yes | Whether the arrow keys steer the character |
| Vector X | No | Current horizontal speed |
| Vector Y | No | Current vertical speed |
| Max speed | Yes | The fastest running speed |
| Acceleration | Yes | How quickly it speeds up |
| Deceleration | Yes | How quickly it stops |
| Jump strength | Yes | Upward speed of a jump |
| Gravity | Yes | Own gravity, without the world gravity |
| Max fall speed | Yes | The fastest falling speed |
| Max jumps | Yes | Jumps allowed before landing |
| Coyote time | Yes | Seconds |
| Wall coyote time | Yes | Seconds |
| Jump buffer | Yes | Seconds |
| Variable jump | Yes | Whether letting go of jump early shortens it |
| Short jump (%) | Yes | Upward speed kept when jump is let go early |
| Slide on slopes | Yes | Whether it slides down solid slopes |
| Jumps remaining | No | Jumps left before landing |
| Animation mode | No | The same text as `AnimMode` |
| Contact grace (s) | Yes | Seconds a lost contact is ignored |
| Wall jump lock (s) | Yes | Seconds the control towards the wall is ignored |

Changes are lost when the preview ends. Copy the values you like into the Properties Bar.

### Debug mode in the browser console

Tick **Debug mode** in the properties to write one line per tick to the browser console. Press F12 during the preview and open the **Console** tab:

```
[Physics Platform Movement] floor=1(2) wall=none ceil=false | vx=198.3 vy=0.0 | jumps=1/1 coyote=0.000 buf=0.000 air=0.00s | slide=false facing=R
```

| Field | Meaning |
|---|---|
| `floor=1(2)` | On the floor, with 2 contact points |
| `wall` | `L`, `R` or `none` |
| `ceil` | Touching a ceiling |
| `vx`, `vy` | Speed given to Physics in this tick |
| `jumps=1/1` | Jumps left and Max jumps |
| `coyote`, `buf` | Seconds left of coyote time and jump buffer |
| `air` | Seconds in the air |
| `slide` | Sliding down a wall |
| `facing` | `R` or `L` |

It answers questions like "why does my wall slide not start?": press against the wall in the air and check that `wall` shows a letter and `floor` shows 0. Untick it before you publish, because it writes a lot.

---

## 20. Scripting

Everything the event sheet can do is also available from JavaScript.

### Getting the behavior

```js
const player = runtime.objects.Player.getFirstInstance();
const beh = player.behaviors.PhysicsPlatformer;
```

`PhysicsPlatformer` is the name of the behavior in your project, without spaces. If you rename the behavior, use the new name.

### Two sets of methods

| | Names | Parameters |
|---|---|---|
| Event sheet functions | **PascalCase**, such as `SetMaxSpeed()` and `IsOnFloor()` | The same as in the event sheet. Drop-down values are numbers that count from 0 |
| Script methods | **camelCase**, such as `setMaxSpeed()` and `simulateControl()` | Easier to read: drop-down values are texts where noted below |

The PascalCase methods are the event sheet functions themselves, so both ways do exactly the same thing.

### Actions

```js
// Settings
beh.setMaxSpeed(400);
beh.setAcceleration(2000);
beh.setDeceleration(2000);
beh.setJumpStrength(700);
beh.setGravity(1200);
beh.setMaxFallSpeed(900);
beh.setAbilityEnabled("wall_jump", true);
// "double_jump", "wall_sliding", "wall_jump", "variable_jump" or "slope_sliding"
beh.setAdvancedSetting("coyote_time", 0.15);
// "coyote_time", "jump_buffer", "short_jump", "wall_slide_speed",
// "wall_jump_push", "wall_jump_lock", "wall_coyote_time" or "contact_grace"

// Jumps and floor
beh.setMaxJumps(2);
beh.resetJumps();
beh.fallThrough();
beh.setOnFloor(true);            // for one moment, call it every tick to keep it

// Movement
beh.simulateControl("right");    // "left", "right", "jump", "jump release" or "stop"
beh.setVectorX(150);
beh.setVectorY(-900);
beh.setVelocity(150, -900);      // both at once
beh.applyImpulse(0, -200);       // the Push action
beh.drivenVelocity(800, 0, 0.2); // the Dash action: x, y, seconds
beh.stop();

// Pausing
beh.setFreezeAxis(1, true);      // 0 = horizontal, 1 = vertical, 2 = all
beh.setIgnoreInput(true);
beh.setDefaultControls(false);
beh.setEnabled(false);
```

`setFreezeAxis` takes a number, not a text. A text such as `"vertical"` freezes both directions.

The names of some actions changed in 2.0, but their script names did not. **Push** is `ApplyImpulse(x, y)`, **Dash** is `DrivenMove(x, y, seconds)`, **Set frozen** is `SetFreezeAxis(direction, frozen)`.

### Reading the state

```js
// Properties, without brackets
beh.vectorX;          // horizontal speed
beh.vectorY;          // vertical speed
beh.speed;            // overall speed
beh.jumpsRemaining;
beh.airTime;
beh.facingDirection;  // 1 = right, -1 = left
beh.animMode;         // "Idle", "Moving", "Jumping", ...
beh.isDefaultControls;

// Conditions, with brackets
beh.IsOnFloor();
beh.IsOnWall(2);      // 0 = left, 1 = right, 2 = either side
beh.IsWallSliding();
beh.IsJumping();
beh.IsFalling();
beh.IsMoving();
beh.IsFacingRight();
beh.IsDrivenMoving(); // Is dashing
beh.IsAxisFrozen(1);  // 0 = horizontal, 1 = vertical
beh.CanJump();
beh.IsEnabled();
beh.IsIgnoringInput();
beh.IsAbilityEnabled(5);
// 0 = coyote time, 1 = wall coyote time, 2 = wall slide, 3 = wall jump,
// 4 = variable jump height, 5 = double jump, 6 = slide on slopes

// Settings, with brackets
beh.MaxSpeed();
beh.Acceleration();
beh.Deceleration();
beh.JumpStrength();
beh.Gravity();
beh.MaxFallSpeed();
beh.FloorNormalAngle();
```

### Listening to triggers

Use `on()`. The standard `addEventListener()` exists on every behavior, but this addon doesn't send events to it, so a listener added that way is never called.

```js
const onLanded = () => console.log("landed");

beh.on("OnLanded", onLanded);
beh.off("OnLanded", onLanded);   // stop listening

beh.on("OnJump", () => console.log("any jump"));
beh.on("OnJump", () => console.log("double jump"), { params: [2] });
// params: 0 = any, 1 = from floor, 2 = double jump, 3 = wall jump

beh.on("OnLanded", () => console.log("only the first landing"), { once: true });
```

| Script name | Trigger |
|---|---|
| `OnJump` | On jump |
| `OnLanded` | On landed |
| `OnFallenOff` | On fell off ledge |
| `OnHitCeiling` | On hit ceiling |
| `OnLeftWallContact` | On moved off wall |
| `OnFacingChanged` | On turned around |

Listeners belong to one instance. Add them again for each new character, for example when a layout starts.

### Many characters

```js
runtime.addEventListener("tick", () => {
  const player = runtime.objects.Player.getFirstInstance();
  if (!player) return;

  for (const enemy of runtime.objects.Enemy.instances()) {
    const beh = enemy.behaviors.PhysicsPlatformer;
    const distance = player.x - enemy.x;

    if (Math.abs(distance) > 40) beh.simulateControl(distance > 0 ? "right" : "left");
    if (beh.IsOnWall(2)) beh.simulateControl("jump");
  }
});
```

### A complete example

A dash with a cooldown, a double jump effect and fall damage:

```js
class PlayerMoves {
  constructor(player) {
    this.player = player;
    this.beh = player.behaviors.PhysicsPlatformer;
    this.dashReadyAt = 0;
    this.fallSpeed = 0;

    this.beh.on("OnJump", () => this.puff(), { params: [2] });
    this.beh.on("OnLanded", () => this.land());
  }

  tick() {
    // stored here because the speed is 0 again when OnLanded runs
    if (this.beh.IsFalling()) this.fallSpeed = this.beh.vectorY;
  }

  dash() {
    const now = this.player.runtime.gameTime;
    if (now < this.dashReadyAt) return;
    this.dashReadyAt = now + 0.8;
    this.beh.drivenVelocity(800 * this.beh.facingDirection, 0, 0.2);
  }

  land() {
    if (this.fallSpeed > 700) this.player.instVars.Health -= 20;
    this.fallSpeed = 0;
  }

  puff() {
    this.player.runtime.objects.Puff.createInstance("Game", this.player.x, this.player.y);
  }
}

runOnStartup(async (runtime) => {
  let moves = null;

  runtime.addEventListener("afteranylayoutstart", () => {
    const player = runtime.objects.Player.getFirstInstance();
    moves = player ? new PlayerMoves(player) : null;
  });
  runtime.addEventListener("tick", () => moves?.tick());
  runtime.addEventListener("keydown", (e) => {
    if (e.code === "KeyX") moves?.dash();
  });
});
```

---

## 21. Deep Dive: Contact Detection

You only need this section when a floor or wall is not recognised the way you expect.

### How a contact becomes a floor or a wall

Physics tells the behavior at which points the character touches something. For each point, the behavior measures how far it is from the middle of the character's **bounding box**, compared with the box's width and height:

- Closer to the bottom edge than to the sides: **floor**
- Closer to the top edge: **ceiling**
- Closer to the left or right edge: **wall**

A box touches flat surfaces with its corners, and a corner alone could be either. So the behavior looks at pairs: two points above each other belong to a wall, and two points next to each other belong to a floor or ceiling. While the character moves up past a ledge, a single touched corner counts as a wall, so the ledge doesn't cut the jump short.

Because everything is measured from the bounding box, the image origin, mirroring and flipping make no difference.

### Slope tolerance

**Slope tolerance** shifts the border between floor and wall. At `0` the border is exactly diagonal. Higher values count steeper contacts as floor.

| Value | Use it when |
|---|---|
| `0.35` | The default, good for boxes and capsules |
| `0.45` | Steep hills are sometimes seen as walls |
| above `0.5` | Avoid it: real walls may be seen as floor |

It is a property only and can't be changed while the game runs.

### Contact grace

Physics sometimes loses a contact for one or two frames although nothing moved. Contact grace keeps the floor and wall state for `0.05` seconds after the last contact, so this doesn't cause false landings. A jump ends it at once.

```
Event: System: On start of layout
  Condition: System: Mode = "Speedrun"
  Action: Player: Set advanced setting -> "contact grace (seconds)", 0
```

| Grace | Use it for |
|---|---|
| `0` | The fastest possible reaction to leaving a floor |
| `0.05` | The default |
| `0.08` to `0.12` | Wobbly surfaces made with joints |

### Collision shapes

| Shape | Floors | Walls | Notes |
|---|---|---|---|
| Box | Good | Good | The best choice for most games |
| Box with cut bottom corners | Good | Good | Helps on floors with tiles that stick out |
| Capsule | Good | Good | Slips off ledges a little |
| Circle | Good | Poor | Wall slide and wall jump rarely work |
| Very thin shapes | Poor | Poor | Contacts switch between floor and wall |

Keep the collision shape about as large as the sprite. If it is much smaller, the points are far from the edges of the bounding box and are easily mistaken.

---

## 22. Deep Dive: Working with Other Behaviors

### Platformer Navigation Graph

The **Platformer Navigation Graph** addon finds routes through a level, and Physics Platformer walks and jumps along them. They connect by themselves when both are on the same object.

**Set up:**

1. Give the enemy **Physics**, **Physics Platformer** and **Platformer Navigation Graph**.
2. Give the ground **Physics** (Immovable) and also the built-in **Solid** behavior. The graph looks for Solid objects to find the level.

**Chase the player:**

```
Event: System: Every 1 seconds
  Condition: Enemy: Is on floor
  Action: Enemy: Find path to -> Player.X, Player.Y
```

**Is on floor** matters, because a new path in the middle of a jump would interrupt it. Searching much more often than once a second makes the enemy start over again and again.

**Send a helper with a click:**

```
Event: Mouse: On left button clicked
  Action: Helper: Find path to -> Mouse.X, Mouse.Y
```

**Knock back an enemy that follows a path:**

```
Event: Sword: On collision with Enemy
  Action: Enemy: Dash -> 350 * Player.PhysicsPlatformer.FacingDirection, -200, 0.3
  Action: System: Wait -> 1 second
  Action: Enemy: Find path to -> Player.X, Player.Y
  // the old route no longer starts where the enemy is
```

**Good to know:**

- The arrow keys don't move these characters. **Default controls** is turned off for you.
- Speed, jump strength, gravity and double jump are read from Physics Platformer when the layout starts.
- Portals work. While a gradual portal such as a lift or ladder carries the character, its Physics is paused.
- Jump-thru platforms work in both directions.
- Characters can block each other in narrow places. To let them pass, give them the same instance tag and add it to **Collision filter tags** of their Physics behavior.
- Don't name another behavior on these characters `Platform`. The graph looks for that name.

### Sine, Tween and MoveTo

All three can move floors. The character rides along on solid floors that move up and down, and on jump-thru platforms that move in any direction.

**A lift that never stops:** give the floor Physics (Immovable) and Sine with **Vertical** movement. No events.

**A ferry that moves sideways:** give the floor Jump-thru and Sine with **Horizontal** movement. No events.

**A lift that starts when stepped on:**

```
Event: Player: On landed
  Condition: Player: Is overlapping Lift at offset (0, 6)
  Condition: NOT Lift: Is any tween playing
  Action: Lift: Tween "position" -> Lift.X, Lift.Y - 200 in 2 seconds
```

Don't use these behaviors on the character itself while Physics Platformer is on. Both would try to decide where it is.

### Physics: explosions, joints and ragdolls

**An explosion that throws everything around:**

```
Event: Bomb: On destroyed
  // crates: plain Physics
  Action: Crate: Apply impulse at angle -> 8, angle(Bomb.X, Bomb.Y, Crate.X, Crate.Y)
  // characters: Dash, because their speed is limited by Max speed
  Action: Player: Dash -> 500 * cos(angle(Bomb.X, Bomb.Y, Player.X, Player.Y)), -400, 0.35
```

**A ragdoll after defeat:** turn the behavior off and allow the body to turn.

```
Event: Player: Health <= 0
  Condition: System: Trigger once
  Action: Player: Set enabled -> false
  Action: Player: Set prevent rotation -> No
  Action: Player: Set friction -> 0.5
  Action: Player: Set velocity -> -200, -300
  Action: Player: Set angular velocity -> 200
  // the last four are actions of the Physics behavior
```

**Seesaws and bridges:** connect planks with revolute joints as usual. The character is a normal weight for them. Raise **contact grace** if landings flicker.

### Timer and Flash

The Timer behavior keeps the times that the addon doesn't: cooldowns, safe moments after a hit, power-ups that run out.

```
Event: Keyboard: On X pressed
  Condition: NOT Player: Is timer "dash" running
  Action: Player: Dash -> 800 * Player.PhysicsPlatformer.FacingDirection, 0, 0.2
  Action: Player: Start timer "dash" for 0.8 seconds (Once)
```

---

## 23. Deep Dive: Save and Load

The behavior supports Construct's savegames without any events. These things are saved and loaded:

| Saved | Examples |
|---|---|
| Settings changed during the game | Max speed, gravity, coyote time, wall jump push |
| Abilities | Double jump, wall slide, wall jump, slide on slopes |
| Jumps | Jumps left, time in the air, coyote time and jump buffer that are still running |
| Movement | Facing direction, a dash that is still going, a wall jump push that is easing off |
| Pausing | Enabled, ignoring input, default controls, frozen directions |

```
Event: Keyboard: On F5 pressed
  Action: System: Save game to slot -> "quick"
```

- **Speed and position** are saved by Physics and by Construct.
- **Contacts are not saved.** After loading, the character finds the floor and walls again from what it really touches.
- **Older saves work.** Settings that are missing in them keep the values from the object's properties.
- **Savegames don't cover new layouts.** When the player object is created again in the next layout, it starts with its properties. Keep abilities in global variables, as in [use case 4](#use-case-4-metroidvania-abilities).

---

## 24. Tips and Common Mistakes

- **Nothing moves?** The object needs the built-in Physics behavior too. The browser console shows a warning if it is missing.
- **Enemies follow the arrow keys?** Untick **Default controls** on them.
- **The ground falls down?** Tick **Immovable** in its Physics behavior.
- **The character sticks to walls, tips over or bounces?** Leave **Set up Physics** ticked. It sets the friction, rotation and elasticity a character needs. Keep Linear damping at 0 as well.
- **Set vector Y does nothing in On landed, On jump or On hit ceiling?** These triggers run while the behavior is still working out the speed for this tick, so the value is replaced. Use a collision or overlap event instead, or add **System: Wait 0.02 seconds** before it. The upward part of a **Dash** has the same limit, its sideways part works.
- **A push is hardly noticeable?** Speed above **Max speed** is cut on the next tick. Use **Dash** for anything that should be faster.
- **AirTime or VectorY is 0 in On landed?** The character has already stopped falling. Store the value in a variable while it is in the air.
- **Overlap conditions with floors, walls or enemies are never true?** Physics objects don't overlap, there is a gap of about a pixel. Use **Is overlapping at offset**.
- **The player gets a push after a teleport?** Use the Physics action **Teleport** instead of **Set position**.
- **A disabled character keeps sliding?** It has no friction. Add **Stop** after **Set enabled**.
- **The character stops at the edge of a tile?** The tile sticks out a little. Line it up, or cut the bottom corners of the character's collision polygon.
- **Wall jumps climb back to the same wall?** Raise **Wall jump lock**.
- **Don't use Platform, 8 Direction or other movement behaviors on the same object.** Only one can be in charge.
- **Timers follow the time scale.** Coyote time, jump buffer and dashes take longer in slow motion.

---

## 25. Upgrading to 2.0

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

## 26. Upgrading from 1.6.x

Installing 1.7.0 over 1.6.x is safe for existing projects:

- **No ACEs were removed or renamed.** Existing events and scripts keep working.
- **Property values carry over.** Properties were reordered in the Properties Bar (Debug Mode first, Enabled last), but Construct stores values by property id, so every object keeps its settings. New properties take their defaults: **Wall Jump Input Lock** `0.15`, **Enabled** `On`.
- **Savegames from 1.6.x load.** Settings missing from an old save keep the object's property values.

### What may feel different

| Change | Why | Restore 1.6.x behavior |
|---|---|---|
| Wall slide and wall jump now work with box collision shapes | Box wall corners used to be read as floor + ceiling (see [section 21](#21-deep-dive-contact-detection)) | Not needed (bug fix) |
| Jumping while pressed against a wall now works | The false ceiling contact cancelled the jump | Not needed (bug fix) |
| Walls are detected while the sprite is mirrored or flipped, and with non-centered origins | Classification now measures from the bounding box | Not needed (bug fix) |
| `IsOnFloor` / `IsOnWall` stay true ~0.05s after contact ends; `OnFallenOff` fires ~3 frames later | Contact grace had no effect in 1.6.0 to 1.6.1 and works again | **Set contact grace** to `0` |
| Holding toward the wall right after a wall jump is ignored for 0.15s | New **Wall Jump Input Lock** | Set **Wall Jump Input Lock** to `0` |
| A wall jump's horizontal push briefly exceeds Max Speed, then eases off | It used to be cut to Max Speed on the next tick | Not needed (only wall jumps; all other speed is capped as before) |

### Workarounds you can remove

If your project compensated for the old detection problems, you can usually undo it:

- A **Slope Tolerance** raised or lowered to coax box walls into registering: return it to `0.35`.
- Collision polygons reshaped only to make walls detect (e.g. a narrow capsule instead of the sprite box): a plain box now works. Keep chamfered bottom corners if you have tiled floors (see [section 8](#8-slopes-lifts-and-jump-thru-platforms)).
- Events that avoided mirroring the sprite, or moved the image origin to the center, so walls would register: both are now unnecessary.

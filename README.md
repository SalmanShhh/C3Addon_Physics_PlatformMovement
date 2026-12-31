<img src="./src/icon.svg" width="100" /><br>
# Physics Platformer
<i>Platform movement for Physics objects: run, jump, wall jump and push things around. Add it together with the Physics behavior.</i> <br>
### Version 2.0.0.0

[<img src="https://placehold.co/200x50/4493f8/FFF?text=Download&font=montserrat" width="200"/>](https://github.com/SalmanShhh/C3Addon_Physics_PlatformMovement/releases/download/salmanshh_platformer_physics-2.0.0.0.c3addon/salmanshh_platformer_physics-2.0.0.0.c3addon)
<br>
<sub> [See all releases](https://github.com/SalmanShhh/C3Addon_Physics_PlatformMovement/releases) </sub> <br>

#### What's New in 2.0.0.0
- **Added:** - Default controls: arrow keys work without events, like Platform
- **Added:** - Set up Physics: sets Prevent rotation, Friction and Elasticity for you
- **Added:** - Set ability, Set advanced setting, Set default controls, Compare speed and On jump
- **Added:** - Jump-thru platforms work, and Fall through drops down through them
- **Added:** - Slide on slopes: a property and a Set ability option, off by default
- **Added:** - Example projects with one small layout per feature
- **Added:** - Works with Platformer Navigation Graph automatically. The ground also needs the Solid behavior
- **Changed:** - 27 actions, conditions and expressions combined into fewer ones. The old ones are deprecated and keep working
- **Changed:** - Friendlier names, e.g. Dash, Push, Is dashing, On fell off ledge
- **Changed:** - Properties reordered to match Platform. New objects start with Max speed 330, Jump strength 650 and Gravity 1000
- **Changed:** - Vector Y and Speed are 0 while standing still, like Platform
- **Changed:** - Existing projects: tick Slide on slopes to keep characters sliding down slopes
- **Changed:** - Existing projects: untick Default controls on enemies, or they follow the arrow keys
- **Changed:** - Existing projects: untick Set up Physics if you use your own Friction, Elasticity or Prevent rotation
- **Fixed:** - A single-jump character could jump in mid-air after walking off a ledge
- **Fixed:** - Jumps cut short at ledges and next to low walls
- **Fixed:** - Set vector Y, Push and Dash could not lift a character off the floor
- **Fixed:** - Is on floor stayed true for a moment after jumping
- **Fixed:** - Characters slid down solid slopes and walked up them slowly
- **Fixed:** - Characters fell off solid floors moving down, and could not jump from them
- **Fixed:** - Solid slopes moving up pushed characters sideways
- **Fixed:** - Characters caught on the seams between tiles or lifts
- **Fixed:** - Jumps cut short, and false landings, on walls made of tiles
- **Fixed:** - A character enabled in mid-air could jump once
- **Fixed:** - Set max jumps only took effect after landing
- **Fixed:** - Characters frozen in the air slowly sank
- **Fixed:** - Renaming the Physics behavior stopped the addon from working

<sub>[View full changelog](#changelog)</sub>

---
<b><u>Author:</u></b> SalmanShh <br>
<sub>Made using [CAW](https://marketplace.visualstudio.com/items?itemName=skymen.caw) </sub><br>

## Table of Contents
- [Usage](#usage)
- [Examples Files](#examples-files)
- [Properties](#properties)
- [Actions](#actions)
- [Conditions](#conditions)
- [Expressions](#expressions)
---
## Usage
To build the addon, run the following commands:

```
npm i
npm run build
```

To run the dev server, run

```
npm i
npm run dev
```

## Examples Files
| Images | Description | Download |
| --- | --- | --- |
| <img src="./examples/Physics Platformer Examples 01 Getting started.png" width="100" /><img src="./examples/Physics Platformer Examples 02 Double jump.png" width="100" /><img src="./examples/Physics Platformer Examples 03 Wall slide.png" width="100" /><img src="./examples/Physics Platformer Examples 04 Wall jump.png" width="100" /><img src="./examples/Physics Platformer Examples 05 Push crates.png" width="100" /><img src="./examples/Physics Platformer Examples 06 Dash and bounce.png" width="100" /><img src="./examples/Physics Platformer Examples 07 Ice, mud and moon.png" width="100" /><img src="./examples/Physics Platformer Examples 08 Your own controls.png" width="100" /><img src="./examples/Physics Platformer Examples 09 Enemies.png" width="100" /><img src="./examples/Physics Platformer Examples 10 Animations.png" width="100" /><img src="./examples/Physics Platformer Examples 11 Jump-thru platforms.png" width="100" /><img src="./examples/Physics Platformer Examples 12 Slopes.png" width="100" /><img src="./examples/Physics Platformer Examples 13 Moving floors.png" width="100" /> | Physics Platformer Examples | [<img src="https://placehold.co/120x30/4493f8/FFF?text=Download&font=montserrat" width="120"/>](https://github.com/SalmanShhh/C3Addon_Physics_PlatformMovement/raw/refs/heads/main/examples/Physics%20Platformer%20Examples.c3p) |
| <img src="./examples/Physics Platformer More Examples 01 Sprint.png" width="100" /><img src="./examples/Physics Platformer More Examples 02 Glide.png" width="100" /><img src="./examples/Physics Platformer More Examples 03 Fans.png" width="100" /><img src="./examples/Physics Platformer More Examples 04 Ladder.png" width="100" /><img src="./examples/Physics Platformer More Examples 05 Freeze.png" width="100" /><img src="./examples/Physics Platformer More Examples 06 Jump settings.png" width="100" /><img src="./examples/Physics Platformer More Examples 07 Fall damage.png" width="100" /><img src="./examples/Physics Platformer More Examples 08 Triggers.png" width="100" /><img src="./examples/Physics Platformer More Examples 09 Cutscene.png" width="100" /><img src="./examples/Physics Platformer More Examples 10 Respawn.png" width="100" /><img src="./examples/Physics Platformer More Examples 11 Switch characters.png" width="100" /><img src="./examples/Physics Platformer More Examples 12 Touch buttons.png" width="100" /><img src="./examples/Physics Platformer More Examples 13 Jump on enemies.png" width="100" /> | Physics Platformer More Examples | [<img src="https://placehold.co/120x30/4493f8/FFF?text=Download&font=montserrat" width="120"/>](https://github.com/SalmanShhh/C3Addon_Physics_PlatformMovement/raw/refs/heads/main/examples/Physics%20Platformer%20More%20Examples.c3p) |
| <img src="./examples/Physics Platformer Navigation Graph Example 01 Chase the player.png" width="100" /><img src="./examples/Physics Platformer Navigation Graph Example 02 Patrol.png" width="100" /><img src="./examples/Physics Platformer Navigation Graph Example 03 Lift.png" width="100" /> | Physics Platformer Navigation Graph Example | [<img src="https://placehold.co/120x30/4493f8/FFF?text=Download&font=montserrat" width="120"/>](https://github.com/SalmanShhh/C3Addon_Physics_PlatformMovement/raw/refs/heads/main/examples/Physics%20Platformer%20Navigation%20Graph%20Example.c3p) |

---
## Properties
| Property Name | Description | Type |
| --- | --- | --- |
| Max speed | The fastest running speed, in pixels per second. | float |
| Acceleration | How quickly the character speeds up, in pixels per second per second. | float |
| Deceleration | How quickly the character stops, in pixels per second per second. Use a low value for slippery ice. | float |
| Jump strength | How fast the character leaves the floor when jumping, in pixels per second. Higher jumps higher. | float |
| Gravity | The character's own gravity, in pixels per second per second. It is added to the Physics world gravity, which is 500 unless you change it. | float |
| Max fall speed | The fastest falling speed, in pixels per second. | float |
| Max jumps | How many jumps are allowed before landing. 1 is a normal jump, 2 a double jump, 3 a triple jump. | integer |
| Default controls | Move with the left and right arrow keys and jump with the up arrow. Untick it for enemies, touch or your own keys, and use the Simulate control action. Always off for characters moved by Platformer Navigation Graph. | check |
| Enabled | Whether the behavior is on when the layout starts. | check |
| Variable jump height | Hold jump for a high jump, tap it for a short one. | check |
| Short jump (%) | How much upward speed is kept when jump is let go early. Lower makes a tap jump shorter. | float |
| Coyote time | How long after walking off a ledge the character can still jump, in seconds. 0 turns it off. | float |
| Jump buffer | How early jump can be pressed before landing, in seconds. 0 turns it off. | float |
| Wall slide | Slide slowly down a wall while pressing towards it. | check |
| Wall slide speed | The fastest speed while sliding down a wall, in pixels per second. | float |
| Wall jump | Allow jumping off walls. | check |
| Wall jump push | How fast a wall jump pushes away from the wall, in pixels per second. | float |
| Wall jump lock | How long after a wall jump the control towards the wall is ignored, in seconds. This stops the character climbing one wall. | float |
| Wall coyote time | How long after leaving a wall the character can still wall jump, in seconds. 0 turns it off. | float |
| Set up Physics | Sets the Physics behavior up for a character when the layout starts: Prevent rotation on, Friction 0 and Elasticity 0. | check |
| Slide on slopes | Slide down solid slopes, and walk up them more slowly. Untick to stand still and walk at full speed, like Platform. | check |
| Slope tolerance | How steep the ground can be and still count as floor, from 0 to 1. | float |
| Debug mode | Write what the behavior is doing to the browser console every tick. | check |


---
## Actions
| Action | Description | Params
| --- | --- | --- |
| Fall through | Drop down through the jump-thru platform the character is standing on. |  |
| Reset jumps | Give all jumps back without landing, e.g. after a bounce pad. |  |
| Set max jumps | Set how many jumps are allowed before landing. 2 is a double jump, 3 a triple jump. | Jumps             *(number)* <br> |
| Push | Add to the current speed while the player keeps control. For a push faster than Max speed, use Dash. | X             *(number)* <br>Y             *(number)* <br> |
| Dash | Move at a set speed for a short time, ignoring controls. Use for dashes, knockback and launch pads. | X             *(number)* <br>Y             *(number)* <br>Duration             *(number)* <br> |
| Set default controls | Turn the built-in arrow key controls on or off. | Enabled             *(boolean)* <br> |
| Set enabled | Turn the whole behavior on or off. | Enabled             *(boolean)* <br> |
| Set frozen | Hold the character still horizontally, vertically or both. | Direction             *(combo)* <br>Frozen             *(boolean)* <br> |
| Set ignoring input | Ignore all controls, e.g. during a cutscene. The character still falls and can be pushed. | Ignoring             *(boolean)* <br> |
| Set vector X | Set the horizontal speed. Positive moves right, negative moves left. | Vector X             *(number)* <br> |
| Set vector Y | Set the vertical speed. Use a negative value to bounce or launch the character upwards. | Vector Y             *(number)* <br> |
| Simulate control | Control the character from events, e.g. for touch, gamepad, custom keys or enemies. | Control             *(combo)* <br> |
| Stop | Stop all movement at once. |  |
| Set ability | Turn double jump, wall slide, wall jump, variable jump height or slide on slopes on or off. | Ability             *(combo)* <br>Enabled             *(boolean)* <br> |
| Set acceleration | Set how quickly the character speeds up. | Acceleration             *(number)* <br> |
| Set advanced setting | Fine-tune coyote time, jump buffer, short jumps, wall slide and wall jump. | Setting             *(combo)* <br>Value             *(number)* <br> |
| Set deceleration | Set how quickly the character stops. Use a low value for slippery ice. | Deceleration             *(number)* <br> |
| Set gravity | Set the character's own gravity, added to the Physics world gravity. | Gravity             *(number)* <br> |
| Set jump strength | Set how fast the character leaves the floor when jumping. Higher jumps higher. | Strength             *(number)* <br> |
| Set max fall speed | Set the fastest falling speed. Use a low value to glide. | Speed             *(number)* <br> |
| Set max speed | Set the fastest running speed. | Speed             *(number)* <br> |
| Set on floor | Treat the character as on or off the floor for a moment. Run every tick to keep it, e.g. for ladders. | On floor             *(boolean)* <br> |


---
## Conditions
| Condition | Description | Params
| --- | --- | --- |
| Can jump | True when pressing jump now would make the character jump. |  |
| Is falling | True while moving downwards in the air. |  |
| Is jumping | True while moving upwards in the air. |  |
| On jump | Triggered when the character jumps. Choose any jump, or only one kind. | Jump *(combo)* <br> |
| Compare speed | Compare the overall, horizontal or vertical speed. | Speed *(combo)* <br>Comparison *(cmp)* <br>Value *(number)* <br> |
| Is frozen | True when movement in this direction was frozen with Set frozen. | Direction *(combo)* <br> |
| Is dashing | True while a Dash action is still moving the character. |  |
| Is enabled | True when the behavior is enabled. |  |
| Is facing right | True when facing right. Invert it to check for facing left. |  |
| Is ignoring input | True when controls are being ignored. |  |
| Is moving | True when the character is moving in any direction. |  |
| On turned around | Triggered when the character turns to face the other way. Use it to mirror the sprite. |  |
| Is ability enabled | True when the chosen ability is turned on. | Ability *(combo)* <br> |
| Is on floor | True when standing on something. |  |
| Is by wall | True when touching a wall on the chosen side. | Side *(combo)* <br> |
| Is wall sliding | True while sliding down a wall. |  |
| On fell off ledge | Triggered when the character leaves the floor without jumping. |  |
| On hit ceiling | Triggered when the character bumps its head. |  |
| On landed | Triggered when the character lands on the floor. |  |
| On moved off wall | Triggered when the character stops touching a wall in the air, without wall jumping. |  |


---
## Expressions
| Expression | Description | Return Type | Params
| --- | --- | --- | --- |
| AirTime | Seconds since the character left the floor. 0 on the floor. | number |  | 
| JumpsRemaining | How many jumps are left before landing. | number |  | 
| AnimMode | What the character is doing: "Idle", "Moving", "Jumping", "Falling", "Wall sliding" or "Disabled". Give your animations these names and use it in Set animation. | string |  | 
| FacingDirection | 1 when facing right, -1 when facing left. | number |  | 
| MovingAngle | The angle the character is moving at, in degrees. 0 is right, 90 is down. | number |  | 
| Speed | The current overall speed, in pixels per second. | number |  | 
| VectorX | The current horizontal speed, in pixels per second. Negative is left. | number |  | 
| VectorY | The current vertical speed, in pixels per second. Negative is up. | number |  | 
| Acceleration | The current Acceleration setting. | number |  | 
| Deceleration | The current Deceleration setting. | number |  | 
| Gravity | The current Gravity setting. | number |  | 
| JumpStrength | The current Jump strength setting. | number |  | 
| MaxFallSpeed | The current Max fall speed setting. | number |  | 
| MaxSpeed | The current Max speed setting. | number |  | 
| FloorNormalAngle | The angle pointing straight out of the floor, in degrees. 270 is flat ground. Add 90 to tilt a sprite to match a slope. | number |  | 


---
## Changelog

**2.0.0.0**
- **Added:** - Default controls: arrow keys work without events, like Platform
- **Added:** - Set up Physics: sets Prevent rotation, Friction and Elasticity for you
- **Added:** - Set ability, Set advanced setting, Set default controls, Compare speed and On jump
- **Added:** - Jump-thru platforms work, and Fall through drops down through them
- **Added:** - Slide on slopes: a property and a Set ability option, off by default
- **Added:** - Example projects with one small layout per feature
- **Added:** - Works with Platformer Navigation Graph automatically. The ground also needs the Solid behavior
- **Changed:** - 27 actions, conditions and expressions combined into fewer ones. The old ones are deprecated and keep working
- **Changed:** - Friendlier names, e.g. Dash, Push, Is dashing, On fell off ledge
- **Changed:** - Properties reordered to match Platform. New objects start with Max speed 330, Jump strength 650 and Gravity 1000
- **Changed:** - Vector Y and Speed are 0 while standing still, like Platform
- **Changed:** - Existing projects: tick Slide on slopes to keep characters sliding down slopes
- **Changed:** - Existing projects: untick Default controls on enemies, or they follow the arrow keys
- **Changed:** - Existing projects: untick Set up Physics if you use your own Friction, Elasticity or Prevent rotation
- **Fixed:** - A single-jump character could jump in mid-air after walking off a ledge
- **Fixed:** - Jumps cut short at ledges and next to low walls
- **Fixed:** - Set vector Y, Push and Dash could not lift a character off the floor
- **Fixed:** - Is on floor stayed true for a moment after jumping
- **Fixed:** - Characters slid down solid slopes and walked up them slowly
- **Fixed:** - Characters fell off solid floors moving down, and could not jump from them
- **Fixed:** - Solid slopes moving up pushed characters sideways
- **Fixed:** - Characters caught on the seams between tiles or lifts
- **Fixed:** - Jumps cut short, and false landings, on walls made of tiles
- **Fixed:** - A character enabled in mid-air could jump once
- **Fixed:** - Set max jumps only took effect after landing
- **Fixed:** - Characters frozen in the air slowly sank
- **Fixed:** - Renaming the Physics behavior stopped the addon from working

**1.7.0.0**
- **Added:** - Wall Jump Input Lock property (default 0.15s) and "Set wall jump input lock" action: briefly ignores input toward the wall after a wall jump
- **Added:** - "Enabled" property (default On) to start the behavior disabled
- **Changed:** - A wall jump's horizontal push can exceed Max Speed and eases off at the Deceleration rate (other speed above Max Speed still snaps to it, as before)
- **Changed:** - Contact classification measures from the bounding box (works with any origin)
- **Changed:** - Properties reordered: Debug Mode first, Wall Jump Input Lock beside the other wall jump settings, Enabled last. Existing projects keep their values
- **Changed:** - Migration: with contact grace working again, Is on floor / Is on wall stay true ~0.05s after contact ends, so On fallen off fires ~3 frames later than in 1.6.x. Set contact grace to 0 to restore 1.6.x timing
- **Fixed:** - Wall slide / wall jump with box collision shapes (wall corners were read as floor + ceiling)
- **Fixed:** - Jumping while pressed against a wall (false ceiling bonk)
- **Fixed:** - Wall detection on mirrored/flipped sprites
- **Fixed:** - Floor/wall detection with non-centered image origins (e.g. bottom-center)
- **Fixed:** - Contact grace had no effect since 1.6.0
- **Fixed:** - No phantom landing when spawned, re-enabled or loaded in mid-air
- **Fixed:** - Contact grace and wall jump lock saved/loaded; older saves keep the object's property values

**1.6.1.0**
- **Added:** - Contact Grace is viewable and editable in the Debugger

**1.6.0.0**
- **Added:** - "ContactGrace" expression, returns the current grace duration
- **Added:** - "Set contact grace" action, change the grace window at runtime

**1.5.1.0**
- **Added:** - Added ACEs with Floor Normal (approximation)
- **Changed:** - Improve Wall Detection (Slop Tolerance variable actually works)
- **Changed:** - The 2-frame grace delays real "fallen off edge" detection (to help mitigate issues from Box2D contact jitters)
- **Fixed:** - fix landing bounce (atches residual bounce regardless of the Physics behaviour settings)

**1.5.0.0**
- **Added:** - Add Actions to Toggle whether character is touching a ceiling.
- **Changed:** - Knockback, given a more descriptive name to understand its versatility better. "Driven Movement"

**1.4.3.0**
- **Added:** - Add wall-coyote support and improve ACE docs/usability hints.
- **Added:** - Add IsAbilityEnabled to include the new wall Coyote Time.
- **Added:** -
- **Fixed:** - refine descriptions across many conditions, actions and expressions to provide clearer usage hints

**1.4.2.0**
- **Changed:** Rename the knockback feature to a more general "driven move"

**1.4.1.0**
- **Added:** - Adds animation-mode.
- **Added:** - knockback conditions/expressions.
- **Added:** - improve robustness of floor/wall detection across collision shapes.
- **Added:** - Debugger properties are editable.
- **Added:** - ACE to overwrite whether character is "on the Floor" (Grounded)

**1.4.0.0**
- **Added:** - Adds animation-mode.
- **Added:** - knockback conditions/expressions.
- **Added:** - improve robustness of floor/wall detection across collision shapes.
- **Added:** - Debugger properties are editable.
- **Added:** - ACE to overwrite whether character is "on the Floor" (Grounded)

**1.3.0.0**
- **Added:** - Add Scripting Support
- **Added:** - Debugger support, shows same properties as the built-in Platform Movement Behavior.

**1.2.0.0**
- **Added:** Introduce a public scripting API  This change centralizes buff/stat logic for easier maintenance and enables direct use from C3 JS Scripting + Update Guide accordingly.

**1.1.0.1**

**1.1.0.0**
- **Added:** Initial feature spec for the Addon.

**0.0.0.0**
- **Added:** Initial release.

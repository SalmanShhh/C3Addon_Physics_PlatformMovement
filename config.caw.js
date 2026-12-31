import {
  ADDON_CATEGORY,
  ADDON_TYPE,
  PLUGIN_TYPE,
  PROPERTY_TYPE,
} from "./template/enums.js";
import _version from "./version.js";
export const addonType = ADDON_TYPE.BEHAVIOR;
export const type = PLUGIN_TYPE.OBJECT;
export const id = "salmanshh_platformer_physics";
export const name = "Physics Platformer";
export const version = _version;
export const minConstructVersion = undefined;
export const author = "SalmanShh";
export const website = "https://www.construct.net";
export const documentation = "https://www.construct.net";
export const description = "Platform movement for Physics objects: run, jump, wall jump and push things around. Add it together with the Physics behavior.";
export const category = ADDON_CATEGORY.MOVEMENTS;

export const hasDomside = false;
export const files = {
  extensionScript: {
    enabled: false, // set to false to disable the extension script
    watch: true, // set to true to enable live reload on changes during development
    targets: ["x86", "x64"],
    // you don't need to change this, the build step will rename the dll for you. Only change this if you change the name of the dll exported by Visual Studio
    name: "MyExtension",
  },
  fileDependencies: [],
  remoteFileDependencies: [
    // {
    //   src: "https://example.com/api.js", // Must use https:// or same-protocol // URLs. http:// is not allowed.
    //   type: "" // Optional: "" or "module". Empty string or omit for classic script.
    // }
  ],
  cordovaPluginReferences: [],
  cordovaResourceFiles: [],
};

export const aceCategories = {
  Movement: "Movement",
  Jumping: "Jumping",
  Surfaces: "Floor and walls",
  Settings: "Settings",
  Deprecated: "Deprecated",
};

export const info = {
  Set: {
    CanBeBundled: true,
    IsDeprecated: false,
    GooglePlayServicesEnabled: false,
    IsOnlyOneAllowed: true,
    IsResizable: false,
    IsRotatable: false,
    Is3D: false,
    HasImage: false,
    IsTiled: false,
    SupportsZElevation: false,
    SupportsColor: false,
    SupportsEffects: false,
    MustPreDraw: false,
    IsSingleGlobal: false,
  },
  AddCommonACEs: {
    Position: false,
    SceneGraph: false,
    Size: false,
    Angle: false,
    Appearance: false,
    ZOrder: false,
  },
};

export const properties = [
  // The first rows match the built-in Platform behavior: same names, order and feel.
  // Projects store values by id, so rows can move but an id must never change.
  // src/runtime/instance.js looks values up by id.
  // Do not add PROPERTY_TYPE.GROUP rows: behaviors do not support them, and the
  // editor crashes as soon as an object with this behavior is selected.
  {
    type: PROPERTY_TYPE.FLOAT,
    id: "maxSpeed",
    name: "Max speed",
    desc: "The fastest running speed, in pixels per second.",
    options: { initialValue: 330, minValue: 0 },
  },
  {
    type: PROPERTY_TYPE.FLOAT,
    id: "acceleration",
    name: "Acceleration",
    desc: "How quickly the character speeds up, in pixels per second per second.",
    options: { initialValue: 1500, minValue: 0 },
  },
  {
    type: PROPERTY_TYPE.FLOAT,
    id: "deceleration",
    name: "Deceleration",
    desc: "How quickly the character stops, in pixels per second per second. Use a low value for slippery ice.",
    options: { initialValue: 1500, minValue: 0 },
  },
  {
    type: PROPERTY_TYPE.FLOAT,
    id: "jumpStrength",
    name: "Jump strength",
    desc: "How fast the character leaves the floor when jumping, in pixels per second. Higher jumps higher.",
    options: { initialValue: 650, minValue: 0 },
  },
  {
    type: PROPERTY_TYPE.FLOAT,
    id: "gravity",
    name: "Gravity",
    desc: "The character's own gravity, in pixels per second per second. It is added to the Physics world gravity, which is 500 unless you change it.",
    options: { initialValue: 1000 },
  },
  {
    type: PROPERTY_TYPE.FLOAT,
    id: "maxFallSpeed",
    name: "Max fall speed",
    desc: "The fastest falling speed, in pixels per second.",
    options: { initialValue: 1000, minValue: 0 },
  },
  {
    type: PROPERTY_TYPE.INTEGER,
    id: "maxJumps",
    name: "Max jumps",
    desc: "How many jumps are allowed before landing. 1 is a normal jump, 2 a double jump, 3 a triple jump.",
    options: { initialValue: 1, minValue: 0 },
  },
  {
    type: PROPERTY_TYPE.CHECK,
    id: "defaultControls",
    name: "Default controls",
    desc: "Move with the left and right arrow keys and jump with the up arrow. Untick it for enemies, touch or your own keys, and use the Simulate control action. Always off for characters moved by Platformer Navigation Graph.",
    options: { initialValue: true },
  },
  {
    type: PROPERTY_TYPE.CHECK,
    id: "enabled",
    name: "Enabled",
    desc: "Whether the behavior is on when the layout starts.",
    options: { initialValue: true },
  },
  {
    type: PROPERTY_TYPE.CHECK,
    id: "variableJumpHeight",
    name: "Variable jump height",
    desc: "Hold jump for a high jump, tap it for a short one.",
    options: { initialValue: true },
  },
  {
    type: PROPERTY_TYPE.FLOAT,
    id: "jumpReleaseDamping",
    name: "Short jump (%)",
    desc: "How much upward speed is kept when jump is let go early. Lower makes a tap jump shorter.",
    options: { initialValue: 50, minValue: 0 },
  },
  {
    type: PROPERTY_TYPE.FLOAT,
    id: "coyoteTime",
    name: "Coyote time",
    desc: "How long after walking off a ledge the character can still jump, in seconds. 0 turns it off.",
    options: { initialValue: 0.1, minValue: 0 },
  },
  {
    type: PROPERTY_TYPE.FLOAT,
    id: "jumpBuffer",
    name: "Jump buffer",
    desc: "How early jump can be pressed before landing, in seconds. 0 turns it off.",
    options: { initialValue: 0.1, minValue: 0 },
  },
  {
    type: PROPERTY_TYPE.CHECK,
    id: "wallSlide",
    name: "Wall slide",
    desc: "Slide slowly down a wall while pressing towards it.",
    options: { initialValue: false },
  },
  {
    type: PROPERTY_TYPE.FLOAT,
    id: "wallSlideSpeed",
    name: "Wall slide speed",
    desc: "The fastest speed while sliding down a wall, in pixels per second.",
    options: { initialValue: 80, minValue: 0 },
  },
  {
    type: PROPERTY_TYPE.CHECK,
    id: "wallJump",
    name: "Wall jump",
    desc: "Allow jumping off walls.",
    options: { initialValue: false },
  },
  {
    type: PROPERTY_TYPE.FLOAT,
    id: "wallJumpStrength",
    name: "Wall jump push",
    desc: "How fast a wall jump pushes away from the wall, in pixels per second.",
    options: { initialValue: 450, minValue: 0 },
  },
  {
    type: PROPERTY_TYPE.FLOAT,
    id: "wallJumpLock",
    name: "Wall jump lock",
    desc: "How long after a wall jump the control towards the wall is ignored, in seconds. This stops the character climbing one wall.",
    options: { initialValue: 0.15, minValue: 0 },
  },
  {
    type: PROPERTY_TYPE.FLOAT,
    id: "wallCoyoteTime",
    name: "Wall coyote time",
    desc: "How long after leaving a wall the character can still wall jump, in seconds. 0 turns it off.",
    options: { initialValue: 0, minValue: 0 },
  },
  {
    type: PROPERTY_TYPE.CHECK,
    id: "setupPhysics",
    name: "Set up Physics",
    desc: "Sets the Physics behavior up for a character when the layout starts: Prevent rotation on, Friction 0 and Elasticity 0.",
    options: { initialValue: true },
  },
  {
    type: PROPERTY_TYPE.CHECK,
    id: "slideOnSlopes",
    name: "Slide on slopes",
    desc: "Slide down solid slopes, and walk up them more slowly. Untick to stand still and walk at full speed, like Platform.",
    options: { initialValue: false },
  },
  {
    type: PROPERTY_TYPE.FLOAT,
    id: "slopeTolerance",
    name: "Slope tolerance",
    desc: "How steep the ground can be and still count as floor, from 0 to 1.",
    options: { initialValue: 0.35, minValue: 0 },
  },
  {
    type: PROPERTY_TYPE.CHECK,
    id: "debugMode",
    name: "Debug mode",
    desc: "Write what the behavior is doing to the browser console every tick.",
    options: { initialValue: false },
  },
];

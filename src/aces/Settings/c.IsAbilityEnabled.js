export const config = {
  listName: "Is ability enabled",
  displayText: "{my} {0} is enabled",
  description: "True when the chosen ability is turned on.",
  isInvertible: true,
  params: [
    {
      id: "ability",
      name: "Ability",
      desc: "The ability to check.",
      type: "combo",
      initialValue: "double_jump",
      items: [
        { coyote_time: "coyote time" },
        { wall_coyote_time: "wall coyote time" },
        { wall_sliding: "wall slide" },
        { wall_jump: "wall jump" },
        { variable_jump: "variable jump height" },
        { double_jump: "double jump" },
        { slope_sliding: "slide on slopes" },
      ],
    },
  ],
};

export const expose = true;

export default function (ability) {
  // New items go at the end: scripts may pass the index.
  const keys = ["coyote_time", "wall_coyote_time", "wall_sliding", "wall_jump", "variable_jump", "double_jump", "slope_sliding"];
  const key = keys[ability] ?? keys[0];
  switch (key) {
    case "coyote_time":       return this._coyoteTime > 0;
    case "wall_coyote_time":  return this._wallCoyoteTime > 0;
    case "wall_sliding":      return this._wallSlide;
    case "wall_jump":         return this._wallJump;
    case "variable_jump":     return this._variableJump;
    case "double_jump":       return this._maxJumps >= 2;
    case "slope_sliding":     return this._slideOnSlopes;
    default: return false;
  }
}

export const config = {
  listName: "Set ability",
  displayText: "{my}: Set {0} enabled: {1}",
  description: "Turn double jump, wall slide, wall jump, variable jump height or slide on slopes on or off.",
  params: [
    {
      id: "ability",
      name: "Ability",
      desc: "The ability to change. Double jump sets Max jumps to 2 or 1.",
      type: "combo",
      initialValue: "double_jump",
      items: [
        { double_jump: "double jump" },
        { wall_sliding: "wall slide" },
        { wall_jump: "wall jump" },
        { variable_jump: "variable jump height" },
        { slope_sliding: "slide on slopes" },
      ],
    },
    {
      id: "enabled",
      name: "Enabled",
      desc: "Tick to turn the ability on, untick to turn it off.",
      type: "boolean",
      initialValue: "true",
    },
  ],
};

export const expose = true;

const ABILITIES = ["double_jump", "wall_sliding", "wall_jump", "variable_jump", "slope_sliding"];

export default function (ability, enabled) {
  this.setAbilityEnabled(ABILITIES[ability], enabled);
}

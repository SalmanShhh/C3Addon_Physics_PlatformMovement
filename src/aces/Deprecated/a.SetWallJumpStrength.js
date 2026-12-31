export const config = {
  deprecated: true,
  listName: "Set wall jump strength",
  displayText: "(DEPRECATED) {my}: Set wall jump strength to {0}",
  description: "Deprecated. Use \"Set advanced setting\" instead.",
  params: [
    {
      id: "strength",
      name: "Strength",
      desc: "Horizontal wall jump impulse in px/s.",
      type: "number",
      initialValue: "450",
    },
  ],
};

export const expose = true;

export default function (strength) {
  this.setWallJumpStrength(strength);
}

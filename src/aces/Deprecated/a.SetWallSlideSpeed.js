export const config = {
  deprecated: true,
  listName: "Set wall slide speed",
  displayText: "(DEPRECATED) {my}: Set wall slide speed to {0}",
  description: "Deprecated. Use \"Set advanced setting\" instead.",
  params: [
    {
      id: "speed",
      name: "Speed",
      desc: "Maximum fall speed (px/s) while wall sliding.",
      type: "number",
      initialValue: "80",
    },
  ],
};

export const expose = true;

export default function (speed) {
  this.setWallSlideSpeed(speed);
}

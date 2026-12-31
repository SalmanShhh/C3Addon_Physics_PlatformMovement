export const config = {
  deprecated: true,
  listName: "Set jump release damping",
  displayText: "(DEPRECATED) {my}: Set jump release damping to {0}%",
  description: "Deprecated. Use \"Set advanced setting\" instead.",
  params: [
    {
      id: "percent",
      name: "Damping %",
      desc: "Percentage of upward velocity to keep on jump release (0-100). Default is 50.",
      type: "number",
      initialValue: "50",
    },
  ],
};

export const expose = true;

export default function (percent) {
  this.setJumpReleaseDamping(percent);
}

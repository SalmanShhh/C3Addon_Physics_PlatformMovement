export const config = {
  listName: "Push",
  displayText: "{my}: Push by ({0}, {1})",
  description: "Add to the current speed while the player keeps control. For a push faster than Max speed, use Dash.",
  params: [
    {
      id: "vx",
      name: "X",
      desc: "Speed to add horizontally, in pixels per second. Negative is left.",
      type: "number",
      initialValue: "0",
    },
    {
      id: "vy",
      name: "Y",
      desc: "Speed to add vertically, in pixels per second. Negative is up.",
      type: "number",
      initialValue: "0",
    },
  ],
};

export const expose = true;

export default function (vx, vy) {
  this.applyImpulse(vx, vy);
}

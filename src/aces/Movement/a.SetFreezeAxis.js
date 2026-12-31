export const config = {
  listName: "Set frozen",
  displayText: "{my}: Set {0} movement frozen: {1}",
  description: "Hold the character still horizontally, vertically or both.",
  params: [
    {
      id: "axis",
      name: "Direction",
      desc: "Which movement to freeze.",
      type: "combo",
      initialValue: "both",
      items: [
        { horizontal: "Horizontal" },
        { vertical: "Vertical" },
        { both: "All" },
      ],
    },
    {
      id: "freeze",
      name: "Frozen",
      desc: "Tick to freeze, untick to move again.",
      type: "boolean",
      initialValue: "true",
    },
  ],
};

export const expose = true;

export default function (axis, freeze) {
  this.setFreezeAxis(axis, freeze);
}

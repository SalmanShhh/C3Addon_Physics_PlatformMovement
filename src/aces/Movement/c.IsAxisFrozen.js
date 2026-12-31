export const config = {
  listName: "Is frozen",
  displayText: "{my} {0} movement is frozen",
  description: "True when movement in this direction was frozen with Set frozen.",
  isInvertible: true,
  params: [
    {
      id: "axis",
      name: "Direction",
      desc: "Which movement to check.",
      type: "combo",
      initialValue: "horizontal",
      items: [
        { horizontal: "Horizontal" },
        { vertical: "Vertical" },
      ],
    },
  ],
};

export const expose = true;

export default function (axis) {
  const keys = ["horizontal", "vertical"];
  const key = keys[axis] || keys[0];
  if (key === "horizontal") return this._freezeX;
  return this._freezeY;
}

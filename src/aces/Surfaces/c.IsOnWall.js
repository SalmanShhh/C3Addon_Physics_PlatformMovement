export const config = {
  listName: "Is by wall",
  displayText: "{my} is by wall ({0})",
  description: "True when touching a wall on the chosen side.",
  isInvertible: true,
  params: [
    {
      id: "side",
      name: "Side",
      desc: "Which side to check for a wall.",
      type: "combo",
      initialValue: "either",
      items: [
        { left: "left" },
        { right: "right" },
        { either: "either side" },
      ],
    },
  ],
};

export const expose = true;

export default function (side) {
  const keys = ["left", "right", "either"];
  const key = keys[side] || keys[0];
  switch (key) {
    case "left": return this._onWallLeft;
    case "right": return this._onWallRight;
    case "either": return this._onWallLeft || this._onWallRight;
    default: return false;
  }
}

export const config = {
  listName: "Compare speed",
  displayText: "{my} {0} {1} {2}",
  description: "Compare the overall, horizontal or vertical speed.",
  params: [
    {
      id: "which",
      name: "Speed",
      desc: "Which speed to compare.",
      type: "combo",
      initialValue: "speed",
      items: [
        { speed: "Speed" },
        { vector_x: "Vector X" },
        { vector_y: "Vector Y" },
      ],
    },
    {
      id: "comparison",
      name: "Comparison",
      desc: "How to compare the speed.",
      type: "cmp",
    },
    {
      id: "value",
      name: "Value",
      desc: "Pixels per second. Vector X is negative when moving left, vector Y is negative when moving up.",
      type: "number",
      initialValue: "0",
    },
  ],
};

export const expose = true;

export default function (which, comparison, value) {
  if (!this._phys) return false;
  const current = [this.speed, this.vectorX, this.vectorY][which] ?? this.speed;
  switch (comparison) {
    case 0: return current === value;
    case 1: return current !== value;
    case 2: return current < value;
    case 3: return current <= value;
    case 4: return current > value;
    case 5: return current >= value;
    default: return false;
  }
}

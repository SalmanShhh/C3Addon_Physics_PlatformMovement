export const config = {
  deprecated: true,
  listName: "Compare vector Y",
  displayText: "(DEPRECATED) {my}: Vector Y {0} {1}",
  description: "Deprecated. Use \"Compare speed\" with Vector Y instead.",
  params: [
    {
      id: "comparison",
      name: "Comparison",
      desc: "Comparison operator.",
      type: "combo",
      initialValue: "less",
      items: [
        { less: "<" },
        { less_eq: "≤" },
        { equal: "=" },
        { greater_eq: "≥" },
        { greater: ">" },
      ],
    },
    {
      id: "value",
      name: "Vector Y",
      desc: "Value to compare against.",
      type: "number",
      initialValue: "0",
    },
  ],
};

export const expose = true;

export default function (comparison, value) {
  if (!this._phys) return false;
  const vy = this.vectorY;
  const ops = ["less", "less_eq", "equal", "greater_eq", "greater"];
  const op = ops[comparison] || ops[0];
  switch (op) {
    case "less": return vy < value;
    case "less_eq": return vy <= value;
    case "equal": return vy === value;
    case "greater_eq": return vy >= value;
    case "greater": return vy > value;
    default: return false;
  }
}

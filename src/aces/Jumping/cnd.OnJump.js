export const config = {
  isTrigger: true,
  listName: "On jump",
  displayText: "{my} On jump ({0})",
  description: "Triggered when the character jumps. Choose any jump, or only one kind.",
  params: [
    {
      id: "type",
      name: "Jump",
      desc: "Which kind of jump to trigger for.",
      type: "combo",
      initialValue: "any",
      items: [
        { any: "any" },
        { floor: "from floor" },
        { double: "double jump" },
        { wall: "wall jump" },
      ],
    },
  ],
};

export const expose = true;

const JUMP_TYPES = ["any", "floor", "double", "wall"];

export default function (type) {
  const wanted = JUMP_TYPES[type] ?? "any";
  return wanted === "any" || this._lastJumpType === wanted;
}

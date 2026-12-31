export const config = {
  listName: "Set on floor",
  displayText: "{my}: Set on floor: {0}",
  description: "Treat the character as on or off the floor for a moment. Run every tick to keep it, e.g. for ladders.",
  params: [
    {
      id: "onFloor",
      name: "On floor",
      desc: "Tick for on the floor, untick for in the air.",
      type: "boolean",
      initialValue: "true",
    },
  ],
};

export const expose = true;

export default function (onFloor) {
  this.setOnFloor(onFloor);
}

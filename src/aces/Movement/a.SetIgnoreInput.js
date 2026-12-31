export const config = {
  listName: "Set ignoring input",
  displayText: "{my}: Set ignoring input: {0}",
  description: "Ignore all controls, e.g. during a cutscene. The character still falls and can be pushed.",
  params: [
    {
      id: "ignore",
      name: "Ignoring",
      desc: "Tick to ignore controls, untick to respond to them again.",
      type: "boolean",
      initialValue: "true",
    },
  ],
};

export const expose = true;

export default function (ignore) {
  this.setIgnoreInput(ignore);
}

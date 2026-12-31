export const config = {
  listName: "Set max jumps",
  displayText: "{my}: Set max jumps to {0}",
  description: "Set how many jumps are allowed before landing. 2 is a double jump, 3 a triple jump.",
  params: [
    {
      id: "count",
      name: "Jumps",
      desc: "Number of jumps, counting the first one from the floor.",
      type: "number",
      initialValue: "2",
    },
  ],
};

export const expose = true;

export default function (count) {
  this.setMaxJumps(count);
}

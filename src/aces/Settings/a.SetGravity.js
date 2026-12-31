export const config = {
  listName: "Set gravity",
  displayText: "{my}: Set gravity to {0}",
  description: "Set the character's own gravity, added to the Physics world gravity.",
  params: [
    {
      id: "gravity",
      name: "Gravity",
      desc: "Gravity, in pixels per second per second. 0 uses only the Physics world gravity.",
      type: "number",
      initialValue: "1000",
    },
  ],
};

export const expose = true;

export default function (gravity) {
  this.setGravity(gravity);
}

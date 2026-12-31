export const config = {
  listName: "Set deceleration",
  displayText: "{my}: Set deceleration to {0}",
  description: "Set how quickly the character stops. Use a low value for slippery ice.",
  params: [
    {
      id: "decel",
      name: "Deceleration",
      desc: "Deceleration, in pixels per second per second.",
      type: "number",
      initialValue: "1500",
    },
  ],
};

export const expose = true;

export default function (decel) {
  this.setDeceleration(decel);
}

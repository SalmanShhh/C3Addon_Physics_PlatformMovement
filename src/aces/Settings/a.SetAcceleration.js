export const config = {
  listName: "Set acceleration",
  displayText: "{my}: Set acceleration to {0}",
  description: "Set how quickly the character speeds up.",
  params: [
    {
      id: "accel",
      name: "Acceleration",
      desc: "Acceleration, in pixels per second per second.",
      type: "number",
      initialValue: "1500",
    },
  ],
};

export const expose = true;

export default function (accel) {
  this.setAcceleration(accel);
}

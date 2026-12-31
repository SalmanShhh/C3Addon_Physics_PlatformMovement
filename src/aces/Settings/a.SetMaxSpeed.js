export const config = {
  listName: "Set max speed",
  displayText: "{my}: Set max speed to {0}",
  description: "Set the fastest running speed.",
  params: [
    {
      id: "speed",
      name: "Speed",
      desc: "Maximum speed, in pixels per second.",
      type: "number",
      initialValue: "330",
    },
  ],
};

export const expose = true;

export default function (speed) {
  this.setMaxSpeed(speed);
}

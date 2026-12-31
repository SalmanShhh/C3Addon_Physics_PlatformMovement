export const config = {
  listName: "Set max fall speed",
  displayText: "{my}: Set max fall speed to {0}",
  description: "Set the fastest falling speed. Use a low value to glide.",
  params: [
    {
      id: "speed",
      name: "Speed",
      desc: "Maximum fall speed, in pixels per second.",
      type: "number",
      initialValue: "1000",
    },
  ],
};

export const expose = true;

export default function (speed) {
  this.setMaxFallSpeed(speed);
}

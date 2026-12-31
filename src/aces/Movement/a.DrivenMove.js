export const config = {
  listName: "Dash",
  displayText: "{my}: Dash at ({0}, {1}) for {2} seconds",
  description: "Move at a set speed for a short time, ignoring controls. Use for dashes, knockback and launch pads.",
  params: [
    {
      id: "vx",
      name: "X",
      desc: "Horizontal speed, in pixels per second. Negative is left. Can be faster than Max speed.",
      type: "number",
      initialValue: "600",
    },
    {
      id: "vy",
      name: "Y",
      desc: "Vertical speed at the start, in pixels per second. Negative is up.",
      type: "number",
      initialValue: "0",
    },
    {
      id: "duration",
      name: "Duration",
      desc: "How long the dash lasts, in seconds.",
      type: "number",
      initialValue: "0.2",
    },
  ],
};

export const expose = true;

export default function (vx, vy, duration) {
  this.drivenVelocity(vx, vy, duration);
}

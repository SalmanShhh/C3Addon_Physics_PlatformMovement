export const config = {
  listName: "Simulate control",
  displayText: "{my}: Simulate {0} pressed",
  description: "Control the character from events, e.g. for touch, gamepad, custom keys or enemies.",
  params: [
    {
      id: "control",
      name: "Control",
      desc: "The control to press. Run it every tick while the control is held, e.g. under 'Key is down'. Letting go of Jump is detected for you.",
      type: "combo",
      initialValue: "left",
      items: [
        { left: "Left" },
        { right: "Right" },
        { jump: "Jump" },
        { jump_release: "Jump release" },
        { stop: "Stop" },
      ],
    },
  ],
};

export const expose = true;

export default function (control) {
  this.simulateControl(control);
}

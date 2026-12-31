export const config = {
  listName: "Set default controls",
  displayText: "{my}: Set default controls: {0}",
  description: "Turn the built-in arrow key controls on or off.",
  params: [
    {
      id: "enabled",
      name: "Enabled",
      desc: "Tick to use the arrow keys to move and Up to jump.",
      type: "boolean",
      initialValue: "true",
    },
  ],
};

export const expose = true;

export default function (enabled) {
  this.setDefaultControls(enabled);
}

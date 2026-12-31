export const config = {
  listName: "Set enabled",
  displayText: "{my}: Set enabled: {0}",
  description: "Turn the whole behavior on or off.",
  params: [
    {
      id: "enabled",
      name: "Enabled",
      desc: "Tick to enable, untick to disable.",
      type: "boolean",
      initialValue: "true",
    },
  ],
};

export const expose = true;

export default function (enabled) {
  this.setEnabled(enabled);
}

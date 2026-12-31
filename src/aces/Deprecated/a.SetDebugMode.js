export const config = {
  deprecated: true,
  listName: "Set debug mode",
  displayText: "(DEPRECATED) {my}: Set debug mode to {0}",
  description: "Deprecated. Use the Debug mode property instead.",
  params: [
    {
      id: "enabled",
      name: "Enabled",
      desc: "Whether debug mode is active.",
      type: "boolean",
      initialValue: "false",
    },
  ],
};

export const expose = true;

export default function (enabled) {
  this.setDebugMode(enabled);
}

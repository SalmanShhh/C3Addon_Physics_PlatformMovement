export const config = {
  deprecated: true,
  listName: "Set variable jump height",
  displayText: "(DEPRECATED) {my}: Set variable jump height to {0}",
  description: "Deprecated. Use \"Set ability\" instead.",
  params: [
    {
      id: "enabled",
      name: "Enabled",
      desc: "Whether variable jump height is active.",
      type: "boolean",
      initialValue: "true",
    },
  ],
};

export const expose = true;

export default function (enabled) {
  this.setVariableJumpHeight(enabled);
}

export const config = {
  deprecated: true,
  listName: "Set wall jump",
  displayText: "(DEPRECATED) {my}: Set wall jump to {0}",
  description: "Deprecated. Use \"Set ability\" instead.",
  params: [
    {
      id: "enabled",
      name: "Enabled",
      desc: "Enable wall jumping.",
      type: "boolean",
      initialValue: "false",
    },
  ],
};

export const expose = true;

export default function (enabled) {
  this.setWallJump(enabled);
}

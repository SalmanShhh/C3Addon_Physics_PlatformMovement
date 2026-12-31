export const config = {
  deprecated: true,
  listName: "Set wall slide",
  displayText: "(DEPRECATED) {my}: Set wall slide to {0}",
  description: "Deprecated. Use \"Set ability\" instead.",
  params: [
    {
      id: "enabled",
      name: "Enabled",
      desc: "Enable wall sliding.",
      type: "boolean",
      initialValue: "false",
    },
  ],
};

export const expose = true;

export default function (enabled) {
  this.setWallSlide(enabled);
}

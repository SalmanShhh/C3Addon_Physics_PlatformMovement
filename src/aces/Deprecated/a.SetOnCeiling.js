export const config = {
  deprecated: true,
  listName: "Set on ceiling",
  displayText: "(DEPRECATED) {my}: Set on ceiling to {0}",
  description: "Deprecated. Use \"Set vector Y\" with 0 to stop a jump instead.",
  params: [
    {
      id: "onCeiling",
      name: "On ceiling",
      desc: "True to force the character to be considered touching a ceiling.",
      type: "boolean",
      initialValue: "true",
    },
  ],
};

export const expose = true;

export default function (onCeiling) {
  this.setOnCeiling(onCeiling);
}

export const config = {
  deprecated: true,
  listName: "Is on ceiling",
  displayText: "(DEPRECATED) {my}: Is on ceiling",
  description: "Deprecated. Use \"On hit ceiling\" instead.",
  isInvertible: true,
  params: [],
};

export const expose = true;

export default function () {
  return this._onCeiling;
}

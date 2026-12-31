export const config = {
  deprecated: true,
  isTrigger: true,
  listName: "On double jumped",
  displayText: "(DEPRECATED) {my}: On double jumped",
  description: "Deprecated. Use \"On jump\" with double jump instead.",
  params: [],
};

export const expose = true;

export default function () {
  return true;
}

export const config = {
  deprecated: true,
  isTrigger: true,
  listName: "On jumped",
  displayText: "(DEPRECATED) {my}: On jumped",
  description: "Deprecated. Use \"On jump\" instead.",
  params: [],
};

export const expose = true;

export default function () {
  return true;
}

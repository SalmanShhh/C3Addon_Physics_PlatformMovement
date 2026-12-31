export const config = {
  deprecated: true,
  isTrigger: true,
  listName: "On wall jumped",
  displayText: "(DEPRECATED) {my}: On wall jumped",
  description: "Deprecated. Use \"On jump\" with wall jump instead.",
  params: [],
};

export const expose = true;

export default function () {
  return true;
}

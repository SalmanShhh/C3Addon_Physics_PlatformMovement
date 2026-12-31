export const config = {
  listName: "Is enabled",
  displayText: "{my} is enabled",
  description: "True when the behavior is enabled.",
  isInvertible: true,
  params: [],
};

export const expose = true;

export default function () {
  return this._enabled;
}

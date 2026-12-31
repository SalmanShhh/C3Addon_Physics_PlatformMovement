export const config = {
  listName: "Is ignoring input",
  displayText: "{my} is ignoring input",
  description: "True when controls are being ignored.",
  isInvertible: true,
  params: [],
};

export const expose = true;

export default function () {
  return this._ignoreInput;
}

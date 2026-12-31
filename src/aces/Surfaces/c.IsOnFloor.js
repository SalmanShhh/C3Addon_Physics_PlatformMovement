export const config = {
  listName: "Is on floor",
  displayText: "{my} is on floor",
  description: "True when standing on something.",
  isInvertible: true,
  params: [],
};

export const expose = true;

export default function () {
  return this._onFloor;
}

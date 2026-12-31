export const config = {
  listName: "Is falling",
  displayText: "{my} is falling",
  description: "True while moving downwards in the air.",
  isInvertible: true,
  params: [],
};

export const expose = true;

export default function () {
  if (!this._phys) return false;
  return !this._onFloor && this.vectorY > 0;
}

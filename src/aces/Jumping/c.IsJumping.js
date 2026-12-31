export const config = {
  listName: "Is jumping",
  displayText: "{my} is jumping",
  description: "True while moving upwards in the air.",
  isInvertible: true,
  params: [],
};

export const expose = true;

export default function () {
  if (!this._phys) return false;
  return !this._onFloor && this.vectorY < 0;
}

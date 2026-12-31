export const config = {
  listName: "Is moving",
  displayText: "{my} is moving",
  description: "True when the character is moving in any direction.",
  isInvertible: true,
  params: [],
};

export const expose = true;

export default function () {
  if (!this._phys) return false;
  const vx = this.vectorX;
  const vy = this.vectorY;
  return Math.sqrt(vx * vx + vy * vy) > 0.5;
}

export const config = {
  returnType: "number",
  description: "The current overall speed, in pixels per second.",
  params: [],
};

export const expose = true;

export default function () {
  if (!this._phys) return 0;
  const vx = this.vectorX;
  const vy = this.vectorY;
  return Math.sqrt(vx * vx + vy * vy);
}

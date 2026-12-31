export const config = {
  returnType: "number",
  description: "The angle the character is moving at, in degrees. 0 is right, 90 is down.",
  params: [],
};

export const expose = true;

export default function () {
  if (!this._phys) return 0;
  const vx = this.vectorX;
  const vy = this.vectorY;
  if (Math.abs(vx) < 0.001 && Math.abs(vy) < 0.001) return 0;
  return (Math.atan2(vy, vx) * 180) / Math.PI;
}

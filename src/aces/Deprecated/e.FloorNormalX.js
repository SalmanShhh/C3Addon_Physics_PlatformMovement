export const config = {
  deprecated: true,
  returnType: "number",
  description: "Deprecated. Use cos(FloorNormalAngle) instead.",
  params: [],
};

export const expose = true;

export default function () {
  return this._floorNormalX;
}

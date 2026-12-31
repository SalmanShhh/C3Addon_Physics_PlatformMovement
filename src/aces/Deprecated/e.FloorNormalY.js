export const config = {
  deprecated: true,
  returnType: "number",
  description: "Deprecated. Use sin(FloorNormalAngle) instead.",
  params: [],
};

export const expose = true;

export default function () {
  return this._floorNormalY;
}

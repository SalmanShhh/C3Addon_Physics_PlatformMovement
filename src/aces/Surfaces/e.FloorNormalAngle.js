export const config = {
  returnType: "number",
  description: "The angle pointing straight out of the floor, in degrees. 270 is flat ground. Add 90 to tilt a sprite to match a slope.",
  params: [],
};

export const expose = true;

export default function () {
  const deg = Math.atan2(this._floorNormalY, this._floorNormalX) * (180 / Math.PI);
  return ((deg % 360) + 360) % 360;
}

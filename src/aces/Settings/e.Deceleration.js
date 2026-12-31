export const config = {
  returnType: "number",
  description: "The current Deceleration setting.",
  params: [],
};

export const expose = true;

export default function () {
  return this._deceleration;
}

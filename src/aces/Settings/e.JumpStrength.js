export const config = {
  returnType: "number",
  description: "The current Jump strength setting.",
  params: [],
};

export const expose = true;

export default function () {
  return this._jumpStrength;
}

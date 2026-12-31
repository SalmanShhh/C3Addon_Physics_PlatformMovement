export const config = {
  returnType: "number",
  description: "The current Acceleration setting.",
  params: [],
};

export const expose = true;

export default function () {
  return this._acceleration;
}

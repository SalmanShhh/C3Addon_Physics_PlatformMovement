export const config = {
  returnType: "number",
  description: "The current Gravity setting.",
  params: [],
};

export const expose = true;

export default function () {
  return this._gravity;
}

export const config = {
  returnType: "number",
  description: "The current Max fall speed setting.",
  params: [],
};

export const expose = true;

export default function () {
  return this._maxFallSpeed;
}

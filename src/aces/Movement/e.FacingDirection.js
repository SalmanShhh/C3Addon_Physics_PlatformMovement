export const config = {
  returnType: "number",
  description: "1 when facing right, -1 when facing left.",
  params: [],
};

export const expose = true;

export default function () {
  return this._facing;
}

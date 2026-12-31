export const config = {
  deprecated: true,
  returnType: "number",
  description: "Deprecated. Use \"On moved off wall\" instead.",
  params: [],
};

export const expose = false;

export default function () {
  return this._wallCoyoteTimer;
}

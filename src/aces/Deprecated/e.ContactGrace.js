export const config = {
  deprecated: true,
  returnType: "number",
  description: "Deprecated. Set with \"Set advanced setting\".",
  params: [],
};

export const expose = true;

export default function () {
  return this._contactGrace;
}

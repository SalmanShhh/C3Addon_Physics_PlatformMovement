export const config = {
  returnType: "number",
  description: "Seconds since the character left the floor. 0 on the floor.",
  params: [],
};

export const expose = true;

export default function () {
  return this._airTime;
}

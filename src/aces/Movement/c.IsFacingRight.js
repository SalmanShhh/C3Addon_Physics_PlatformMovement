export const config = {
  listName: "Is facing right",
  displayText: "{my} is facing right",
  description: "True when facing right. Invert it to check for facing left.",
  isInvertible: true,
  params: [],
};

export const expose = true;

export default function () {
  return this._facing === 1;
}

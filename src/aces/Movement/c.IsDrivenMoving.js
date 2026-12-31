export const config = {
  listName: "Is dashing",
  displayText: "{my} is dashing",
  description: "True while a Dash action is still moving the character.",
  isInvertible: true,
  params: [],
};

export const expose = true;

export default function () {
  return this._drivenTimer > 0;
}

export const config = {
  listName: "Can jump",
  displayText: "{my} can jump",
  description: "True when pressing jump now would make the character jump.",
  isInvertible: true,
  params: [],
};

export const expose = true;

export default function () {
  return this._onFloor || this._coyoteTimer > 0 || this._jumpsRemaining > 0;
}

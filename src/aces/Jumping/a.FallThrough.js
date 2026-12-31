export const config = {
  listName: "Fall through",
  displayText: "{my}: Fall through",
  description: "Drop down through the jump-thru platform the character is standing on.",
  params: [],
};

export const expose = true;

export default function () {
  this.fallThrough();
}

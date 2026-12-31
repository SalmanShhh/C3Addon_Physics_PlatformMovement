export const config = {
  listName: "On moved off wall",
  displayText: "{my} On moved off wall",
  description: "Triggered when the character stops touching a wall in the air, without wall jumping.",
  isTrigger: true,
  params: [],
};

export const expose = false;

export default function () {
  return true;
}

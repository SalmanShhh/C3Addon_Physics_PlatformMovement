export const config = {
  isTrigger: true,
  listName: "On turned around",
  displayText: "{my} On turned around",
  description: "Triggered when the character turns to face the other way. Use it to mirror the sprite.",
  params: [],
};

export const expose = true;

export default function () {
  return true;
}

export const config = {
  isTrigger: true,
  listName: "On fell off ledge",
  displayText: "{my} On fell off ledge",
  description: "Triggered when the character leaves the floor without jumping.",
  params: [],
};

export const expose = true;

export default function () {
  return true;
}

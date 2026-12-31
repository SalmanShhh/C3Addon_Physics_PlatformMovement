export const config = {
  isTrigger: true,
  listName: "On landed",
  displayText: "{my} On landed",
  description: "Triggered when the character lands on the floor.",
  params: [],
};

export const expose = true;

export default function () {
  return true;
}

export const config = {
  listName: "On hit ceiling",
  displayText: "{my} On hit ceiling",
  description: "Triggered when the character bumps its head.",
  isTrigger: true,
  params: [],
};

export const expose = false;

export default function () {
  return true;
}

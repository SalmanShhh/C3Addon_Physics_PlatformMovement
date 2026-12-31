export const config = {
  listName: "Stop",
  displayText: "{my}: Stop",
  description: "Stop all movement at once.",
  params: [],
};

export const expose = true;

export default function () {
  this.stop();
}

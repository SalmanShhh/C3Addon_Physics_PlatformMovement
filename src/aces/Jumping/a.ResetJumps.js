export const config = {
  listName: "Reset jumps",
  displayText: "{my}: Reset jumps",
  description: "Give all jumps back without landing, e.g. after a bounce pad.",
  params: [],
};

export const expose = true;

export default function () {
  this.resetJumps();
}

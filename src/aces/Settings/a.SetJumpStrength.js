export const config = {
  listName: "Set jump strength",
  displayText: "{my}: Set jump strength to {0}",
  description: "Set how fast the character leaves the floor when jumping. Higher jumps higher.",
  params: [
    {
      id: "strength",
      name: "Strength",
      desc: "Jump speed, in pixels per second.",
      type: "number",
      initialValue: "650",
    },
  ],
};

export const expose = true;

export default function (strength) {
  this.setJumpStrength(strength);
}

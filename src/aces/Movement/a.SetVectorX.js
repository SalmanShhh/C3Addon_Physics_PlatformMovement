export const config = {
  listName: "Set vector X",
  displayText: "{my}: Set vector X to {0}",
  description: "Set the horizontal speed. Positive moves right, negative moves left.",
  params: [
    {
      id: "vectorX",
      name: "Vector X",
      desc: "Horizontal speed, in pixels per second.",
      type: "number",
      initialValue: "0",
    },
  ],
};

export const expose = true;

export default function (vectorX) {
  this.setVectorX(vectorX);
}

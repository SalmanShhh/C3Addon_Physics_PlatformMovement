export const config = {
  listName: "Set vector Y",
  displayText: "{my}: Set vector Y to {0}",
  description: "Set the vertical speed. Use a negative value to bounce or launch the character upwards.",
  params: [
    {
      id: "vectorY",
      name: "Vector Y",
      desc: "Vertical speed, in pixels per second. Negative is up.",
      type: "number",
      initialValue: "0",
    },
  ],
};

export const expose = true;

export default function (vectorY) {
  this.setVectorY(vectorY);
}

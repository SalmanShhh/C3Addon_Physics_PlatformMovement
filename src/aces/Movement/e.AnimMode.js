export const config = {
  returnType: "string",
  description: "What the character is doing: \"Idle\", \"Moving\", \"Jumping\", \"Falling\", \"Wall sliding\" or \"Disabled\". Give your animations these names and use it in Set animation.",
  params: [],
};

export const expose = false;

export default function () {
  return this.animMode;
}

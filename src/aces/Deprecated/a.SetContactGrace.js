export const config = {
  deprecated: true,
  listName: "Set contact grace duration",
  displayText: "(DEPRECATED) {my}: Set contact grace to {0} second(s)",
  description: "Deprecated. Use \"Set advanced setting\" instead.",
  params: [
    {
      id: "duration",
      name: "Duration",
      desc: "Grace duration in seconds. Contact must be absent for this long before the state clears (min 0).",
      type: "number",
      initialValue: "0.05",
    },
  ],
};

export const expose = true;

export default function (duration) {
  this.setContactGrace(duration);
}

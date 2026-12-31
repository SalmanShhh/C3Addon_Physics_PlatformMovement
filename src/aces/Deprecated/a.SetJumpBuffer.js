export const config = {
  deprecated: true,
  listName: "Set jump buffer",
  displayText: "(DEPRECATED) {my}: Set jump buffer to {0}",
  description: "Deprecated. Use \"Set advanced setting\" instead.",
  params: [
    {
      id: "time",
      name: "Time",
      desc: "Jump buffer duration in seconds.",
      type: "number",
      initialValue: "0.1",
    },
  ],
};

export const expose = true;

export default function (time) {
  this.setJumpBuffer(time);
}

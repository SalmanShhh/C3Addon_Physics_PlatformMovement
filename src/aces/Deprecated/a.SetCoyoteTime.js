export const config = {
  deprecated: true,
  listName: "Set coyote time",
  displayText: "(DEPRECATED) {my}: Set coyote time to {0}",
  description: "Deprecated. Use \"Set advanced setting\" instead.",
  params: [
    {
      id: "time",
      name: "Time",
      desc: "Coyote time duration in seconds.",
      type: "number",
      initialValue: "0.1",
    },
  ],
};

export const expose = true;

export default function (time) {
  this.setCoyoteTime(time);
}

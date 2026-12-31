export const config = {
  deprecated: true,
  listName: "Set wall jump input lock",
  displayText: "(DEPRECATED) {my}: Set wall jump input lock to {0} second(s)",
  description: "Deprecated. Use \"Set advanced setting\" instead.",
  params: [
    {
      id: "time",
      name: "Time",
      desc: "Lock duration in seconds (min 0).",
      type: "number",
      initialValue: "0.15",
    },
  ],
};

export const expose = true;

export default function (time) {
  this.setWallJumpLock(time);
}

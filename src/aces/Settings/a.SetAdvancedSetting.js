export const config = {
  listName: "Set advanced setting",
  displayText: "{my}: Set {0} to {1}",
  description: "Fine-tune coyote time, jump buffer, short jumps, wall slide and wall jump.",
  params: [
    {
      id: "setting",
      name: "Setting",
      desc: "The setting to change. All but contact grace are also in the Properties Bar.",
      type: "combo",
      initialValue: "coyote_time",
      items: [
        { coyote_time: "coyote time (seconds)" },
        { jump_buffer: "jump buffer (seconds)" },
        { short_jump: "short jump (%)" },
        { wall_slide_speed: "wall slide speed" },
        { wall_jump_push: "wall jump push" },
        { wall_jump_lock: "wall jump lock (seconds)" },
        { wall_coyote_time: "wall coyote time (seconds)" },
        { contact_grace: "contact grace (seconds)" },
      ],
    },
    {
      id: "value",
      name: "Value",
      desc: "The new value. Speeds are in pixels per second.",
      type: "number",
      initialValue: "0.1",
    },
  ],
};

export const expose = true;

const SETTINGS = [
  "coyote_time",
  "jump_buffer",
  "short_jump",
  "wall_slide_speed",
  "wall_jump_push",
  "wall_jump_lock",
  "wall_coyote_time",
  "contact_grace",
];

export default function (setting, value) {
  this.setAdvancedSetting(SETTINGS[setting], value);
}

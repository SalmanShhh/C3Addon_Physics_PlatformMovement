// Runs after the build (see "build" in package.json).
//
// Construct hides an ACE from the picker when aces.json says "isDeprecated".
// CAW's ACE configs only accept "deprecated", which Construct ignores, so this
// adds the flag Construct reads to the packaged addon. Hidden ACEs keep working
// in projects that already use them.
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import AdmZip from "adm-zip";
import { id, version } from "../config.caw.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const addonPath = path.join(root, "dist", `${id}-${version}.c3addon`);

const zip = new AdmZip(addonPath);
const aces = JSON.parse(zip.readAsText("aces.json"));

let hidden = 0;
for (const category of Object.values(aces)) {
  for (const list of Object.values(category)) {
    for (const ace of list) {
      if (!ace.deprecated) continue;
      delete ace.deprecated;
      ace.isDeprecated = true;
      hidden++;
    }
  }
}

zip.updateFile("aces.json", Buffer.from(JSON.stringify(aces, null, 2)));
zip.writeZip(addonPath);
console.log(`Hid ${hidden} deprecated ACEs in ${path.basename(addonPath)}`);

// Leave the hidden ACEs out of the README tables too.
const readmePath = path.join(root, "README.md");
const readme = fs.readFileSync(readmePath, "utf8");
fs.writeFileSync(
  readmePath,
  readme
    .split("\n")
    .filter((line) => !/^\| [^|]+ \| Deprecated\. /.test(line))
    .join("\n")
);

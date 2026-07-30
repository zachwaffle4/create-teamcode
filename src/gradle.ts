const versionPattern = /id\("dev.frozenmilk.teamcode"\) version "([0-9.-]+)"/;

function getVersion(gradle: string): string {
  const version = gradle.match(versionPattern)?.[1];
  if (!version) {
    throw new Error(
      "Could not find dev.frozenmilk.teamcode version in gradle file",
    );
  }
  return version;
}

const TAB = "    ";
const SLOTH_VERSION = "0.2.4";

export function createGradle(
  oldGradle: string,
  pedro: boolean,
  sloth: boolean,
  kotlin: boolean,
): string {
  let output = "plugins {\n";

  const version = getVersion(oldGradle);
  output += TAB + `id("dev.frozenmilk.teamcode") version "${version}"\n`;

  if (sloth)
    output +=
      TAB +
      `id("dev.frozenmilk.sinister.sloth.load") version "${SLOTH_VERSION}"\n`;

  output += "}\n\n";

  output += "ftc {\n";

  if (kotlin) output += TAB + "kotlin()\n";

  output += TAB + "sdk.TeamCode()\n";

  if (sloth) {
    output += `\n${TAB}dairy {\n${TAB + TAB}implementation(Sloth)\n${TAB}}\n`;
  }

  if (pedro) {
    output += `\n${TAB}pedro {\n${TAB + TAB}implementation(ftc)\n${TAB + TAB}implementation(telemetry)\n${TAB}}\n`;
  }

  output += "}";

  return output;
}

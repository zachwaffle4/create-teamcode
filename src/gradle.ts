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

type Line = string | false | null | undefined;

function block(name: string, body: Line[]): string {
  const lines = body.filter((line): line is string => Boolean(line));
  if (lines.length === 0) return `${name} {}`;

  const indented = lines
    .flatMap((line) => line.split("\n"))
    .map((line) => TAB + line)
    .join("\n");

  return `${name} {\n${indented}\n}`;
}

export function createGradle(
  oldGradle: string,
  pedro: boolean,
  sloth: boolean,
  kotlin: boolean,
  nextftc: boolean,
): string {
  const version = getVersion(oldGradle);

  const plugins = block("plugins", [
    `id("dev.frozenmilk.teamcode") version "${version}"`,
    sloth &&
      `id("dev.frozenmilk.sinister.sloth.load") version "${SLOTH_VERSION}"`,
  ]);

  const ftc = block("ftc", [
    kotlin && "kotlin()",
    "sdk.TeamCode()",
    sloth && block("dairy", ["implementation(Sloth)"]),
    pedro &&
      block("pedro", ["implementation(ftc)", "implementation(telemetry)"]),
    nextftc &&
      block("next.v2", [
        "implementation(control)",
        "implementation(hardware)",
        "implementation(robot)",
      ]),
  ]);

  return `${plugins}\n\n${ftc}`;
}

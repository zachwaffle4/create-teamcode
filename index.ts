#!/usr/bin/env node
import {
  cancel,
  confirm,
  intro,
  path,
  group,
  text,
  select,
  tasks,
  outro,
  multiselect,
  type Option,
  type Task,
} from "@clack/prompts";
import os from "os";
import degit from "degit";
import paths from "path";
import { readFile, writeFile, glob } from "fs/promises";
import { green, gray } from "picocolors";
import { createGradle } from "./src/gradle";
import { findAndroidStudio, findIntelliJ, openProject } from "./src/ides";
import { download } from "./src/git";
import { addRunConfigurations } from "./src/configurations";
import { isStandalone } from "./src/environment";

intro(green("Dairy TeamCode Wizard"));

const defaultDirectory = isStandalone() ? os.homedir() : process.cwd();
const validDirectory = /^[\w -]+$/;

type Template = "empty" | "pedro";
type Library = "sloth" | "kotlin";

const inputs = await group(
  {
    location: () =>
      path({
        message: "Where would you like your project to created?",
        directory: true,
        initialValue: defaultDirectory,
      }),
    name: () =>
      text({
        message: "What would you like your project to be called?",
        validate(value) {
          if (!value) return "Project name required!";
          if (!validDirectory.test(value)) return "Invalid project name!";
        },
      }),
    template: () =>
      select<Template>({
        message: "Which template would you like to use?",
        options: [
          { value: "empty", label: "Empty", hint: "standard TeamCode project" },
          {
            value: "pedro",
            label: "Pedro Pathing",
            hint: "project with Pedro Pathing installed",
          },
        ],
      }),
    libraries: () =>
      multiselect<Library>({
        message:
          "Which additional libraries would you like to install? (use space to select)",
        options: [
          { value: "kotlin", label: "Kotlin" },
          { value: "sloth", label: "Sloth" },
        ],
        required: false,
      }),
    samples: () =>
      confirm({
        message: "Would you like the SDK samples to be added to your project?",
      }),
  },
  {
    onCancel: () => {
      cancel("Wizard canceled.");
      process.exit(0);
    },
  },
);

const projectDir = paths.join(inputs.location, inputs.name);
const teamcode = paths.join(
  projectDir,
  "src",
  "main",
  "java",
  "org",
  "firstinspires",
  "ftc",
  "teamcode",
);

const steps: Task[] = [];

steps.push(
  download(
    "Downloading template",
    "github:Dairy-Foundation/Templates#teamcode-java",
    projectDir,
    "Downloaded template",
  ),
  {
    title: "Writing Gradle files",
    async task() {
      const file = paths.join(inputs.location, inputs.name, "build.gradle.kts");
      const oldGradle = await readFile(file, "utf-8");
      const newGradle = createGradle(
        oldGradle,
        inputs.template == "pedro",
        inputs.libraries.includes("sloth"),
        inputs.libraries.includes("kotlin"),
      );
      await writeFile(file, newGradle, "utf-8");
      return "Wrote Gradle files";
    },
  },
);

if (inputs.template == "pedro") {
  steps.push(
    download(
      "Downloading Pedro Pathing",
      "github:Pedro-Pathing/Quickstart/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/pedroPathing",
      paths.join(teamcode, "pedroPathing"),
      "Downloaded Pedro Pathing",
    ),
  );
}

if (inputs.samples) {
  steps.push(
    download(
      "Downloading SDK samples",
      "github:FIRST-Tech-Challenge/FtcRobotController/FtcRobotController/src/main/java/org/firstinspires/ftc/robotcontroller/external/samples",
      paths.join(teamcode, "samples"),
      "Downloaded SDK samples",
    ),
    {
      title: "Modifying SDK sample packages",
      async task() {
        const files = glob(paths.join(teamcode, "samples", "**", "*.java"));
        for await (const file of files) {
          const oldFile = await readFile(file, "utf-8");
          const newFile = oldFile.replaceAll(
            "org.firstinspires.ftc.robotcontroller.external.samples",
            "org.firstinspires.ftc.temacode.samples",
          );
          await writeFile(file, newFile, "utf-8");
        }
        return "Modified SDK sample packages";
      },
    },
  );
}

if (inputs.libraries.includes("sloth")) {
  steps.push({
    title: "Creating run configurations",
    async task() {
      await addRunConfigurations(projectDir, inputs.name);
      return "Created run configurations";
    },
  });
}

await tasks(steps);

type OutroOption = "idea" | "studio" | null;

const options: Option<OutroOption>[] = [{ value: null, label: "No thanks!" }];

const ideaLocation = findIntelliJ();
if (ideaLocation != null)
  options.push({ value: "idea", label: "Yes, in IntelliJ IDEA" });

const studioLocation = findAndroidStudio();
if (studioLocation != null)
  options.push({ value: "studio", label: "Yes, in Android Studio" });

if (options.length > 1) {
  const openIn = await select({
    message: "Would you like to open your project?",
    options,
  });

  if (openIn == "studio" || openIn == "idea")
    await tasks([
      {
        title: `Opening in ${openIn == "studio" ? "Android Studio" : "IntelliJ IDEA"}`,
        async task() {
          switch (openIn) {
            case "idea":
              await openProject(
                ideaLocation!,
                paths.join(inputs.location, inputs.name),
              );
              break;
            case "studio":
              await openProject(
                studioLocation!,
                paths.join(inputs.location, inputs.name),
              );
              break;
          }
          return `Opened in ${openIn == "studio" ? "Android Studio" : "IntelliJ IDEA"}`;
        },
      },
    ]);
}

outro(
  `${green("TeamCode scaffolding complete!")}\n\n${gray("Project located at " + paths.join(inputs.location, inputs.name))}`,
);

#!/usr/bin/env node
import {
  cancel,
  intro,
  path,
  group,
  text,
  select,
  tasks,
  log,
  outro,
  multiselect,
  type Option,
  isCancel,
} from "@clack/prompts";
import os from "os";
import degit from "degit";
import pathUtil from "path";
import { readFile, writeFile } from "fs/promises";
import pc from "picocolors";
import { createGradle } from "./src/gradle";
import { findAndroidStudio, findIntelliJ, openProject } from "./src/ides";

const { green, gray } = pc;

intro(green("Dairy TeamCode Wizard"));

const validDirectory = /^[\w -]+$/;

type Template = "empty" | "pedro";
type Library = "sloth" | "kotlin";

const inputs = await group(
  {
    location: () =>
      path({
        message: "Where would you like your project to created?",
        directory: true,
        initialValue: os.homedir(),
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
  },
  {
    onCancel: () => {
      cancel("Wizard canceled.");
      process.exit(0);
    },
  },
);

await tasks([
  {
    title: "Downloading template",
    async task() {
      const emitter = degit("github:Dairy-Foundation/Templates#teamcode-java");
      emitter.on("warn", (warn) => log.warn(warn.message));
      await emitter
        .clone(pathUtil.join(inputs.location, inputs.name))
        .catch((reason) => {
          log.error(`Error: ${reason.code}`);
          process.exit(0);
        });
      return "Downloaded template";
    },
  },
  {
    title: "Writing Gradle files",
    async task() {
      const file = pathUtil.join(
        inputs.location,
        inputs.name,
        "build.gradle.kts",
      );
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
]);

if (inputs.template == "pedro") {
  await tasks([
    {
      title: "Downloading Pedro Pathing",
      async task() {
        const emitter = degit(
          "github:Pedro-Pathing/Quickstart/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/pedroPathing",
          {
            force: true,
          },
        );
        emitter.on("warn", (warn) => log.warn(warn.message));
        await emitter
          .clone(
            pathUtil.join(
              inputs.location,
              inputs.name,
              "src",
              "main",
              "java",
              "org",
              "firstinspires",
              "ftc",
              "teamcode",
              "pedroPathing",
            ),
          )
          .catch((reason) => {
            log.error(`Error: ${reason.code}`);
            process.exit(0);
          });
        return "Downloaded Pedro Pathing";
      },
    },
  ]);
}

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
                pathUtil.join(inputs.location, inputs.name),
              );
              break;
            case "studio":
              await openProject(
                studioLocation!,
                pathUtil.join(inputs.location, inputs.name),
              );
              break;
          }
          return `Opened in ${openIn == "studio" ? "Android Studio" : "IntelliJ IDEA"}`;
        },
      },
    ]);
}

outro(
  `${green("TeamCode scaffolding complete!")}\n\n${gray("Project located at " + pathUtil.join(inputs.location, inputs.name))}`,
);

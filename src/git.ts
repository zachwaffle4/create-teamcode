import { log, type Task } from "@clack/prompts";
import degit from "degit";

export function download(
  title: string,
  uri: string,
  path: string,
  finished: string,
): Task {
  return {
    title,
    async task() {
      const emitter = degit(uri);
      emitter.on("warn", (warn) => log.warn(warn.message));
      await emitter.clone(path).catch((reason) => {
        log.error(`Error: ${reason.code}`);
        process.exit(0);
      });
      return finished;
    },
  };
}

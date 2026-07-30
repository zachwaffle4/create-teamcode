import { existsSync, readdirSync } from "fs";
import path from "path";
import os from "os";
import { execSync, spawn } from "child_process";

export function findIntelliJ(): string | null {
  const bases =
    os.platform() === "win32"
      ? [
          path.join(process.env.LOCALAPPDATA || "", "Programs"),
          path.join(process.env.PROGRAMFILES || "", "JetBrains"),
        ]
      : os.platform() === "darwin"
        ? ["/Applications", path.join(os.homedir(), "Applications")]
        : [
            path.join(os.homedir(), ".local/share/JetBrains/Toolbox/apps"),
            "/snap/bin",
            "/opt",
          ];

  for (const base of bases) {
    if (!existsSync(base)) continue;
    const items = readdirSync(base);
    for (const item of items) {
      if (item.toLowerCase().includes("intellij")) {
        let execPath;
        if (os.platform() === "win32") {
          execPath = path.join(base, item, "bin", "idea64.exe");
        } else if (os.platform() === "darwin") {
          execPath = path.join(base, item);
        } else {
          execPath = path.join(base, item, "bin", "idea.sh");
        }

        if (existsSync(execPath)) return execPath;
      }
    }
  }

  try {
    const cmd = os.platform() === "win32" ? "where idea64.exe" : "which idea";
    const res = execSync(cmd, { stdio: "pipe" })
      .toString()
      .trim()
      .split("\n")[0];
    if (res && existsSync(res)) return res;
  } catch {
    // `which` throws when idea isn't on PATH; fall through to null
  }

  return null;
}

export function findAndroidStudio(): string | null {
  const bases =
    os.platform() === "win32"
      ? [
          path.join(process.env.PROGRAMFILES || "", "Android"),
          path.join(process.env.LOCALAPPDATA || "", "Programs"),
          path.join(process.env.LOCALAPPDATA || "", "JetBrains/Toolbox/apps"),
        ]
      : os.platform() === "darwin"
        ? ["/Applications", path.join(os.homedir(), "Applications")]
        : [
            path.join(os.homedir(), ".local/share/JetBrains/Toolbox/apps"),
            "/usr/local",
            "/opt",
            "/snap/bin",
          ];

  for (const base of bases) {
    if (!existsSync(base)) continue;
    const items = readdirSync(base);
    for (const item of items) {
      const lower = item.toLowerCase();
      if (lower.includes("android") && lower.includes("studio")) {
        let execPath;
        if (os.platform() === "win32") {
          execPath = path.join(base, item, "bin", "studio64.exe");
        } else if (os.platform() === "darwin") {
          execPath = path.join(base, item);
        } else {
          execPath = path.join(base, item, "bin", "studio.sh");
        }

        if (existsSync(execPath)) return execPath;
      }
    }
  }

  try {
    const cmd =
      os.platform() === "win32" ? "where studio64.exe" : "which studio";
    const res = execSync(cmd, { stdio: "pipe" })
      .toString()
      .trim()
      .split("\n")[0];
    if (res && existsSync(res)) return res;
    return null;
  } catch {
    return null;
  }
}

async function runLaunchCommand(cmd: string[], label: string) {
  await new Promise<void>((resolve, reject) => {
    const subprocess = spawn(cmd[0]!, cmd.slice(1), {
      stdio: ["ignore", "ignore", "pipe"],
      windowsHide: true,
    });

    let stderr = "";
    subprocess.stderr?.setEncoding("utf8");
    subprocess.stderr?.on("data", (chunk) => {
      stderr += chunk;
    });
    subprocess.on("error", reject);
    subprocess.on("close", (exitCode) => {
      if (exitCode === 0) {
        resolve();
        return;
      }

      const message = stderr.trim();
      reject(
        new Error(`Failed to launch ${label}${message ? `: ${message}` : ""}`),
      );
    });
  });
}

function launchDetached(cmd: string[]) {
  const subprocess = spawn(cmd[0]!, cmd.slice(1), {
    detached: true,
    stdio: ["ignore", "ignore", "ignore"],
    windowsHide: true,
  });
  subprocess.unref();
}

export async function openProject(ide: string, project: string) {
  if (process.platform === "darwin" && ide.endsWith(".app")) {
    await runLaunchCommand(["open", "-a", ide, project], ide);
    return;
  }

  if (process.platform === "win32") {
    launchDetached([ide, project]);
    return;
  }

  launchDetached([ide, project]);
}

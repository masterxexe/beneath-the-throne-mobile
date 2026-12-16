import { spawnSync } from "node:child_process";
import { chmod, cp, mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const wrapperRoot = path.resolve(fileURLToPath(new URL("..", import.meta.url)));
const mode = process.argv[2];
const modes = new Set(["sync", "debug", "release"]);

if (!modes.has(mode)) {
  console.error("Usage: node scripts/package-android.mjs <sync|debug|release> [--web-dir path] [--version-code N] [--version-name NAME]");
  process.exit(1);
}

function option(name, fallback) {
  const index = process.argv.indexOf(name);
  if (index === -1) return fallback;
  const value = process.argv[index + 1];
  if (!value || value.startsWith("--")) {
    throw new Error(`${name} needs a value`);
  }
  return value;
}

const webDir = path.resolve(option("--web-dir", path.join(wrapperRoot, "..", "btt-web-playtest")));
const versionCode = option("--version-code", "1");
const versionName = option("--version-name", "1.0.0");
if (!/^[1-9]\d*$/.test(versionCode)) {
  throw new Error(`versionCode must be a positive integer, got ${versionCode}`);
}

const skippedNames = new Set([
  "node_modules",
  "dist",
  ".git",
  "agent-tools",
  "android",
  "android-wrapper",
  "__pycache__",
  "scripts",
  "package.json",
  "package-lock.json"
]);

const www = path.join(wrapperRoot, "www");
const shellDir = path.join(wrapperRoot, "shell");

await stat(path.join(webDir, "index.html"));
await rm(www, { recursive: true, force: true });
await mkdir(www, { recursive: true });
await cp(webDir, www, {
  recursive: true,
  filter(source) {
    const base = path.basename(source);
    if (source !== webDir && skippedNames.has(base)) return false;
    if (base.endsWith(".md")) return false;
    return true;
  }
});

await cp(path.join(shellDir, "offline.html"), path.join(www, "offline.html"));
await cp(path.join(shellDir, "hollow-crown-shell.js"), path.join(www, "hollow-crown-shell.js"));

const indexPath = path.join(www, "index.html");
let indexHtml = await readFile(indexPath, "utf8");
if (!indexHtml.includes("hollow-crown-shell.js")) {
  const tag = '<script src="./hollow-crown-shell.js"></script>';
  if (indexHtml.includes("</body>")) {
    indexHtml = indexHtml.replace("</body>", `${tag}\n</body>`);
  } else {
    indexHtml += `\n${tag}\n`;
  }
  await writeFile(indexPath, indexHtml);
}

const sdk = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT || "";
if (!sdk && mode !== "sync") {
  console.error("Set ANDROID_HOME to the Android SDK before building. sync only prepares www/ and the native project.");
}
if (sdk) {
  const sdkDir = sdk.replace(/\\/g, "\\\\");
  await writeFile(path.join(wrapperRoot, "android", "local.properties"), `sdk.dir=${sdkDir}\n`);
}

run(process.execPath, [path.join(wrapperRoot, "node_modules", "@capacitor", "cli", "bin", "capacitor"), "sync", "android"], wrapperRoot);

if (mode === "sync") {
  console.log(JSON.stringify({ webDir, www, versionCode, versionName, synced: true }, null, 2));
  process.exit(0);
}

if (!sdk) process.exit(1);

const gradleTask = mode === "release" ? ":app:bundleRelease" : ":app:assembleDebug";
const gradlew = path.join(wrapperRoot, "android", "gradlew");
await chmod(gradlew, 0o755);
run(gradlew, [
  gradleTask,
  `-PversionCode=${versionCode}`,
  `-PversionName=${versionName}`
], path.join(wrapperRoot, "android"));

const output = mode === "release"
  ? "android/app/build/outputs/bundle/release/app-release.aab"
  : "android/app/build/outputs/apk/debug/app-debug.apk";
console.log(JSON.stringify({ webDir, versionCode, versionName, output }, null, 2));

function run(command, args, cwd) {
  const result = spawnSync(command, args, { cwd, stdio: "inherit", env: process.env });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status || 1);
}

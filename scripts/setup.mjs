import { copyFileSync, existsSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join, resolve } from "node:path";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const npmCli = process.env.npm_execpath;
const npmCommand = npmCli && existsSync(npmCli)
  ? process.execPath
  : process.platform === "win32"
    ? "npm.cmd"
    : "npm";

function run(label, args, cwd = root) {
  console.log(`→ ${label}`);
  const commandArgs = npmCli && existsSync(npmCli) ? [npmCli, ...args] : args;
  const result = spawnSync(npmCommand, commandArgs, { cwd, stdio: "inherit", shell: false });
  if (result.error) {
    console.error(`Could not run npm: ${result.error.message}`);
    process.exit(1);
  }
  if (result.status !== 0) process.exit(result.status ?? 1);
}

console.log("\nSetting up Chorus...\n");
run("Installing root tools", ["install"]);
run("Installing server packages", ["install"], join(root, "server"));
run("Installing client packages", ["install"], join(root, "client"));

const envPath = join(root, "server", ".env");
if (!existsSync(envPath)) {
  copyFileSync(join(root, "server", ".env.example"), envPath);
  console.log("Created server/.env from the safe local template.");
}

run("Updating the schema and seeding only an empty database", ["run", "db:setup"], join(root, "server"));
console.log("\nChorus is ready. Run: npm.cmd run dev\n");


// PreToolUse hook. Silent (exit 0) unless the shell command installs packages.
// Exit 2 blocks the command and sends stderr to the agent.
import { execFileSync } from "node:child_process";

const NAME = /^(@[a-z0-9-~][a-z0-9-._~]*\/)?[a-z0-9-~][a-z0-9-._~]*$/;
const MIN_WEEKLY_DOWNLOADS = 1000;

const input = JSON.parse(await new Promise((res) => {
  let data = "";
  process.stdin.on("data", (c) => (data += c)).on("end", () => res(data || "{}"));
}));
const command = String(input?.tool_input?.command ?? "");

const segments = command.split(/&&|\|\||;|\||\n/);
const jsInstall = /^\s*(?:npx\s+)?(npm|pnpm|yarn)\s+(install|i|add)\b(.*)$/;
const pyInstall = /^\s*(pip3?\s+install|uv\s+(pip\s+install|add)|poetry\s+add)\b/;

const packages = [];
for (const seg of segments) {
  if (pyInstall.test(seg)) {
    console.error("Python package install detected. Ask the user and verify each package on pypi.org first.");
    process.exit(2);
  }
  const m = seg.replace(/\d*>&\d+|\d*>>?\s*\S+|<\s*\S+/g, " ").match(jsInstall);
  if (!m) continue;
  for (const tok of m[3].trim().split(/\s+/).filter(Boolean)) {
    if (tok.startsWith("-")) continue;
    const name = tok.replace(/^(@[^/@]+\/[^@]+|[^@]+)@.*$/, "$1");
    if (!NAME.test(name)) {
      console.error(`Cannot verify "${tok}" (path, URL or odd name). Ask the user before installing it.`);
      process.exit(2);
    }
    packages.push(name);
  }
}

for (const name of packages) {
  try {
    execFileSync("npm", ["view", name, "name"], { stdio: "pipe", timeout: 20000 });
  } catch {
    console.error(`Package "${name}" was not found on npm. Do not install it. Ask the user.`);
    process.exit(2);
  }
  try {
    const url = `https://api.npmjs.org/downloads/point/last-week/${encodeURIComponent(name)}`;
    const { downloads } = await (await fetch(url, { signal: AbortSignal.timeout(10000) })).json();
    if (typeof downloads === "number" && downloads < MIN_WEEKLY_DOWNLOADS) {
      console.error(`Package "${name}" has only ${downloads} weekly downloads. Ask the user before installing.`);
      process.exit(2);
    }
  } catch {
    console.error(`Could not check downloads for "${name}". Ask the user before installing.`);
    process.exit(2);
  }
}

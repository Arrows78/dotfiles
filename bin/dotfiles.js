#!/usr/bin/env node

const { spawnSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

const os = require("node:os");
let repoRoot = path.resolve(__dirname, "..");

// Under npx the package lives in a temporary cache: symlinks must never point
// there. Clone (or update) a stable checkout and run from it instead.
const stableRoot = path.join(os.homedir(), ".dotfiles");
if (repoRoot.includes("_npx") || !fs.existsSync(path.join(repoRoot, ".git"))) {
  const remote = "https://github.com/Arrows78/dotfiles.git";
  const git = (...a) => spawnSync("git", a, { stdio: "inherit" });
  const result = fs.existsSync(path.join(stableRoot, ".git"))
    ? git("-C", stableRoot, "pull", "--ff-only")
    : git("clone", remote, stableRoot);
  if (result.status !== 0) {
    console.error(`Could not clone or update ${stableRoot}`);
    process.exit(1);
  }
  repoRoot = stableRoot;
}
const args = process.argv.slice(2);
const command = args[0] || "full";

const scriptMap = {
  install: ["install.sh"],
  git: ["git_setup.sh"],
  hooks: ["hooks.sh"],
  brew: ["brew.sh"],
  full: ["install.sh", "git_setup.sh", "hooks.sh", "brew.sh"],
};

function printHelp() {
  console.log(`
Usage:
  dotfiles [command]

Commands:
  full     Run complete setup (default)
  install  Run dotfiles installer (symlinks, SSH, plugins, Homebrew, etc.)
  git      Configure git user.name and user.email
  hooks    Install and enable git hooks
  brew     Install Homebrew packages from brew.sh
  help     Show this message
`);
}

if (command === "help" || command === "--help" || command === "-h") {
  printHelp();
  process.exit(0);
}

const scripts = scriptMap[command];

if (!scripts) {
  console.error(`Unknown command: "${command}"`);
  printHelp();
  process.exit(1);
}

for (const scriptName of scripts) {
  const scriptPath = path.join(repoRoot, scriptName);

  if (!fs.existsSync(scriptPath)) {
    console.error(`Missing script: ${scriptName}`);
    process.exit(1);
  }

  console.log(`\n==> Running ${scriptName}\n`);
  const result = spawnSync("zsh", [scriptPath], {
    cwd: repoRoot,
    stdio: "inherit",
  });

  if (result.error) {
    console.error(`Failed to run ${scriptName}:`, result.error.message);
    process.exit(1);
  }

  if (typeof result.status === "number" && result.status !== 0) {
    process.exit(result.status);
  }
}

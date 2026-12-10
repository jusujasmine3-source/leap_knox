import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";
import { exec } from "node:child_process";

/**
 * `npm run dev` wrapper for the Digital LEAP Internship Management System.
 *
 * Starts `next dev` exactly as before and forwards all of its output to the
 * terminal. Once Next.js prints the real development URL - including the
 * alternate port it falls back to when port 3000 is already in use - the
 * default browser is opened once at that URL.
 *
 * Windows 11 / PowerShell compatible. No new dependencies.
 */

const FRONTEND_DIR = fileURLToPath(new URL("..", import.meta.url));
const NEXT_BIN = fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url));

let browserOpened = false;
let exited = false;
const urlRegex = /https?:\/\/localhost:(\d+)/;

function openBrowser(url) {
  // `start "" "<url>"` launches the default browser on Windows via cmd.exe
  // without opening a visible console window.
  exec(`start "" "${url}"`, (error) => {
    if (error) {
      process.stderr.write(`[dev] Could not open browser at ${url}: ${error.message}\n`);
    }
  });
}

function handleOutput(data) {
  const text = data.toString();
  process.stdout.write(text);

  if (!browserOpened) {
    const match = text.match(urlRegex);
    if (match) {
      const url = `http://localhost:${match[1]}`;
      browserOpened = true;
      process.stdout.write(`[dev] Opening browser at ${url}\n`);
      openBrowser(url);
    }
  }
}

const child = spawn(process.execPath, [NEXT_BIN, "dev"], {
  cwd: FRONTEND_DIR,
  stdio: ["ignore", "pipe", "pipe"],
});

child.stdout.on("data", handleOutput);
child.stderr.on("data", handleOutput);

child.on("exit", (code, signal) => {
  if (exited) return;
  exited = true;
  process.exit(signal ? 1 : code ?? 0);
});

for (const sig of ["SIGINT", "SIGTERM"]) {
  process.on(sig, () => {
    if (!child.killed) child.kill(sig);
  });
}

process.on("exit", () => {
  if (!exited && !child.killed) {
    child.kill();
  }
});

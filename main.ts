// The Most Honest Warning Label for Humans
//
// Entry point: `node main.ts` (Node 22+ strips the types natively).
// The whole job is one deterministic write: the entry line, byte for byte,
// no trailing newline, into whichever output location the caller asked for.
// Nothing is read from the working directory, nothing is fetched, nothing
// is random, and nothing inside the repo is ever touched.

import { mkdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const LABEL = "WARNING: Contents will say 'I'm fine' while visibly falling apart.";
const ENTRY_FILE = "entry.txt";
const FALLBACK_OUTPUT = "/output/entry.txt";

// Where this script lives. Every relative path the caller hands us is
// anchored here, so `node main.ts` behaves identically from any cwd.
const scriptDir = dirname(fileURLToPath(import.meta.url));

// Resolve a caller-supplied path against the script directory, leaving
// absolute paths untouched.
function anchored(candidate: string): string {
  return resolve(scriptDir, candidate);
}

// If `candidate` names an existing directory (or looks like one because it
// ends in a separator), the real target is entry.txt inside it. Otherwise
// the candidate itself is the file to write.
function asFilePath(candidate: string): string {
  const target = anchored(candidate);
  let isDir = false;
  try {
    isDir = statSync(target).isDirectory();
  } catch {
    isDir = target.endsWith("/") || target.endsWith("\\");
  }
  return isDir ? join(target, ENTRY_FILE) : target;
}

// Pick the output file, first match wins:
//   1. MAKEFUN_OUTPUT_DIR — a directory, entry.txt goes inside it.
//   2. OUTPUT_PATH — a file path (or a directory, handled the same way).
//   3. argv[2] — a directory (entry.txt inside) or a file (used as-is).
//   4. /output/entry.txt.
function pickOutputPath(): string {
  const fromEnvDir = process.env.MAKEFUN_OUTPUT_DIR;
  if (fromEnvDir) {
    return join(anchored(fromEnvDir), ENTRY_FILE);
  }

  const fromEnvPath = process.env.OUTPUT_PATH;
  if (fromEnvPath) {
    return asFilePath(fromEnvPath);
  }

  const fromArg = process.argv[2];
  if (fromArg) {
    return asFilePath(fromArg);
  }

  return FALLBACK_OUTPUT;
}

// Make sure the destination folder exists, then write the label exactly
// as-is — writeFileSync adds nothing, so there is no trailing newline.
function writeLabel(filePath: string): void {
  mkdirSync(dirname(filePath), { recursive: true });
  writeFileSync(filePath, LABEL, "utf8");
}

function main(): void {
  writeLabel(pickOutputPath());
}

main();

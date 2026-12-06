#!/usr/bin/env node
/**
 * Print a condensed version of one or more Claude Code transcripts.
 *
 *   node transcript-digest.mjs <transcript.jsonl> [more.jsonl ...]
 *
 * Each transcript is printed under a header line naming its path. Missing
 * files are reported in place so one moved transcript does not stop the rest.
 */
import { existsSync, readFileSync } from "node:fs";

import { digestTranscript } from "./lib/transcript.mjs";

const paths = process.argv.slice(2);

if (paths.length === 0) {
  process.stderr.write("Usage: transcript-digest.mjs <transcript.jsonl> [more.jsonl ...]\n");
  process.exit(1);
}

for (const path of paths) {
  process.stdout.write(`===== ${path}\n`);

  if (!existsSync(path)) {
    process.stdout.write("(transcript not found)\n\n");
    continue;
  }

  process.stdout.write(`${digestTranscript(readFileSync(path, "utf8"))}\n\n`);
}

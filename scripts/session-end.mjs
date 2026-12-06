#!/usr/bin/env node
/**
 * SessionEnd hook for engineering-daybooks.
 *
 * Records a pointer to the session that just ended: when it ran, which
 * project and branch, the commits made during it, and where its transcript
 * lives. It never summarizes, so it stays fast and deterministic. The
 * look-back skill reads the transcripts later.
 *
 * A daybook hook must never get in the way of the session, so every
 * failure is reported on stderr and the script still exits 0.
 */
import { execFileSync } from "node:child_process";
import { appendFileSync, closeSync, existsSync, mkdirSync, openSync, readFileSync, readSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

import {
  findSessionStart,
  formatSessionEntry,
  hasSession,
  insertUnderHeading,
  notePath,
  scaffoldNote,
} from "./lib/daybook.mjs";

const TRANSCRIPT_HEAD_BYTES = 64 * 1024;
const GIT_TIMEOUT_MS = 1500;
const MAX_COMMITS = 20;

function readStdin() {
  try {
    return readFileSync(0, "utf8");
  } catch {
    return "";
  }
}

function expandHome(path) {
  return path.startsWith("~/") ? join(homedir(), path.slice(2)) : path;
}

function readTranscriptHead(transcriptPath) {
  if (!transcriptPath || !existsSync(transcriptPath)) {
    return "";
  }

  const buffer = Buffer.alloc(TRANSCRIPT_HEAD_BYTES);
  const descriptor = openSync(transcriptPath, "r");

  try {
    const bytesRead = readSync(descriptor, buffer, 0, TRANSCRIPT_HEAD_BYTES, 0);

    return buffer.subarray(0, bytesRead).toString("utf8");
  } finally {
    closeSync(descriptor);
  }
}

function git(cwd, args) {
  return execFileSync("git", ["-C", cwd, ...args], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
    timeout: GIT_TIMEOUT_MS,
  }).trim();
}

/** Branch and the user's own commits since the session started, or nulls outside a repository. */
function gitActivity(cwd, startedAt) {
  try {
    const branch = git(cwd, ["rev-parse", "--abbrev-ref", "HEAD"]);

    if (!startedAt) {
      return { branch, commits: null };
    }

    const args = ["log", `--since=${startedAt.toISOString()}`, `-n${MAX_COMMITS}`, "--format=%h %s"];

    try {
      const email = git(cwd, ["config", "user.email"]);

      if (email) {
        args.push(`--author=${email}`);
      }
    } catch {
      // No configured email: list every commit since the session started.
    }

    const output = git(cwd, args);

    return { branch, commits: output === "" ? [] : output.split("\n") };
  } catch {
    return { branch: null, commits: null };
  }
}

function main() {
  const configured = process.env.CLAUDE_PLUGIN_OPTION_DAYBOOK_DIR;

  if (!configured) {
    process.stderr.write("engineering-daybooks: no daybook folder configured; skipping. Set it with /config.\n");
    return;
  }

  const payload = JSON.parse(readStdin() || "{}");
  const sessionId = payload.session_id ?? "unknown";
  const cwd = payload.cwd ?? process.cwd();
  const transcriptPath = payload.transcript_path ?? null;
  const endedAt = new Date();
  const startedAt = findSessionStart(readTranscriptHead(transcriptPath));
  const { branch, commits } = gitActivity(cwd, startedAt);

  const daybookDir = expandHome(configured);
  const stateDir = join(daybookDir, ".daybook");

  mkdirSync(stateDir, { recursive: true });

  const path = notePath(daybookDir, endedAt);
  const note = existsSync(path) ? readFileSync(path, "utf8") : scaffoldNote(endedAt);

  if (hasSession(note, sessionId)) {
    return;
  }

  const entry = formatSessionEntry({
    sessionId,
    startedAt,
    endedAt,
    cwd,
    branch,
    commits,
    reason: payload.reason,
    transcriptPath,
  });

  writeFileSync(path, insertUnderHeading(note, "## Sessions", entry));

  const record = {
    sessionId,
    startedAt: startedAt?.toISOString() ?? null,
    endedAt: endedAt.toISOString(),
    cwd,
    branch,
    commits,
    reason: payload.reason ?? null,
    transcriptPath,
    note: path,
  };

  appendFileSync(join(stateDir, "sessions.jsonl"), `${JSON.stringify(record)}\n`);
}

try {
  main();
} catch (error) {
  process.stderr.write(`engineering-daybooks: could not record the session: ${error.message}\n`);
}

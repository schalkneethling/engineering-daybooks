import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { formatDate } from "../scripts/lib/daybook.mjs";

const hook = join(import.meta.dirname, "..", "scripts", "session-end.mjs");

function runHook(payload, env = {}) {
  return spawnSync("node", [hook], {
    input: JSON.stringify(payload),
    encoding: "utf8",
    env: { ...process.env, ...env },
  });
}

describe("session-end hook", () => {
  let root;
  let repo;
  let daybook;
  let transcript;
  let payload;

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), "daybook-"));
    repo = join(root, "project");
    daybook = join(root, "vault", "daybook");
    transcript = join(root, "transcript.jsonl");

    const git = (...args) => execFileSync("git", ["-C", repo, ...args], { stdio: "ignore" });

    execFileSync("git", ["init", "-q", "-b", "main", repo]);
    git("config", "user.email", "dev@example.com");
    git("config", "user.name", "Dev");

    const sessionStart = new Date(Date.now() - 60_000).toISOString();

    writeFileSync(transcript, `${JSON.stringify({ type: "user", timestamp: sessionStart })}\n`);
    writeFileSync(join(repo, "file.txt"), "hello");
    git("add", ".");
    git("commit", "-q", "-m", "Add greeting");

    payload = {
      session_id: "session-1",
      transcript_path: transcript,
      cwd: repo,
      hook_event_name: "SessionEnd",
      reason: "prompt_input_exit",
    };
  });

  afterEach(() => {
    rmSync(root, { recursive: true, force: true });
  });

  it("writes the session under Sessions in today's note, creating the note", () => {
    const result = runHook(payload, { CLAUDE_PLUGIN_OPTION_DAYBOOK_DIR: daybook });

    expect(result.status).toBe(0);

    const note = readFileSync(join(daybook, `${formatDate(new Date())}.md`), "utf8");
    const sessions = note.slice(note.indexOf("## Sessions"), note.indexOf("## Look-back"));

    expect(sessions).toContain("· project (main)");
    expect(sessions).toContain("Add greeting");
    expect(sessions).toContain(transcript);
  });

  it("appends a machine-readable record for the look-back", () => {
    runHook(payload, { CLAUDE_PLUGIN_OPTION_DAYBOOK_DIR: daybook });

    const lines = readFileSync(join(daybook, ".daybook", "sessions.jsonl"), "utf8").trim().split("\n");
    const record = JSON.parse(lines[0]);

    expect(lines).toHaveLength(1);
    expect(record.sessionId).toBe("session-1");
    expect(record.transcriptPath).toBe(transcript);
  });

  it("does not log the same session twice", () => {
    runHook(payload, { CLAUDE_PLUGIN_OPTION_DAYBOOK_DIR: daybook });
    runHook(payload, { CLAUDE_PLUGIN_OPTION_DAYBOOK_DIR: daybook });

    const note = readFileSync(join(daybook, `${formatDate(new Date())}.md`), "utf8");

    expect(note.match(/daybook-session:session-1/g)).toHaveLength(1);
  });

  it("exits 0 and explains on stderr when no folder is configured", () => {
    const result = runHook(payload, { CLAUDE_PLUGIN_OPTION_DAYBOOK_DIR: "" });

    expect(result.status).toBe(0);
    expect(result.stderr).toContain("no daybook folder configured");
  });

  it("exits 0 even when stdin is not valid JSON", () => {
    const result = spawnSync("node", [hook], {
      input: "not json",
      encoding: "utf8",
      env: { ...process.env, CLAUDE_PLUGIN_OPTION_DAYBOOK_DIR: daybook },
    });

    expect(result.status).toBe(0);
    expect(result.stderr).toContain("could not record the session");
  });
});

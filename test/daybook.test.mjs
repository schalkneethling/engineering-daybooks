import { describe, expect, it } from "vitest";
import {
  findSessionStart,
  formatDate,
  formatSessionEntry,
  formatTime,
  hasSession,
  insertUnderHeading,
  notePath,
  scaffoldNote,
} from "../scripts/lib/daybook.mjs";

const evening = new Date(2026, 11, 6, 21, 5);

describe("formatDate and formatTime", () => {
  it("formats the local calendar date as YYYY-MM-DD", () => {
    expect(formatDate(new Date(2026, 0, 3, 9, 0))).toBe("2026-01-03");
  });

  it("formats the local time as zero-padded HH:MM", () => {
    expect(formatTime(new Date(2026, 0, 3, 9, 7))).toBe("09:07");
  });
});

describe("notePath", () => {
  it("places one note per day inside the daybook directory", () => {
    expect(notePath("/vault/daybook", evening)).toBe("/vault/daybook/2026-12-06.md");
  });
});

describe("scaffoldNote", () => {
  it("creates frontmatter and the three sections in order", () => {
    const note = scaffoldNote(evening);

    expect(note.startsWith("---\ntype: daybook\ndate: 2026-12-06\n---\n")).toBe(true);

    const log = note.indexOf("## Log");
    const sessions = note.indexOf("## Sessions");
    const lookBack = note.indexOf("## Look-back");

    expect(log).toBeGreaterThan(-1);
    expect(sessions).toBeGreaterThan(log);
    expect(lookBack).toBeGreaterThan(sessions);
  });
});

describe("insertUnderHeading", () => {
  const note = "# Title\n\n## Log\n\n- first\n\n## Sessions\n\n## Look-back\n";

  it("appends the block at the end of the named section, not the end of the file", () => {
    const result = insertUnderHeading(note, "## Sessions", "### entry");

    expect(result).toBe("# Title\n\n## Log\n\n- first\n\n## Sessions\n\n### entry\n\n## Look-back\n");
  });

  it("keeps earlier entries above later ones", () => {
    const once = insertUnderHeading(note, "## Log", "- second");

    expect(once).toContain("- first\n\n- second\n\n## Sessions");
  });

  it("treats a level-three heading inside the section as part of the section", () => {
    const withEntry = insertUnderHeading(note, "## Sessions", "### one");
    const twice = insertUnderHeading(withEntry, "## Sessions", "### two");

    expect(twice).toContain("### one\n\n### two\n\n## Look-back");
  });

  it("adds the heading at the end when the note does not have it", () => {
    const result = insertUnderHeading("# Title\n", "## Sessions", "### entry");

    expect(result).toBe("# Title\n\n## Sessions\n\n### entry\n");
  });

  it("does not match a heading that only starts with the same text", () => {
    const result = insertUnderHeading("## Log notes\n\nx\n", "## Log", "- y");

    expect(result).toBe("## Log notes\n\nx\n\n## Log\n\n- y\n");
  });
});

describe("findSessionStart", () => {
  it("returns the first timestamp found in the transcript lines", () => {
    const head = [
      JSON.stringify({ type: "summary" }),
      JSON.stringify({ type: "user", timestamp: "2026-12-06T18:30:00.000Z" }),
      JSON.stringify({ type: "assistant", timestamp: "2026-12-06T18:31:00.000Z" }),
    ].join("\n");

    expect(findSessionStart(head)?.toISOString()).toBe("2026-12-06T18:30:00.000Z");
  });

  it("skips lines that are not valid JSON, such as a truncated final line", () => {
    const head = `not json\n${JSON.stringify({ timestamp: "2026-12-06T18:30:00.000Z" })}\n{"timest`;

    expect(findSessionStart(head)?.toISOString()).toBe("2026-12-06T18:30:00.000Z");
  });

  it("returns null when no line carries a timestamp", () => {
    expect(findSessionStart("")).toBeNull();
  });
});

describe("formatSessionEntry", () => {
  const base = {
    sessionId: "abc-123",
    startedAt: new Date(2026, 11, 6, 19, 30),
    endedAt: evening,
    cwd: "/Users/someone/dev/haystack",
    branch: "main",
    commits: ["a1b2c3d Add search ranking", "d4e5f6a Fix empty state"],
    reason: "prompt_input_exit",
    transcriptPath: "/Users/someone/.claude/projects/x/abc-123.jsonl",
  };

  it("leads with the time range, project folder name, and branch", () => {
    expect(formatSessionEntry(base).split("\n")[0]).toBe("### 19:30–21:05 · haystack (main)");
  });

  it("lists commits made during the session", () => {
    const entry = formatSessionEntry(base);

    expect(entry).toContain("- Commits:\n  - a1b2c3d Add search ranking\n  - d4e5f6a Fix empty state");
  });

  it("says so when there were no commits rather than leaving the line out", () => {
    expect(formatSessionEntry({ ...base, commits: [] })).toContain("- Commits: none");
  });

  it("shows only the end time when the start is unknown", () => {
    const entry = formatSessionEntry({ ...base, startedAt: null });

    expect(entry.split("\n")[0]).toBe("### ?–21:05 · haystack (main)");
  });

  it("leaves the branch out when the folder is not a git repository", () => {
    const entry = formatSessionEntry({ ...base, branch: null, commits: null });

    expect(entry.split("\n")[0]).toBe("### 19:30–21:05 · haystack");
    expect(entry).not.toContain("Commits");
  });

  it("carries a hidden session marker so the hook never logs a session twice", () => {
    const entry = formatSessionEntry(base);

    expect(hasSession(entry, "abc-123")).toBe(true);
    expect(hasSession(entry, "abc-1234")).toBe(false);
  });
});

import { basename, join } from "node:path";

/**
 * Pure helpers for the daybook hook. Nothing in this module touches the
 * file system or spawns processes, so every function can be unit tested.
 */

const SECTION_HEADINGS = ["## Log", "## Sessions", "## Look-back"];

function pad(value) {
  return String(value).padStart(2, "0");
}

/** Local calendar date as YYYY-MM-DD. */
export function formatDate(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Local time as HH:MM. */
export function formatTime(date) {
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** One note per local calendar day, named after the date. */
export function notePath(daybookDir, date) {
  return join(daybookDir, `${formatDate(date)}.md`);
}

/** The starting content of a new daily note. */
export function scaffoldNote(date) {
  const frontmatter = `---\ntype: daybook\ndate: ${formatDate(date)}\n---\n`;
  const sections = SECTION_HEADINGS.join("\n\n");

  return `${frontmatter}\n# ${formatDate(date)}\n\n${sections}\n`;
}

function headingLevel(line) {
  const match = /^(#{1,6})\s/.exec(line);

  return match ? match[1].length : null;
}

/**
 * Insert a block at the end of the section that starts with `heading`.
 * The section ends at the next heading of the same or a higher level, so
 * level-three entries inside a level-two section stay inside it. When the
 * heading is missing, it is added at the end of the note.
 */
export function insertUnderHeading(content, heading, block) {
  const lines = content.replace(/\n+$/, "").split("\n");
  const level = headingLevel(heading);
  const start = lines.findIndex((line) => line.trimEnd() === heading);

  if (start === -1) {
    return `${lines.join("\n")}\n\n${heading}\n\n${block}\n`;
  }

  let end = lines.length;

  for (let index = start + 1; index < lines.length; index += 1) {
    const lineLevel = headingLevel(lines[index]);

    if (lineLevel !== null && lineLevel <= level) {
      end = index;
      break;
    }
  }

  const before = lines.slice(0, end);

  while (before.length > start + 1 && before.at(-1).trim() === "") {
    before.pop();
  }

  const after = lines.slice(end);
  const tail = after.length > 0 ? `\n\n${after.join("\n")}` : "";

  return `${before.join("\n")}\n\n${block}${tail}\n`;
}

/**
 * Find when a session started from the first lines of its JSONL transcript.
 * Lines that do not parse, such as a final line cut off mid-read, are skipped.
 */
export function findSessionStart(transcriptHead) {
  for (const line of transcriptHead.split("\n")) {
    if (line.trim() === "") {
      continue;
    }

    let record;

    try {
      record = JSON.parse(line);
    } catch {
      continue;
    }

    if (typeof record?.timestamp === "string") {
      const date = new Date(record.timestamp);

      if (!Number.isNaN(date.getTime())) {
        return date;
      }
    }
  }

  return null;
}

function sessionMarker(sessionId) {
  return `<!-- daybook-session:${sessionId} -->`;
}

/** Whether a note already holds the entry for this session. */
export function hasSession(content, sessionId) {
  return content.includes(sessionMarker(sessionId));
}

/**
 * The Markdown entry the hook writes for one session. `branch` and
 * `commits` are null when the working directory is not a git repository.
 */
export function formatSessionEntry({
  sessionId,
  startedAt,
  endedAt,
  cwd,
  branch,
  commits,
  reason,
  transcriptPath,
}) {
  const range = `${startedAt ? formatTime(startedAt) : "?"}–${formatTime(endedAt)}`;
  const project = branch ? `${basename(cwd)} (${branch})` : basename(cwd);
  const lines = [`### ${range} · ${project}`, sessionMarker(sessionId)];

  if (Array.isArray(commits)) {
    if (commits.length === 0) {
      lines.push("- Commits: none");
    } else {
      lines.push("- Commits:", ...commits.map((commit) => `  - ${commit}`));
    }
  }

  lines.push(`- Folder: \`${cwd}\``);
  lines.push(`- Ended: ${reason ?? "unknown"}`);
  lines.push(`- Transcript: \`${transcriptPath}\``);

  return lines.join("\n");
}

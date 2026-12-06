import { describe, expect, it } from "vitest";

import { digestTranscript } from "../scripts/lib/transcript.mjs";

const line = (record) => JSON.stringify(record);

describe("digestTranscript", () => {
  it("keeps what the person asked and what the assistant said, in order", () => {
    const transcript = [
      line({ type: "user", message: { role: "user", content: "Why is the build failing?" } }),
      line({
        type: "assistant",
        message: { role: "assistant", content: [{ type: "text", text: "The lockfile is stale." }] },
      }),
    ].join("\n");

    expect(digestTranscript(transcript)).toBe("[user] Why is the build failing?\n[assistant] The lockfile is stale.");
  });

  it("drops tool calls, tool results, and thinking", () => {
    const transcript = [
      line({
        type: "assistant",
        message: {
          content: [
            { type: "thinking", thinking: "hmm" },
            { type: "tool_use", name: "Bash", input: { command: "ls" } },
            { type: "text", text: "Checking." },
          ],
        },
      }),
      line({ type: "user", message: { content: [{ type: "tool_result", content: "a.txt" }] } }),
    ].join("\n");

    expect(digestTranscript(transcript)).toBe("[assistant] Checking.");
  });

  it("skips records that are not messages and lines that do not parse", () => {
    const transcript = [line({ type: "summary", summary: "x" }), "{broken", line({ type: "user", message: { content: "Hi" } })].join(
      "\n",
    );

    expect(digestTranscript(transcript)).toBe("[user] Hi");
  });

  it("shortens a long message and marks the cut", () => {
    const transcript = line({ type: "user", message: { content: "a".repeat(50) } });

    expect(digestTranscript(transcript, { maxMessageChars: 10 })).toBe(`[user] ${"a".repeat(10)}…`);
  });

  it("keeps the start and end of a long session when over the total budget", () => {
    const transcript = Array.from({ length: 10 }, (_, index) => line({ type: "user", message: { content: `m${index}` } })).join(
      "\n",
    );
    const digest = digestTranscript(transcript, { maxTotalChars: 40 });

    expect(digest.startsWith("[user] m0")).toBe(true);
    expect(digest.endsWith("[user] m9")).toBe(true);
    expect(digest).toContain("[… messages omitted …]");
  });
});

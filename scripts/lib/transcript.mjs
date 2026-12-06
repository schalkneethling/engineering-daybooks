/**
 * Condense a Claude Code JSONL transcript into the conversation itself:
 * what the person asked and what the assistant said. Tool calls, tool
 * results, and thinking are dropped, because they are long and the
 * look-back only needs the thread of decisions.
 */

const OMITTED = "[… messages omitted …]";

function textOf(content) {
  if (typeof content === "string") {
    return content;
  }

  if (!Array.isArray(content)) {
    return "";
  }

  return content
    .filter((block) => block?.type === "text" && typeof block.text === "string")
    .map((block) => block.text)
    .join("\n");
}

function shorten(text, maxChars) {
  return text.length > maxChars ? `${text.slice(0, maxChars)}…` : text;
}

export function digestTranscript(transcript, { maxMessageChars = 600, maxTotalChars = 12000 } = {}) {
  const messages = [];

  for (const line of transcript.split("\n")) {
    if (line.trim() === "") {
      continue;
    }

    let record;

    try {
      record = JSON.parse(line);
    } catch {
      continue;
    }

    if (record?.type !== "user" && record?.type !== "assistant") {
      continue;
    }

    const text = textOf(record.message?.content).trim();

    if (text !== "") {
      messages.push(`[${record.type}] ${shorten(text, maxMessageChars)}`);
    }
  }

  const full = messages.join("\n");

  if (full.length <= maxTotalChars) {
    return full;
  }

  // Split what is left after the marker evenly between the start and the
  // end of the session. The first and last messages are always kept, since
  // they usually hold the goal and the outcome.
  const half = Math.floor((maxTotalChars - OMITTED.length) / 2);
  const head = [messages[0]];
  const tail = [messages.at(-1)];
  let headUsed = messages[0].length;
  let tailUsed = messages.at(-1).length;
  let start = 1;
  let end = messages.length - 2;

  while (start <= end && headUsed + messages[start].length + 1 <= half) {
    headUsed += messages[start].length + 1;
    head.push(messages[start]);
    start += 1;
  }

  while (end >= start && tailUsed + messages[end].length + 1 <= half) {
    tailUsed += messages[end].length + 1;
    tail.unshift(messages[end]);
    end -= 1;
  }

  return [...head, OMITTED, ...tail].join("\n");
}

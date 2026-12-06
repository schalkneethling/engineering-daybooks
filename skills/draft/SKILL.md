---
name: draft
description: Prepare the engineering daybook look-back draft without asking the person anything. Use when a scheduled or headless run asks for the daybook draft, or when the look-back skill finds no draft for the current window.
---

# Draft the daybook look-back

This step runs unattended, often from a schedule. Ask no questions. Read, then write one draft into the daybook. Never change the `## Log` or `## Sessions` sections.

The daybook lives in `${user_config.daybook_dir}`. If that path is empty or still reads as a placeholder, stop and say the daybook folder must be set with `/config`.

## 1. Find the window

Read `<daybook folder>/.daybook/state.json` if it exists. The window starts at `lastLookBack` and ends now. When there is no state file or no `lastLookBack`, the window covers the last 24 hours.

The window follows look-backs, not calendar days, so work after a late look-back carries into the next one.

If `state.json` already has a `draft` whose `since` equals `lastLookBack`, a draft for this window exists. Add anything newer to it under a `#### Since the draft` subheading, and stop.

## 2. Gather the raw material

- **Sessions:** read `<daybook folder>/.daybook/sessions.jsonl`, one JSON record per line, and keep the records whose `endedAt` falls in the window.
- **Conversations:** pass those records' `transcriptPath` values to the digest script, which prints only what the person asked and what the assistant said:

  ```bash
  node "${CLAUDE_PLUGIN_ROOT}/scripts/transcript-digest.mjs" <path> [<path> ...]
  ```

  Do not read raw transcript files. They are mostly tool output.
- **Notes:** read the `## Log` section of every daily note (`<YYYY-MM-DD>.md`) whose date falls in the window.
- **Rubric:** read `<daybook folder>/rubric.md`. If it is missing, copy `${CLAUDE_PLUGIN_ROOT}/templates/rubric.md` there first.

## 3. Write the draft

Add the draft at the end of the `## Look-back` section of today's note (create the note with the same structure the note skill uses if it does not exist). Use this shape:

```markdown
### Draft · HH:MM

#### Worth keeping
- <decision, dead end, surprise, or lesson> ([[YYYY-MM-DD]], <project>)

#### Probably noise
- <entry> (why the rubric suggests cutting it)

#### Questions
1. <question>
```

Guidance for each part:

- **Worth keeping:** pull out what the rubric values. Say what was decided and why, in plain words, and link the source note so the person can find the original.
- **Probably noise:** list the `## Log` entries the rubric would cut, each with a short reason. Only the person decides whether they go.
- **Questions:** two or three questions that only the person can answer, such as why a choice was made when the transcript does not say, or what a dead end taught them. Do not ask about anything already answered in the material.

If nothing happened in the window, write a one-line draft that says so.

## 4. Record the draft

Write `state.json`, keeping any other keys, with:

```json
{ "draft": { "since": "<window start, ISO 8601>", "note": "<path of the note holding the draft>", "createdAt": "<now, ISO 8601>" } }
```

Finish with one line naming the note that holds the draft.

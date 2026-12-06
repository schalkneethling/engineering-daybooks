---
name: note
description: Add a line to today's engineering daybook note. Use when the person asks to note, log, jot down, or add something to their daybook, such as a decision and its reason, a dead end, a surprise, or something learned.
argument-hint: "[what to note]"
---

# Add a daybook note

The daybook lives in `${user_config.daybook_dir}`. If that path is empty or still reads as a placeholder, tell the person to set the daybook folder with `/config` and stop.

## Steps

1. Work out today's local date and time with `date +%Y-%m-%d` and `date +%H:%M`.
2. Open `<daybook folder>/<YYYY-MM-DD>.md`. If it does not exist, create it with this content, replacing the date:

   ```markdown
   ---
   type: daybook
   date: YYYY-MM-DD
   ---

   # YYYY-MM-DD

   ## Log

   ## Sessions

   ## Look-back
   ```

3. Add one bullet at the end of the `## Log` section, above the next `##` heading, in this form:

   ```markdown
   - HH:MM <the note>
   ```

## Writing the note

Keep the person's words. You may tighten grammar, but do not add conclusions they did not state or turn one note into several.

If the note comes from the current session rather than from the person's own words (for example, "note what we just decided"), write down the decision and the reason that was actually given in the conversation, in one or two sentences. Name the project or file when that helps someone reading it a month from now.

Do not filter what the person asks you to note. Deciding what was worth keeping is the look-back's job.

Confirm with a single short line that names the note file.

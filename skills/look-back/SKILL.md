---
name: look-back
description: Run the end-of-day engineering daybook look-back with the person — review the draft, answer its questions, keep or cut entries, and sharpen the rubric. Use when the person asks for their daybook look-back, daily review, or end-of-day reflection.
---

# Daybook look-back

This is the part of the daybook that needs the person. The draft collects the material, and this session turns it into what they keep. Keep it short: about ten minutes, with one question at a time.

The daybook lives in `${user_config.daybook_dir}`. If that path is empty or still reads as a placeholder, tell the person to set the daybook folder with `/config` and stop.

## 1. Make sure there is a draft

Read `<daybook folder>/.daybook/state.json`. A draft exists for the current window when `draft.since` equals `lastLookBack`, or, when there is no `lastLookBack` yet, when any `draft` is present.

If there is no draft, run the `draft` skill from this plugin first, then continue. A missed scheduled run only costs a minute.

Open the note named in `draft.note` and read the draft.

## 2. Walk through it with the person

Go in this order, one item at a time, and wait for each answer:

1. **Questions.** Ask each of the draft's questions. Write the answer down in the person's own words. If they skip one, move on.
2. **Probably noise.** For each entry, ask whether to keep or cut it. When the choice tool is available, offer Keep and Cut as options.
3. **Anything missing.** Ask once whether anything from the window is not in the daybook yet.

## 3. Write the result

In the note that holds the draft, under `## Look-back`:

- Add a `### Reflection · HH:MM` block with the answers and any missing items, as bullets in the person's words.
- Change the draft's heading from `### Draft · HH:MM` to `### Draft · HH:MM (reviewed)`.
- Move every entry the person chose to cut out of its `## Log` section and into a collapsed callout at the end of `## Look-back`, so nothing is lost:

  ```markdown
  > [!note]- Cut in look-back
  > - HH:MM <entry> ([[YYYY-MM-DD]])
  ```

## 4. Sharpen the rubric

Update `<daybook folder>/rubric.md` from the choices just made:

- Each cut that reflects a pattern becomes a line under `## Not worth keeping`. Each kept entry the draft had doubted becomes a line under `## Worth keeping`.
- Write patterns, not single cases: "Dependency bumps with no breakage" rather than "Bumped vitest".
- Leave out anything the rubric already says. Merge overlapping lines so the rubric stays under about 30 lines.
- Tell the person in one line what changed in the rubric.

## 5. Close the window

Write `state.json`, keeping any other keys: set `lastLookBack` to now (ISO 8601) and remove `draft`. The next window starts here.

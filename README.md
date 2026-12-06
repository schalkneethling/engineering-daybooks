# Engineering Daybooks

A Claude Code plugin for keeping an engineering daybook in Markdown, built with Obsidian in mind.

The idea comes from *The Pragmatic Programmer* by David Thomas and Andrew Hunt (see [Credit](#credit)): a dated, running record of what you did, what you tried, what you decided and why, and what surprised you. Hunt and Thomas recommend pen and paper. This plugin is for people who would rather keep the daybook next to the rest of their notes, and who do much of their work with a coding agent.

## How it works

The plugin separates capturing from reflecting, because each needs a different trigger.

Capture happens during the day. When a Claude Code session ends, a hook records a short pointer in today's note: when the session ran, the project and branch, the commits you made, and where the transcript lives. The hook never calls a model, so it is fast and always behaves the same way. For anything worth writing down as it happens, the `note` skill adds a timestamped line.

Reflection happens once a day. The `draft` skill reads everything since your last look-back, including condensed versions of the session transcripts, and writes a draft that sorts entries into "worth keeping" and "probably noise," followed by a few questions only you can answer. It needs no input, so you can schedule it. The `look-back` skill then walks through the draft with you, records your answers, moves anything you cut into a collapsed callout, and updates a rubric of what is worth keeping. Both the draft and the next look-back read that rubric, so the daybook gets sharper over time.

Each look-back covers everything since the previous one, not a calendar day, so late-night work rolls into the next review instead of falling between two days.

## Install

```text
/plugin marketplace add schalkneethling/engineering-daybooks
/plugin install engineering-daybooks@engineering-daybooks
```

When the plugin is enabled, Claude Code asks for your daybook folder, for example `~/Vault/Daybook`. You can change it later with `/config`.

The hook needs Node.js 20 or later on your `PATH`. The plugin has no npm dependencies.

## Daily use

| When | What to run |
| :- | :- |
| Something is worth writing down | `/engineering-daybooks:note decided to keep the cache in memory; Redis was overkill for one process` |
| End of the day | `/engineering-daybooks:look-back` |
| Unattended, before the look-back | `/engineering-daybooks:draft` (or schedule it, see below) |

If the scheduled draft did not run, the look-back writes the draft itself before it starts, so a missed run costs a minute rather than a day.

## Schedule the draft

Any scheduler that can run Claude Code headlessly works. Run it from your daybook folder, and give it read access to your transcripts:

```bash
cd ~/Vault/Daybook && claude -p "Run the engineering-daybooks draft skill." \
  --add-dir ~/.claude/projects \
  --allowedTools "Read" "Write" "Edit" "Bash(node:*)" "Bash(date:*)"
```

As a crontab entry for 20:45 each day:

```text
45 20 * * * cd "$HOME/Vault/Daybook" && claude -p "Run the engineering-daybooks draft skill." --add-dir "$HOME/.claude/projects" --allowedTools "Read" "Write" "Edit" "Bash(node:*)" "Bash(date:*)"
```

Adjust the allowed tools to match your own permission settings. On macOS, `launchd` is the more reliable choice for jobs that should run after the machine wakes.

## What it writes

Everything goes into the daybook folder you configure:

```text
Daybook/
├── 2026-12-06.md        one note per day: Log, Sessions, Look-back
├── rubric.md            what is worth keeping, updated by each look-back
└── .daybook/
    ├── sessions.jsonl   one record per session, read by the draft
    └── state.json       when the last look-back ran, and the current draft
```

Obsidian hides folders that start with a dot, so the state files stay out of your vault's file list.

The session pointers include local file paths. The draft summarizes your transcripts, so treat the daybook as private as you treat those transcripts.

## Development

```bash
npm install
npm test
npm run validate
```

The tests cover the note helpers, the transcript digest, and the hook end to end against a temporary git repository. To try the plugin without installing it, run `claude --plugin-dir .` from the repository root.

## Credit

The engineering daybook is an idea from *The Pragmatic Programmer, 20th Anniversary Edition* by David Thomas and Andrew Hunt, in the topic "Engineering Daybooks." This plugin is an attempt to keep the spirit of their advice while moving the daybook from paper into a Markdown vault. If the idea resonates, read the book: [The Pragmatic Programmer at the Pragmatic Bookshelf](https://pragprog.com/titles/tpp20/the-pragmatic-programmer-20th-anniversary-edition/).

## License

MIT

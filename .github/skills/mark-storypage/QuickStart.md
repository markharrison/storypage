# mark-storypage quickstart

This guide walks you through turning the [sample Markdown](./examples/sample-story.md)
into an HTML page you can read or present.

## 1. Find the installed skill folder

If you used `npx skills`, open the `mark-storypage` folder reported by the
installer. For manual setup, copy the entire skill folder into your Copilot
project at `.github\skills\mark-storypage`, excluding `node_modules` and
generated HTML. Don't copy just `SKILL.md`: the scripts, templates and examples
must stay with it.

## 2. Install the packages Storypage needs

With Node.js and npm installed, open a terminal in the `mark-storypage` folder
containing `SKILL.md` and `package-lock.json`, not in your project root. Run:

```cmd
npm ci
```

The skill installer doesn't run this step for you.

## 3. Turn the sample Markdown into a web page

In the same terminal, run:

```cmd
npm run build:example
```

This reads `examples\sample-story.md` and creates `examples\sample-story.html`.
In File Explorer, open the skill's `examples` folder and double-click
`sample-story.html`. Rerunning the command replaces that sample HTML file.

## Make your own

For a first try, save a Markdown file named `briefing.md` in the skill folder:

```markdown
---
title: "My first Storypage"
subtitle: "A clear message for my audience"
---

# The idea

## Why it matters

Explain the main message.

## Two actions

:::cards columns=2

### Start

Try a small example.

### Continue

Agree the next step.

:::
```

In the same terminal, turn `briefing.md` into `briefing.html`:

```cmd
npm run build -- --input "briefing.md" --output "briefing.html"
```

For later rebuilds, add `--force` to replace that generated HTML.
For real projects, keep your briefing content and output wherever you prefer,
and supply those paths explicitly. They do not have to live inside the skill.
Keep editing Markdown and rebuilding; do not maintain a separate slide deck.

Or open your project in VS Code, start a new Copilot chat, and ask:

> Use mark-storypage to turn my briefing.md into briefing.html. Preserve my
> wording and check both the reading and presentation modes.

## Try both modes

1. Read the scrolling page below the green-underlined title bar. Select a sidebar
   section, or expand its chevron and choose a topic.
2. Select **Present**.
3. Use arrow keys or the slide picker.
4. Press **Escape** to return.
5. Try **Switch to light theme**, a narrow browser window and print preview.

The default design uses charcoal backgrounds, green accents and a subtle grid.

The sample uses a local SVG diagram; no Mermaid installation is needed.
For Mermaid, multiple input files and customization, read
[How to use](./HowToUse.md).

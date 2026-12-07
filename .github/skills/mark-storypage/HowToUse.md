# How to use mark-storypage

## What it creates

A single HTML document with:

- A responsive scrolling page with a full-width title bar, a green divider and
  two-level sidebar navigation beneath it.
- A presentation overlay with previous/next, a picker and keyboard shortcuts.
- The same content in both modes, not a separately maintained deck.
- Cards, tables, code, images and build-time Mermaid diagrams.
- A charcoal-and-green dark theme by default, an optional light theme and a
  printable reading view.

The generated file opens directly in a modern browser. Reading and presenting
do not require Node.js, a server, an account or an internet connection.
External links still need access to their destinations.

## What to install

If this is your first time using Storypage, start with the
[QuickStart](./QuickStart.md) to generate and open the sample page.

Install or copy the **entire mark-storypage folder**, not just `SKILL.md`.
It contains all of the skill's source files:

```text
mark-storypage/
  SKILL.md
  HowToUse.md
  QuickStart.md
  package.json
  package-lock.json
  assets/
    storypage.html
    storypage.css
    storypage.js
  scripts/
    build.mjs
  examples/
    sample-story.md
    flow.svg
  references/
    design.md
  tests/
    build.test.mjs
```

The [builder](./scripts/build.mjs), templates and example assets are all inside
this folder. There is no required script or HTML file outside it.

For a manual Copilot workspace installation, place the folder under
`.github/skills/`. If you used `npx skills`, use the location reported by the
installer rather than adding a second copy.
Do not distribute `node_modules`; keep `package.json` and the lockfile, then run
`npm ci` in the installed skill folder to restore dependencies.

Node.js and npm are external prerequisites, not bundled runtimes. Generated HTML
is output, not a prerequisite: the bundled sample can be regenerated locally.

## 1. Ask Copilot

Open a fresh session in your Copilot client. Check the available skills (in
VS Code, type `/` in Copilot Chat), or explicitly request:

> Use mark-storypage to turn my briefing.md into briefing.html. Preserve my
> wording. Use cards for the three actions and check every presentation slide.

You can also ask it to draft content first:

> Use mark-storypage to draft a Markdown briefing about [topic] for [audience].
> The outcome is [decision or next step]. Mark any facts needing verification.
> Then build the page and presentation.

If the skill is not listed, start a new chat or reload the VS Code window.
Check that you opened the workspace where you installed the skill and that
your client recognizes its skill directory.

## 2. Author the Markdown

Use UTF-8 files. Begin the first file with a YAML block between `---` lines.
`title` is required; `subtitle` is optional:

```markdown
---
title: "My customer briefing"
subtitle: "The decision we need to make"
---

# The opportunity

## What matters

Explain the situation.

## Our recommendation

- First point
- Second point

# Next steps

## Agree the action

Identify the owner and next step.
```

The input `title` is used for the browser title, top bar and hero.
The optional `subtitle` appears beneath the title in both the top bar and hero.
These are the only supported metadata fields. For older sources, remove the
`audience` field; use `subtitle` for the text beneath the title instead.
Long titles wrap in the top bar. A thin green line separates it from the
navigation and content below; the sidebar does not repeat the title or add a slogan.
When drafting Markdown from supplied information, use its title or derive a
descriptive one from the content rather than copying the sample title.

### Mapping to the page and presentation

| Source | Reading view | Presentation |
|---|---|---|
| Metadata | Title and subtitle in the top bar and hero | Introductory slide |
| `# Heading` | Section and sidebar item | Groups slides |
| Text immediately under `#` | Section introduction | Its own slide |
| `## Heading` | Topic panel and second-level sidebar link | New slide |
| `### Heading` or lower | Subheading | Stays on that slide |

Use H1 sections even though metadata already supplies the document title.
An H1 section must contain some content or an H2 topic. Do not leave empty
sections. Start body content with an H1.

Sections with H2 topics have a chevron that expands or collapses their indented
topic links. Select the section title to jump to the section introduction;
select a topic to jump directly to its heading. Sections without H2 topics
remain plain links. No separate menu configuration is needed.

Groups start collapsed and can be opened with a pointer or keyboard, even
without JavaScript. Focus the disclosure row and press Enter or Space to toggle
it; the section title is a separate link. With JavaScript enabled, selecting a
section or topic opens its group, and scrolling highlights the current item.
Direct links to topics also reveal the containing group. On narrow screens the
menu sits below the title bar and above the content, keeping both levels.

**You control slide boundaries using H2 headings.** The builder does not guess
how to split long prose. If a slide is too dense, it remains scrollable and
displays a warning rather than clipping or shrinking text indefinitely.
For a good presentation, split that content into more H2 topics.

Standard paragraphs, emphasis, links, ordered/unordered lists, blockquotes,
tables and fenced code blocks are supported. Raw HTML is displayed as text,
not executed. Markdown task boxes are not interactive checklists.

## 3. Add cards

Use this explicit Storypage extension:

```markdown
## Three actions

:::cards columns=3

### Discover

Understand the problem.

### Demonstrate

Show a relevant example.

### Follow up

Agree a next step.

:::
```

- Choose `columns=2` or `columns=3` (default: 3).
- Each card begins with an H3 heading at the start of a line.
- Use H4 or lower for headings inside a card.
- Close the block with `:::` on its own line.
- Lists, links, images and code can appear in cards.
- Cards stack on narrow screens.
- No nested card blocks, H1/H2 inside cards, or other `:::` directives.

This syntax is not standard Markdown. Other viewers may show the delimiters
instead of card layouts.

## 4. Add diagrams and images

### Local SVG or image

```markdown
![Application sends requests to an API backed by a database](assets/architecture.svg)
```

Paths are relative to the Markdown file containing the image. Supported formats:
SVG, PNG, JPEG, GIF and WebP. Use descriptive alt text.

The builder embeds image bytes into the HTML, so the finished HTML does not
need an accompanying asset folder. Large source images make a large HTML file.
Use reasonably sized images.

Remote images and absolute image paths are rejected. Download authorized
assets locally first. SVG must be self-contained: scripts, foreign objects,
event handlers and external references are rejected. SVG is embedded as an image,
not executable inline markup.

### Mermaid

For an editable flowchart:

````markdown
## How it works

```mermaid
flowchart LR
    A[Discover] --> B[Demonstrate]
    B --> C[Follow up]
```
````

Mermaid is optional. After running `npm ci`, run this **inside the skill
folder** before generating a page that contains Mermaid diagrams:

```cmd
npm install --save-dev @mermaid-js/mermaid-cli
```

This installs a local rendering tool and may download a browser and substantial
dependencies. Follow organizational package policies. It needs network access
for installation, not for rendering or viewing the finished file. If browser
installation is blocked, follow the CLI's browser configuration guidance or use
a supplied local SVG instead.

The builder converts Mermaid to an SVG image during generation. It does not call
a public Mermaid service and does not ship a Mermaid runtime in the output.
Invalid diagrams fail the build with an error. Add a nearby paragraph describing
the diagram for readers who cannot see it; generated diagram alt text is generic.

## 5. Turn your Markdown into HTML

Follow the [QuickStart](./QuickStart.md) to install the required packages and
try the sample. With `briefing.md` saved in the skill folder and your terminal
open there, run:

```cmd
npm run build -- --input "briefing.md" --output "briefing.html"
```

This creates `briefing.html` in the same folder. Double-click it in File Explorer
to open it in your browser.

Input/output paths are relative to the terminal's working directory. Use absolute
paths if your content is elsewhere. The builder locates its own bundled templates
relative to the installed script, not the workspace where it was created.
Your working content and generated deliverables may live outside the skill;
they are not missing parts of the installation.

To replace an existing generated HTML file, add `--force`. The builder refuses
to overwrite source Markdown, its template assets or referenced images even
with that flag. Use `--force` only for an output you intend to regenerate.

### Multiple source files

```cmd
npm run build -- --input "content\01-overview.md" --input "content\02-proposal.md" --input "content\03-actions.md" --output "proposal.html"
```

Files are included in exactly that order. Only the first may have YAML metadata;
each file must start its body with an H1 section. Relative image paths resolve
against the file in which they appear. Duplicate section/heading names get
numeric ID suffixes.

## 6. Read, present and print

- Open the HTML directly in Edge, Chrome or another current browser.
- Select **Present** to open the deck-like overlay; it does not automatically
  put the browser into operating-system fullscreen. F11 is a separate browser
  feature.
- Use the slide picker or Previous/Next buttons.
- From the slide area, Right/Down/PageDown/Space go forward;
  Left/Up/PageUp go back; Home/End jump to the beginning/end.
- Escape exits and restores your reading position.
- Keyboard shortcuts do not override the behavior of links, buttons or inputs.
  Focus the slide area or choose another slide if a control currently has focus.
- Use **Switch to light theme** (or **Switch to dark theme**) to change theme.
  New pages start in dark mode. Theme choice is per page load,
  not saved in browser storage.
- Use **Print** or the browser's print command for the full reading view.
  Selecting a PDF printer can save that view as PDF; this is not slide-deck
  or PowerPoint export.

## 7. Customize and validate

Edit Markdown for content. For shared design changes, update:

- [CSS tokens and layouts](./assets/storypage.css).
- [HTML shell](./assets/storypage.html).
- [Shared interactions](./assets/storypage.js).
- [Builder](./scripts/build.mjs) only when extending the content mapping.

Then rebuild. Direct edits to generated HTML will be lost on the next build.
Use explicit output names rather than overwriting unrelated deliverables.

Run the tooling tests from the skill directory:

```cmd
npm test
```

Before sharing, check the page, every slide, diagrams, both themes, mobile width,
links and print preview. Dense slides need editorial splitting. A successful
build alone does not verify good presentation composition.

## Troubleshooting

| Symptom | Action |
|---|---|
| Cannot find `markdown-it` or `yaml` | Run `npm ci` in the skill directory |
| Output already exists | Choose another filename or intentionally use `--force` |
| Missing image | Check the image path relative to its Markdown source |
| Cards appear as text elsewhere | Card directives are Storypage-specific |
| Unknown directive or unclosed cards | Check the documented `:::` syntax |
| Mermaid CLI missing | Install the optional CLI locally, or use local SVG |
| SVG rejected | Export a self-contained SVG without scripts or remote assets |
| Slide warning or scrollbars | Split content with additional H2 headings |
| Changes do not appear in HTML | Rebuild; there is no automatic file watcher |

Output may contain sensitive business content; offline does not mean encrypted
or access-controlled. Share it appropriately.

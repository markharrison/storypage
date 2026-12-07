# mark-storypage

A standalone [Agent Skill](https://agentskills.io) that turns Markdown into one
self-contained HTML Storypage. The same content powers a scrolling reading view
and a keyboard-controlled presentation. The finished HTML opens offline in a
modern browser without Node.js or a server.

## 1. Add Storypage to your project

You need Node.js and npm for the commands below. Once
`markharrison/mark-storypage` is published on GitHub, open a terminal in the
project where you want to use Storypage and run:

```cmd
npx skills add markharrison/mark-storypage --skill mark-storypage --agent github-copilot
```

This adds the skill files to the current project, not your user account.
**It does not install the packages Storypage needs to run.** Note the skill
folder reported by the [Skills CLI](https://github.com/vercel-labs/skills);
you'll use it in step 2.

**Manual setup or local testing before publication:** copy the entire
[mark-storypage folder](./skills/mark-storypage), excluding `node_modules` and
generated HTML, into your Copilot project so it contains
`.github\skills\mark-storypage\SKILL.md`. Do not copy just `SKILL.md`; the
builder, templates, examples and npm lockfile must stay with it. Use one
installation method per project.

## 2. Install the packages Storypage needs

Open a terminal in the `mark-storypage` folder from step 1 (the folder
containing `SKILL.md` and `package-lock.json`, not your project root). Run:

```cmd
npm ci
```

## 3. Turn the sample Markdown into a web page

In the same terminal, run:

```cmd
npm run build:example
```

This command reads `examples\sample-story.md` and creates
`examples\sample-story.html`. In File Explorer, open the `examples` folder
inside `mark-storypage` and double-click `sample-story.html`. Select **Present**
in the web page to try the presentation view.

The sample uses a local SVG. Mermaid diagrams are optional and require
additional local tooling.

## 4. Use Storypage on your own Markdown

Open your project in VS Code and start a new Copilot chat. Ask:

> Use mark-storypage to turn my briefing.md into briefing.html. Preserve my
> wording and check both the reading and presentation modes.

If Copilot can't find the skill, open **Chat: Open Customizations → Skills** in
VS Code, or run `copilot skill list` from your project in Copilot CLI.

See the [quickstart](./skills/mark-storypage/QuickStart.md) and
[authoring guide](./skills/mark-storypage/HowToUse.md) for Markdown syntax,
direct build commands and presentation controls.

## Develop and validate

Maintain one source of truth at [skills/mark-storypage](./skills/mark-storypage).
Run these checks from the repository root:

```cmd
npm --prefix "skills\mark-storypage" ci --ignore-scripts --no-audit --no-fund
npm --prefix "skills\mark-storypage" test
npm --prefix "skills\mark-storypage" run build:example
```



---
name: mark-storypage
description: "Create or update a Storypage: a polished, self-contained HTML briefing, campaign, proposal or explainer with a scrolling single-page view and presentation mode from the same Markdown content. Use for mark-storypage, page-and-present, Markdown to slides, briefing pages, cards, diagrams and offline HTML presentations."
---

# Mark Storypage

## Outcome

Turn one or more Markdown files into one offline HTML file with a scrolling
page and a keyboard-controlled presentation. Markdown is the source of truth;
the generated HTML is a deliverable, not the content editing surface.

Default to the charcoal-and-green visual direction in the design contract, with
dark mode initially selected and an accessible light alternative. Apply it to
both reading and presentation modes.

Read [the design contract](./references/design.md) before changing layouts.
Consult [the how-to guide](./HowToUse.md) for authoring syntax and
[the quickstart](./QuickStart.md) for commands.

## Workflow

1. Identify the source Markdown, audience, intended outcome, output path and
   any images or diagrams. Ask only for missing decisions that materially affect
   the result. Never invent claims, metrics, customer evidence or citations.
2. Read the source and local assets. Preserve supplied wording unless asked to
   rewrite it. If content must be drafted, distinguish assumptions and placeholders.
3. Use the bundled [example](./examples/sample-story.md) as the content pattern.
   Set the required `title` metadata from the supplied title or source content,
   not the skill name or sample title. The full-width top bar, hero and browser
   title all use this value. Place a thin green rule below the top bar and the
   sidebar beneath it. Map H1 sections and H2 topics to a collapsible two-level
   menu; do not repeat the title or add a slogan in the sidebar.
   The only metadata fields are required `title` and optional `subtitle`.
   Show `subtitle` beneath the title in both the top bar and hero.
   The supported extensions are `:::cards columns=2|3` and fenced Mermaid.
   Do not silently interpret unsupported directives.
4. Resolve all bundled resources relative to this `SKILL.md`, not a fixed
   workspace path. Run `npm ci` in the installed skill directory when dependencies
   are absent. Use `npm run build:example` for the bundled sample, which writes
   `examples/sample-story.html` inside this directory. For user content, run
   `npm run build -- --input <source.md> --output <result.html>` from this
   directory, or invoke the bundled [builder](./scripts/build.mjs) using absolute
   script/source/output paths from elsewhere.
   Repeat `--input` to concatenate files in the specified order. Only the first
   file may contain metadata; images resolve relative to their own source file.
5. Reuse [the HTML shell](./assets/storypage.html),
   [the stylesheet](./assets/storypage.css) and
   [the interaction script](./assets/storypage.js). Do not regenerate the
   presentation engine for each briefing. Make shared improvements here, rebuild,
   and run the tests.
6. Diagrams: use local SVG/PNG/JPEG/WebP/GIF or Mermaid rendered to SVG at build
   time. Mermaid requires the optional local CLI described in the how-to guide.
   If it is unavailable, report the actionable error; do not omit the diagram,
   upload content to a service, or deliver an unrendered code block as success.
7. Build and verify. Run `npm test` for tooling changes. Open the generated page
   in a browser and check page mode, presentation navigation, exit/restore,
   both themes, mobile layout and print. Check every slide for readability and
   clipping. Shorten or split dense content rather than shrinking it indefinitely.
8. Deliver links to the HTML and Markdown sources. Explain how to regenerate and
   disclose any checks not performed. Do not claim automatic source watching,
   PDF export, PowerPoint export or live data integrations.

## Required invariants

- Describe the design directly. Do not include design-origin narratives or
  links in deliverables or supporting documentation. Preserve required
  third-party license notices.
- Keep all required skill source files, templates and examples inside this skill
  directory. Do not depend on files from the workspace where it was created.
  Node.js and restored npm dependencies are prerequisites; user content and
  generated output may be stored separately.
- One content DOM: presentation moves actual slide nodes into an overlay and
  restores them on exit. Never create an independently maintained slide deck.
- Standalone output: inline CSS/JS and embedded local images; no CDN, remote
  fonts, analytics, runtime libraries or build-machine file paths. External
  hyperlinks may remain, but require a network connection when followed.
- Use standard Markdown for paragraphs, lists, tables, links and code.
  Raw HTML is disabled. Document extensions instead of implying they work in
  every Markdown viewer.
- Preserve semantic headings, image descriptions, focus visibility, theme
  contrast, reduced-motion support and keyboard-operable controls.
- Page mode is the default even when JavaScript is unavailable. Print all
  content, not just the current slide.
- Errors must identify the offending source, asset or syntax. Do not overwrite
  source Markdown or an unrelated existing deliverable.
- Do not add a framework, backend, hosting service or new project scaffolding
  merely to produce an HTML document.

# Storypage design contract

## Scope

Define the appearance and behavior of standalone Storypage documents, with one
shared content source for the reading page and presentation.

## Visual identity

- Default to a dark theme: near-black canvas, forest-toned cards, soft white
  headings and sage secondary text.
- Use fresh green for actions and wayfinding, not as an automatic success signal.
- Offer a light theme with pale neutral surfaces and darker green accents.
  Use the same semantic color tokens in both themes.
- Maintain at least 4.5:1 contrast for body text, links and button labels.
  Reserve bright decorative green for uses that remain legible.
- Use system fonts, including Segoe UI, lighter-weight headings and monospace
  wayfinding. Do not load hosted fonts.
- Keep decoration restrained: faint grid lines, subtle dividers, rounded cards
  and generous spacing. Avoid large gradient panels and heavy card-top stripes.

## Layout and content

- Keep content approximately 1100px wide, with body line height around 1.6.
- Place the document title in a full-width top bar, with a thin green rule
  underneath spanning the page. Use the input metadata title, allow it to wrap,
  and keep the optional subtitle and actions in the same bar.
- Place the desktop sidebar below the rule, beside the content. Use unnumbered
  section links, subtle dashed separators, and collapsible, indented topic links.
  Keep the sidebar free of repeated document identity or slogans. On mobile,
  keep the top bar first and navigation below it in normal document flow.
- H1 sections with H2 topics get native disclosure controls and chevrons;
  sections without topics remain plain links. Section titles link to their
  introductions. Groups start collapsed, work without JavaScript, and expand
  when their section or topic is selected. With JavaScript, scrolling marks the
  current section or topic and reveals its group.
- Build the hero from the document title and optional subtitle.
  Use an open layout, small green marker and short green rule.
- Use two- or three-column card grids that stack on mobile. Cards should group
  parallel ideas, comparisons or actions, not every paragraph.
- Prefer one message per slide and two or three concise cards.
- Do not invent metrics, claims or evidence for visual effect.
- Prefer embedded SVG diagrams with meaningful descriptions and self-contained,
  high-contrast backgrounds that work in either theme.
- Match new diagrams to the charcoal-and-green palette. Do not recolor supplied
  imagery without permission or use public diagram-rendering services.

## Content mapping

| Source | Result |
|---|---|
| YAML metadata | `title` and optional `subtitle` in the top bar and hero; browser title from `title` |
| H1 | Page section and sidebar item |
| Content directly after H1 | Section introductory slide, when nonempty |
| H2 | Second-level sidebar link and new presentation slide within the section |
| H3 and lower | Headings within a slide |
| H3 inside a card block | New card |

Show the hero first, then follow source order. Keep slide boundaries explicit:
do not silently split prose or repeat content. Split dense slides by adding H2
subsections to the Markdown.

## Presentation

- Use a fixed overlay with Previous, Next, slide picker, counter and Exit controls.
- Move shared content into the overlay and restore its original location when
  navigating or exiting. Preserve reading position, focus and disclosure state.
- Keep the background page inert and keyboard focus inside the overlay.
- Fit slides to the viewport without making text illegible. If necessary, allow
  scrolling and show a warning to split the slide. Never clip content.

| Key | Action |
|---|---|
| Right, Down, PageDown, Space | Next slide |
| Left, Up, PageUp | Previous slide |
| Home / End | First / last slide |
| Escape | Exit presentation |

Do not override editing or control-specific keyboard behavior.

## Accessibility

- Use semantic landmarks, a skip link, descriptive image text and labeled controls.
- Provide visible focus rings, active navigation indicators and reduced-motion
  support.
- Open disclosure elements for presentation and printing, then restore their state.

## Print and distribution

- Exit presentation before printing and include the full reading view. Hide
  controls and navigation; use white backgrounds, dark text and sensible page breaks.
- Embed content and images in the HTML so reading and presenting work from disk
  without a server.
- Allow external hyperlinks, but no remote images, executable Markdown, live
  embeds, hosted fonts or runtime fetches.
- Share only with authorized readers. Offline HTML is not access-controlled;
  do not embed secrets or unpublished evidence merely because it works offline.

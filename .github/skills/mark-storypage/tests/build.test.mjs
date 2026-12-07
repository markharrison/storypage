import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, readFileSync, rmSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import YAML from "yaml";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const script = join(root, "scripts", "build.mjs");
const document = body => `---\ntitle: "Test & <title>"\nsubtitle: "Test subtitle"\n---\n\n${body}`;

function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), "storypage-test-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const input = join(dir, "source.md");
  const output = join(dir, "result.html");
  return {
    dir, input, output,
    build(source, extra = []) {
      writeFileSync(input, source);
      return spawnSync(process.execPath, [script, "--input", input, "--output", output, ...extra], { encoding: "utf8" });
    }
  };
}

test("skill metadata is valid and discoverable", () => {
  const skill = readFileSync(join(root, "SKILL.md"), "utf8");
  const match = /^---\r?\n([\s\S]*?)\r?\n---/.exec(skill);
  assert.ok(match);
  const metadata = YAML.parse(match[1]);
  assert.equal(metadata.name, "mark-storypage");
  assert.ok(metadata.description.length > 50 && metadata.description.length <= 1024);
});

test("both theme palettes maintain 4.5:1 contrast for text and actions", () => {
  const css = readFileSync(join(root, "assets", "storypage.css"), "utf8");
  const palette = block => Object.fromEntries([...block.matchAll(/(--[\w-]+):\s*(#[0-9a-f]+)\s*;/gi)].map(match => [match[1], match[2]]));
  const light = palette(css.match(/:root\s*\{([^}]+)\}/)[1]);
  const dark = { ...light, ...palette(css.match(/\[data-theme="dark"\]\s*\{([^}]+)\}/)[1]) };
  const luminance = hex => {
    const full = hex.length === 4 ? hex.slice(1).split("").map(char => char + char).join("") : hex.slice(1);
    const channels = full.match(/../g).map(channel => {
      const value = parseInt(channel, 16) / 255;
      return value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4;
    });
    return channels[0] * .2126 + channels[1] * .7152 + channels[2] * .0722;
  };
  const pairs = [
    ["--text", "--bg"], ["--text", "--surface"],
    ["--muted", "--bg"], ["--muted", "--surface"], ["--muted", "--card"],
    ["--muted", "--soft"], ["--accent", "--bg"], ["--accent", "--surface"],
    ["--accent", "--soft"], ["--primary-text", "--primary-bg"]
  ];
  for (const [name, colors] of [["light", light], ["dark", dark]]) {
    for (const [foreground, background] of pairs) {
      const values = [luminance(colors[foreground]), luminance(colors[background])].sort((a, b) => b - a);
      const contrast = (values[0] + .05) / (values[1] + .05);
      assert.ok(contrast >= 4.5, `${name}: ${foreground} on ${background} has contrast ${contrast.toFixed(2)}:1`);
    }
  }
});

test("sample builds a standalone six-slide page with cards and embedded SVG", t => {
  const f = fixture(t);
  const result = spawnSync(process.execPath, [script, "--input", join(root, "examples", "sample-story.md"), "--output", f.output], { encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
  const html = readFileSync(f.output, "utf8");
  assert.equal((html.match(/data-slide(?:\s|>)/g) ?? []).length, 6);
  assert.equal((html.match(/class="card"/g) ?? []).length, 3);
  assert.match(html, /data:image\/svg\+xml;base64,/);
  assert.match(html, /<html lang="en" data-theme="dark">/);
  assert.match(html, /id="theme"[^>]*>Switch to light theme</);
  assert.doesNotMatch(html, /#6540cb|#c0aaff|#382276/i);
  assert.doesNotMatch(html, /\{\{(?:TITLE|CONTENT|CSS|JS)\}\}|<script[^>]+src=|<link[^>]+stylesheet|file:\/\/\//);
});

test("metadata is escaped and raw HTML never executes", t => {
  const f = fixture(t);
  const result = f.build(document("# Section\n\n## Topic\n\n<script>alert('x')</script>\n"));
  assert.equal(result.status, 0, result.stderr);
  const html = readFileSync(f.output, "utf8");
  assert.match(html, /<title>Test &amp; &lt;title&gt;<\/title>/);
  assert.doesNotMatch(html, /<script>alert/);
  assert.match(html, /&lt;script&gt;/);
});

test("full-width top bar uses the input title above the sidebar and green divider", t => {
  const f = fixture(t);
  const title = "Pets Briefing: Happy Pets, Confident Owners & <Care>";
  const escapedTitle = "Pets Briefing: Happy Pets, Confident Owners &amp; &lt;Care&gt;";
  const source = `---\ntitle: ${JSON.stringify(title)}\n---\n\n# Summary\n\nPet care briefing.\n`;
  const result = f.build(source);
  assert.equal(result.status, 0, result.stderr);
  const html = readFileSync(f.output, "utf8");
  const topbar = html.match(/<header class="topbar">([\s\S]*?)<\/header>/)?.[1];
  const sidebar = html.match(/<aside class="sidebar">([\s\S]*?)<\/aside>/)?.[1];
  assert.ok(topbar);
  assert.ok(sidebar);
  assert.ok(topbar.includes(`<a class="brand" href="#intro"><span>${escapedTitle}</span></a>`));
  assert.equal(topbar.split(escapedTitle).length - 1, 1);
  assert.ok(html.indexOf('<header class="topbar">') < html.indexOf('<aside class="sidebar">'));
  assert.doesNotMatch(sidebar, /class="brand"|Pets Briefing/);
  assert.doesNotMatch(sidebar, /Storypage|One story\. Two views\.|document-name|sidebar-note/);
  assert.match(html, /\.topbar \{[^}]*grid-column: 1 \/ -1;[^}]*border-bottom: 1px solid var\(--signal\)/);
  assert.ok(html.includes(`<title>${escapedTitle}</title>`));
  assert.ok(html.includes(`<h1>${escapedTitle}</h1>`));
});

test("the escaped frontmatter subtitle appears beneath the title in the top bar and hero", t => {
  const f = fixture(t);
  const subtitle = 'A & <subtitle> with "quotes"';
  const escapedSubtitle = "A &amp; &lt;subtitle&gt; with &quot;quotes&quot;";
  const result = f.build(`---\ntitle: "My title"\nsubtitle: ${JSON.stringify(subtitle)}\n---\n\n# Summary\n\nText.\n`);
  assert.equal(result.status, 0, result.stderr);
  const html = readFileSync(f.output, "utf8");
  const topbar = html.match(/<header class="topbar">([\s\S]*?)<\/header>/)[1];
  const hero = html.match(/<article class="hero slide"[^>]*>([\s\S]*?)<\/article>/)[1];
  assert.match(topbar, /<a class="brand" href="#intro"><span>My title<\/span><\/a>\s*<p class="subtitle">/);
  assert.ok(topbar.includes(`<p class="subtitle">${escapedSubtitle}</p>`));
  assert.ok(hero.includes(`<p class="subtitle">${escapedSubtitle}</p>`));
  assert.equal((html.match(/<p class="subtitle">/g) ?? []).length, 2);
  assert.doesNotMatch(html, /class="audience"|\{\{(?:SUBTITLE|AUDIENCE)\}\}/);
});

for (const [name, value] of [["missing", undefined], ["empty", ""], ["whitespace-only", "   "]]) {
  test(`a ${name} subtitle leaves no empty label in the top bar or hero`, t => {
    const f = fixture(t);
    const metadata = value === undefined ? "" : `subtitle: ${JSON.stringify(value)}\n`;
    const result = f.build(`---\ntitle: "My title"\n${metadata}---\n\n# Summary\n\nText.\n`);
    assert.equal(result.status, 0, result.stderr);
    const html = readFileSync(f.output, "utf8");
    assert.doesNotMatch(html, /<p class="subtitle">|class="audience"/);
    assert.match(html, /<span>My title<\/span>/);
  });
}

test("removed audience metadata is rejected rather than silently ignored", t => {
  const f = fixture(t);
  const result = f.build('---\ntitle: "My title"\nsubtitle: "My subtitle"\naudience: "Old label"\n---\n\n# Summary\n\nText.\n');
  assert.notEqual(result.status, 0);
  assert.ok(result.stderr.includes(f.input));
  assert.match(result.stderr, /title and subtitle \(invalid: audience\)/);
  assert.equal(existsSync(f.output), false);
});

test("H1 sections group H2 topics in native, initially collapsed navigation", t => {
  const f = fixture(t);
  const result = f.build(document("# Getting started\n\nIntroduction.\n\n## First topic\n\nA\n\n## Second topic\n\nB\n\n# Quickstart\n\nJust text.\n"));
  assert.equal(result.status, 0, result.stderr);
  const html = readFileSync(f.output, "utf8");
  const nav = html.match(/<nav aria-label="Sections">([\s\S]*?)<\/nav>/)[1];
  assert.match(nav, /<ul class="nav-list">/);
  assert.match(nav, /<details class="nav-group"><summary><a class="nav-section" href="#getting-started">Getting started<\/a>/);
  assert.match(nav, /<ul class="nav-children"><li><a href="#first-topic">First topic<\/a><\/li>\s*<li><a href="#second-topic">Second topic<\/a><\/li><\/ul>/);
  assert.match(nav, /<li><a class="nav-section" href="#quickstart">Quickstart<\/a><\/li>/);
  assert.equal((nav.match(/<details/g) ?? []).length, 1);
  assert.doesNotMatch(nav, /\s(?:open|hidden)(?:[ =>])|<button/);
  assert.match(html, /<h2 id="first-topic">/);
  assert.match(html, /<h2 id="second-topic">/);
});

test("navigation targets stay unique across sections, topics, subheadings and reserved IDs", t => {
  const f = fixture(t);
  const result = f.build(document("# Main\n\n### Topic\n\nIntroduction.\n\n## Topic\n\nA\n\n## Topic\n\nB\n\n# Topic\n\n## Intro\n\nC\n"));
  assert.equal(result.status, 0, result.stderr);
  const html = readFileSync(f.output, "utf8");
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(match => match[1]);
  assert.equal(ids.length, new Set(ids).size);
  const nav = html.match(/<nav aria-label="Sections">([\s\S]*?)<\/nav>/)[1];
  for (const [, id] of nav.matchAll(/href="#([^"]+)"/g)) {
    assert.ok(ids.includes(id), `Navigation points to missing target ${id}`);
  }
  assert.match(nav, /href="#main-2"/);
  assert.match(nav, /href="#topic-2"/);
  assert.match(nav, /href="#topic-3"/);
  assert.match(nav, /href="#topic-4"/);
  assert.match(nav, /href="#intro-2"/);
});

test("only top-level H2 headings become second-level menu items", t => {
  const f = fixture(t);
  const result = f.build(document("# Section\n\n## Topic\n\n> ## Quoted heading\n\n### Subheading\n\n:::cards\n\n### Card heading\n\nText\n\n:::\n"));
  assert.equal(result.status, 0, result.stderr);
  const html = readFileSync(f.output, "utf8");
  const nav = html.match(/<nav aria-label="Sections">([\s\S]*?)<\/nav>/)[1];
  assert.equal((nav.match(/href=/g) ?? []).length, 2);
  assert.doesNotMatch(nav, /Quoted heading|Subheading|Card heading/);
  assert.equal((html.match(/data-slide(?:\s|>)/g) ?? []).length, 2);
});

test("section and topic labels are escaped in both menu levels", t => {
  const f = fixture(t);
  const result = f.build(document('# A & <section>\n\n## B & <topic>\n\nContent.\n'));
  assert.equal(result.status, 0, result.stderr);
  const nav = readFileSync(f.output, "utf8").match(/<nav aria-label="Sections">([\s\S]*?)<\/nav>/)[1];
  assert.match(nav, /A &amp; &lt;section&gt;/);
  assert.match(nav, /B &amp; &lt;topic&gt;/);
  assert.doesNotMatch(nav, /<section>|<topic>/);
});

test("Unicode menu links use the same IDs as their section and topic headings", t => {
  const f = fixture(t);
  const result = f.build(document("# Premiers pas\n\n## Caf\u00e9 et th\u00e9\n\nBonjour.\n\n# \u5165\u95e8\n\n## \u7b2c\u4e00\u6b65\n\nContent.\n"));
  assert.equal(result.status, 0, result.stderr);
  const html = readFileSync(f.output, "utf8");
  const nav = html.match(/<nav aria-label="Sections">([\s\S]*?)<\/nav>/)[1];
  for (const id of ["caf\u00e9-et-th\u00e9", "\u5165\u95e8", "\u7b2c\u4e00\u6b65"]) {
    assert.ok(nav.includes(`href="#${id}"`));
    assert.ok(html.includes(`id="${id}"`));
  }
});

test("slide boundaries, section introductions and duplicate IDs are deterministic", t => {
  const f = fixture(t);
  const result = f.build(document("# Same\n\nIntro\n\n## Topic\n\nA\n\n# Same\n\n## Topic\n\nB\n"));
  assert.equal(result.status, 0, result.stderr);
  const html = readFileSync(f.output, "utf8");
  assert.equal((html.match(/data-slide(?:\s|>)/g) ?? []).length, 4);
  assert.match(html, /id="same"/);
  assert.match(html, /id="same-2"/);
  assert.match(html, /id="topic-2"/);
});

test("multiple input files preserve order and image origins", t => {
  const f = fixture(t);
  const second = join(f.dir, "second.md");
  writeFileSync(second, "# Second\n\n![A square](square.svg)\n");
  writeFileSync(join(f.dir, "square.svg"), '<svg xmlns="http://www.w3.org/2000/svg"><rect width="10" height="10"/></svg>');
  const result = f.build(document("# First\n\nFirst content.\n"), ["--input", second]);
  assert.equal(result.status, 0, result.stderr);
  const html = readFileSync(f.output, "utf8");
  assert.ok(html.indexOf('id="first"') < html.indexOf('id="second"'));
  assert.match(html, /data:image\/svg\+xml;base64,/);
});

for (const [name, source, expected] of [
  ["unclosed cards", "# S\n\n:::cards columns=2\n\n### A\n\nB", /unclosed/],
  ["unsupported columns", "# S\n\n:::cards columns=4\n\n### A\n\n:::", /unsupported directive/],
  ["missing card heading", "# S\n\n:::cards\n\nA\n\n:::", /H3/],
  ["nested cards", "# S\n\n:::cards\n\n### A\n\n:::cards\n\n### B\n\n:::\n\n:::", /nested/],
  ["empty section", "# Empty", /empty/],
  ["preamble before H1", "Some text\n\n# Section\n\nText", /must start/],
  ["remote image", "# S\n\n![Remote](https://example.com/image.png)", /relative local path/],
  ["missing alt", "# S\n\n![](x.png)", /alt text/],
  ["missing image", "# S\n\n![Missing](missing.png)", /ENOENT/]
]) {
  test(`rejects ${name} without producing output`, t => {
    const f = fixture(t);
    const result = f.build(document(source));
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, expected);
    assert.equal(existsSync(f.output), false);
  });
}

test("rejects executable or externally linked SVG", t => {
  const f = fixture(t);
  writeFileSync(join(f.dir, "bad.svg"), '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
  const result = f.build(document("# S\n\n![Bad diagram](bad.svg)"));
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /self-contained/);
});

test("protects existing outputs unless replacement is explicit", t => {
  const f = fixture(t);
  const source = document("# S\n\nText");
  assert.equal(f.build(source).status, 0);
  const original = readFileSync(f.output, "utf8");
  assert.notEqual(f.build(source).status, 0);
  assert.equal(readFileSync(f.output, "utf8"), original);
  assert.equal(f.build(source, ["--force"]).status, 0);
});

test("requires valid metadata and rejects metadata in later files", t => {
  const f = fixture(t);
  assert.match(f.build("# S\n\nText").stderr, /nonempty title/);
  assert.match(f.build("---\ntitle: [one, two]\n---\n# S\n\nText").stderr, /string/);
  const second = join(f.dir, "second.md");
  writeFileSync(second, document("# Second\n\nText"));
  assert.match(f.build(document("# First\n\nText"), ["--input", second]).stderr, /only the first input/);
});

test("missing Mermaid tooling has an actionable failure, not a blank diagram", t => {
  if (existsSync(join(root, "node_modules", "@mermaid-js", "mermaid-cli"))) {
    t.skip("Optional Mermaid CLI is installed; run a real diagram build instead.");
    return;
  }
  const f = fixture(t);
  const result = f.build(document("# Diagram\n\n```mermaid\nflowchart LR\nA --> B\n```\n"));
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /npm install --save-dev @mermaid-js\/mermaid-cli/);
  assert.equal(existsSync(f.output), false);
});

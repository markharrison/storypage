import { readFileSync, writeFileSync, existsSync, mkdirSync, mkdtempSync, rmSync, realpathSync } from "node:fs";
import { dirname, resolve, extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";
import MarkdownIt from "markdown-it";
import YAML from "yaml";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const escape = text => String(text).replace(/[&<>"']/g, char => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
})[char]);
const mimeTypes = {
  ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg", ".gif": "image/gif", ".webp": "image/webp"
};

function run() {
  const args = process.argv.slice(2);
  const inputs = [];
  let output;
  let force = false;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--force") force = true;
    else if (["--input", "--output"].includes(args[i])) {
      const option = args[i];
      const value = args[++i];
      if (!value || value.startsWith("--")) throw new Error(`${option} requires a path.`);
      if (option === "--input") inputs.push(resolve(value));
      else output = resolve(value);
    } else throw new Error(`Unknown argument: ${args[i]}`);
  }
  if (!inputs.length || !output) {
    throw new Error("Usage: node scripts/build.mjs --input source.md [--input next.md] --output result.html [--force]");
  }
  if (extname(output).toLowerCase() !== ".html") throw new Error("Output must have an .html extension.");
  const canonical = path => existsSync(path) ? realpathSync(path).toLowerCase() : resolve(path).toLowerCase();
  const protectedPaths = new Set(inputs.map(canonical));
  ["storypage.html", "storypage.css", "storypage.js"].forEach(name => protectedPaths.add(canonical(join(root, "assets", name))));
  if (protectedPaths.has(canonical(output))) throw new Error("Output cannot overwrite source content or template assets.");
  if (existsSync(output) && !force) throw new Error(`Output already exists: ${output}. Use --force to replace this generated file.`);

  const md = new MarkdownIt({ html: false, linkify: true, typographer: false });
  const usedIds = new Set(["intro", "main", "reading-view", "presentation", "stage", "slide-host",
    "theme", "print", "present", "exit", "picker", "counter", "slide-title", "previous", "next", "fit-warning"]);
  function idFor(title) {
    const slug = title.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "") || "section";
    let id = slug;
    let suffix = 2;
    while (usedIds.has(id)) id = `${slug}-${suffix++}`;
    usedIds.add(id);
    return id;
  }
  function embed(path) {
    if (protectedPaths.has(canonical(output)) || canonical(path) === canonical(output)) {
      throw new Error("Output cannot overwrite a referenced asset.");
    }
    protectedPaths.add(canonical(path));
    const type = mimeTypes[extname(path).toLowerCase()];
    if (!type) throw new Error(`Unsupported image type: ${path}. Use SVG, PNG, JPEG, GIF or WebP.`);
    const data = readFileSync(path);
    if (type === "image/svg+xml") {
      const svg = data.toString("utf8");
      if (!/<svg[\s>]/i.test(svg) || /<script\b|<foreignObject\b|<!ENTITY|<!DOCTYPE|\son\w+\s*=|@import/i.test(svg) ||
        /(?:href\s*=\s*["']\s*(?!#|data:))|url\(\s*["']?\s*(?!#|data:)[^'")\s]/i.test(svg)) {
        throw new Error(`SVG must be self-contained, without scripts or external references: ${path}`);
      }
    }
    return `data:${type};base64,${data.toString("base64")}`;
  }
  md.renderer.rules.image = (tokens, index, options, env, renderer) => {
    const token = tokens[index];
    const src = token.attrGet("src");
    const alt = renderer.renderInlineAsText(token.children ?? [], options, env);
    if (!alt.trim()) throw new Error(`${env.file}: every image requires descriptive alt text.`);
    if (/^(?:[a-z][a-z0-9+.-]*:|[\\/])/i.test(src)) {
      throw new Error(`${env.file}: image must use a relative local path, not a URL or absolute path: ${src}`);
    }
    const localPath = resolve(dirname(env.file), decodeURIComponent(src));
    return `<img src="${embed(localPath)}" alt="${escape(alt)}">`;
  };
  const defaultFence = md.renderer.rules.fence;
  md.renderer.rules.fence = (tokens, index, options, env, renderer) => {
    const token = tokens[index];
    if (token.info.trim() !== "mermaid") return defaultFence(tokens, index, options, env, renderer);
    const packagePath = join(root, "node_modules", "@mermaid-js", "mermaid-cli", "package.json");
    if (!existsSync(packagePath)) {
      throw new Error(`${env.file}: Mermaid requires the optional CLI. In ${root}, run npm install --save-dev @mermaid-js/mermaid-cli, then rebuild. Alternatively use a local SVG image.`);
    }
    const manifest = JSON.parse(readFileSync(packagePath, "utf8"));
    const cli = resolve(dirname(packagePath), typeof manifest.bin === "string" ? manifest.bin : manifest.bin.mmdc);
    const temp = mkdtempSync(join(tmpdir(), "mark-storypage-"));
    try {
      const source = join(temp, "diagram.mmd");
      const target = join(temp, "diagram.svg");
      const config = join(temp, "config.json");
      writeFileSync(source, token.content);
      writeFileSync(config, JSON.stringify({ securityLevel: "strict", theme: "neutral", htmlLabels: false, flowchart: { htmlLabels: false } }));
      const result = spawnSync(process.execPath, [cli, "-i", source, "-o", target, "-b", "white", "-c", config], {
        encoding: "utf8", timeout: 120000, windowsHide: true
      });
      if (result.error || result.status !== 0 || !existsSync(target)) {
        const detail = result.error?.message || [result.stderr, result.stdout].filter(Boolean).join("\n") || `CLI exit code ${result.status}; no SVG was produced.`;
        throw new Error(`${env.file}: Mermaid rendering failed: ${detail}`);
      }
      const description = token.info.slice("mermaid".length).trim() || "Diagram rendered from Mermaid";
      return `<figure><img src="${embed(target)}" alt="${escape(description)}"><figcaption>${escape(description)}</figcaption></figure>`;
    } finally {
      rmSync(temp, { recursive: true, force: true });
    }
  };
  // A block directive keeps layout metadata out of the visible Markdown content.
  md.block.ruler.before("fence", "story_cards", (state, start, end, silent) => {
    const lineAt = line => state.src.slice(state.bMarks[line] + state.tShift[line], state.eMarks[line]);
    if (!lineAt(start).startsWith(":::")) return false;
    const match = /^:::cards(?: columns=([23]))?\s*$/.exec(lineAt(start));
    if (!match) throw new Error(`${state.env.file}: unsupported directive "${lineAt(start)}". Expected :::cards columns=2 or columns=3.`);
    if (state.env.inCards) throw new Error(`${state.env.file}: nested card blocks are not supported.`);
    let finish = start + 1;
    let fence = null;
    while (finish < end) {
      const text = lineAt(finish);
      const marker = /^\s*(`{3,}|~{3,})/.exec(text)?.[1];
      if (marker && !fence) fence = marker;
      else if (marker && marker[0] === fence?.[0] && marker.length >= fence.length) fence = null;
      if (!fence && text.startsWith(":::cards")) throw new Error(`${state.env.file}: nested card blocks are not supported.`);
      if (!fence && text.trim() === ":::") break;
      finish++;
    }
    if (finish === end) throw new Error(`${state.env.file}: unclosed :::cards block.`);
    if (silent) return true;
    const token = state.push("story_cards", "div", 0);
    token.content = state.getLines(start + 1, finish, 0, false);
    token.meta = { columns: Number(match[1] ?? 3) };
    state.line = finish + 1;
    return true;
  });
  md.renderer.rules.story_cards = (tokens, index, options, env) => {
    const token = tokens[index];
    const cardEnv = { ...env, inCards: true };
    const content = md.parse(token.content, cardEnv);
    const starts = content.flatMap((item, i) => item.type === "heading_open" && item.tag === "h3" && item.level === 0 ? [i] : []);
    if (!starts.length || starts[0] !== 0) throw new Error(`${env.file}: each card must begin with an H3 (###) heading; no content before the first card.`);
    if (content.some(item => item.type === "heading_open" && ["h1", "h2"].includes(item.tag))) {
      throw new Error(`${env.file}: card headings must be H3 (###) or lower, not H1/H2.`);
    }
    const cards = starts.map((start, i) => `<article class="card">${md.renderer.render(content.slice(start, starts[i + 1] ?? content.length), options, cardEnv)}</article>`).join("\n");
    return `<div class="cards columns-${token.meta.columns}">${cards}</div>`;
  };
  const headingOpen = md.renderer.rules.heading_open;
  md.renderer.rules.heading_open = (tokens, index, options, env, renderer) => {
    const inline = tokens[index + 1];
    if (!tokens[index].attrGet("id")) tokens[index].attrSet("id", idFor(inline?.content ?? "heading"));
    return headingOpen ? headingOpen(tokens, index, options, env, renderer) : renderer.renderToken(tokens, index, options);
  };

  let metadata = {};
  const sections = [];
  for (const [fileIndex, file] of inputs.entries()) {
    let source = readFileSync(file, "utf8").replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
    if (source.startsWith("---\n")) {
      if (fileIndex !== 0) throw new Error(`${file}: only the first input may have YAML metadata.`);
      const end = source.indexOf("\n---", 4);
      if (end < 0 || !/^\n---(?:\n|$)/.test(source.slice(end))) throw new Error(`${file}: unclosed YAML metadata.`);
      metadata = YAML.parse(source.slice(4, end));
      if (!metadata || Array.isArray(metadata) || typeof metadata !== "object") throw new Error(`${file}: metadata must be a mapping.`);
      for (const [key, value] of Object.entries(metadata)) {
        if (!["title", "subtitle"].includes(key) || typeof value !== "string") {
          throw new Error(`${file}: metadata supports only string values for title and subtitle (invalid: ${key}).`);
        }
      }
      source = source.slice(end + 4).replace(/^\n/, "");
    }
    const env = { file };
    const tokens = md.parse(source, env);
    let section;
    let chunk = [];
    let chunkTitle;
    function flush() {
      if (!chunk.length) return;
      if (!section) throw new Error(`${file}: body content must start with an H1 (#) section heading.`);
      section.slides.push({ title: chunkTitle ?? section.title, html: md.renderer.render(chunk, md.options, env) });
      chunk = [];
    }
    for (let i = 0; i < tokens.length; i++) {
      const token = tokens[i];
      if (token.type === "heading_open" && token.tag === "h1" && token.level === 0) {
        flush();
        const title = tokens[i + 1].content;
        section = { title, titleHtml: md.renderer.renderInline(tokens[i + 1].children, md.options, env), id: idFor(title), slides: [], topics: [] };
        sections.push(section);
        chunkTitle = undefined;
        i += 2;
      } else {
        if (token.type === "heading_open" && token.tag === "h2" && token.level === 0) {
          flush();
          if (!section) throw new Error(`${file}: body content must start with an H1 (#) section heading.`);
          chunkTitle = tokens[i + 1].content;
          const id = idFor(chunkTitle);
          token.attrSet("id", id);
          section.topics.push({ title: chunkTitle, id });
        }
        chunk.push(token);
      }
    }
    flush();
  }
  if (!metadata.title?.trim()) throw new Error("The first input must define a nonempty title in YAML metadata.");
  if (!sections.length) throw new Error("Add at least one H1 (#) content section.");
  for (const section of sections) {
    if (!section.slides.length) throw new Error(`Section "${section.title}" is empty. Add content or an H2 slide.`);
  }
  const content = sections.map((section, index) => `<section class="story-section" id="${section.id}">
<h2 class="section-heading"><span class="section-number">${String(index + 1).padStart(2, "0")}</span>${section.titleHtml}</h2>
${section.slides.map(slide => `<article class="slide" data-slide data-title="${escape(`${section.title} / ${slide.title}`)}">${slide.html}</article>`).join("\n")}
</section>`).join("\n");
  const values = {
    TITLE: escape(metadata.title),
    SUBTITLE: metadata.subtitle?.trim() ? `<p class="subtitle">${escape(metadata.subtitle)}</p>` : "",
    NAV: `<ul class="nav-list">${sections.map(section => {
      const link = `<a class="nav-section" href="#${section.id}">${escape(section.title)}</a>`;
      if (!section.topics.length) return `<li>${link}</li>`;
      return `<li><details class="nav-group"><summary>${link}<span class="nav-chevron" aria-hidden="true"></span></summary>
<ul class="nav-children">${section.topics.map(topic => `<li><a href="#${topic.id}">${escape(topic.title)}</a></li>`).join("\n")}</ul>
</details></li>`;
    }).join("\n")}</ul>`,
    CONTENT: content,
    CSS: readFileSync(join(root, "assets", "storypage.css"), "utf8"),
    JS: readFileSync(join(root, "assets", "storypage.js"), "utf8")
  };
  const shell = readFileSync(join(root, "assets", "storypage.html"), "utf8");
  const html = shell.replace(/\{\{([A-Z]+)\}\}/g, (_, key) => {
    if (!(key in values)) throw new Error(`Unknown template slot: ${key}`);
    return values[key];
  });
  mkdirSync(dirname(output), { recursive: true });
  writeFileSync(output, html, "utf8");
  console.log(`Created ${output} (${1 + sections.reduce((total, section) => total + section.slides.length, 0)} slides from ${inputs.length} Markdown file(s)).`);
}

try {
  run();
} catch (error) {
  console.error(`mark-storypage: ${error.message}`);
  process.exitCode = 1;
}

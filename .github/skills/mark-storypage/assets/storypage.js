(() => {
  "use strict";
  const get = id => document.getElementById(id);
  const reading = get("reading-view");
  const overlay = get("presentation");
  const stage = get("stage");
  const host = get("slide-host");
  const slides = [...document.querySelectorAll("[data-slide]")];
  const picker = get("picker");
  let active = false;
  let index = 0;
  let slot;
  let originalFocus;
  let originalScroll = 0;
  let disclosureState = [];
  let frame;

  slides.forEach((slide, number) => {
    const option = document.createElement("option");
    option.value = String(number);
    option.textContent = `${number + 1}. ${slide.dataset.title}`;
    picker.append(option);
  });

  function restore() {
    disclosureState.forEach(([element, open]) => { element.open = open; });
    disclosureState = [];
    if (slot) {
      slot.replaceWith(host.firstElementChild);
      slot = undefined;
    }
  }

  function fit() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      if (!active) return;
      const width = Math.min(1100, Math.max(320, stage.clientWidth - 24));
      host.style.width = `${width}px`;
      host.style.transform = "none";
      const height = host.offsetHeight;
      const availableHeight = stage.clientHeight - 24;
      const ideal = Math.min(1.2, (stage.clientWidth - 24) / width, availableHeight / height);
      const dense = ideal < .8;
      const warning = get("fit-warning");
      if (warning.hidden === dense) warning.hidden = !dense;
      // Dense slides remain scrollable rather than becoming illegible or clipped.
      const scale = Math.max(.8, ideal);
      host.style.transform = `scale(${scale})`;
      host.style.left = `${Math.max(0, (stage.clientWidth - width * scale) / 2)}px`;
      host.style.top = `${Math.max(0, (stage.clientHeight - height * scale) / 2)}px`;
    });
  }

  function show(number) {
    restore();
    index = Math.max(0, Math.min(number, slides.length - 1));
    const slide = slides[index];
    slot = document.createComment("storypage slide location");
    slide.before(slot);
    host.append(slide);
    disclosureState = [...slide.querySelectorAll("details")].map(element => [element, element.open]);
    disclosureState.forEach(([element]) => { element.open = true; });
    picker.value = String(index);
    get("slide-title").textContent = slide.dataset.title;
    get("counter").textContent = `${index + 1} / ${slides.length}`;
    get("previous").disabled = index === 0;
    get("next").disabled = index === slides.length - 1;
    stage.scrollTop = 0;
    stage.scrollLeft = 0;
    fit();
    host.focus({ preventScroll: true });
  }

  function start() {
    originalFocus = document.activeElement;
    originalScroll = window.scrollY;
    active = true;
    overlay.hidden = false;
    reading.inert = true;
    document.body.classList.add("presenting");
    show(0);
  }

  function exit() {
    if (!active) return;
    active = false;
    cancelAnimationFrame(frame);
    restore();
    overlay.hidden = true;
    reading.inert = false;
    document.body.classList.remove("presenting");
    originalFocus?.focus({ preventScroll: true });
    window.scrollTo({ top: originalScroll, behavior: "instant" });
  }

  ["theme", "print", "present"].forEach(id => { get(id).hidden = false; });
  get("theme").textContent = `Switch to ${document.documentElement.dataset.theme === "dark" ? "light" : "dark"} theme`;
  get("theme").addEventListener("click", () => {
    const dark = document.documentElement.dataset.theme !== "dark";
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    get("theme").textContent = `Switch to ${dark ? "light" : "dark"} theme`;
  });
  get("present").addEventListener("click", start);
  get("exit").addEventListener("click", exit);
  get("previous").addEventListener("click", () => show(index - 1));
  get("next").addEventListener("click", () => show(index + 1));
  picker.addEventListener("change", () => show(Number(picker.value)));
  overlay.addEventListener("click", event => {
    const link = event.target.closest('a[href^="#"]');
    if (!link) return;
    const target = document.getElementById(decodeURIComponent(link.hash.slice(1)));
    const targetSlide = target?.closest("[data-slide]") ?? target?.querySelector("[data-slide]");
    const targetIndex = slides.indexOf(targetSlide);
    if (targetIndex < 0) return;
    event.preventDefault();
    show(targetIndex);
  });
  document.addEventListener("keydown", event => {
    if (!active || event.defaultPrevented) return;
    if (event.key === "Escape") { event.preventDefault(); exit(); return; }
    if (event.key === "Tab") {
      const controls = [...overlay.querySelectorAll('button:not(:disabled), select, a[href], input, textarea, summary, [tabindex="0"]')]
        .filter(element => element.getClientRects().length > 0);
      const first = controls[0];
      const last = controls.at(-1);
      if (event.shiftKey && (document.activeElement === first || document.activeElement === host)) {
        event.preventDefault(); last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault(); first.focus();
      }
      return;
    }
    if (event.altKey || event.ctrlKey || event.metaKey ||
      event.target.closest("button, a, input, textarea, select, summary, [contenteditable]")) return;
    const forward = ["ArrowRight", "ArrowDown", "PageDown", " "];
    const backward = ["ArrowLeft", "ArrowUp", "PageUp"];
    let next;
    if (forward.includes(event.key)) next = index + 1;
    if (backward.includes(event.key)) next = index - 1;
    if (event.key === "Home") next = 0;
    if (event.key === "End") next = slides.length - 1;
    if (next !== undefined) { event.preventDefault(); show(next); }
  });
  window.addEventListener("resize", fit);
  host.addEventListener("load", fit, true);
  host.addEventListener("toggle", fit, true);
  if ("ResizeObserver" in window) {
    const observer = new ResizeObserver(fit);
    observer.observe(host);
    observer.observe(stage);
  }
  const printState = new Map();
  window.addEventListener("beforeprint", () => {
    exit();
    document.querySelectorAll("details").forEach(element => {
      printState.set(element, element.open);
      element.open = true;
    });
  });
  window.addEventListener("afterprint", () => {
    printState.forEach((open, element) => { element.open = open; });
    printState.clear();
  });
  get("print").addEventListener("click", () => { exit(); window.print(); });
  const nav = reading.querySelector(".sidebar nav");
  const links = [...nav.querySelectorAll("a")];
  const targets = links.map(link => ({ link, target: get(decodeURIComponent(link.hash.slice(1))) }));
  let currentLink;
  let navigationFrame;

  function markCurrent(link) {
    if (link === currentLink) return;
    currentLink = link;
    links.forEach(item => {
      if (item === link) item.setAttribute("aria-current", "location");
      else item.removeAttribute("aria-current");
    });
    const group = link?.closest(".nav-group");
    if (group) group.open = true;
  }

  function updateNavigation() {
    cancelAnimationFrame(navigationFrame);
    navigationFrame = requestAnimationFrame(() => {
      if (active) return;
      const threshold = Math.min(160, window.innerHeight * .25);
      const atEnd = window.scrollY > 0 && window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
      const current = atEnd ? targets.at(-1) : targets.findLast(({ target }) => target.getBoundingClientRect().top <= threshold);
      markCurrent(current?.link);
    });
  }

  function followHash() {
    const link = links.find(item => item.hash === window.location.hash);
    if (link) {
      const group = link.closest(".nav-group");
      if (group) group.open = true;
      markCurrent(link);
    }
  }

  nav.addEventListener("click", event => {
    const link = event.target.closest("a");
    if (!link) return;
    const group = link.closest(".nav-group");
    if (group) group.open = true;
    markCurrent(link);
  });
  window.addEventListener("hashchange", followHash);
  window.addEventListener("scroll", updateNavigation, { passive: true });
  window.addEventListener("resize", updateNavigation);
  window.addEventListener("load", updateNavigation);
  followHash();
  updateNavigation();
})();

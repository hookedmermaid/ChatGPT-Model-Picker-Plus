// Edit these two lists when the line-up changes.
const MODELS = {
  CHAT: ["GPT-6.2 Sol", "GPT-6", "GPT-5.6"],
  WORK: ["GPT-6.3 Astra", "GPT-6.2 Astra", "GPT-6.2 Sol Work", "GPT-6.1 Sol", "GPT-6.1 Terra",
         "GPT-6 Astra", "GPT-6 Sol", "GPT-6 Luna", "GPT-5.6 Sol", "GPT-5.6 Terra", "GPT-5.6 Luna"],
};
const LEAVING = ["GPT-5.6", "GPT-5.6 Sol", "GPT-5.6 Terra"]; // December 23

const css = document.createElement("style");
css.textContent = `
[data-model-picker-list]:has(.fig-picker) > [role="menuitemradio"]:not([data-fig-default]),
[data-model-picker-list]:has(.fig-picker) > [aria-haspopup="menu"] { display: none !important; }
[data-merged-picker]:has([data-active="true"] .fig-picker) { height: min(var(--fig-height, 320px), var(--app-menu-max-height)) !important; }
[data-merged-picker] [data-active="true"] :has(.fig-picker) { height: auto !important; max-height: none !important; }
[data-fig-default] { box-shadow: inset 0 0 0 1px rgba(170,170,170,.7); }
html[data-fig-busy] [role="menu"][data-side="left"] { opacity: 0 !important; }
.fig-tabs { display: flex; gap: 4px; margin: 4px 0; }
.fig-picker button { cursor: pointer; border: 0; background: none; color: inherit; font: inherit; border-radius: 8px; }
.fig-tabs button { flex: 1; padding: 4px; opacity: .75; }
.fig-tabs button[aria-checked="true"] { opacity: 1; background: rgba(128,128,128,.25); box-shadow: inset 0 0 0 1px var(--fig); }
.fig-list { border: 1px solid var(--fig); border-radius: 10px; padding: 2px; }
.fig-row { display: flex; width: 100%; justify-content: space-between; padding: 6px 10px; text-align: left; }
.fig-row:hover { background: rgba(128,128,128,.2) !important; }
.fig-row small { opacity: .75; margin-left: 8px; }
.fig-picker button:focus-visible, [data-fig-default]:focus-visible { outline: 2px solid currentColor; outline-offset: -2px; }
.fig-status { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
@media (forced-colors: active) {
  .fig-tabs button[aria-checked="true"] { outline: 2px solid Highlight; outline-offset: -2px; }
  [data-fig-default] { border: 1px solid ButtonText; }
}`;
document.head.appendChild(css);

const COLOURS = { CHAT: "#7cc4ff", WORK: "#ffbf69" };
let tab; // remembered while the page is open

const nameOf = (el) => {
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const text = walker.currentNode.textContent.trim();
    if (text.startsWith("GPT-")) return text;
  }
};
const findItem = (root, name) =>
  [...(root?.querySelectorAll('[role="menuitemradio"]') ?? [])].find((el) => !el.closest(".fig-picker") && nameOf(el) === name); // skip our own rows
const selected = () => {
  const label = document.querySelector("[data-model-selection-label]")?.textContent.trim();
  return label && "GPT-" + label;
};

// Click the real menu item, opening "Older models" first if that's where it lives.
function choose(list, name, row) {
  const direct = findItem(list, name);
  if (direct) return direct.click();
  const older = list.querySelector(':scope > [aria-haspopup="menu"]');
  if (!older) return;
  document.documentElement.dataset.figBusy = "";
  older.click();
  let tries = 0;
  const timer = setInterval(() => {
    const item = findItem(document.getElementById(older.getAttribute("aria-controls")), name);
    if (!item && ++tries < 20) return;
    clearInterval(timer);
    delete document.documentElement.dataset.figBusy;
    if (item) item.click();
    else {
      row.querySelector("small").textContent = "not found";
      row.setAttribute("aria-label", name + ", not found");
      list.querySelector(".fig-status").textContent = name + " was not found";
    }
  }, 50);
}

function render(list, panel) {
  const native = [...list.querySelectorAll(':scope > [role="menuitemradio"]')].map(nameOf).filter(Boolean);
  const unknown = native.filter((n) => !MODELS.CHAT.includes(n) && !MODELS.WORK.includes(n));
  const current = selected();
  tab ??= MODELS.CHAT.includes(current) ? "CHAT" : "WORK";

  const tabs = document.createElement("div");
  tabs.className = "fig-tabs";
  tabs.setAttribute("role", "group");
  tabs.setAttribute("aria-label", "Model type");
  for (const key of ["CHAT", "WORK"]) {
    const b = document.createElement("button");
    b.type = "button";
    b.style.setProperty("--fig", COLOURS[key]);
    b.textContent = key === "CHAT" ? "Chat Models" : "Work Models";
    radio(b, key === tab);
    b.dataset.figTab = key;
    b.onclick = () => showTab(list, panel, key);
    tabs.appendChild(b);
  }

  const rows = document.createElement("div");
  rows.className = "fig-list";
  rows.setAttribute("role", "group");
  rows.setAttribute("aria-label", tab === "CHAT" ? "Chat Models" : "Work Models");
  rows.style.setProperty("--fig", COLOURS[tab]);
  for (const name of [...unknown, ...MODELS[tab]]) {
    const row = document.createElement("button");
    row.type = "button";
    row.className = "fig-row";
    const note = unknown.includes(name) ? "new, unsorted" : LEAVING.includes(name) ? "leaving 23 Dec" : "";
    row.innerHTML = "<span></span><small></small>";
    radio(row, name === current);
    row.setAttribute("aria-label", note ? `${name}, ${note}` : name);
    row.firstChild.textContent = name;
    if (name === current) row.firstChild.insertAdjacentHTML("afterbegin", '<span aria-hidden="true">✓ </span>');
    row.lastChild.textContent = note;
    row.onclick = () => choose(list, name, row);
    rows.appendChild(row);
  }
  const status = document.createElement("div");
  status.className = "fig-status";
  status.setAttribute("role", "status");
  panel.replaceChildren(tabs, rows, status);
  fit(list, panel);
}

// Our buttons behave like the menu's own radio items.
function radio(button, checked) {
  button.setAttribute("role", "menuitemradio");
  button.setAttribute("aria-checked", checked);
  button.tabIndex = -1;
}

function showTab(list, panel, key) {
  tab = key;
  render(list, panel);
  panel.querySelector(`[data-fig-tab="${key}"]`).focus(); // rebuilding drops focus
}

// The menu only knows its own items, so we steer the keys while our list is showing.
// Order: Default, the selected tab, then the models. Enter, Space and Escape work as usual.
function onKey(event) {
  const panel = document.querySelector('[data-active="true"] .fig-picker');
  const menu = panel?.closest('[role="menu"]');
  if (!menu?.contains(event.target)) return;
  const list = panel.parentElement;
  const { key, target } = event;
  if ((key === "Enter" || key === " ") && panel.contains(target)) return event.stopPropagation();
  if (!["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Home", "End"].includes(key)) return;

  const onTab = target.dataset.figTab;
  if (key === "ArrowLeft" || key === "ArrowRight") {
    if (!onTab) return;
    event.preventDefault();
    event.stopPropagation();
    return showTab(list, panel, onTab === "CHAT" ? "WORK" : "CHAT");
  }
  const stops = [
    list.querySelector("[data-fig-default]"),
    panel.querySelector('[data-fig-tab][aria-checked="true"]'),
    ...panel.querySelectorAll(".fig-row"),
  ].filter(Boolean);
  const at = stops.indexOf(onTab ? stops.find((el) => el.dataset.figTab) : target);
  let next;
  if (key === "Home") next = 0;
  else if (key === "End") next = stops.length - 1;
  else if (at < 0) next = 0;
  else next = (at + (key === "ArrowDown" ? 1 : -1) + stops.length) % stops.length;
  event.preventDefault();
  event.stopPropagation();
  stops[next].focus();
}
document.addEventListener("keydown", onKey, true);

// Size the menu to the current tab: from the title down to the bottom of our panel.
function fit(list, panel) {
  const height = panel.offsetTop + panel.offsetHeight - list.firstElementChild.offsetTop + 8;
  list.closest("[data-merged-picker]")?.style.setProperty("--fig-height", height + "px");
}

function mount() {
  const list = document.querySelector("[data-model-picker-list]");
  if (!list || list.querySelector(".fig-picker")) return;
  const items = [...list.querySelectorAll(':scope > [role="menuitemradio"]')];
  const fallback = items.find((el) => !nameOf(el));
  if (!items.some(nameOf)) return;
  fallback?.setAttribute("data-fig-default", "");
  const panel = document.createElement("div");
  panel.className = "fig-picker";
  list.appendChild(panel);
  render(list, panel);
}

new MutationObserver(mount).observe(document.body, { childList: true, subtree: true });
mount();
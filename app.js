const LS_KEY = "github_portfolio_projects_v1";
const THEME_KEY = "github_portfolio_theme_v1";

const projectListEl = document.getElementById("projectList");
const template = document.getElementById("projectRowTemplate");
const countEl = document.getElementById("projectCount");
const yearEl = document.getElementById("year");

const form = document.getElementById("projectForm");
const resetBtn = document.getElementById("resetBtn");
const formStatus = document.getElementById("formStatus");

const searchInput = document.getElementById("searchInput");
const chips = Array.from(document.querySelectorAll(".chip"));

const exportBtn = document.getElementById("exportBtn");
const clearBtn = document.getElementById("clearBtn");
const themeToggle = document.getElementById("themeToggle");

let projects = loadProjects();
let activeFilter = "all";
let searchQuery = "";
let editingId = null;

init();

function init() {
  yearEl.textContent = String(new Date().getFullYear());
  initTheme();
  seedIfEmpty();
  bindEvents();
  render();
}

function bindEvents() {
  form.addEventListener("submit", onSubmit);
  resetBtn.addEventListener("click", () => {
    editingId = null;
    form.reset();
    setStatus("");
  });

  searchInput.addEventListener("input", (e) => {
    searchQuery = e.target.value.trim().toLowerCase();
    render();
  });

  chips.forEach((chip) => {
    chip.addEventListener("click", () => {
      chips.forEach((c) => c.classList.remove("chip--active"));
      chip.classList.add("chip--active");
      activeFilter = chip.dataset.filter;
      render();
    });
  });

  exportBtn.addEventListener("click", exportProjects);
  clearBtn.addEventListener("click", clearProjects);

  themeToggle.addEventListener("click", () => {
    const current = document.documentElement.getAttribute("data-theme") || "dark";
    const next = current === "dark" ? "light" : "dark";
    setTheme(next);
  });
}

function initTheme() {
  const saved = localStorage.getItem(THEME_KEY) || "dark";
  setTheme(saved);
}

function setTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  localStorage.setItem(THEME_KEY, theme);
  themeToggle.textContent = theme === "dark" ? "🌙" : "☀️";
}

function seedIfEmpty() {
  if (projects.length) return;

  projects = [
    {
      id: cryptoRandomId(),
      title: "Factor Model Portfolio Strategy",
      url: "https://github.com/",
      description: "Built a long-short factor strategy with backtests and risk metrics (Sharpe, CVaR).",
      type: "Research",
      tags: ["research", "python", "quant"],
      visibility: "Public",
      updatedAt: Date.now(),
    },
    {
      id: cryptoRandomId(),
      title: "Excel Risk Dashboard",
      url: "https://github.com/",
      description: "Created a clean dashboard for performance attribution and scenario analysis.",
      type: "Excel",
      tags: ["excel", "dashboard"],
      visibility: "Public",
      updatedAt: Date.now() - 1000 * 60 * 60 * 24 * 3,
    },
  ];

  saveProjects(projects);
}

function onSubmit(e) {
  e.preventDefault();
  const data = new FormData(form);

  const title = String(data.get("title") || "").trim();
  const url = String(data.get("url") || "").trim();
  const description = String(data.get("description") || "").trim();
  const type = String(data.get("type") || "Research");
  const visibility = String(data.get("visibility") || "Public");
  const tagsRaw = String(data.get("tags") || "").trim();

  if (!isValidUrl(url)) {
    setStatus("Please enter a valid URL (https://...).", true);
    return;
  }

  const tags = tagsRaw
    ? tagsRaw
        .split(",")
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean)
        .slice(0, 8)
    : [];

  const payload = {
    title,
    url,
    description,
    type,
    tags,
    visibility,
    updatedAt: Date.now(),
  };

  if (editingId) {
    projects = projects.map((p) => (p.id === editingId ? { ...p, ...payload } : p));
    editingId = null;
    setStatus("Project updated ✅");
  } else {
    projects.unshift({ id: cryptoRandomId(), ...payload });
    setStatus("Project added ✅");
  }

  saveProjects(projects);
  form.reset();
  render();
}

function render() {
  projectListEl.innerHTML = "";

  const filtered = projects
    .filter(matchesFilter)
    .filter(matchesSearch);

  countEl.textContent = String(filtered.length);

  if (!filtered.length) {
    projectListEl.innerHTML = `
      <div class="card">
        <h3 class="card__title">No projects found</h3>
        <p class="card__text muted">Try changing the filter or search query.</p>
      </div>
    `;
    return;
  }

  filtered.forEach((p) => {
    const node = template.content.cloneNode(true);

    const titleLink = node.querySelector('[data-role="titleLink"]');
    const typePill = node.querySelector('[data-role="typePill"]');
    const desc = node.querySelector('[data-role="desc"]');
    const tags = node.querySelector('[data-role="tags"]');
    const date = node.querySelector('[data-role="date"]');

    const editBtn = node.querySelector('[data-action="edit"]');
    const delBtn = node.querySelector('[data-action="delete"]');

    titleLink.textContent = p.title;
    titleLink.href = p.url;

    typePill.textContent = p.type + (p.visibility === "Private" ? " • Private" : "");

    desc.textContent = p.description;

    const tagText = p.tags.length ? p.tags.join(" • ") : "no tags";
    tags.textContent = tagText;

    date.textContent = "Updated " + formatRelative(p.updatedAt);

    editBtn.addEventListener("click", () => startEdit(p.id));
    delBtn.addEventListener("click", () => deleteProject(p.id));

    projectListEl.appendChild(node);
  });
}

function matchesFilter(p) {
  if (activeFilter === "all") return true;
  const t = activeFilter.toLowerCase();
  const inType = p.type.toLowerCase() === t;
  const inTags = p.tags.some((x) => x.toLowerCase() === t);
  return inType || inTags;
}

function matchesSearch(p) {
  if (!searchQuery) return true;
  const hay = `${p.title} ${p.description} ${p.type} ${p.tags.join(" ")}`.toLowerCase();
  return hay.includes(searchQuery);
}

function startEdit(id) {
  const p = projects.find((x) => x.id === id);
  if (!p) return;

  editingId = id;

  form.title.value = p.title;
  form.url.value = p.url;
  form.description.value = p.description;
  form.type.value = p.type;
  form.visibility.value = p.visibility;
  form.tags.value = p.tags.join(", ");

  setStatus("Editing project… make changes and submit to update.");
  location.hash = "#add";
}

function deleteProject(id) {
  projects = projects.filter((p) => p.id !== id);
  saveProjects(projects);
  setStatus("Project deleted.");
  render();
}

function exportProjects() {
  const blob = new Blob([JSON.stringify(projects, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "projects.json";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  setStatus("Exported projects.json ✅");
}

function clearProjects() {
  if (!confirm("Clear all projects? This cannot be undone.")) return;
  projects = [];
  saveProjects(projects);
  setStatus("All projects cleared.");
  render();
}

function setStatus(msg, isError = false) {
  formStatus.textContent = msg;
  formStatus.style.color = isError ? "var(--danger)" : "var(--muted)";
}

function loadProjects() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveProjects(items) {
  localStorage.setItem(LS_KEY, JSON.stringify(items));
}

function isValidUrl(url) {
  try {
    const u = new URL(url);
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}

function cryptoRandomId() {
  // Safe in modern browsers; fallback for older
  if (crypto?.randomUUID) return crypto.randomUUID();
  return "id-" + Math.random().toString(16).slice(2) + Date.now().toString(16);
}

function formatRelative(ms) {
  const diff = Date.now() - ms;
  const sec = Math.floor(diff / 1000);
  const min = Math.floor(sec / 60);
  const hr = Math.floor(min / 60);
  const day = Math.floor(hr / 24);

  if (day > 0) return `${day} day${day === 1 ? "" : "s"} ago`;
  if (hr > 0) return `${hr} hour${hr === 1 ? "" : "s"} ago`;
  if (min > 0) return `${min} minute${min === 1 ? "" : "s"} ago`;
  return "just now";
}

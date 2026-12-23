const openProjectsBtn = document.getElementById("open-projects");
const closeProjectsBtn = document.getElementById("close-projects");
const dialog = document.getElementById("projects-dialog");
const projectsList = document.getElementById("projects-list");

let projectsLoaded = false;
let isClosing = false;

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function renderProjectCard(project, index) {
  const card = el("article", "project-card");
  card.style.setProperty("--i", index);
  const top = el("div", "project-top");
  top.appendChild(el("h3", "project-title", project.title || "Untitled"));
  if (project.status) {
    top.appendChild(el("span", "project-status", project.status));
  }
  card.appendChild(top);

  if (project.description) {
    card.appendChild(el("p", "project-desc", project.description));
  }

  if (Array.isArray(project.tags) && project.tags.length > 0) {
    const tags = el("div", "project-tags");
    for (const tag of project.tags) {
      tags.appendChild(el("span", "tag", String(tag)));
    }
    card.appendChild(tags);
  }

  if (project.url && /^https?:\/\//i.test(project.url)) {
    const link = el("a", "project-link", "Open project");
    link.href = project.url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    card.appendChild(link);
  }

  return card;
}

async function loadProjects() {
  if (projectsLoaded) return;
  projectsList.replaceChildren(el("p", "modal-state", "Loading projects..."));

  try {
    const indexRes = await fetch("./projects/index.json");
    if (!indexRes.ok) throw new Error("Failed to load index.json");
    const files = await indexRes.json();
    if (!Array.isArray(files)) throw new Error("Invalid index.json format");

    const results = await Promise.allSettled(
      files.map(async (file) => {
        const res = await fetch(`./projects/${encodeURIComponent(file)}`);
        if (!res.ok) throw new Error(`Failed to load ${file}`);
        return res.json();
      })
    );

    const cards = results
      .filter((r) => r.status === "fulfilled" && r.value && typeof r.value === "object")
      .map((r, index) => renderProjectCard(r.value, index));

    if (cards.length === 0) {
      projectsList.replaceChildren(el("p", "modal-state", "No projects found."));
      return;
    }

    projectsList.replaceChildren(...cards);
    projectsLoaded = true;
  } catch {
    projectsList.replaceChildren(
      el("p", "modal-state", "No ongoing projects at the moment. </3")
    );
  }
}

function closeDialog() {
  if (!dialog.open || isClosing) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    dialog.close();
    return;
  }
  isClosing = true;
  dialog.classList.add("is-closing");
  dialog.addEventListener(
    "animationend",
    () => {
      dialog.classList.remove("is-closing");
      isClosing = false;
      dialog.close();
    },
    { once: true }
  );
}

openProjectsBtn.addEventListener("click", () => {
  dialog.classList.remove("is-closing");
  isClosing = false;
  dialog.showModal();
  loadProjects();
});

closeProjectsBtn.addEventListener("click", closeDialog);

dialog.addEventListener("cancel", (event) => {
  event.preventDefault();
  closeDialog();
});

dialog.addEventListener("click", (event) => {
  if (event.target === dialog) closeDialog();
});

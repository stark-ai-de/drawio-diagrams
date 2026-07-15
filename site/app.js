const root = document.documentElement;
const themeButton = document.querySelector("[data-theme-toggle]");
const motionButton = document.querySelector("[data-motion-toggle]");
const copyButtons = document.querySelectorAll("[data-copy]");
const feedback = document.querySelector("[data-copy-feedback]");
const colorPreference = window.matchMedia("(prefers-color-scheme: dark)");
const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
let motionOverride = null;

function readStoredTheme() {
  try {
    return localStorage.getItem("drawio-theme");
  } catch {
    return null;
  }
}

function writeStoredTheme(theme) {
  try {
    localStorage.setItem("drawio-theme", theme);
  } catch {
    // Theme still applies for this page when storage is blocked.
  }
}

function preferredTheme() {
  const stored = readStoredTheme();
  return stored === "light" || stored === "dark" ? stored : colorPreference.matches ? "dark" : "light";
}

function applyTheme(theme, persist = false) {
  root.dataset.theme = theme;
  root.style.colorScheme = theme;
  if (persist) writeStoredTheme(theme);
  if (themeButton) {
    const next = theme === "dark" ? "light" : "dark";
    themeButton.setAttribute("aria-label", `Use ${next} theme`);
    themeButton.setAttribute("aria-pressed", String(theme === "dark"));
    themeButton.querySelector("span:last-child").textContent = theme === "dark" ? "Light" : "Dark";
  }
}

function applyMotion(paused, forcePlay = false) {
  root.classList.toggle("motion-paused", paused);
  root.classList.toggle("motion-forced", forcePlay && !paused);
  if (!motionButton) return;
  motionButton.setAttribute("aria-pressed", String(paused));
  motionButton.setAttribute("aria-label", paused ? "Play diagram animation" : "Pause diagram animation");
  motionButton.querySelector("span:last-child").textContent = paused ? "Play flow" : "Pause flow";
}

applyTheme(preferredTheme());
applyMotion(motionPreference.matches);

themeButton?.addEventListener("click", () => {
  applyTheme(root.dataset.theme === "dark" ? "light" : "dark", true);
});

motionButton?.addEventListener("click", () => {
  const paused = !root.classList.contains("motion-paused");
  motionOverride = paused;
  applyMotion(paused, !paused && motionPreference.matches);
});

colorPreference.addEventListener("change", (event) => {
  if (!readStoredTheme()) applyTheme(event.matches ? "dark" : "light");
});

motionPreference.addEventListener("change", (event) => {
  if (motionOverride === null) applyMotion(event.matches);
  else applyMotion(motionOverride, !motionOverride && event.matches);
});

async function copyText(value) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(value);
    return;
  }
  const field = document.createElement("textarea");
  field.value = value;
  field.setAttribute("readonly", "");
  field.style.position = "fixed";
  field.style.opacity = "0";
  document.body.append(field);
  field.select();
  document.execCommand("copy");
  field.remove();
}

for (const button of copyButtons) {
  button.addEventListener("click", async () => {
    const value = button.dataset.copy ?? "";
    try {
      await copyText(value);
      button.classList.add("is-copied");
      button.querySelector("span:last-child").textContent = "Copied";
      if (feedback) feedback.textContent = "Install command copied to the clipboard.";
      window.setTimeout(() => {
        button.classList.remove("is-copied");
        button.querySelector("span:last-child").textContent = "Copy";
      }, 1800);
    } catch {
      if (feedback) feedback.textContent = "Copy failed. Select the command and copy it manually.";
    }
  });
}

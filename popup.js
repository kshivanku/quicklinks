const DEFAULT_LINKS = {
  portfolio: "",
  github: "",
  linkedin: "",
  portfolioPassword: ""
};

const fields = {
  portfolio: document.querySelector("#portfolio"),
  github: document.querySelector("#github"),
  linkedin: document.querySelector("#linkedin"),
  portfolioPassword: document.querySelector("#portfolio-password")
};

const status = document.querySelector("#status");
let statusTimer;

init();

async function init() {
  const saved = await chrome.storage.sync.get(DEFAULT_LINKS);

  for (const [key, input] of Object.entries(fields)) {
    input.value = saved[key] || "";
    input.addEventListener("input", () => {
      const value = key === "portfolioPassword" ? input.value : input.value.trim();
      saveLink(key, value);
    });
  }

  document.querySelectorAll("[data-copy]").forEach((button) => {
    button.addEventListener("click", () => copyLink(button.dataset.copy));
  });
}

async function saveLink(key, value) {
  await chrome.storage.sync.set({ [key]: value });
  showStatus("Saved");
}

async function copyLink(key) {
  const input = fields[key];
  const value = input ? (key === "portfolioPassword" ? input.value : input.value.trim()) : "";

  const label = key === "portfolio" ? "Portfolio" : key === "github" ? "GitHub" : key === "linkedin" ? "LinkedIn" : key === "portfolioPassword" ? "Password" : key;

  if (!value) {
    showStatus(`Add your ${label} first.`, true);
    if (input) input.focus();
    return;
  }

  try {
    await navigator.clipboard.writeText(value);
    showStatus(`${label} copied.`);
  } catch {
    showStatus("Could not copy. Select the value and copy it manually.", true);
  }
}

function showStatus(message, isError = false) {
  window.clearTimeout(statusTimer);
  status.textContent = message;
  status.style.color = isError ? "#b3261e" : "#2f6f43";
  statusTimer = window.setTimeout(() => {
    status.textContent = "";
  }, 2200);
}

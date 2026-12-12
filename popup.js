const button = document.getElementById("toggle");
const status = document.getElementById("status");

function show(enabled) {
  status.textContent = enabled ? "On" : "Off";
  button.setAttribute("aria-pressed", String(enabled));
}

chrome.storage.local.get({ enabled: true }).then(({ enabled }) => {
  show(enabled);
  button.addEventListener("click", () => {
    enabled = !enabled;
    show(enabled);
    chrome.storage.local.set({ enabled });
  });
});

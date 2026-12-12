const button = document.getElementById("toggle");

function show(enabled) {
  button.textContent = enabled ? "On" : "Off";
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

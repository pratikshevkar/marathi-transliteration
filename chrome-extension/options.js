
const autoToggle = document.getElementById("autoToggle");
const delaySelect = document.getElementById("delaySelect");
const status = document.getElementById("status");

const defaults = {
  autoTransliteration: true,
  suggestionDelay: 450
};

// Load saved settings.
chrome.storage.sync.get(defaults, (settings) => {
  autoToggle.checked = settings.autoTransliteration;
  delaySelect.value = String(settings.suggestionDelay);
});

// Save automatic transliteration preference.
autoToggle.addEventListener("change", () => {
  chrome.storage.sync.set({
    autoTransliteration: autoToggle.checked
  }, () => {
    status.textContent = "Settings saved.";
  });
});

// Save suggestion delay.
delaySelect.addEventListener("change", () => {
  chrome.storage.sync.set({
    suggestionDelay: Number(delaySelect.value)
  }, () => {
    status.textContent = "Settings saved.";
  });
});

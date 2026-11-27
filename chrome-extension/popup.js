const inputText = document.getElementById("inputText");
const convertBtn = document.getElementById("convertBtn");
const status = document.getElementById("status");
const results = document.getElementById("results");

async function transliterate() {
    const text = inputText.value.trim();

    if (!text) {
        status.textContent = "Please enter some text.";
        return;
    }

    convertBtn.disabled = true;
    convertBtn.textContent = "Converting...";
    status.textContent = "Getting suggestions...";
    results.innerHTML = "";

    try {
        const response = await chrome.runtime.sendMessage({
            type: "TRANSLITERATE",
            text: text
        });

        if (!response || !response.success) {
            throw new Error(response?.error || "API request failed");
        }

        const suggestions = response.suggestions || [];

        if (!suggestions.length) {
            status.textContent = "No suggestions found.";
            return;
        }

        status.textContent = "Choose your preferred spelling:";

        suggestions.forEach((word) => {
            const button = document.createElement("button");

            button.className = "suggestion";
            button.textContent = word;

            button.addEventListener("click", async () => {
                try {
                    await navigator.clipboard.writeText(word);
                    status.textContent = `Copied: ${word}`;
                } catch {
                    status.textContent = "Could not copy text.";
                }
            });

            results.appendChild(button);
        });

    } catch (error) {
        console.error(error);
        status.textContent = "Connection failed: " + error.message;
    } finally {
        convertBtn.disabled = false;
        convertBtn.textContent = "Transliterate";
    }
}

const settingsBtn = document.getElementById("settingsBtn");

if (settingsBtn) {
    settingsBtn.addEventListener("click", () => {
        chrome.runtime.openOptionsPage();
    });
}

convertBtn.addEventListener("click", transliterate);
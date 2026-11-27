
const API_URL = "http://localhost:5000/api/transliterate";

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
        const response = await fetch(API_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ text })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || "API request failed");
        }

        if (!data.suggestions?.length) {
            status.textContent = "No suggestions found.";
            return;
        }

        status.textContent = "Choose your preferred spelling:";

        data.suggestions.forEach((word, index) => {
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

// Settings button
const settingsBtn = document.getElementById("settingsBtn");

if (settingsBtn) {
    settingsBtn.addEventListener("click", () => {
        chrome.runtime.openOptionsPage();
    });
}

// Transliterate button
convertBtn.addEventListener("click", transliterate);

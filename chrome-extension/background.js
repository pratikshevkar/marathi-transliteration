
const API_URL = "http://localhost:5000/api/transliterate";

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type !== "TRANSLITERATE") {
    return;
  }

  fetch(API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ text: message.text })
  })
    .then(async (response) => {
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "API request failed");
      }

      sendResponse({
        success: true,
        suggestions: data.suggestions || []
      });
    })
    .catch((error) => {
      sendResponse({
        success: false,
        error: error.message
      });
    });

  return true;
});

console.log("Marathi Transliterator service worker ready");

const API_URL = "https://marathi.pratikcloud.in/api/transliterate";

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type !== "TRANSLITERATE") {
    return;
  }

  const text = message.text;

  if (typeof text !== "string" || !text.trim()) {
    sendResponse({
      success: false,
      error: "Please provide valid text."
    });
    return;
  }

  fetch(API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ text: text.trim() })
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
      console.error("Transliteration API error:", error);

      sendResponse({
        success: false,
        error: error.message || "Unable to connect to the server."
      });
    });

  return true;
});

console.log("Marathi Transliterator service worker ready");

(() => {
  // ==========================================
  // 1. STATE
  // ==========================================

  let debounceTimer = null;
  let requestId = 0;

  let activeField = null;
  let activeReplacement = null;

  let currentSuggestions = [];
  let selectedIndex = 0;
  let anchorRect = null;

  let settings = {
    autoTransliteration: true,
    suggestionDelay: 450
  };


  // ==========================================
  // 2. LOAD SETTINGS
  // ==========================================

  chrome.storage.sync.get(settings, (savedSettings) => {
    if (chrome.runtime.lastError) {
      console.error("Settings load error:", chrome.runtime.lastError);
      return;
    }

    settings = {
      ...settings,
      ...savedSettings
    };
  });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "sync") return;

    if (changes.autoTransliteration) {
      settings.autoTransliteration =
        changes.autoTransliteration.newValue;

      if (!settings.autoTransliteration) {
        clearTimeout(debounceTimer);
        requestId++;
        hideSuggestions();
      }
    }

    if (changes.suggestionDelay) {
      settings.suggestionDelay =
        changes.suggestionDelay.newValue;

      // Restart pending request with the new delay.
      clearTimeout(debounceTimer);
    }
  });


  // ==========================================
  // 3. CREATE SUGGESTION PANEL
  // ==========================================

  const host = document.createElement("div");
  host.id = "marathi-transliterator-host";

  const shadow = host.attachShadow({ mode: "closed" });

  const style = document.createElement("style");

  style.textContent = `
    .panel {
      position: fixed;
      z-index: 2147483647;
      display: none;
      min-width: 180px;
      max-width: 260px;
      max-height: 220px;
      overflow-y: auto;
      padding: 8px;
      background: white;
      color: #172033;
      border: 1px solid #dce2e9;
      border-radius: 10px;
      box-shadow: 0 5px 25px #0002;
      font-family: Arial, sans-serif;
    }

    .heading {
      padding: 5px 8px;
      font-size: 11px;
      color: #687386;
    }

    .suggestion {
      display: block;
      width: 100%;
      padding: 9px;
      border: none;
      border-radius: 6px;
      background: white;
      color: #176b50;
      text-align: left;
      font-size: 17px;
      cursor: pointer;
    }

    .suggestion:hover,
    .suggestion.selected {
      background: #eaf5ef;
    }

    .suggestion.selected {
      outline: 2px solid #176b50;
    }
  `;

  const panel = document.createElement("div");
  panel.className = "panel";

  shadow.append(style, panel);
  document.documentElement.appendChild(host);


  // ==========================================
  // 4. IDENTIFY EDITABLE ELEMENTS
  // ==========================================

  function getEditable(target) {
    if (!(target instanceof HTMLElement)) {
      return null;
    }

    if (
      target instanceof HTMLInputElement &&
      ["text", "search", "url", "email", "tel"].includes(target.type)
    ) {
      return {
        element: target,
        type: "input"
      };
    }

    if (target instanceof HTMLTextAreaElement) {
      return {
        element: target,
        type: "input"
      };
    }

    let element = target;

    while (
      element &&
      element !== document.documentElement
    ) {
      if (element.isContentEditable) {
        return {
          element,
          type: "contenteditable"
        };
      }

      element = element.parentElement;
    }

    return null;
  }


  // ==========================================
  // 5. HIDE SUGGESTIONS
  // ==========================================

  function hideSuggestions() {
    panel.style.display = "none";

    activeField = null;
    activeReplacement = null;
    anchorRect = null;

    currentSuggestions = [];
    selectedIndex = 0;
  }


  // ==========================================
  // 6. POSITION PANEL
  // ==========================================


function positionPanel(field) {
    if (!field?.isConnected) return;

    const rect = anchorRect || field.getBoundingClientRect();
    const gap = 6;
    const screenPadding = 8;

    // Keep the panel within the horizontal screen boundaries.
    const panelWidth = panel.offsetWidth || 260;

    panel.style.left = `${Math.max(
        screenPadding,
        Math.min(rect.left, window.innerWidth - panelWidth - screenPadding)
    )}px`;

    const availableAbove = rect.top - gap - screenPadding;
    const availableBelow = window.innerHeight - rect.bottom - gap - screenPadding;

    if (availableAbove >= 100) {
        // Prefer suggestions above the text field.
        panel.style.maxHeight = `${Math.min(220, availableAbove)}px`;

        const panelHeight = panel.offsetHeight;

        panel.style.top = `${rect.top - panelHeight - gap}px`;
    } else {
        // If there isn't enough room above, use the space below.
        panel.style.maxHeight = `${Math.max(
            80,
            Math.min(220, availableBelow)
        )}px`;

        panel.style.top = `${rect.bottom + gap}px`;
    }
}



  // ==========================================
  // 7. KEYBOARD SELECTION UPDATE
  // ==========================================

  function updateSelectedSuggestion() {
    const buttons = panel.querySelectorAll(".suggestion");

    buttons.forEach((button, index) => {
      button.classList.toggle(
        "selected",
        index === selectedIndex
      );
    });

    buttons[selectedIndex]?.scrollIntoView({
      block: "nearest"
    });
  }


  // ==========================================
  // 8. REPLACE ROMAN TEXT
  // ==========================================

  function replaceText(suggestion) {
    if (!activeField || !activeReplacement) return;

    const { field, type } = activeReplacement;

    if (!field.isConnected) {
      hideSuggestions();
      return;
    }

    if (type === "input") {
      const { start, end, word } = activeReplacement;

      // Check that the cursor and original word are unchanged.
      if (
        field.selectionStart !== end ||
        field.value.slice(start, end) !== word
      ) {
        hideSuggestions();
        return;
      }

      field.setRangeText(
        suggestion,
        start,
        end,
        "end"
      );

    } else {
      const {
        node,
        start,
        end,
        word
      } = activeReplacement;

      if (
        !node.isConnected ||
        !field.contains(node) ||
        node.textContent.slice(start, end) !== word
      ) {
        hideSuggestions();
        return;
      }

      const range = document.createRange();

      range.setStart(node, start);
      range.setEnd(node, end);

      range.deleteContents();

      const replacementNode =
        document.createTextNode(suggestion);

      range.insertNode(replacementNode);

      range.setStartAfter(replacementNode);
      range.collapse(true);

      const selection = window.getSelection();

      selection.removeAllRanges();
      selection.addRange(range);
    }

    // Notify the website about the change.
    field.dispatchEvent(
      new Event("input", {
        bubbles: true
      })
    );

    hideSuggestions();
  }


  // ==========================================
  // 9. DISPLAY SUGGESTIONS
  // ==========================================

  function showSuggestions(
    field,
    suggestions,
    word,
    replacement,
    rect
  ) {
    panel.replaceChildren();

    currentSuggestions = suggestions;
    selectedIndex = 0;

    const heading = document.createElement("div");

    heading.className = "heading";
    heading.textContent = `Suggestions for "${word}"`;

    panel.appendChild(heading);

    suggestions.forEach((suggestion) => {
      const button = document.createElement("button");

      button.className = "suggestion";
      button.textContent = suggestion;

      button.addEventListener("mousedown", (event) => {
        event.preventDefault();
        replaceText(suggestion);
      });

      panel.appendChild(button);
    });

    activeField = field;
    activeReplacement = replacement;
    anchorRect = rect;

    panel.style.display = "block";

    updateSelectedSuggestion();
    positionPanel(field);
  }


  // ==========================================
  // 10. REQUEST API SUGGESTIONS
  // ==========================================

  async function getSuggestions(
    field,
    word,
    replacement,
    rect,
    id
  ) {
    try {
      const response = await chrome.runtime.sendMessage({
        type: "TRANSLITERATE",
        text: word
      });

      // Ignore outdated requests.
      if (
        id !== requestId ||
        !field.isConnected ||
        !settings.autoTransliteration
      ) {
        return;
      }

      if (!response?.success) {
        console.error(
          "Transliteration error:",
          response?.error
        );
        return;
      }

      if (response.suggestions?.length) {
        showSuggestions(
          field,
          response.suggestions,
          word,
          replacement,
          rect
        );
      }

    } catch (error) {
      console.error(
        "Extension communication error:",
        error
      );
    }
  }


  // ==========================================
  // 11. HANDLE USER TYPING
  // ==========================================

  function handleInput(event) {
    if (!settings.autoTransliteration) {
      hideSuggestions();
      return;
    }

    const editable = getEditable(event.target);

    if (!editable) {
      hideSuggestions();
      return;
    }

    const field = editable.element;
    const type = editable.type;

    clearTimeout(debounceTimer);

    requestId++;

    const id = requestId;

    let textBeforeCursor;
    let cursorPosition;
    let replacement;
    let rect;

    if (type === "input") {
      cursorPosition = field.selectionStart;

      if (cursorPosition === null) return;

      textBeforeCursor = field.value.slice(
        0,
        cursorPosition
      );

      rect = field.getBoundingClientRect();

    } else {
      const selection = window.getSelection();

      if (
        !selection ||
        !selection.rangeCount ||
        !selection.isCollapsed
      ) {
        hideSuggestions();
        return;
      }

      const node = selection.anchorNode;
      const offset = selection.anchorOffset;

      if (
        !node ||
        node.nodeType !== Node.TEXT_NODE ||
        !field.contains(node)
      ) {
        hideSuggestions();
        return;
      }

      textBeforeCursor = node.textContent.slice(
        0,
        offset
      );

      cursorPosition = offset;

      const caretRange =
        selection.getRangeAt(0).cloneRange();

      rect = caretRange.getBoundingClientRect();

      if (!rect.width && !rect.height) {
        rect = field.getBoundingClientRect();
      }
    }

    // Find Roman word immediately before cursor.
    const match = textBeforeCursor.match(/[a-zA-Z]+$/);

    if (!match || match[0].length < 2) {
      hideSuggestions();
      return;
    }

    const word = match[0];
    const start = cursorPosition - word.length;

    if (type === "input") {
      replacement = {
        field,
        type,
        start,
        end: cursorPosition,
        word
      };

    } else {
      replacement = {
        field,
        type,
        node: window.getSelection().anchorNode,
        start,
        end: cursorPosition,
        word
      };
    }

    debounceTimer = setTimeout(() => {
      getSuggestions(
        field,
        word,
        replacement,
        rect,
        id
      );
    }, settings.suggestionDelay);
  }


  // ==========================================
  // 12. KEYBOARD NAVIGATION
  // ==========================================

  document.addEventListener("keydown", (event) => {
    if (panel.style.display !== "block") {
      return;
    }

    if (event.isComposing) return;

    if (!currentSuggestions.length) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      event.stopPropagation();

      selectedIndex =
        (selectedIndex + 1) % currentSuggestions.length;

      updateSelectedSuggestion();
    }

    else if (event.key === "ArrowUp") {
      event.preventDefault();
      event.stopPropagation();

      selectedIndex =
        (selectedIndex - 1 + currentSuggestions.length)
        % currentSuggestions.length;

      updateSelectedSuggestion();
    }

    else if (event.key === "Enter") {
      event.preventDefault();
      event.stopPropagation();

      replaceText(currentSuggestions[selectedIndex]);
    }

    else if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();

      hideSuggestions();
    }

  }, true);


  // ==========================================
  // 13. EVENT LISTENERS
  // ==========================================

  document.addEventListener(
    "input",
    handleInput,
    true
  );

  document.addEventListener("focusin", (event) => {
    if (
      activeField &&
      !activeField.contains(event.target) &&
      activeField !== event.target
    ) {
      hideSuggestions();
    }
  }, true);

  window.addEventListener("scroll", () => {
    if (activeField?.isConnected) {
      positionPanel(activeField);
    }
  }, true);

  window.addEventListener("resize", () => {
    if (activeField?.isConnected) {
      positionPanel(activeField);
    }
  });


  // ==========================================
  // 14. INITIALIZATION
  // ==========================================

  console.log(
    "Marathi Transliterator initialized successfully"
  );

})();

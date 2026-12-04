
import { useState } from "react";
import "./App.css";

function App() {
  const [text, setText] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [selected, setSelected] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleTransliterate = async () => {
    if (!text.trim()) return;

    setLoading(true);
    setError("");
    setSuggestions([]);
    setSelected("");

    try {
      const response = await fetch(
        "https://marathi.pratikcloud.in/api/transliterate",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ text: text.trim() }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Something went wrong");
      }

      setSuggestions(data.suggestions || []);
    } catch (err) {
      setError(err.message || "Could not connect to the API");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app">
      <header className="header">
        <h1>मराठी लिप्यंतरण</h1>
        <p>Type Marathi in English. Get Marathi script.</p>
      </header>

      <main className="container">
        <section className="input-section">
          <label>Enter Roman Marathi</label>

          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Type here... e.g. namaskar"
            rows={4}
          />

          <button
            onClick={handleTransliterate}
            disabled={loading || !text.trim()}
          >
            {loading ? "Transliterating..." : "Transliterate →"}
          </button>
        </section>

        {error && <p className="error">{error}</p>}

        {suggestions.length > 0 && (
          <section className="results">
            <h2>Suggestions</h2>

            {suggestions.map((word, index) => (
              <button
                className={`suggestion ${
                  selected === word ? "selected" : ""
                }`}
                key={`${word}-${index}`}
                onClick={() => setSelected(word)}
              >
                <span>{word}</span>
                <span>{selected === word ? "Selected ✓" : "Select"}</span>
              </button>
            ))}
          </section>
        )}

        {selected && (
          <section className="selected-result">
            <label>Selected Marathi text</label>
            <div>{selected}</div>
            <button onClick={() => navigator.clipboard.writeText(selected)}>
              Copy text
            </button>
          </section>
        )}
      </main>

      <footer>Powered by AI4Bharat IndicXlit</footer>
    </div>
  );
}

export default App;


from flask import Flask, request, jsonify
from flask_cors import CORS
from transliterator import MarathiTransliterator

app = Flask(__name__)
CORS(app)

# Load the model once when the server starts
transliterator = MarathiTransliterator()


@app.route("/api/health", methods=["GET"])
def health():
    return jsonify({"status": "running"})


@app.route("/api/transliterate", methods=["POST"])
def transliterate():
    data = request.get_json(silent=True) or {}

    word = data.get("text", "")

    if not isinstance(word, str) or not word.strip():
        return jsonify({"error": "Please provide valid text"}), 400

    try:
        results = transliterator.transliterate(word)

        return jsonify({
            "input": word,
            "suggestions": results
        })

    except Exception as error:
        return jsonify({"error": str(error)}), 500


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=False)

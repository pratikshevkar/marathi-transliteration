from ai4bharat.transliteration import XlitEngine


class MarathiTransliterator:

    def __init__(self):
        print("Loading Marathi transliteration model...")

        self.engine = XlitEngine(
            "mr",
            beam_width=5,
            rescore=True
        )

        print("Marathi model ready!")

    def transliterate(self, word, topk=5):
        if not isinstance(word, str) or not word.strip():
            raise ValueError("Input word cannot be empty")

        return self.engine.translit_word(
            word.strip(),
            lang_code="mr",
            topk=topk
        )


if __name__ == "__main__":
    transliterator = MarathiTransliterator()

    while True:
        word = input("\nEnter Roman Marathi (or 'exit'): ").strip()

        if word.lower() == "exit":
            break

        try:
            results = transliterator.transliterate(word)
            print("Suggestions:", results)
        except Exception as error:
            print("Error:", error)

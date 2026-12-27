class FakeTranslationAdapter:
    """Development-only adapter that clearly marks all output as simulated."""

    model_identifier = "fake-simulated-v1"
    supported_language_pairs = {("en", "hi"), ("hi", "en")}

    def supports_language_pair(self, source_code: str, target_code: str) -> bool:
        return (source_code.lower(), target_code.lower()) in self.supported_language_pairs

    def translate(
        self,
        text_segments: list[str],
        source_language_code: str,
        target_language_code: str,
    ) -> list[str]:
        """Return simulated text; this adapter must never represent real translation."""
        return [
            (
                "[SIMULATED TRANSLATION "
                f"{source_language_code}->{target_language_code}]: {segment}"
            )
            for segment in text_segments
        ]

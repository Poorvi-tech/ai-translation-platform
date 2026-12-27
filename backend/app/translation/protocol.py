from typing import Protocol


class TranslationAdapter(Protocol):
    """Shared interface implemented by every translation model adapter."""

    @property
    def model_identifier(self) -> str:
        """Stable identifier for this model or adapter."""
        ...

    @property
    def supported_language_pairs(self) -> set[tuple[str, str]]:
        """Language pairs supported by this adapter."""
        ...

    def supports_language_pair(self, source_code: str, target_code: str) -> bool:
        """Check whether the requested source-target pair is supported."""
        ...

    def translate(
        self,
        text_segments: list[str],
        source_language_code: str,
        target_language_code: str,
    ) -> list[str]:
        """Translate a list of text segments."""
        ...

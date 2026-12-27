from app.translation.model_registry import ModelMetadata
from app.translation.protocol import TranslationAdapter


class UnsupportedLanguagePairError(ValueError):
    """Raised when no enabled adapter supports a requested language pair."""


class DisabledModelError(ValueError):
    """Raised when model selection finds only disabled matching metadata."""


def select_adapter(
    source_code: str,
    target_code: str,
    enabled_adapters: list[tuple[ModelMetadata, TranslationAdapter]],
) -> TranslationAdapter:
    """Select the first enabled adapter supporting the requested pair."""
    pair = (source_code.lower(), target_code.lower())
    disabled_match = False

    for metadata, adapter in enabled_adapters:
        if pair in metadata.supported_language_pairs:
            if metadata.enabled:
                if adapter.supports_language_pair(*pair):
                    return adapter
            else:
                disabled_match = True

    if disabled_match:
        raise DisabledModelError(
            f"Only disabled models support the language pair {source_code}->{target_code}."
        )

    raise UnsupportedLanguagePairError(
        f"No enabled translation model supports the language pair "
        f"{source_code}->{target_code}."
    )

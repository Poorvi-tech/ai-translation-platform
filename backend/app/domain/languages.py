from dataclasses import dataclass
from typing import Iterable


@dataclass(frozen=True)
class LanguageInfo:
    """One language and its currently supported backend capabilities."""

    code: str
    name: str
    detectable: bool
    translatable: bool = False


# These are the languages currently configured for local Lingua detection.
# Translation support is intentionally false because no real model is loaded.
LANGUAGE_REGISTRY: tuple[LanguageInfo, ...] = (
    LanguageInfo("en", "English", detectable=True),
    LanguageInfo("hi", "Hindi", detectable=True),
    LanguageInfo("fr", "French", detectable=True),
    LanguageInfo("es", "Spanish", detectable=True),
    LanguageInfo("de", "German", detectable=True),
    LanguageInfo("pt", "Portuguese", detectable=True),
    LanguageInfo("it", "Italian", detectable=True),
    LanguageInfo("nl", "Dutch", detectable=True),
    LanguageInfo("ru", "Russian", detectable=True),
    LanguageInfo("ar", "Arabic", detectable=True),
    LanguageInfo("ja", "Japanese", detectable=True),
    LanguageInfo("ko", "Korean", detectable=True),
    LanguageInfo("zh", "Chinese", detectable=True),
)


def get_language(code: str) -> LanguageInfo | None:
    """Find a language using its normalized code."""
    normalized_code = code.strip().lower()
    return next(
        (language for language in LANGUAGE_REGISTRY if language.code == normalized_code),
        None,
    )


def get_registry_codes() -> tuple[str, ...]:
    """Return language codes in registry order."""
    return tuple(language.code for language in LANGUAGE_REGISTRY)

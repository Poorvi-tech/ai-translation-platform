try:
    from app.domain.languages import get_language
    from app.schemas.translation import TranslationRequest, TranslationResponse
    from app.translation.protocol import TranslationAdapter
except ModuleNotFoundError:
    from backend.app.domain.languages import get_language
    from backend.app.schemas.translation import TranslationRequest, TranslationResponse
    from backend.app.translation.protocol import TranslationAdapter


class TranslationValidationError(ValueError):
    """Raised when a request refers to unknown or unavailable languages."""


class TranslationService:
    """Coordinates language validation, model selection, and translation."""

    def __init__(self, adapter_selector):
        self.adapter_selector = adapter_selector

    def translate(self, request: TranslationRequest) -> TranslationResponse:
        source = get_language(request.source_language_code)
        target = get_language(request.target_language_code)

        if source is None:
            raise TranslationValidationError(
                f"Unknown source language code: {request.source_language_code}"
            )
        if target is None:
            raise TranslationValidationError(
                f"Unknown target language code: {request.target_language_code}"
            )
        if not source.translatable or not target.translatable:
            raise TranslationValidationError(
                "Real-time translation is not available for this language pair."
            )

        adapter: TranslationAdapter = self.adapter_selector(
            source.code,
            target.code,
        )
        translated_segments = adapter.translate(
            request.text_segments,
            source.code,
            target.code,
        )

        return TranslationResponse(
            translated_segments=translated_segments,
            source_language_code=source.code,
            target_language_code=target.code,
            model_identifier=adapter.model_identifier,
        )

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from lingua import Language, LanguageDetectorBuilder
from pydantic import BaseModel, Field, field_validator

try:
    from app.domain.languages import LANGUAGE_REGISTRY
except ModuleNotFoundError:
    from backend.app.domain.languages import LANGUAGE_REGISTRY

# FastAPI uses this app object to serve the API and generate its documentation.
app = FastAPI(title="AI Translation Platform API")

# Allow the local Vite development frontend to call the API endpoints.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)

# Map the canonical registry to the Lingua enum values used by the detector.
LINGUA_LANGUAGES = {
    "en": Language.ENGLISH,
    "hi": Language.HINDI,
    "fr": Language.FRENCH,
    "es": Language.SPANISH,
    "de": Language.GERMAN,
    "pt": Language.PORTUGUESE,
    "it": Language.ITALIAN,
    "nl": Language.DUTCH,
    "ru": Language.RUSSIAN,
    "ar": Language.ARABIC,
    "ja": Language.JAPANESE,
    "ko": Language.KOREAN,
    "zh": Language.CHINESE,
}
DETECTION_LANGUAGES = [
    LINGUA_LANGUAGES[language.code]
    for language in LANGUAGE_REGISTRY
    if language.detectable
]

# Lingua scores each supported language locally; these thresholds help avoid
# returning a confident-looking answer when the top choices are too similar.
MINIMUM_CONFIDENCE = 0.45
MINIMUM_CONFIDENCE_MARGIN = 0.15
MAX_TEXT_LENGTH = 5000

language_detector = LanguageDetectorBuilder.from_languages(
    *DETECTION_LANGUAGES
).build()

class LanguageDetectionRequest(BaseModel):
    """The text submitted to the language detection endpoint."""

    text: str = Field(max_length=MAX_TEXT_LENGTH)

    @field_validator("text")
    @classmethod
    def text_must_not_be_blank(cls, text: str) -> str:
        if not text.strip():
            raise ValueError("Text must not be empty or whitespace only.")
        return text


class LanguageDetectionResponse(BaseModel):
    """A detected language, or an explicit unknown result."""

    language_code: str | None
    language_name: str
    confidence: float | None
    is_uncertain: bool


@app.get("/")
def read_root():
    """Return a welcome message and basic application status."""
    return {
        "message": "AI Translation Platform Backend",
        "status": "running",
    }


@app.get("/health")
def read_health():
    """Report whether this backend is available."""
    return {
        "status": "healthy",
        "service": "translation-backend",
    }


@app.get("/api/v1/languages")
def read_languages():
    """Return language names and codes from the canonical registry."""
    return [
        {"code": language.code, "name": language.name}
        for language in LANGUAGE_REGISTRY
    ]


@app.post(
    "/api/v1/detect-language",
    response_model=LanguageDetectionResponse,
)
def detect_language(request: LanguageDetectionRequest) -> LanguageDetectionResponse:
    """Detect the language of text without calling an external service."""
    scores = sorted(
        language_detector.compute_language_confidence_values(request.text),
        key=lambda score: score.value,
        reverse=True,
    )

    if not scores:
        return LanguageDetectionResponse(
            language_code=None,
            language_name="Unknown",
            confidence=None,
            is_uncertain=True,
        )

    best_score = scores[0]
    next_score = scores[1] if len(scores) > 1 else None
    confidence = best_score.value
    confidence_margin = (
        confidence - next_score.value if next_score is not None else confidence
    )
    is_uncertain = (
        confidence < MINIMUM_CONFIDENCE
        or confidence_margin < MINIMUM_CONFIDENCE_MARGIN
    )

    if is_uncertain:
        return LanguageDetectionResponse(
            language_code=None,
            language_name="Unknown",
            confidence=round(confidence, 4),
            is_uncertain=True,
        )

    language = best_score.language
    return LanguageDetectionResponse(
        language_code=language.iso_code_639_1.name.lower(),
        language_name=language.name.title(),
        confidence=round(confidence, 4),
        is_uncertain=False,
    )
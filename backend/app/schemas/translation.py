from pydantic import BaseModel, Field, field_validator, model_validator


MAX_SEGMENTS = 100
MAX_SEGMENT_LENGTH = 5000


class TranslationRequest(BaseModel):
    """Model-independent input contract for a future translation endpoint."""

    text_segments: list[str] = Field(min_length=1, max_length=MAX_SEGMENTS)
    source_language_code: str
    target_language_code: str

    @field_validator("text_segments")
    @classmethod
    def validate_segments(cls, segments: list[str]) -> list[str]:
        validated: list[str] = []
        for segment in segments:
            if not segment.strip():
                raise ValueError("Text segments must not be empty or whitespace only.")
            if len(segment) > MAX_SEGMENT_LENGTH:
                raise ValueError(
                    f"Text segments must contain at most {MAX_SEGMENT_LENGTH} characters."
                )
            validated.append(segment)
        return validated

    @field_validator("source_language_code", "target_language_code")
    @classmethod
    def normalize_language_code(cls, code: str) -> str:
        normalized = code.strip().lower()
        if not normalized:
            raise ValueError("Language code must not be empty.")
        return normalized

    @model_validator(mode="after")
    def source_and_target_must_differ(self) -> "TranslationRequest":
        if self.source_language_code == self.target_language_code:
            raise ValueError("Source and target language codes must be different.")
        return self


class TranslationResponse(BaseModel):
    """Model-independent output contract."""

    translated_segments: list[str]
    source_language_code: str
    target_language_code: str
    model_identifier: str

from dataclasses import dataclass


@dataclass(frozen=True)
class ModelMetadata:
    """Configuration and capability metadata for one translation adapter."""

    model_identifier: str
    enabled: bool
    supported_language_pairs: set[tuple[str, str]]
    configuration: dict[str, object]


# The fake adapter is registered but disabled so it can never be selected for
# normal application use through the real model-routing service.
MODEL_REGISTRY: tuple[ModelMetadata, ...] = (
    ModelMetadata(
        model_identifier="fake-simulated-v1",
        enabled=False,
        supported_language_pairs={("en", "hi"), ("hi", "en")},
        configuration={
            "adapter": "fake",
            "purpose": "development-and-tests",
        },
    ),
)

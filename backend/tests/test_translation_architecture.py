import os
import sys
import unittest

BACKEND_DIRECTORY = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if BACKEND_DIRECTORY not in sys.path:
    sys.path.insert(0, BACKEND_DIRECTORY)

from app.domain.languages import (
    LANGUAGE_REGISTRY,
    get_language,
    get_registry_codes,
)
from app.schemas.translation import TranslationRequest
from app.translation.adapters.fake_adapter import FakeTranslationAdapter
from app.translation.model_registry import MODEL_REGISTRY, ModelMetadata
from app.translation.model_selector import (
    DisabledModelError,
    UnsupportedLanguagePairError,
    select_adapter,
)
from app.translation.service import TranslationService, TranslationValidationError


class LanguageRegistryTests(unittest.TestCase):
    def test_registry_has_unique_codes_and_expected_names(self):
        codes = get_registry_codes()
        self.assertEqual(len(codes), len(set(codes)))
        self.assertEqual(
            set(codes),
            {"en", "hi", "fr", "es", "de", "pt", "it", "nl", "ru", "ar", "ja", "ko", "zh"},
        )
        self.assertEqual(get_language("HI").code, "hi")

    def test_initial_registry_marks_languages_detectable_but_not_translatable(self):
        self.assertTrue(LANGUAGE_REGISTRY)
        for language in LANGUAGE_REGISTRY:
            self.assertTrue(language.detectable)
            self.assertFalse(language.translatable)


class ModelSelectionTests(unittest.TestCase):
    def setUp(self):
        self.fake = FakeTranslationAdapter()

    def test_selects_enabled_supported_adapter(self):
        metadata = ModelMetadata(
            model_identifier=self.fake.model_identifier,
            enabled=True,
            supported_language_pairs=self.fake.supported_language_pairs,
            configuration={"device": "cpu"},
        )
        selected = select_adapter("en", "hi", [(metadata, self.fake)])
        self.assertIs(selected, self.fake)

    def test_rejects_unsupported_language_pair(self):
        metadata = ModelMetadata(
            model_identifier=self.fake.model_identifier,
            enabled=True,
            supported_language_pairs={("en", "fr")},
            configuration={},
        )
        with self.assertRaises(UnsupportedLanguagePairError):
            select_adapter("en", "hi", [(metadata, self.fake)])

    def test_rejects_disabled_model(self):
        metadata = ModelMetadata(
            model_identifier=self.fake.model_identifier,
            enabled=False,
            supported_language_pairs=self.fake.supported_language_pairs,
            configuration={},
        )
        with self.assertRaises(DisabledModelError):
            select_adapter("en", "hi", [(metadata, self.fake)])


class FakeAdapterTests(unittest.TestCase):
    def test_fake_adapter_clearly_marks_output(self):
        adapter = FakeTranslationAdapter()
        result = adapter.translate(["Hello"], "en", "hi")
        self.assertEqual(
            result,
            ["[SIMULATED TRANSLATION en->hi]: Hello"],
        )


class TranslationRequestTests(unittest.TestCase):
    def test_normalizes_codes_and_accepts_valid_request(self):
        request = TranslationRequest(
            text_segments=["Hello"],
            source_language_code=" EN ",
            target_language_code="HI",
        )
        self.assertEqual(request.source_language_code, "en")
        self.assertEqual(request.target_language_code, "hi")

    def test_rejects_blank_segment(self):
        with self.assertRaises(ValueError):
            TranslationRequest(
                text_segments=["   "],
                source_language_code="en",
                target_language_code="hi",
            )

    def test_rejects_same_language(self):
        with self.assertRaises(ValueError):
            TranslationRequest(
                text_segments=["Hello"],
                source_language_code="en",
                target_language_code="en",
            )

    def test_service_rejects_pair_not_marked_translatable(self):
        def selector(source_code, target_code):
            return FakeTranslationAdapter()

        service = TranslationService(selector)
        request = TranslationRequest(
            text_segments=["Hello"],
            source_language_code="en",
            target_language_code="hi",
        )
        with self.assertRaises(TranslationValidationError):
            service.translate(request)


class ExistingEndpointTests(unittest.TestCase):
    def test_health_languages_and_detection_routes_still_exist(self):
        import main

        routes = {route.path for route in main.app.routes}
        self.assertIn("/", routes)
        self.assertIn("/health", routes)
        self.assertIn("/api/v1/languages", routes)
        self.assertIn("/api/v1/detect-language", routes)

        self.assertEqual(main.read_root()["status"], "running")
        self.assertEqual(main.read_health()["status"], "healthy")

    def test_languages_endpoint_uses_thirteen_canonical_languages(self):
        import main

        result = main.read_languages()
        self.assertEqual(result, [
            {"code": language.code, "name": language.name}
            for language in LANGUAGE_REGISTRY
        ])

    def test_detection_request_rejects_blank_text(self):
        import main

        with self.assertRaises(ValueError):
            main.LanguageDetectionRequest(text="   ")

    def test_detection_endpoint_accepts_valid_text(self):
        import main

        response = main.detect_language(
            main.LanguageDetectionRequest(text="Hello, how are you?")
        )
        self.assertIn(
            response.language_name,
            {"English", "Unknown"},
        )


class ModelRegistryTests(unittest.TestCase):
    def test_fake_model_is_registered_and_disabled(self):
        fake_metadata = next(
            metadata
            for metadata in MODEL_REGISTRY
            if metadata.model_identifier == "fake-simulated-v1"
        )
        self.assertFalse(fake_metadata.enabled)
        self.assertIn(("en", "hi"), fake_metadata.supported_language_pairs)


if __name__ == "__main__":
    unittest.main()
